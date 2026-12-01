// Exercise Durable Object restoration and provider identity with deterministic platform doubles.
import assert from 'node:assert/strict';
import {register} from 'node:module';

const asModule=source=>'data:text/javascript,'+encodeURIComponent(source);
const baseClass=asModule('export class DurableObject { constructor(ctx,env){this.ctx=ctx;this.env=env;} }');
register(asModule(`export async function resolve(id,context,next){
  if(id==='cloudflare:workers')return {url:${JSON.stringify(baseClass)},shortCircuit:true};
  return next(id,context);
}`));
globalThis.WebSocketRequestResponsePair=class {};
const {default:worker,Room}=await import('../../worker/index.js');

class StoredSocket {
  constructor(){this.attachment=null;this.closed=false;this.frames=[];}
  deserializeAttachment(){return this.attachment;}
  serializeAttachment(value){this.attachment=structuredClone(value);}
  send(data){this.frames.push(data);}
  close(code){this.closed=code;}
}
const sockets=[];
const ctx={getWebSockets:()=>sockets.filter(s=>!s.closed),setWebSocketAutoResponse(){},blockConcurrencyWhile(callback){this.ready=callback();}};
const campus={isRevoked:()=>false};
const bindings={DEV_AUTH:'1',GOOGLE_CLIENT_ID:'local-test-client',GOOGLE_CLIENT_SECRET:'local-test-secret',
  CAMPUS:{get:()=>campus,idFromName:name=>name}};
const originalFetch=globalThis.fetch;
const url='http://127.0.0.1:8787';
const login=await worker.fetch(new Request(url+'/api/auth/google'),bindings,{});
const consent=new URL(login.headers.get('location'));
assert.equal(consent.searchParams.get('code_challenge_method'),'S256');
const transaction=login.headers.get('set-cookie').split(';')[0];
globalThis.fetch=async(target,init)=>{
  if(target==='https://oauth2.googleapis.com/token'){
    assert.equal(init.body.get('client_id'),'local-test-client');return Response.json({access_token:'local-provider-response'});
  }
  assert.equal(target,'https://openidconnect.googleapis.com/v1/userinfo');
  return Response.json({email:'office.events+reading@wellesley.edu',email_verified:true,hd:'wellesley.edu'});
};
let cookie;
try{
  const callback=new URL('/api/auth/google/callback',url);
  callback.searchParams.set('code','local-consented-code');callback.searchParams.set('state',consent.searchParams.get('state'));
  const response=await worker.fetch(new Request(callback,{headers:{cookie:transaction}}),bindings,{});
  assert.equal(response.headers.get('location'),'/?signin=google');
  cookie=response.headers.getSetCookie().find(c=>c.startsWith('ss=')).split(';')[0];
} finally {globalThis.fetch=originalFetch;}
const who=await worker.fetch(new Request(url+'/api/me',{headers:{cookie}}),bindings,{});
assert.equal((await who.json()).user.email,'office.events@wellesley.edu','Campus usernames retain periods');
const issued=JSON.parse(Buffer.from(cookie.slice(3).split('.')[0],'base64url'));
const initial=new Room(ctx,bindings);
function saved(id,sid){
  const ws=new StoredSocket();
  const player=initial.record({id,name:'Student '+id,v:true,sid,expires:issued.x,u:issued.u,r:'campus'});
  initial.attach(ws,player);sockets.push(ws);return ws;
}
const first=saved(1,issued.sid),peer=saved(2,'e'.repeat(32)),legacy=saved(3,'');
const restored=new Room(ctx,bindings);
assert.equal(legacy.closed,1008,'An attachment from the old session format asks for sign-in');
restored.endSession(issued.sid);
assert.equal(first.closed,1008);assert.equal(peer.closed,false);
assert.ok(restored.players.has(peer));
const moderated=new Room(ctx,{...bindings,BANNED:'office.events+other@wellesley.edu'});
await ctx.ready;
assert.equal(moderated.players.has(peer),false,'Moderation applies before the room resumes dispatch');
assert.equal(peer.closed,1008,'An email ban applies to restored keyed author IDs');
let finish;
campus.joinSessionRoom=()=>new Promise(resolve=>{finish=resolve;});
const admission=restored.admit(issued.sid,'campus',issued.x);
restored.endSession(issued.sid);finish(true);
assert.equal(await admission,false,'Logout invalidates a still-pending admission');
console.log('Passed Google identity normalization, attachment restoration, account ban, and concurrent logout.');
