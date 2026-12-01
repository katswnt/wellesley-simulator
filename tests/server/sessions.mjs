// Run against a loopback Wrangler with DEV_AUTH=1. Use only generated test mailboxes.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';

const origin=process.env.WORKER_TEST_ORIGIN || 'http://127.0.0.1:8787';
assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname),'Use a local test Worker');
const nonce=randomBytes(5).toString('hex'),base='session-'+nonce;
const email=base+'@wellesley.edu',roomName='smoke-'+nonce;
const sockets=[];
async function api(path,body,cookie){
  const url=new URL(path,origin);url.searchParams.set('devip',nonce);
  const headers={origin,'content-type':'application/json'};if(cookie)headers.cookie=cookie;
  const response=await fetch(url,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined});
  return {response,data:await response.json()};
}
async function signIn(address){
  const {data}=await api('/api/auth/start',{email:address});
  assert.match(data.dev_code,/^\d{6}$/);
  const verified=await api('/api/auth/verify',{email:address,code:data.dev_code});
  assert.equal(verified.data.user.email,email);
  return verified.response.headers.get('set-cookie').split(';')[0];
}
async function enterRoom(cookie,suffix){
  const url=new URL('/api/mp/ws',origin);url.protocol='ws:';
  url.searchParams.set('room',roomName+suffix);url.searchParams.set('devip',nonce);
  const socket=new WebSocket(url,{headers:{cookie,origin}});sockets.push(socket);
  const onClose=new Promise(resolve=>socket.addEventListener('close',e=>resolve(e.code),{once:true}));
  const [event]=await once(socket,'message',{signal:AbortSignal.timeout(6000)});
  const welcome=JSON.parse(event.data);assert.equal(welcome.t,'welcome');
  return {socket,welcome,onClose};
}
async function within(promise,ms){
  let timer;
  try {return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Timed out waiting for session sockets to close')),ms);})]);}
  finally {clearTimeout(timer);}
}

try{
  const first=await signIn(base+'+desk@wellesley.edu'),other=await signIn(email);
  assert.notEqual(first,other,'Two fresh sign-ins have independent cookies');
  assert.equal((await api('/api/me',null,first)).data.user.email,email);
  const one=await enterRoom(first,'-a'),two=await enterRoom(first,'-b'),independent=await enterRoom(other,'-a');
  assert.ok(one.welcome.can && two.welcome.can && independent.welcome.can);
  // Leave both rooms idle long enough for the runtime to hibernate quiet objects.
  await delay(12500);
  assert.ok([one,two,independent].every(c=>c.socket.readyState===WebSocket.OPEN),'Quiet connections remain open before logout');
  const closedTabs=Promise.all([one.onClose,two.onClose]);
  assert.equal((await api('/api/auth/logout',{},first)).response.status,200);
  assert.deepEqual(await within(closedTabs,12000),[1008,1008]);
  assert.equal((await api('/api/me',null,first)).data.user,null);
  assert.equal((await api('/api/me',null,other)).data.user.email,email);
  const retry=await enterRoom(first,'-b');assert.equal(retry.welcome.can,false);
  assert.equal(independent.socket.readyState,WebSocket.OPEN);
  const message=once(independent.socket,'message',{signal:AbortSignal.timeout(6000)});
  independent.socket.send(JSON.stringify({t:'g',text:'Morning walk'}));
  assert.equal(JSON.parse((await message)[0].data).text,'Morning walk');
  assert.equal((await api('/api/auth/logout',{},first)).response.status,200,'Repeated logout is safe');
  if(process.env.WORKER_TEST_BANNED_EMAIL){
    const [mailbox,domain]=process.env.WORKER_TEST_BANNED_EMAIL.split('@');
    const ban=await api('/api/auth/start',{email:mailbox+'+desk@'+domain});
    assert.equal(ban.response.status,403);assert.equal(ban.data.error,'banned');
  }
  console.log('Passed canonical mailbox identity, independent sign-ins, cross-room logout, and idle socket recovery.');
} finally {for(const ws of sockets)ws.close();}
