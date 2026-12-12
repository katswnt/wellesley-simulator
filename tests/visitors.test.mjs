import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../dist/vendor/three.module.min.js';
import {encodeState,readState,outfitFrom,paceFor,spend,mapBounds,dailyBudget,modes,maxMessageBytes} from '../dist/visitors-protocol.js';
import {sampleTrack,renderDelay,silent} from '../dist/visitors-motion.js';
import {seatedPoint} from '../dist/bench-action.js';
import {createVisitors,seatLookup} from '../dist/visitors.js';
import {defaultOutfit} from '../dist/explorer-outfit.js';
import {makeRoom,roomCap} from '../visitors-worker/src/room.js';
import {allowedOrigin} from '../visitors-worker/src/origins.js';

const here=import.meta.dirname;
const outfit={...defaultOutfit,coat:'#7a2e2a',hairStyle:'bun',season:'warm',build:'masculine',pack:false};
const walker={x:12.345,y:30.5,z:-40.25,heading:1.2345,speed:3.8,mode:modes.walk,outfit};

test('a state is fourteen numbers, and nothing about the visitor but their outfit',()=>{
  const text=encodeState(walker),state=JSON.parse(text);
  assert.equal(state.length,14);assert.ok(state.every(Number.isFinite));
  assert.ok(text.length<=maxMessageBytes,'well under the size limit: '+text.length);
  assert.deepEqual(state.slice(0,6),[12.35,30.5,-40.25,1.235,3.8,0]);
  assert.deepEqual(readState(text),state);
  assert.deepEqual(outfitFrom(state),outfit,'colours and shape come back as they were chosen');
});

test('the room cuts off anything but fourteen small numbers',()=>{
  const good=JSON.parse(encodeState(walker));
  const variants=[
    '',' ','null','{}','[]','"text"','[1,2,3]',JSON.stringify([...good,1]),
    JSON.stringify(good.map((n,i)=>i===0?'12':n)),JSON.stringify(good.map((n,i)=>i===5?4:n)),
    JSON.stringify(good.map((n,i)=>i===5?1.5:n)),JSON.stringify(good.map((n,i)=>i===6?0x1000000:n)),
    JSON.stringify(good.map((n,i)=>i===7?-1:n)),JSON.stringify(good.map((n,i)=>i===13?32:n)),
    JSON.stringify(good.map((n,i)=>i===1?null:n)),'['+good.join(',')+','.repeat(300)+']',
    JSON.stringify(good.map((n,i)=>i===0?{x:1}:n))
  ];
  for(const text of variants)assert.equal(readState(text),null,text.slice(0,60));
  assert.equal(readState(new ArrayBuffer(8)),null,'binary frames are refused');
  assert.equal(readState('1'.repeat(maxMessageBytes+1)),null);
});

test('positions are clamped to the map, headings wrapped and speeds capped',()=>{
  const state=JSON.parse(encodeState(walker));
  state[0]=-99999;state[2]=99999;state[1]=1e6;state[3]=7;state[4]=900;
  const clean=readState(JSON.stringify(state));
  assert.equal(clean[0],mapBounds[0]);assert.equal(clean[2],mapBounds[3]);assert.equal(clean[1],250);
  assert.ok(Math.abs(clean[3]-(7-2*Math.PI))<.001);assert.equal(clean[4],15);
});

test('the pace slows as the day runs down, then stops',()=>{
  assert.equal(paceFor(0),500);
  assert.equal(paceFor(dailyBudget*.75-1),500);
  assert.equal(paceFor(dailyBudget*.75),1000,'one a second with a quarter left');
  assert.equal(paceFor(dailyBudget*.95),2000,'one every two seconds near the end');
  assert.equal(paceFor(dailyBudget-1),2000);
  assert.equal(paceFor(dailyBudget),0,'stop at the budget');
  assert.equal(paceFor(dailyBudget+500),0);
  assert.equal(paceFor(30,40),1000,'a smaller budget scales the same way');
});

test('the rate limit allows a burst, then three a second',()=>{
  const bucket={};let allowed=0;
  for(let i=0;i<20;i++)if(spend(bucket,1000))allowed++;
  assert.equal(allowed,6,'a burst of six');
  assert.equal(spend(bucket,1100),false);
  assert.equal(spend(bucket,1400),true,'a token back after a third of a second');
  // Two a second, steady, for a minute, is never refused.
  const steady={};
  for(let t=0;t<60000;t+=500)assert.ok(spend(steady,t));
});

