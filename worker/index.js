// The Worker adds the online-mode marker to the entry page and handles /api/*.
// Cloudflare serves other assets directly. Two Durable Object classes:
//   Room    one per world shard (campus, campus-2 … campus-8): live players and a short in-memory campus chat history.
//   Campus  a singleton ("main") with SQLite: one-time sign-in codes and the notes pinned to places.
//
// ---- WebSocket: /api/mp/ws?room=&name=&look=   (little-endian; text frames are JSON; coordinates are local campus metres)
//   client -> room  binary, 16 bytes: u8 1 | u8 flags | u16 yaw | f32 x | f32 y | f32 z
//                   {"t":"name","name"}  {"t":"look","look"}  {"t":"say","text"}  "ping" (answered without waking the room)
//                   {"t":"g","text"} campus chat (every shard)   tag: {"t":"tagask","to","fun"} {"t":"tagyes","from"} {"t":"tagno","from"} {"t":"tagquit"}
//   room -> client  binary: u8 2 | u8 0 | u16 count | count * (u16 id | u16 yaw | u8 flags | f32 x | f32 y | f32 z)
//                     flags bit 0 = riding, bit 7 = this player left your range (forget their position)
//                   {"t":"welcome","id","v","room","players":[{id,name,look,v}]}  {"t":"join","id","name","look","v"}
//                   {"t":"leave","id"}  {"t":"name","id","name"}  {"t":"look","id","look"}  {"t":"say","id","text"}
//                   {"t":"note","note":{…}}  {"t":"unnote","id"}  {"t":"err","code":"wellesley"|"slow"|"blocked"|"ip"}
//                   {"t":"full"} then close 4001; too many sockets from one address: err "ip" then close 4003
//                   {"t":"g","id","room","name","text","at"}  (welcome also carries "chat": the recent lines)
//                   tag: {"t":"tagask","from","name","fun","n"} {"t":"tagsent","to"} {"t":"tagno","id"}
//                        {"t":"tag","g":{id,fun,it,start,left,players:[{id,name}]}} (start/left: ms from now) {"t":"tagged","by","it"}
//                        {"t":"tagend","it","results":[{id,name,ms}]} (ms: time spent "it", least first)
//   Swearing is starred out (mask), slurs are refused (foul). Tags are judged here, from the positions the room already has.
//   v = signed in with a verified @wellesley.edu account. Only verified players can chat.
//
// ---- HTTP: all JSON, no-store. POST/DELETE need an allowed Origin; POST needs content-type application/json, body <= 1 KB.
//   GET    /api/mp/status           {ok}
//   GET    /api/me                  {user: null | {email, wellesley}, auth: email codes?, google: ?}
//   POST   /api/auth/start          {email} -> {ok}            (mails a 6-digit code; DEV_AUTH adds dev_code)
//   POST   /api/auth/verify         {email, code} -> {user}    (sets the ss cookie)
//   POST   /api/auth/logout         -> {ok}
//   GET    /api/auth/google             -> Google OAuth 2.0 + PKCE
//   GET    /api/auth/google/callback    -> /?signin=google with the signed session
//   GET    /api/hop?mode=regular|fun {times:[{name,ms}]}  top 10 campus time trial times (cached ~10 s)
//   POST   /api/hop?mode=           {ms,name,dev} -> {times}   (no sign-in; name refused if profane: 400 {error:'name'})
//   GET    /api/notes               {notes:[{id,x,y,z,text,name,place,at}]}   (cached ~20 s)
//   POST   /api/notes               {text,x,y,z,place,name} -> {note}         (Wellesley only)
//   DELETE /api/notes/<id>          -> {ok}                                   (author only)
//   POST   /api/notes/<id>/report   -> {ok}                                   (signed in; 3 reporters hide it)
//
// Cost shape: a quiet room hibernates (no duration billed): the tick runs only with 2+ players and stops after 3 s
// with nobody moving. Incoming socket messages bill at 20:1 and outgoing ones are free, so the room batches positions
// and note changes are pushed down the sockets instead of polled. No email address is stored: the session is a signed
// cookie, codes are kept as HMACs, and a note's author is an HMAC id.
import { DurableObject } from 'cloudflare:workers';

const CHAT_OFF = false; // Disable room chat and chat history together.
const MAX_PLAYERS = 120, FILTER_ABOVE = 24, VIEW_IN = 300, VIEW_OUT = 330, SAY_RANGE = 150, MAX_PER_IP = 2;
const NEAR2 = 60 * 60, MID2 = 150 * 150; // m^2: full-rate updates inside 60 m, half out to 150 m, a quarter to the edge of view
const TICK_MS = 100, IDLE_TICKS = 30, MAX_MSGS_PER_SEC = 40, STRIKES_TO_KICK = 200, MAX_TEXT_FRAME = 400;
const STATE_BYTES = 16, ENTRY_BYTES = 17, BOUND = 3000; // the map is +-2400 m
const SHARDS = ['campus', 'campus-2', 'campus-3', 'campus-4', 'campus-5', 'campus-6', 'campus-7', 'campus-8'];
const DEFAULT_LOOK = 'mh2a1f19416c9d', LOOK = /^[mf][ht][0-9a-f]{12}$/;
const OTP_MS = 10 * 60e3, OTP_SENDS = 3, OTP_TRIES = 5, SESSION_S = 30 * 86400;
const NOTE_TTL = 14 * 86400e3, NOTE_GAP = 30e3, NOTES_PER_USER = 20, NOTES_MAX = 400, NOTE_SPACING = 4, NOTE_BOUND = 2500, REPORTS_TO_HIDE = 3;
const NOTES_CACHE_S = 20;
const HOP_MIN = { regular: 20e3, fun: 8e3 }, HOP_MAX = 2 * 3600e3, HOP_KEEP = 500, HOP_TOP = 10, HOP_CACHE_S = 10;
const GLOG = 30, G_MAX = 160; // campus chat: the last 30 lines are handed to whoever joins
const TAG_ASK_RANGE = 40, TAG_ASK_MS = 25e3, TAG_R = 2.2, TAG_DY = 2.5, TAG_MAX = 8, TAG_COUNT_MS = 5e3, TAG_MS = 180e3, TAG_IMMUNE = 3e3;

