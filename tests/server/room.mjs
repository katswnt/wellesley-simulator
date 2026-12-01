// Integration check against Wrangler's loopback runtime with DEV_AUTH=1.
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

const origin = 'http://127.0.0.1:8787';
const run = Date.now().toString(36);
const room = 'smoke-' + run;
const email = `smoke-${run}@wellesley.edu`;
const sockets = [];

async function api(path, method = 'GET', body, cookie) {
  const headers = { origin, 'content-type': 'application/json' };
  if (cookie) headers.cookie = cookie;
  const response = await fetch(origin + path, { method, headers, body: JSON.stringify(body) });
  return { response, data: await response.json() };
}

function connect(cookie) {
  const inbox = [];
  const ws = new WebSocket(origin.replace('http:', 'ws:') + '/api/mp/ws?room=' + room, { headers: cookie ? { cookie, origin } : { origin } });
  sockets.push(ws);
  ws.binaryType = 'arraybuffer';
  ws.onmessage = ({ data }) => inbox.push(typeof data === 'string' ? JSON.parse(data) : new DataView(data));
  return {
    send: message => ws.send(message instanceof ArrayBuffer ? message : JSON.stringify(message)),
    async next(predicate) {
      const deadline = Date.now() + 4000;
      while (Date.now() < deadline) {
        const i = inbox.findIndex(predicate);
        if (i >= 0) return inbox.splice(i, 1)[0];
        await delay(20);
      }
      throw new Error('No expected message from the room within four seconds');
    }
  };
}

function position(x, z, flags=0) {
  const state = new DataView(new ArrayBuffer(16));
  state.setUint8(0, 1);
  state.setUint8(1, flags);
  state.setUint16(2, 1000, true);
  state.setFloat32(4, x, true);
  state.setFloat32(8, 2, true);
  state.setFloat32(12, z, true);
  return state.buffer;
}

try {
  assert.match(await (await fetch(origin)).text(), /<meta name="mp"/);
  assert.equal((await api('/api/mp/status')).data.ok, true);
  const me = (await api('/api/me')).data;
  assert.equal(me.auth, true, 'Start Wrangler dev with --var DEV_AUTH:1');
  assert.equal(me.user, null);
  const other = await api('/api/auth/start', 'POST', { email: 'guest@example.org' });
  assert.equal(other.response.status, 403);
  const { data: start } = await api('/api/auth/start', 'POST', { email });
  assert.match(start.dev_code, /^\d{6}$/);
  const verified = await api('/api/auth/verify', 'POST', { email, code: start.dev_code });
  assert.equal(verified.response.status, 200);
  assert.equal(verified.data.user.wellesley, true);
  const cookie = verified.response.headers.get('set-cookie').split(';')[0];
  assert.equal((await api('/api/me', 'GET', undefined, cookie)).data.user.email, email);
  const used = await api('/api/auth/verify', 'POST', { email, code: start.dev_code });
  assert.equal(used.response.status, 401);
  console.log('Passed school sign-in, session, and one-time codes.');

  const guest = connect();
  const a = await guest.next(m => m.t === 'welcome');
  assert.equal(a.can, false);
  const student = connect(cookie);
  const b = await student.next(m => m.t === 'welcome');
  assert.equal(b.can, true);
  assert.ok(b.players.some(p => p.id === a.id));
  assert.equal((await guest.next(m => m.t === 'join')).id, b.id);
  guest.send(position(16.5, 4, 6 << 1));
  student.send(position(15, 4));
  const frame = await student.next(m => m instanceof DataView && m.getUint8(0) === 2);
  assert.equal(frame.getUint16(4, true), a.id);
  assert.equal(frame.getFloat32(9, true), 16.5);
  assert.equal(frame.getUint8(8),6 << 1,'Nearby clients receive the swimmer’s movement mode');
  student.send({ t: 'g', text: 'Meet at the tower' });
  assert.equal((await guest.next(m => m.t === 'g')).text, 'Meet at the tower');
  guest.send({ t: 'g', text: 'Hello' });
  assert.equal((await guest.next(m => m.t === 'err')).code, 'signin');
  guest.send({ t: 'tagask', to: b.id, fun: false });
  assert.equal((await student.next(m => m.t === 'tagask')).from, a.id);
  student.send({ t: 'tagyes', from: a.id });
  assert.equal((await guest.next(m => m.t === 'tag')).g.players.length, 2);
  console.log('Passed guest and student room entry, movement, chat, and tag.');

  const note = { name: 'Student', place: 'Galen Stone Tower', text: 'The tower looks over the green.', x: 120, y: 2, z: 20 };
  assert.equal((await api('/api/notes', 'POST', note)).response.status, 401);
  const { data: made, response } = await api('/api/notes', 'POST', note, cookie);
  assert.equal(response.status, 200, JSON.stringify(made));
  assert.ok((await api('/api/notes')).data.notes.some(n => n.id === made.note.id));
  assert.equal((await api('/api/notes/' + made.note.id, 'DELETE', undefined, cookie)).response.status, 200);
  assert.equal((await api('/api/auth/logout', 'POST', {}, cookie)).response.status, 200);
  console.log('Passed note creation, listing, deletion, and sign-out.');
} finally {
  for (const socket of sockets) socket.close();
}