test('the others are drawn between updates, carried on briefly, then held',()=>{
  const s=(x,z,h,v,m=0)=>[x,0,z,h,v,m,0,0,0,0,0,0,0,0];
  const track=[{t:10,s:s(0,0,0,2)},{t:10.5,s:s(0,1,0,2)}];
  assert.deepEqual([sampleTrack(track,9).z,sampleTrack(track,10.25).z],[0,.5]);
  assert.ok(Math.abs(sampleTrack(track,11).z-2)<1e-9,'heading north at 2 m/s for half a second past the last update');
  assert.ok(Math.abs(sampleTrack(track,30).z-3)<1e-9,'no more than a second of guessing');
  const turning=[{t:0,s:s(0,0,3,0)},{t:1,s:s(0,0,-3,0)}];
  assert.ok(Math.abs(Math.abs(sampleTrack(turning,.5).h)-Math.PI)<.01,'turns the short way round');
  const stopped=[{t:0,s:s(5,5,1,0)}];
  assert.deepEqual([sampleTrack(stopped,40).x,sampleTrack(stopped,40).z],[5,5]);
  const indoors=[{t:0,s:s(5,5,1,3,modes.away)}];
  assert.equal(sampleTrack(indoors,2).x,5,'a visitor indoors is not carried along');
  assert.equal(sampleTrack([],1),null);
  assert.ok(renderDelay(500)>.5&&renderDelay(2000)>2);
  assert.equal(silent({v:3},renderDelay(500)+4.1,500),true,'a walker who goes quiet fades');
  assert.equal(silent({v:0},600,500),false,'one standing still stays');
});

// A stand-in for the platform: storage, the hibernatable socket list and sockets with attachments.
function fakeRoom(env={}){
  const kv=new Map(),sockets=[],writes={count:0};
  const ctx={storage:{kv:{get:k=>kv.get(k),put:(k,v)=>{writes.count++;kv.set(k,structuredClone(v));}}},
    getWebSockets:()=>sockets.filter(ws=>ws.readyState===1),acceptWebSocket:ws=>sockets.push(ws)};
  // A clock and timers the test moves by hand.
  const time={now:Date.now(),timers:[]};
  const Room=makeRoom(class{constructor(){}},{now:()=>time.now,later:(f,ms)=>time.timers.push({at:time.now+ms,f})});
  const make=()=>new Room(ctx,env);
  const pass=ms=>{
    time.now+=ms;
    for(const timer of time.timers.filter(t=>t.at<=time.now)){time.timers.splice(time.timers.indexOf(timer),1);timer.f();}
  };
  const socket=()=>({readyState:1,inbox:[],attachment:null,closed:null,
    send(text){this.inbox.push(JSON.parse(text));},serializeAttachment(a){this.attachment=structuredClone(a);},
    deserializeAttachment(){return structuredClone(this.attachment);},close(code){this.closed=code;this.readyState=3;}});
  return {room:make(),make,socket,kv,writes,pass,time};
}

test('the room relays to everyone else, counts heads and says who left',()=>{
  const {room,socket,pass}=fakeRoom();
  const a=socket(),b=socket();
  assert.ok(room.join(a));assert.ok(room.join(b));
  pass(1000);
  assert.deepEqual(a.inbox.map(m=>m.t),['hi','n']);assert.equal(a.inbox[1].n,2);
  assert.equal(b.inbox[0].n,2);assert.equal(b.inbox[0].ms,500);
  room.webSocketMessage(a,encodeState(walker));
  assert.equal(a.inbox.length,2,'nobody hears their own state');
  assert.equal(b.inbox.at(-1).t,'s');assert.equal(b.inbox.at(-1).id,a.attachment.id);
  const c=socket();room.join(c);
  assert.deepEqual(c.inbox[0].others.map(o=>o.id),[a.attachment.id],'a newcomer sees where the others last stood');
  pass(1000);
  room.webSocketClose(a,1000);a.readyState=3;
  pass(1000);
  assert.deepEqual(b.inbox.slice(-2),[{t:'x',id:a.attachment.id},{t:'n',n:2}]);
});

test('the room closes a socket that breaks the rules or floods',()=>{
  const {room,socket}=fakeRoom();
  const a=socket(),b=socket();room.join(a);room.join(b);
  room.webSocketMessage(a,'{"name":"hello"}');
  assert.equal(a.closed,1008);assert.equal(b.inbox.at(-1).t,'x');
  const c=socket();room.join(c);
  for(let i=0;i<10;i++)room.webSocketMessage(c,encodeState(walker));
  assert.equal(c.closed,1008,'more than a burst in an instant is a flood');
});

test('the room refuses the sixty-first visitor',()=>{
  const {room,socket}=fakeRoom();
  for(let i=0;i<roomCap;i++)assert.ok(room.join(socket()));
  assert.equal(room.join(socket()),false);
});