// ---- small helpers
const HEADERS = { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (body, status = 200, extra) => new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });
const enc = new TextEncoder();
const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
const b64u = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// user text: no control or markup characters, single spaces, cut by code point so no half emoji
const clean = (s, max) => [...String(s ?? '').replace(/[\p{C}<>&"]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim();
// a short list of severe slurs and "kill yourself"; matched after folding accents and common letter swaps
// (plus Nazi / Hitler / genocide talk, which live chat was full of)
const SLURS = /n+[i1]+gg+(?:er|a|ah|uh|ez|let)|\bn+[i1]+g+(?:a|ah|uh|let)|\bniglets?|\bdeport (?:all )?(?:the )?(?:blacks|jews|gays|muslims|asians|mexicans|indians|trans)\b|\bdot ?heads?\b|\bfags?\b|\bfagg?(?:ot|it)s?\b|\bhitler|\bnazi|\bneo ?nazi|\bheil\b|\bsieg\b|\bkkk\b|\b1488\b|\bwhite (?:power|pride|supremacy)\b|\bgas (?:the|all|them)\b|\bgas chambers?\b|\bin the chambers?\b|\bholocaust\b|\bgenocide\b|\bthird reich\b|\bswastikas?\b|\b(?:death|die|kill|gas|burn) (?:to )?(?:all )?(?:the )?(?:jews|blacks|gays|fags|muslims|asians|mexicans|trans)\b|\b(?:jews|blacks|gays|muslims|asians|mexicans|trans) (?:must|should) die\b|\bk[i1]kes?\b|\bch[i1]nks?\b|\bsp[i1]cs?\b|\bwetbacks?\b|\btrann(?:y|ies)\b|\bretards?\b|\bcoons?\b|\bkys\b|\bkill (?:yo)?ur ?sel(?:f|ves)\b/;
const SWAPS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const fold = s => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[013457@$!]/g, c => SWAPS[c]);
// spelled out one letter at a time ("n i g g e r", "h.i.t.l.e.r"): runs of single letters are joined and checked too
const joinLetters = f => f.replace(/\b([a-z])[^a-z\n]{1,3}(?=[a-z]\b)/g, '$1');
const foul = s => { const f = fold(s); return SLURS.test(f) || SLURS.test(joinLetters(f)); };
// everyday swearing: not blocked, starred out word by word (chat, notes, names). Whole words after folding, so "class" and
// "Scunthorpe" survive; stretched letters ("fuuuck") and compounds ("bullshit") are caught.
const PROFANE = /^(?:\w*f+u+c+k+\w*|f+c+k+\w*|f+u+k+(?:s|ing|er)?|\w*s+h+i+t+\w*|\w*b+i+t+c+h+\w*|c+u+n+t+\w*|d+i+c+k+(?:s|head|heads|hole)?|c+o+c+k+s?(?:sucker)?|p+u+s+s+(?:y|ies)|a+s+s+(?:hole|holes|hat|wipe)?|a+s+s+e+s|b+a+s+t+a+r+d+s?|s+l+u+t+s?|w+h+o+r+e+s?|m+o+t+h+e+r+f+\w*|w+a+n+k+\w*|t+w+a+t+s?|p+r+i+c+k+s?|s+t+f+u|w+t+f|d+i+l+d+o+s?|j+e+r+k+o+f+f|b+o+l+l+o+c+k+s|p+e+n+i+s+|v+a+g+i+n+a+|t+i+t+s|b+o+o+b+s?|n+u+d+e+s)$/;
const mask = s => String(s).replace(/[\p{L}\p{N}@$!]+/gu, w => PROFANE.test(fold(w)) ? w[0] + '*'.repeat([...w].length - 1) : w);
const profane = s => mask(s) !== String(s);
const isLocal = url => url.hostname === 'localhost' || url.hostname === '127.0.0.1';
const devMode = (env, url) => env.DEV_AUTH === '1' && isLocal(url); // never on a public host, whatever the variables say

// ---- signing: one HMAC-SHA256 key from the SESSION_SECRET secret. No secret, no sessions (never a built-in key in production).
const developmentSecret = 'dev-only-not-a-secret';
let keyCache = { secret: '', key: null };
async function keyOf(env, url) {
  const secret = env.SESSION_SECRET || (devMode(env, url) ? developmentSecret : '');
  if (!secret || (!devMode(env,url) && enc.encode(secret).length < 32)) return null;
  return importKey(secret);
}
async function importKey(secret) {
  if (keyCache.secret !== secret) keyCache = { secret, key: await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']) };
  return keyCache.key;
}
const mac = async (key, s) => new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(s)));
async function readUser(request, key) { // sid identifies this browser sign-in independently of the account
  const m = /(?:^|;\s*)ss=([\w-]{1,600})\.([\w-]{20,60})(?:;|$)/.exec(request.headers.get('cookie') ?? '');
  if (!m || !key) return null;
  try {
    if (!await crypto.subtle.verify('HMAC', key, unb64u(m[2]), enc.encode(m[1]))) return null; // constant-time
    const p = JSON.parse(new TextDecoder().decode(unb64u(m[1])));
    return typeof p?.e === 'string' && isWellesley(p.e) && p.s === true && typeof p.sid === 'string' && /^[0-9a-f]{32}$/.test(p.sid) && /^[0-9a-f]{16}$/.test(p.u) && p.x > Date.now() / 1000 ? p : null;
  } catch { return null; }
}
const cookie = (url, value, maxAge) => `ss=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${url.protocol === 'http:' && isLocal(url) ? '' : '; Secure'}`;
const session = async (key, p) => { const payload = b64u(enc.encode(JSON.stringify({ ...p, sid: hex(crypto.getRandomValues(new Uint8Array(16))), x: Math.floor(Date.now() / 1000) + SESSION_S }))); return `${payload}.${b64u(await mac(key, payload))}`; };

// Google confirms ownership of a campus email. The callback exchanges the code directly
// with Google's token endpoint using a short-lived, signed PKCE transaction cookie.
const googleReady = env => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
const oauthCookie = (url, value, age) => `so=${value}; HttpOnly; SameSite=Lax; Path=/api/auth/google; Max-Age=${age}${url.protocol === 'http:' && isLocal(url) ? '' : '; Secure'}`;
// The room keeps only an opaque account ID. Convert the configured campus mailboxes
// to those same IDs so an email ban also applies to live or hibernating sockets.
let banCache;
function blockedIds(env) {
  const list=String(env.BANNED || '').toLowerCase().trim();
  if(!list)return null;
  const secret=env.SESSION_SECRET || (env.DEV_AUTH==='1'?developmentSecret:'');
  if(banCache?.list===list && banCache.secret===secret)return banCache.ids;
  const ids=(async()=>{
    const denied=new Set(),key=secret?await importKey(secret):null;
    for(const value of list.split(',').map(v=>v.trim())){
      if(/^[0-9a-f]{16}$/.test(value))denied.add(value);
      const email=parseEmail(value);
      if(key && email && isWellesley(email))denied.add(hex(await mac(key,'email:'+email)).slice(0,16));
    }
    return denied;
  })();
  banCache={list,secret,ids};return ids;
}
async function banned(env,id) {return (await blockedIds(env))?.has(id) || false;}
async function authorizedUser(request,key,env) {
  const user=await readUser(request,key);
  if(!user || await banned(env,user.u) || await campus(env).isRevoked(user.sid))return null;
  return user;
}
async function googleSignIn(request, env, url, key, callback) {
  const redirect = `${url.origin}/api/auth/google/callback`;
  const back = (location, cookies) => {
    const headers = new Headers({ location, 'cache-control': 'no-store' });
    for (const value of cookies) headers.append('set-cookie', value);
    return new Response(null, { status: 302, headers });
  };
  const fail = reason => back(`/?signin=${reason}`, [oauthCookie(url, '', 0)]);
  if (!googleReady(env)) return fail('off');
  if (!callback) {
    const state = b64u(crypto.getRandomValues(new Uint8Array(16)));
    const verifier = b64u(crypto.getRandomValues(new Uint8Array(32)));
    const challenge = b64u(await crypto.subtle.digest('SHA-256', enc.encode(verifier)));
    const transaction = `${state}.${verifier}`;
    const signature = b64u(await mac(key, 'oauth:google:' + transaction));
    const params = new URLSearchParams({ response_type: 'code', client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirect, scope: 'openid email', state, code_challenge: challenge, code_challenge_method: 'S256', hd: 'wellesley.edu', prompt: 'select_account' });
    return back(`https://accounts.google.com/o/oauth2/v2/auth?${params}`, [oauthCookie(url, transaction + '.' + signature, 600)]);
  }
  const match = /(?:^|;\s*)so=([\w-]{22})\.([\w-]{43})\.([\w-]{43})(?:;|$)/.exec(request.headers.get('cookie') ?? '');
  const code = url.searchParams.get('code');
  if (!match || !code || url.searchParams.get('state') !== match[1]) return fail('failed');
  const valid = await crypto.subtle.verify('HMAC', key, unb64u(match[3]), enc.encode(`oauth:google:${match[1]}.${match[2]}`));
  if (!valid) return fail('failed');
  const form = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: match[2], client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET });
  const tokens = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: form }).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!tokens?.access_token) return fail('failed');
  const profile = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { authorization: 'Bearer ' + tokens.access_token } }).then(r => r.ok ? r.json() : null).catch(() => null);
  const email = parseEmail(profile?.email);
  if (profile?.email_verified !== true || profile.hd !== 'wellesley.edu' || !email || !isWellesley(email)) return fail('wellesley');
  const u = hex(await mac(key, 'email:' + email)).slice(0, 16);
  if (await banned(env, u)) return fail('banned');
  return back('/?signin=google', [oauthCookie(url, '', 0), cookie(url, await session(key, { e: email, s: true, u }), SESSION_S)]);
}