test('the room paces itself to the daily budget and stops at it',()=>{
  const {room,socket,make,kv,writes}=fakeRoom({DAILY_BUDGET:'40'});
  const a=socket(),b=socket();room.join(a);room.join(b);
  const paces=[];
  for(let i=0;i<40;i++){
    a.attachment.k=6;room.webSocketMessage(a,encodeState(walker));
    const p=b.inbox.filter(m=>m.t==='p').map(m=>m.ms);
    if(p.length>paces.length)paces.push(p.at(-1));
    if(a.closed)break;
  }
  assert.deepEqual(paces,[1000,2000,0],'connections and messages both count');
  room.webSocketMessage(a,encodeState(walker));
  assert.equal(a.closed,1008,'a visitor told to stop who keeps sending is cut off');
  assert.ok(writes.count<10,'the count is not written for every message: '+writes.count);
  // Woken from hibernation, the room remembers how much of the day is spent.
  assert.equal(make().pace,0);assert.equal(kv.get('budget').used>=38,true);
});

test('the count starts again each UTC day',()=>{
  const {kv,make}=fakeRoom();
  kv.set('budget',{day:Math.floor(Date.now()/86400000)-1,used:dailyBudget});
  const room=make();
  assert.equal(room.used,0);assert.equal(room.pace,500);
});

test('the Worker lets in only the simulator’s own pages',()=>{
  const deployed='https://campus-visitors.example.workers.dev/room',local='http://localhost:8787/room';
  assert.ok(allowedOrigin('https://wellesleysimulator.katswint.com',deployed));
  assert.ok(allowedOrigin('https://wellesley-simulator-git-preview-next-team.vercel.app',deployed));
  for(const origin of [null,'','https://example.com','https://wellesleysimulator.katswint.com.evil.com','http://wellesleysimulator.katswint.com',
    'https://other-project.vercel.app','http://localhost:4351'])assert.equal(allowedOrigin(origin,deployed),false,String(origin));
  assert.ok(allowedOrigin('http://localhost:4351',local),'a local page may use a local Worker');
});

// The page's side, run against a scripted socket and clock.
function fakePage({others=1}={}){
  const scene=new THREE.Scene(),sent=[];let now=0,socket=null;
  const open=()=>{socket={readyState:1,send:t=>sent.push(JSON.parse(t)),close(){this.readyState=3;}};return socket;};
  const visitors=createVisitors({address:'wss://room.test/room',scene,open,clock:()=>now,ground:(x,z,y)=>y-.6});
  visitors.setPresent(true);visitors.setEnabled(true);
  const say=m=>socket.onmessage({data:JSON.stringify(m)});
  say({t:'hi',id:'me',n:others+1,ms:500,others:[]});
  return {visitors,sent,scene,say,get socket(){return socket;},tick:ms=>{now+=ms;},get now(){return now;}};
}
const state=(x,speed,extra={})=>({x,y:0,z:0,facing:0,speed,riding:false,swimming:false,outfit,...extra});

test('a lone visitor sends nothing at all',()=>{
  const page=fakePage({others:0});
  for(let t=0;t<600;t++){page.tick(120);page.visitors.report(state(t*.4,3.8));}
  assert.equal(page.sent.length,0);
});

test('with company, a visitor sends twice a second while moving and once on stopping',()=>{
  const page=fakePage();
  page.visitors.report(state(0,0));
  assert.equal(page.sent.length,1,'one state so the other can see where we stand');
  for(let t=0;t<50;t++){page.tick(120);page.visitors.report(state(t*.45,3.8));}
  const moving=page.sent.length-1;
  assert.ok(moving>=11&&moving<=13,'about two a second for six seconds: '+moving);
  page.tick(120);page.visitors.report(state(23,0));
  for(let t=0;t<50;t++){page.tick(120);page.visitors.report(state(23,0));}
  assert.equal(page.sent.length,moving+2,'one final state, then silence while standing');
  assert.equal(page.sent.at(-1)[4],0);
  page.visitors.report(state(23,0,{riding:true}));
  assert.equal(page.sent.at(-1)[5],modes.ride,'mounting the bicycle is news even standing still');
  page.visitors.setPresent(false);
  assert.equal(page.sent.at(-1)[5],modes.away,'going indoors hides this visitor from the others');
});

test('the room’s pace and stop are obeyed, and turning it off closes the connection',()=>{
  const page=fakePage();
  page.say({t:'p',ms:2000});
  page.visitors.report(state(0,0));
  const before=page.sent.length;
  for(let t=0;t<50;t++){page.tick(120);page.visitors.report(state(t*.45,3.8));}
  assert.ok(page.sent.length-before<=4,'one every two seconds: '+(page.sent.length-before));
  page.say({t:'p',ms:0});
  assert.equal(page.socket.readyState,3,'stop means leave');
  for(let t=0;t<50;t++){page.tick(120);page.visitors.report(state(t*.45,3.8));}
  const off=fakePage();off.visitors.setEnabled(false);
  assert.equal(off.socket.readyState,3);
  page.visitors.dispose();off.visitors.dispose();
});

test('another visitor is drawn in their outfit, on the bicycle, and fades when they leave',()=>{
  const page=fakePage();
  page.visitors.report(state(0,0));
  const theirs=JSON.parse(encodeState({...walker,x:5,z:5,speed:0}));
  page.say({t:'s',id:'them',s:theirs});
  page.tick(1000);page.visitors.update(.016);
  const group=page.scene.getObjectByName('Other visitors');
  const figure=group.getObjectByName('Explorer');
  assert.ok(figure?.visible);assert.equal(figure.position.x,5);
  page.say({t:'s',id:'them',s:JSON.parse(encodeState({...walker,x:6,z:5,speed:4,mode:modes.ride}))});
  page.tick(1000);page.visitors.update(.016);
  assert.ok(group.getObjectByName('Explorer bicycle')?.visible,'the bicycle comes out');
  page.say({t:'x',id:'them'});
  for(let i=0;i<120;i++){page.tick(16);page.visitors.update(.016);}
  assert.equal(group.children.length,0,'gone once faded');
  assert.equal(page.visitors.stats.peers,0);
});

test('the room is joined only when configured, from a page it would let in, and named in the policy',async()=>{
  const [config,app,html,policy]=await Promise.all(['../dist/visitors-config.js','../dist/app.js','../dist/index.html','../vercel.json'].map(p=>readFile(here+'/'+p,'utf8')));
  const address=config.match(/visitorsAddress='([^']*)'/)[1];
  assert.match(app,/const visitorsRoom=visitorsAddress&&\(location\.protocol==='https:'\|\|!visitorsAddress\.startsWith\('wss:'\)\)/,'a secure room is joined only from a secure page');
  assert.match(app,/if\(!visitorsRoom\|\|fallback/);
  assert.match(app,/\$\('visitorsMenu'\)\.hidden=!visitorsRoom/);
  assert.match(html,/<button id="visitorsMenu" type="button" aria-pressed="true" aria-describedby="visitorsStatus" hidden>Other visitors/);
  // The room's address is the one connection this feature adds, in both copies of the policy.
  const header=JSON.parse(policy).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
  const meta=html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)[1];
  for(const csp of [header,meta]){
    const connect=csp.match(/connect-src ([^;]*)/)[1].split(' ');
    assert.deepEqual(connect,['\'self\'','https://api.weather.gov',...(address?[new URL(address).origin]:[])]);
  }
  if(address)assert.match(address,/^wss:\/\/[^/]+\/room$/);
});

test('two visitors walking for ten minutes send about 2,400 messages between them',()=>{
  let total=0;
  for(const page of [fakePage(),fakePage()]){
    page.visitors.report(state(0,0));
    // The game reports its state every 0.12 s or so.
    for(let t=0;t<10*60*1000/120;t++){page.tick(120);page.visitors.report(state(t*.45,3.8));}
    total+=page.sent.length;page.visitors.dispose();
  }
  // Plus one connection each, which the room counts too.
  assert.ok(total+2>=2390&&total+2<=2410,'room requests: '+(total+2));
});

test('when the room goes away the others fade, and the page waits before trying again',()=>{
  const page=fakePage();
  page.say({t:'s',id:'them',s:JSON.parse(encodeState({...walker,speed:0}))});
  page.tick(1000);page.visitors.update(.016);
  assert.equal(page.visitors.stats.peers,1);
  const first=page.socket;
  first.readyState=3;first.onclose({code:1006});
  for(let i=0;i<120;i++){page.tick(16);page.visitors.update(.016);}
  assert.equal(page.visitors.stats.peers,0);
  assert.equal(page.socket,first,'no new connection straight away');
  page.visitors.dispose();
});

test('sit and stand send once each at rest, with no room protocol change',()=>{
  const page=fakePage();
  const bench={x:-10.037,y:1.888,z:4.938,angle:4.65357,height:.52};
  const [x,z]=seatedPoint(bench),find=seatLookup([bench]);
  const sit=state(x,0,{y:bench.y,z,facing:bench.angle,seated:true});
  page.visitors.report(state(-9,0));
  page.visitors.report(sit);page.visitors.report(sit);
  page.visitors.report(state(-9,0));page.visitors.report(state(-9,0));
  assert.equal(page.sent.length,3);
  const s=sampleTrack([{t:0,s:readState(JSON.stringify(page.sent[1]))}],0);
  assert.equal(find(s),bench);
  for(const other of [{v:.1},{m:modes.ride},{h:s.h+.005},{x:s.x+.02},{y:s.y+.03}])
    assert.equal(find({...s,...other}),undefined);
  page.visitors.dispose();
});