// ---- request guards
async function limited(env, binding, key) { // Workers Rate Limiting; no binding (plain local runs) means no limit
  const rl = env[binding]; if (!rl) return false;
  try { return !(await rl.limit({ key })).success; } catch { return true; }
}
function sameOrigin(request, url, env) {
  const origin = request.headers.get('origin'); if (!origin) return false;
  try { return origin === url.origin || (env.ALLOWED_ORIGINS ?? '').split(',').map(s => s.trim()).includes(origin); } catch { return false; }
}
async function readJson(request) { // a small JSON object, or null
  if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) return null;
  const reader = request.body?.getReader(), parts = []; let n = 0;
  while (reader) {
    const { done, value } = await reader.read(); if (done) break;
    if ((n += value.length) > 1024) { reader.cancel().catch(() => {}); return null; }
    parts.push(value);
  }
  if (!n) return {};
  const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
  try { const v = JSON.parse(new TextDecoder().decode(all)); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}

// ---- mail: Cloudflare Email Service binding first, then Resend. Plain text, nothing else in it.
const canMail = env => !!(env.MAIL_FROM && (env.EMAIL?.send || env.RESEND_API_KEY));
async function sendCode(env, to, code) {
  const from = env.MAIL_FROM, subject = `Your Wellesley Simulator code is ${code}`, text = `Your Wellesley Simulator code is ${code}. It expires in 10 minutes.`;
  if (env.EMAIL?.send) {
    const named = /^\s*(.*?)\s*<([^<>]+)>\s*$/.exec(from);
    try { await env.EMAIL.send({ to, from: named?.[1] ? { email: named[2], name: named[1] } : named?.[2] ?? from, subject, text }); return true; }
    catch (e) { console.error('mail: email service failed', e?.code ?? e?.name); }
  }
  if (env.RESEND_API_KEY) {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject, text }) }).catch(() => null);
    if (r?.ok) return true;
    console.error('mail: resend failed', r?.status ?? 'network');
  }
  return false;
}
function newCode() { // 6 digits, every value equally likely
  const a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= 4294000000);
  return String(a[0] % 1e6).padStart(6, '0');
}
const EMAIL = /^[a-z0-9._%+-]{1,64}@((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24})$/;
// Google Workspace delivers plus-address variants to the same campus mailbox.
function parseEmail(value) {
  const address=typeof value==='string'?value.trim().toLowerCase():'';
  if(address.length>254 || !EMAIL.test(address))return null;
  if(!isWellesley(address))return address;
  const mailbox=address.split('@')[0].split('+')[0];
  return mailbox?mailbox+'@wellesley.edu':null;
}
const isWellesley = email => email.slice(email.lastIndexOf('@') + 1) === 'wellesley.edu';

// ---- notes list: this isolate remembers it, then the colo's cache, then the Campus object
let notesMemo = { at: 0, body: '' };
const notesKey = url => new Request(`${url.origin}/api/notes`);
async function notesBody(env, url, ctx) {
  const now = Date.now();
  if (now - notesMemo.at < NOTES_CACHE_S * 1000) return notesMemo.body;
  const hit = await caches.default.match(notesKey(url)).catch(() => null);
  let body = hit && await hit.text();
  if (!body) {
    body = JSON.stringify({ notes: await campus(env).noteList() });
    ctx.waitUntil(caches.default.put(notesKey(url), new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${NOTES_CACHE_S}` } })).catch(() => {}));
  }
  notesMemo = { at: now, body };
  return body;
}
// ---- campus time trial board: top times per mode, remembered like the notes list
const hopMemo = {};
const hopKey = (url, mode) => new Request(`${url.origin}/api/hop?mode=${mode}`);
async function hopBody(env, url, ctx, mode) {
  const now = Date.now(), m = hopMemo[mode];
  if (m && now - m.at < HOP_CACHE_S * 1000) return m.body;
  const hit = await caches.default.match(hopKey(url, mode)).catch(() => null);
  let body = hit && await hit.text();
  if (!body) body = hopPut(url, ctx, mode, await campus(env).hopTop(mode));
  hopMemo[mode] = { at: now, body };
  return body;
}
function hopPut(url, ctx, mode, times) {
  const body = JSON.stringify({ times });
  hopMemo[mode] = { at: Date.now(), body };
  ctx.waitUntil(caches.default.put(hopKey(url, mode), new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${HOP_CACHE_S}` } })).catch(() => {}));
  return body;
}
function notesChanged(env, url, ctx, push) { // drop the caches here and tell every room, so clients need no fast polling
  notesMemo.at = 0;
  ctx.waitUntil(caches.default.delete(notesKey(url)).catch(() => {}));
  const text = JSON.stringify(push);
  ctx.waitUntil(Promise.allSettled(SHARDS.map(name => roomStub(env, name).poke(text))));
}
function multiplayerReady(env) {
  return [env.ROOMS,env.CAMPUS].every(ns=>typeof ns?.idFromName==='function' && typeof ns.get==='function');
}
const campus = env => env.CAMPUS.get(env.CAMPUS.idFromName('main'));
const roomStub = (env, name) => env.ROOMS.get(env.ROOMS.idFromName(name));

export default {
  async fetch(request, env, ctx) {
    try { return await route(request, env, ctx); }
    catch { console.error('api request failed'); return json({ error: 'server error' }, 500); }
  },
};

async function route(request, env, ctx) {
  const url = new URL(request.url), path = url.pathname, method = request.method, dev = devMode(env, url);
  if (path === '/' || path === '/index.html') {
    const page = await env.ASSETS.fetch(request);
    if (method !== 'GET' || !page.ok || !page.headers.get('content-type')?.includes('text/html') || !multiplayerReady(env)) return page;
    return new HTMLRewriter()
      .on('head', { element(head) { head.prepend('<meta name="mp" content="enabled">', { html: true }); } })
      .transform(page);
  }
  const ip = (dev && url.searchParams.get('devip')) || request.headers.get('cf-connecting-ip') || 'local';
  const busy = () => json({ error: 'slow down' }, 429, { 'retry-after': '30' });

  if (path === '/api/mp/ws') {
    if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return json({ error: 'websocket only' }, 426);
    // browsers always send Origin: only this site's own pages (and any listed in ALLOWED_ORIGINS) may connect
    if (!sameOrigin(request, url, env)) return json({ error: 'forbidden origin' }, 403);
    if (await limited(env, 'RL_WS', ip)) return busy();
    const key = await keyOf(env, url), user = await readUser(request, key);
    const asked = url.searchParams.get('room') ?? '';
    const room = SHARDS.includes(asked) || (dev && /^smoke-[a-z0-9-]{1,24}$/.test(asked)) ? asked : 'campus';
    // what the room may trust is set here; anything the client sent under these names is dropped first
    const headers = new Headers(request.headers);
    for (const h of ['cookie', 'x-ss-v', 'x-ss-exp', 'x-ss-sid', 'x-ss-h', 'x-ss-u', 'x-ss-ip', 'x-ss-room']) headers.delete(h);
    const signed = user && !await banned(env,user.u) ? user : null;
    if (signed?.s) headers.set('x-ss-v', '1');
    if (signed) { headers.set('x-ss-u', signed.u); headers.set('x-ss-sid', signed.sid); headers.set('x-ss-exp', String(signed.x)); }
    headers.set('x-ss-ip', hex(key ? await mac(key, 'ip:' + ip) : await crypto.subtle.digest('SHA-256', enc.encode(ip))).slice(0, 16));
    headers.set('x-ss-room', room);
    return roomStub(env, room).fetch(new Request(request, { headers }));
  }

  const auth = path.startsWith('/api/auth/'), notes = path === '/api/notes' || path.startsWith('/api/notes/');
  const write = method !== 'GET' && method !== 'HEAD';
  if (write && !sameOrigin(request, url, env)) return json({ error: 'forbidden origin' }, 403);
  const hop = path === '/api/hop';
  if (await limited(env, auth ? 'RL_AUTH' : (notes || hop) && write ? 'RL_WRITE' : 'RL_API', ip)) return busy();

  if (path === '/api/mp/status') {
    const ok=multiplayerReady(env); // Check namespace bindings without opening a Durable Object.
    return json({ok},ok ? 200 : 503);
  }
  if (hop) { // no sign-in: one best time per device per mode, under a name the word filter accepts
    const mode = url.searchParams.get('mode') === 'fun' ? 'fun' : 'regular';
    if (method === 'GET') return new Response(await hopBody(env, url, ctx, mode), { headers: HEADERS });
    if (method !== 'POST') return json({ error: 'method' }, 405);
    const b = await readJson(request); if (!b) return json({ error: 'bad request' }, 400);
    const name = clean(b.name, 24), ms = Math.round(+b.ms), dev = typeof b.dev === 'string' && /^[0-9a-f]{16,64}$/.test(b.dev) ? b.dev : null;
    if (typeof b.name !== 'string' || !name || foul(name) || profane(name)) return json({ error: 'name' }, 400);
    if (!dev || !(ms >= HOP_MIN[mode] && ms <= HOP_MAX)) return json({ error: 'time' }, 400);
    const k = hex(await crypto.subtle.digest('SHA-256', enc.encode('hop:' + dev))).slice(0, 24);
    return new Response(hopPut(url, ctx, mode, await campus(env).hopAdd(mode, k, name, ms)), { headers: HEADERS });
  }
  const key = await keyOf(env, url);

  const om = /^\/api\/auth\/google(\/callback)?$/.exec(path);
  if (om) {
    if (method !== 'GET') return json({ error: 'method' }, 405);
    if (!key) return json({ error: 'auth not configured' }, 503);
    return googleSignIn(request, env, url, key, Boolean(om[1]));
  }

  if (path === '/api/me') {
    if (method !== 'GET') return json({ error: 'method' }, 405);
    const u = await authorizedUser(request,key,env);
    return json({ user: u ? { email: u.e, wellesley: true } : null, auth: !!key && (dev || canMail(env)), google: !!key && googleReady(env) });
  }

  if (auth) {
    if (method !== 'POST') return json({ error: 'method' }, 405);
    if (!key) return json({ error: 'auth not configured' }, 503);
    const body = await readJson(request); if (!body) return json({ error: 'bad request' }, 400);
    if (path === '/api/auth/logout') {
      const user=await readUser(request,key);
      if(user){
        const rooms=await campus(env).revokeSession(user.sid,user.x);
        await Promise.all(rooms.map(name=>roomStub(env,name).endSession(user.sid)));
      }
      return json({ ok: true },200,{'set-cookie':cookie(url,'',0)});
    }
    const email = parseEmail(body.email); if (!email) return json({ error: 'email' }, 400);
    if (!isWellesley(email)) return json({ error: 'wellesley' }, 403);
    const eh = hex(await mac(key, 'email:' + email));
    if (await banned(env,eh.slice(0,16))) return json({ error: 'banned' }, 403);
    if (path === '/api/auth/start') {
      if (!dev && !canMail(env)) return json({ error: 'auth not configured' }, 503);
      const code = newCode(), ch = hex(await mac(key, `code:${eh}:${code}`));
      const fresh = await campus(env).otpStart(eh, ch); // false: this address had its 3 codes for now (the answer stays the same)
      if (dev) return json({ ok: true, dev_code: fresh ? code : null });
      if (fresh && !await sendCode(env, email, code)) return json({ error: 'mail failed' }, 503);
      return json({ ok: true });
    }
    if (path === '/api/auth/verify') {
      const code = typeof body.code === 'string' ? body.code.trim() : '';
      if (!/^\d{6}$/.test(code) || !await campus(env).otpVerify(eh, hex(await mac(key, `code:${eh}:${code}`)))) return json({ error: 'code' }, 401);
      return json({ user: { email, wellesley: true } }, 200, { 'set-cookie': cookie(url, await session(key, { e: email, s: true, u: eh.slice(0, 16) }), SESSION_S) });
    }
    return json({ error: 'not found' }, 404);
  }

  if (notes) {
    const m = /^\/api\/notes(?:\/([a-z0-9]{8,16})(\/report)?)?$/.exec(path);
    if (!m) return json({ error: 'not found' }, 404);
    const [, id, report] = m;
    if (!id && method === 'GET') return new Response(await notesBody(env, url, ctx), { headers: HEADERS });
    const user = await authorizedUser(request,key,env);
    if (!user) return json({ error: 'sign in' }, 401);
    if (!id && method === 'POST') {
      if (!user.s) return json({ error: 'wellesley' }, 403);
      const b = await readJson(request); if (!b) return json({ error: 'bad request' }, 400);
      const text = clean(b.text, 140), place = clean(b.place, 48);
      const x = +b.x, y = +b.y, z = +b.z;
      if (typeof b.text !== 'string' || !text || !place) return json({ error: 'text' }, 400);
      if (!(Math.abs(x) <= NOTE_BOUND && Math.abs(z) <= NOTE_BOUND && y > -200 && y < 2000)) return json({ error: 'position' }, 400);
      if (foul(text) || foul(place)) return json({ error: 'blocked' }, 400);
      const r = await campus(env).noteAdd({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, z: Math.round(z * 10) / 10, text: mask(text), name: 'Campus member', place: mask(place), u: user.u });
      if (r.error) return json({ error: r.error }, r.error === 'near' ? 409 : 429);
      notesChanged(env, url, ctx, { t: 'note', note: r.note });
      return json({ note: r.note });
    }
    if (id && !report && method === 'DELETE') {
      if (!await campus(env).noteDelete(id, user.u)) return json({ error: 'not found' }, 404);
      notesChanged(env, url, ctx, { t: 'unnote', id });
      return json({ ok: true });
    }
    if (id && report && method === 'POST') {
      if (!await readJson(request)) return json({ error: 'bad request' }, 400);
      const r = await campus(env).noteReport(id, user.u);
      if (!r) return json({ error: 'not found' }, 404);
      if (r.hidden) notesChanged(env, url, ctx, { t: 'unnote', id });
      return json({ ok: true });
    }
    return json({ error: 'method' }, 405);
  }
  return json({ error: 'not found' }, 404);
}

// One world shard. Everything is in memory; a socket's attachment carries what must survive hibernation.
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.players = new Map(); // ws -> record()
    this.admissions = new Set();
    this.glog = []; this.games = new Set(); this.gameN = 0; // campus chat lines; tag games (memory only, like the rest)
    this.timer = null; this.idle = 0; this.filtered = false; this.tickN = 0; this.owed = 0;
    this.scratch = new DataView(new ArrayBuffer(4 + MAX_PLAYERS * ENTRY_BYTES));
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // keepalive that doesn't wake the room
    for (const ws of ctx.getWebSockets()) { // back from hibernation: sockets survive, memory doesn't
      const a = ws.deserializeAttachment();
      if (a?.v && (!a.sid || a.expires <= Date.now()/1000)) ws.close(1008,'sign in again');
      else if (a) this.players.set(ws, this.record(a));
    }
    if (env.BANNED && this.players.size) {
      ctx.blockConcurrencyWhile(async () => {
        const ids = await blockedIds(env);
        for (const [ws, player] of this.players) {
          if (player.v && ids?.has(player.u)) this.closeAccountSocket(ws,'account restricted');
        }
      });
    }
  }

  record(a) {
    const s = a.p;
    return { id: a.id, name: a.name, look: a.look, v: !!a.v, sid:a.sid || '', expires: Number(a.expires) || 0, u: typeof a.u === 'string' ? a.u : '', ip: a.ip, room: a.r ?? '', game: null, asks: new Map(), askAt: 0, gAt: 0, gMinAt: 0, gMinN: 0, has: !!s, x: s?.[0] ?? 0, y: s?.[1] ?? 0, z: s?.[2] ?? 0, yaw: s?.[3] ?? 0, flags: s?.[4] ?? 0,
      dirty: false, rev: 1, saved: !!s, view: new Map(), // view: who this player has been told about -> the revision of their position last sent
      window: 0, count: 0, strikes: 0, sayAt: 0, sayN: 0, minAt: 0, minN: 0 };
  }
  attach(ws, p) { p.saved = true; try { ws.serializeAttachment({ id: p.id, name: p.name, look: p.look, v: p.v, sid:p.sid, expires: p.expires, u: p.u, ip: p.ip, r: p.room, p: p.has ? [p.x, p.y, p.z, p.yaw, p.flags] : null }); } catch {} }

  // A logout can arrive while the central admission RPC is in flight.
  async admit(sid,room,expires) {
    const pending={sid,ended:false};this.admissions.add(pending);
    try {return await campus(this.env).joinSessionRoom(sid,room,expires) && !pending.ended;}
    finally {this.admissions.delete(pending);}
  }
  closeAccountSocket(ws,reason) {
    this.drop(ws);
    try { ws.close(1008,reason); } catch { /* socket already closed */ }
  }

  endSession(sid) {
    for(const pending of this.admissions)if(pending.sid===sid)pending.ended=true;
    for(const [ws,p] of this.players)if(p.sid===sid){
      this.closeAccountSocket(ws,'signed out');
    }
  }

  async fetch(request) {
    const sid=request.headers.get('x-ss-sid'),expires=Number(request.headers.get('x-ss-exp'))||0;
    const room=request.headers.get('x-ss-room') || '';
    const verified=Boolean(sid && request.headers.get('x-ss-v')==='1' && await this.admit(sid,room,expires));
    const { 0: client, 1: server } = new WebSocketPair(), accept = () => new Response(null, { status: 101, webSocket: client });
    this.ctx.acceptWebSocket(server);
    if (this.players.size >= MAX_PLAYERS) { server.send(JSON.stringify({ t: 'full' })); server.close(4001, 'room full'); return accept(); }
    const ip = request.headers.get('x-ss-ip') ?? ''; let same = 0;
    for (const p of this.players.values()) if (p.ip === ip) same++;
    if (ip && same >= MAX_PER_IP) { server.send(JSON.stringify({ t: 'err', code: 'ip' })); server.close(4003, 'too many connections'); return accept(); }
    const used = new Set(); for (const p of this.players.values()) used.add(p.id);
    let id = 1; while (used.has(id)) id++;
    const q = new URL(request.url).searchParams, look = LOOK.test(q.get('look') ?? '') ? q.get('look') : DEFAULT_LOOK;
    const p = this.record({ id, name: `Student ${id}`, look, v: verified, sid: verified?sid:'', expires, u: verified?(request.headers.get('x-ss-u') || ''):'', ip, r: room, p: null });
    const roster = []; for (const o of this.players.values()) roster.push({ id: o.id, name: o.name, look: o.look, v: o.v });
    this.attach(server, p);
    this.players.set(server, p);
    server.send(JSON.stringify({ t: 'welcome', id, v: p.v, can: !CHAT_OFF && p.v, room, players: roster, chat: CHAT_OFF ? [] : this.glog.filter(l => !foul(l.text) && !foul(l.name)) }));
    this.broadcast(JSON.stringify({ t: 'join', id, name: p.name, look, v: p.v }), server);
    if (!this.filtered) for (const o of this.players.values()) if (o.has) o.dirty = true; // the newcomer needs everyone's position
    this.schedule();
    return accept();
  }

  async webSocketMessage(ws, msg) {
    const p = this.players.get(ws); if (!p) return;
    const now = Date.now();
    if (p.v && (p.expires <= now / 1000 || (this.env.BANNED && await banned(this.env,p.u)))) {
      this.closeAccountSocket(ws,'session expired');
      return;
    }
    if(this.players.get(ws)!==p)return;
    // flood guard: over budget is dropped, and a client that keeps it up is disconnected
    if (now - p.window >= 1000) { p.window = now; p.count = 0; }
    if (++p.count > MAX_MSGS_PER_SEC) { if (++p.strikes > STRIKES_TO_KICK) ws.close(1008, 'too many messages'); return; }
    if (typeof msg === 'string') {
      if (msg.length > MAX_TEXT_FRAME) return;
      let m; try { m = JSON.parse(msg); } catch { return; }
      if (m?.t === 'name') {
        p.name = `Student ${p.id}`; this.attach(ws, p);
        this.broadcast(JSON.stringify({ t: 'name', id: p.id, name: p.name }));
      } else if (m?.t === 'look') {
        if (typeof m.look !== 'string' || !LOOK.test(m.look) || m.look === p.look) return;
        p.look = m.look; this.attach(ws, p);
        this.broadcast(JSON.stringify({ t: 'look', id: p.id, look: p.look }));
      } else if (m?.t === 'say' && !CHAT_OFF) this.say(ws, p, m.text, now);
      else if (m?.t === 'g' && !CHAT_OFF) this.gsay(ws, p, m.text, now);
      else if (typeof m?.t === 'string' && m.t.startsWith('tag')) this.tagMsg(p, m, now);
      return; // other types: ignored
    }
    if (msg.byteLength !== STATE_BYTES) return;
    const d = new DataView(msg);
    if (d.getUint8(0) !== 1) return;
    const x = d.getFloat32(4, true), y = d.getFloat32(8, true), z = d.getFloat32(12, true);
    if (!(Math.abs(x) <= BOUND && Math.abs(z) <= BOUND && y > -200 && y < 2000)) return; // also rejects NaN
    p.x = x; p.y = y; p.z = z; p.yaw = d.getUint16(2, true); p.flags = d.getUint8(1) & 0x7f; p.has = true; p.dirty = true; p.rev = (p.rev + 1) | 0; p.saved = false;
    if (!this.timer && this.players.size < 2) this.attach(ws, p); // alone: no tick will save it
    this.schedule(); // the timer doesn't survive hibernation
  }

  say(ws, p, raw, now) { // relayed to people nearby, kept nowhere
    const tell = code => { try { ws.send(JSON.stringify({ t: 'err', code })); } catch {} };
    if (!p.v) return tell('signin');
    if (typeof raw !== 'string') return;
    if (now - p.sayAt >= 1000) { p.sayAt = now; p.sayN = 0; }
    if (now - p.minAt >= 60000) { p.minAt = now; p.minN = 0; }
    if (p.sayN >= 4 || p.minN >= 30) return tell('slow');
    p.sayN++; p.minN++;
    let text = clean(raw, 120);
    if (text && foul(text)) return tell('blocked');
    text = mask(text);
    const out = JSON.stringify({ t: 'say', id: p.id, text }), r2 = SAY_RANGE * SAY_RANGE;
    for (const [to, q] of this.players) {
      if (q === p || !p.has || !q.has || (q.x - p.x) ** 2 + (q.z - p.z) ** 2 > r2) continue;
      try { to.send(out); } catch {}
    }
  }

  poke(text) { this.broadcast(text); } // from the Worker: a note was added or removed

  // ---- campus chat: one conversation across every shard. Wellesley sign-ins only; 1 line / 1.5 s, 12 a minute.
  gsay(ws, p, raw, now) {
    const tell = code => { try { ws.send(JSON.stringify({ t: 'err', code, chat: 'g' })); } catch {} };
    if (!p.v) return tell('signin');
    if (typeof raw !== 'string') return;
    let text = clean(raw, G_MAX); if (!text) return;
    if (now - p.gMinAt >= 60000) { p.gMinAt = now; p.gMinN = 0; }
    if (now - p.gAt < 1500 || p.gMinN >= 12) return tell('slow');
    if (foul(text)) return tell('blocked');
    p.gAt = now; p.gMinN++; text = mask(text);
    const line = JSON.stringify({ t: 'g', id: p.id, room: p.room, name: p.name, text, at: Date.now(), ok: 2 });
    this.gpush(line);
    if (SHARDS.includes(p.room)) for (const s of SHARDS) if (s !== p.room) roomStub(this.env, s).gpush(line).catch(() => {});
  }
  gpush(line) { // from this room or another shard
    let m; try { m = JSON.parse(line); } catch { return; }
    if (CHAT_OFF || m.ok !== 2 || foul(m.text) || foul(m.name)) return; // from an old instance, or fails the list
    this.glog.push(m); if (this.glog.length > GLOG) this.glog.shift();
    this.broadcast(line);
  }

  // ---- tag. A challenge goes to someone within 40 m; yes starts a game of the two (or adds them to the asker's, up
  // to 8). 5 s countdown, 3 minutes. Whoever is "it" tags by coming within 2.2 m; the new "it" can't be tagged back
  // for 3 s. Least time spent "it" wins.
  tagMsg(p, m, now) {
    const byId = id => { for (const [ws, q] of this.players) if (q.id === id) return [ws, q]; return [null, null]; };
    const send = (q, o) => { for (const [ws, r] of this.players) if (r === q) { try { ws.send(JSON.stringify(o)); } catch {} return; } };
    if (m.t === 'tagask') {
      const [, q] = byId(m.to);
      if (!q || q === p || now - p.askAt < 2000 || !p.has || !q.has || q.game || (p.game && p.game.members.size >= TAG_MAX)) return;
      if ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 > TAG_ASK_RANGE ** 2) return;
      p.askAt = now;
      const fun = p.game ? p.game.fun : !!m.fun;
      q.asks.set(p.id, { at: now, from: p, fun });
      send(q, { t: 'tagask', from: p.id, name: p.name, fun, n: p.game ? p.game.members.size : 1 });
      send(p, { t: 'tagsent', to: q.id });
    } else if (m.t === 'tagyes' || m.t === 'tagno') {
      const ask = p.asks.get(m.from); p.asks.delete(m.from);
      if (!ask || now - ask.at > TAG_ASK_MS || ![...this.players.values()].includes(ask.from)) return;
      const a = ask.from;
      if (m.t === 'tagno') return send(a, { t: 'tagno', id: p.id });
      if (p.game) return;
      if (a.game) { if (a.game.members.size >= TAG_MAX) return; this.tagJoin(a.game, p, true); }
      else {
        const g = { id: ++this.gameN, fun: !!ask.fun, members: new Set(), it: null, since: 0, start: now + TAG_COUNT_MS, end: now + TAG_COUNT_MS + TAG_MS, immune: 0, itMs: new Map() };
        this.games.add(g); this.tagJoin(g, a, true); this.tagJoin(g, p, true);
        g.it = Math.random() < 0.5 ? a : p; g.since = g.start;
        this.schedule();
      }
      this.tagState(a.game);
    } else if (m.t === 'tagquit') this.tagLeave(p);
  }
  tagJoin(g, q, quiet) { q.game = g; q.asks.clear(); g.members.add(q); g.itMs.set(q, g.itMs.get(q) ?? 0); if (!quiet) this.tagState(g); }
  tagSend(g, o) { const s = JSON.stringify(o); for (const [ws, q] of this.players) if (g.members.has(q)) { try { ws.send(s); } catch {} } }
  tagState(g) {
    if (!g) return;
    const now = Date.now();
    this.tagSend(g, { t: 'tag', g: { id: g.id, fun: g.fun, it: g.it?.id ?? 0, start: g.start - now, left: g.end - now, immune: Math.max(0, g.immune - now), players: [...g.members].map(q => ({ id: q.id, name: q.name })) } });
  }
  tagLeave(p) {
    const g = p.game; if (!g) return;
    p.game = null; g.members.delete(p);
    try { for (const [ws, q] of this.players) if (q === p) ws.send(JSON.stringify({ t: 'tagend', left: true, it: 0, results: [] })); } catch {}
    if (g.members.size < 2) return this.tagEnd(g);
    if (g.it === p) { const all = [...g.members]; g.it = all[Math.floor(Math.random() * all.length)]; g.since = Math.max(Date.now(), g.start); g.immune = Date.now() + TAG_IMMUNE; }
    this.tagState(g);
  }
  tagEnd(g) {
    const now = Date.now();
    if (g.it && now > g.since) g.itMs.set(g.it, (g.itMs.get(g.it) ?? 0) + Math.min(now, g.end) - g.since);
    const results = [...g.members].map(q => ({ id: q.id, name: q.name, ms: Math.round(g.itMs.get(q) ?? 0) })).sort((a, b) => a.ms - b.ms);
    this.tagSend(g, { t: 'tagend', it: g.it?.id ?? 0, results });
    for (const q of g.members) q.game = null;
    this.games.delete(g);
  }
  tagTick(now) {
    for (const g of [...this.games]) {
      if (now >= g.end) { this.tagEnd(g); continue; }
      const it = g.it; if (now < g.start || now < g.immune || !it?.has) continue;
      for (const q of g.members) {
        if (q === it || !q.has || Math.abs(q.y - it.y) > TAG_DY || (q.x - it.x) ** 2 + (q.z - it.z) ** 2 > TAG_R * TAG_R) continue;
        g.itMs.set(it, (g.itMs.get(it) ?? 0) + now - g.since);
        g.it = q; g.since = now; g.immune = now + TAG_IMMUNE;
        this.tagSend(g, { t: 'tagged', by: it.id, it: q.id });
        this.tagState(g);
        break;
      }
    }
  }

  async webSocketClose(ws, code, reason) { this.drop(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code, reason); } catch {} }
  async webSocketError(ws) { this.drop(ws); }

  drop(ws) {
    const p = this.players.get(ws); if (!p) return;
    this.tagLeave(p);
    this.players.delete(ws);
    for (const o of this.players.values()) o.view.delete(p.id); // ids are reused
    this.broadcast(JSON.stringify({ t: 'leave', id: p.id }));
    this.schedule();
  }

  broadcast(data, except = null) {
    for (const ws of this.players.keys()) if (ws !== except) { try { ws.send(data); } catch {} }
  }

  schedule() { // the tick keeps the room awake, so it only runs while there is somebody to tell and something to say
    if (this.players.size >= 2 && !this.timer) { this.idle = 0; this.timer = setInterval(() => this.tick(), TICK_MS); }
    else if (this.players.size < 2 && this.timer) this.rest();
  }
  rest() { // stop ticking so the room can hibernate; positions go into the attachments first
    clearInterval(this.timer); this.timer = null;
    for (const [ws, p] of this.players) if (p.has && !p.saved) this.attach(ws, p);
  }

  entry(d, o, p, gone) {
    d.setUint16(o, p.id, true); d.setUint16(o + 2, p.yaw, true); d.setUint8(o + 4, gone ? p.flags | 0x80 : p.flags);
    d.setFloat32(o + 5, p.x, true); d.setFloat32(o + 9, p.y, true); d.setFloat32(o + 13, p.z, true);
  }

  tick() {
    const filtered = this.players.size > FILTER_ABOVE;
    if (filtered !== this.filtered) { // crowd grew or shrank past the line: everyone gets a full picture once
      this.filtered = filtered;
      for (const p of this.players.values()) { p.view.clear(); if (!filtered && p.has) p.dirty = true; }
    }
    if (this.games.size) this.tagTick(Date.now());
    let moved = 0; for (const p of this.players.values()) if (p.dirty && p.has) moved++;
    if (!moved && !(filtered && this.owed)) { if (++this.idle >= IDLE_TICKS && !this.games.size) this.rest(); return; }
    this.idle = 0;
    const d = this.scratch; d.setUint8(0, 2); d.setUint8(1, 0);
    if (!filtered) { // a small room: one buffer for all
      let n = 0;
      for (const p of this.players.values()) if (p.dirty && p.has) this.entry(d, 4 + n++ * ENTRY_BYTES, p, false);
      d.setUint16(2, n, true);
      this.broadcast(d.buffer.slice(0, 4 + n * ENTRY_BYTES));
    } else { // a crowd: each player hears only about those within range, plus one "gone" when somebody leaves it.
      // Within range, how often depends on how close: every tick inside NEAR_M, every 2nd out to MID_M, every 4th beyond
      // (staggered by id, so the load is even). A player always ends up with everyone's latest position: `owed` keeps the
      // tick going until nothing is waiting.
      const all = [...this.players], inR = VIEW_IN * VIEW_IN, outR = VIEW_OUT * VIEW_OUT, T = this.tickN = (this.tickN + 1) | 0;
      let owed = 0;
      for (const [ws, r] of all) {
        if (!r.has) continue; // hasn't entered the world yet (title screen)
        let n = 0;
        for (const [, q] of all) {
          if (q === r || !q.has) continue;
          const d2 = (q.x - r.x) ** 2 + (q.z - r.z) ** 2, last = r.view.get(q.id);
          if (d2 <= (last !== undefined ? outR : inR)) {
            if (last === q.rev) continue;
            if (last !== undefined && d2 > NEAR2 && ((T + q.id) & (d2 > MID2 ? 3 : 1))) { owed++; continue; }
            this.entry(d, 4 + n++ * ENTRY_BYTES, q, false); r.view.set(q.id, q.rev);
          } else if (last !== undefined) { r.view.delete(q.id); this.entry(d, 4 + n++ * ENTRY_BYTES, q, true); }
        }
        if (!n) continue;
        d.setUint16(2, n, true);
        try { ws.send(d.buffer.slice(0, 4 + n * ENTRY_BYTES)); } catch {}
      }
      this.owed = owed;
    }
    for (const p of this.players.values()) p.dirty = false;
  }

}

// Sign-in codes and notes. One object for the whole site; it wakes for a sign-in or a note write and for one notes read
// per cache period per location, and has no alarm.
export class Campus extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS revoked_sessions (sid TEXT PRIMARY KEY, expires INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS session_rooms (sid TEXT NOT NULL, room TEXT NOT NULL, expires INTEGER NOT NULL, PRIMARY KEY(sid,room))');
    this.sql.exec('CREATE INDEX IF NOT EXISTS session_rooms_expiry ON session_rooms(expires)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS revoked_sessions_expiry ON revoked_sessions(expires)');
    this.lastPost = new Map(); // author id -> time of their last note
    this.sql.exec(`CREATE TABLE IF NOT EXISTS otp (eh TEXT PRIMARY KEY, ch TEXT NOT NULL, expires INTEGER NOT NULL, tries INTEGER NOT NULL, sends INTEGER NOT NULL, win INTEGER NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, x REAL NOT NULL, y REAL NOT NULL, z REAL NOT NULL, text TEXT NOT NULL, name TEXT NOT NULL, place TEXT NOT NULL, created INTEGER NOT NULL, u TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS reports (id TEXT NOT NULL, u TEXT NOT NULL, PRIMARY KEY (id, u))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS hop (mode TEXT NOT NULL, k TEXT NOT NULL, name TEXT NOT NULL, ms INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (mode, k))`);
  }
  row(query, ...args) { return this.sql.exec(query, ...args).toArray()[0]; }

  isRevoked(sid) {return !!this.row('SELECT 1 FROM revoked_sessions WHERE sid=?',sid);}
  pruneSessions(now) {
    this.sql.exec('DELETE FROM session_rooms WHERE expires<=?',now);
    this.sql.exec('DELETE FROM revoked_sessions WHERE expires<=?',now);
  }
  joinSessionRoom(sid,room,expires) {
    const now=Math.floor(Date.now()/1000);this.pruneSessions(now);
    if(expires<=now || this.isRevoked(sid))return false;
    this.sql.exec('INSERT OR IGNORE INTO session_rooms(sid,room,expires) VALUES (?,?,?)',sid,room,expires);
    return true;
  }
  revokeSession(sid,expires) {
    this.pruneSessions(Math.floor(Date.now()/1000));
    this.sql.exec('INSERT OR IGNORE INTO revoked_sessions(sid,expires) VALUES (?,?)',sid,expires);
    // Keep the room list until expiry so an interrupted fan-out is safe to retry.
    return this.sql.exec('SELECT room FROM session_rooms WHERE sid=?',sid).toArray().map(row=>row.room);
  }

  // eh = HMAC(email), ch = HMAC(code): neither the address nor the code is ever here
  otpStart(eh, ch) {
    const now = Date.now();
    this.sql.exec('DELETE FROM otp WHERE expires < ?', now);
    const r = this.row('SELECT sends, win FROM otp WHERE eh = ?', eh);
    let sends = 1, win = now;
    if (r && now - r.win < OTP_MS) { if (r.sends >= OTP_SENDS) return false; sends = r.sends + 1; win = r.win; }
    this.sql.exec('INSERT OR REPLACE INTO otp (eh, ch, expires, tries, sends, win) VALUES (?, ?, ?, 0, ?, ?)', eh, ch, now + OTP_MS, sends, win);
    return true;
  }
  otpVerify(eh, ch) {
    const r = this.row('SELECT ch, expires, tries FROM otp WHERE eh = ?', eh);
    if (!r || !r.ch || r.expires < Date.now() || ch.length !== r.ch.length) return false;
    let diff = 0; for (let i = 0; i < ch.length; i++) diff |= ch.charCodeAt(i) ^ r.ch.charCodeAt(i); // constant-time
    if (diff === 0) { this.sql.exec(`UPDATE otp SET ch = '' WHERE eh = ?`, eh); return true; } // used once
    if (r.tries + 1 >= OTP_TRIES) this.sql.exec(`UPDATE otp SET ch = '' WHERE eh = ?`, eh); // burned
    else this.sql.exec('UPDATE otp SET tries = tries + 1 WHERE eh = ?', eh);
    return false;
  }

  hopTop(mode) { return this.sql.exec('SELECT name, ms FROM hop WHERE mode = ? ORDER BY ms, at LIMIT ?', mode, HOP_TOP).toArray().map(r => foul(r.name) ? { ...r, name: 'Student' } : r); }
  hopAdd(mode, k, name, ms) { // a device keeps its best time; the name follows its latest post
    const now = Date.now(), old = this.row('SELECT ms FROM hop WHERE mode = ? AND k = ?', mode, k);
    if (!old) this.sql.exec('INSERT INTO hop (mode, k, name, ms, at) VALUES (?, ?, ?, ?, ?)', mode, k, name, ms, now);
    else if (ms < old.ms) this.sql.exec('UPDATE hop SET name = ?, ms = ?, at = ? WHERE mode = ? AND k = ?', name, ms, now, mode, k);
    else this.sql.exec('UPDATE hop SET name = ? WHERE mode = ? AND k = ?', name, mode, k);
    this.sql.exec('DELETE FROM hop WHERE mode = ? AND k IN (SELECT k FROM hop WHERE mode = ? ORDER BY ms, at LIMIT -1 OFFSET ?)', mode, mode, HOP_KEEP);
    return this.hopTop(mode);
  }

  noteList() {
    return this.sql.exec('SELECT id, x, y, z, text, name, place, created AS at FROM notes WHERE hidden = 0 AND created > ? ORDER BY created DESC LIMIT ?', Date.now() - NOTE_TTL, NOTES_MAX).toArray();
  }
  noteAdd(n) {
    const now = Date.now();
    if (now - (this.lastPost.get(n.u) ?? 0) < NOTE_GAP) return { error: 'rate' };
    this.sql.exec('DELETE FROM notes WHERE created < ?', now - NOTE_TTL);
    const mine = this.row('SELECT COUNT(*) AS c, MAX(created) AS last FROM notes WHERE u = ?', n.u);
    if (mine.last && now - mine.last < NOTE_GAP) return { error: 'rate' };
    if (mine.c >= NOTES_PER_USER) return { error: 'quota' };
    if (this.row('SELECT 1 AS hit FROM notes WHERE hidden = 0 AND (x - ?) * (x - ?) + (z - ?) * (z - ?) < ? AND abs(y - ?) < 4 LIMIT 1', n.x, n.x, n.z, n.z, NOTE_SPACING * NOTE_SPACING, n.y)) return { error: 'near' };
    const id = hex(crypto.getRandomValues(new Uint8Array(6)));
    this.sql.exec('INSERT INTO notes (id, x, y, z, text, name, place, created, u) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', id, n.x, n.y, n.z, n.text, n.name, n.place, now, n.u);
    this.sql.exec('DELETE FROM notes WHERE id IN (SELECT id FROM notes ORDER BY created DESC LIMIT -1 OFFSET ?)', NOTES_MAX); // the oldest make room
    this.sql.exec('DELETE FROM reports WHERE id NOT IN (SELECT id FROM notes)');
    if (this.lastPost.size > 2000) this.lastPost.clear();
    this.lastPost.set(n.u, now);
    return { note: { id, x: n.x, y: n.y, z: n.z, text: n.text, name: n.name, place: n.place, at: now } };
  }
  noteDelete(id, u) {
    if (!this.sql.exec('DELETE FROM notes WHERE id = ? AND u = ?', id, u).rowsWritten) return false;
    this.sql.exec('DELETE FROM reports WHERE id = ?', id);
    return true;
  }
  noteReport(id, u) {
    const n = this.row('SELECT u, hidden FROM notes WHERE id = ?', id);
    if (!n) return null;
    if (n.u === u || n.hidden) return { hidden: false }; // your own: nothing happens
    this.sql.exec('INSERT OR IGNORE INTO reports (id, u) VALUES (?, ?)', id, u);
    if (this.row('SELECT COUNT(*) AS c FROM reports WHERE id = ?', id).c < REPORTS_TO_HIDE) return { hidden: false };
    this.sql.exec('UPDATE notes SET hidden = 1 WHERE id = ?', id);
    return { hidden: true };
  }
}
