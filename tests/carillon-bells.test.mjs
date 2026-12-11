// Other visitors' carillon playing (protocol 3): what a phrase of bells may hold, how the room
// passes it on, how a page gathers what is played into phrases, how a listener's tower rings it,
// and that pages and rooms from before the bells (protocol 2, frozen in tests/fixtures/visitors-v2)
// neither send nor receive bells and are never cut off for them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {checkBells,checkTune,readMessage,encodeBells,encodeTune,bellCount,phraseMs,phraseStrikes,maxMessageBytes,versionAsked,protocolVersion} from '../dist/visitors-protocol.js';
import {createVisitorLink} from '../dist/visitors-link.js';
import {createVisitorLink as createOldLink} from './fixtures/visitors-v2/visitors-link.js';
import {makeRoom} from '../visitors-worker/src/room.js';
import {makeRoom as makeOldRoom} from './fixtures/visitors-v2/room.js';
import {BELL_COUNT,tunes,bellIndex,createCarillon,schedule} from '../dist/carillon.js';

const here=import.meta.dirname;

function makeTestRoom({old=false}={}){
  const kv=new Map(),sockets=[],time={now:1_800_000_000_000,timers:[]};
  const ctx={storage:{kv:{get:k=>kv.get(k),put:(k,v)=>kv.set(k,structuredClone(v))}},
    getWebSockets:()=>sockets.filter(ws=>ws.readyState===1),acceptWebSocket:ws=>sockets.push(ws)};
  const Room=(old?makeOldRoom:makeRoom)(class{},{now:()=>time.now,later:(f,ms)=>time.timers.push({at:time.now+ms,f})});
  return {room:new Room(ctx,{}),time,sockets};
}
// Pages joined to a room through stand-in sockets; messages to pages wait for flush().
function wire(kit,{maxVersion=protocolVersion}={}){
  const queue=[];
  const open=url=>{
    const version=Math.min(maxVersion,versionAsked(new URL(url).searchParams.get('v')));
    const page={readyState:1,sent:[],onmessage:null,onclose:null,
      send(text){this.sent.push(text);kit.room.webSocketMessage(server,text);},
      close(code=1000){if(this.readyState!==1)return;this.readyState=3;server.readyState=3;kit.room.webSocketClose(server,code);}};
    const server={readyState:1,attachment:null,
      send(text){queue.push(()=>page.onmessage?.({data:text}));},
      serializeAttachment(a){this.attachment=structuredClone(a);},deserializeAttachment(){return structuredClone(this.attachment);},
      close(code){this.readyState=3;queue.push(()=>{if(page.readyState===1){page.readyState=3;page.onclose?.({code});}});}};
    kit.room.join(server,version);
    page.server=server;
    return page;
  };
  return {open,flush(){while(queue.length)queue.shift()();}};
}
function page(net,kit,{old=false}={}){
  const heard=[],sockets=[];
  const make=old?createOldLink:createVisitorLink;
  const link=make({address:'wss://room.test/room',open:url=>{const s=net.open(url);sockets.push(s);return s;},clock:()=>kit.time.now,
    later:(f,ms)=>{const t={at:kit.time.now+ms,f};kit.time.timers.push(t);return t;},cancel:t=>{const i=kit.time.timers.indexOf(t);if(i>=0)kit.time.timers.splice(i,1);}});
  link.subscribe((kind,...rest)=>heard.push([kind,...rest]));
  link.setEnabled(true);net.flush();
  return {link,heard,sockets,sent:()=>sockets.flatMap(s=>s.sent).map(t=>JSON.parse(t))};
}
function pass(kit,net,ms){
  kit.time.now+=ms;
  for(const t of kit.time.timers.filter(t=>t.at<=kit.time.now).sort((a,b)=>a.at-b.at)){kit.time.timers.splice(kit.time.timers.indexOf(t),1);t.f();}
  net.flush();
}

test('a phrase is whole bells in order inside 0.4 s, at most sixteen, and fits a message',()=>{
  assert.equal(bellCount,BELL_COUNT,'the protocol knows every bell of the carillon');
  assert.deepEqual(checkBells([[0,0],[31,120],[5,120],[7,400]]),[[0,0],[31,120],[5,120],[7,400]]);
  for(const bad of [[],[[32,0]],[[-1,0]],[[1.5,0]],[[0,401]],[[0,200],[1,100]],[[0,'1']],[[0]],'x',null,Array.from({length:phraseStrikes+1},()=>[0,0])])
    assert.equal(checkBells(bad),null,JSON.stringify(bad));
  const fullest=encodeBells(Array.from({length:phraseStrikes},()=>[BELL_COUNT-1,phraseMs]));
  assert.ok(fullest.length<=maxMessageBytes,'the fullest phrase is '+fullest.length+' bytes');
  assert.deepEqual(readMessage(fullest).t,'b');
  assert.deepEqual(readMessage(encodeTune('ode-to-joy')),{t:'tn',v:'ode-to-joy'});
  assert.deepEqual(readMessage(encodeTune('')),{t:'tn',v:''},'an empty tune stops the one playing');
  for(const bad of ['{"t":"tn","v":"<b>"}','{"t":"tn","v":"'+'a'.repeat(33)+'"}','{"t":"b","n":[[0,0]],"x":1}','{"t":"tn"}'])assert.equal(readMessage(bad),null,bad);
  for(const tune of tunes)assert.equal(checkTune(tune.id),tune.id,'every tune id travels: '+tune.id);
});

test('bells reach the other pages that know them, never the ringer, and never a page from before them',()=>{
  const kit=makeTestRoom(),net=wire(kit);
  const ringer=page(net,kit),listener=page(net,kit),old=page(net,kit,{old:true});
  assert.equal(ringer.link.version,3);assert.equal(old.sockets[0].server.attachment.v,2,'the room took the old page as protocol 2');
  ringer.link.ring(0);pass(kit,net,100);ringer.link.ring(12);pass(kit,net,phraseMs);
  const bells=listener.heard.filter(([k])=>k==='bells');
  assert.equal(bells.length,1,'one phrase');
  assert.deepEqual(bells[0][2],[[0,0],[12,100]],'the rhythm arrives intact');
  assert.equal(bells[0][1],[...kit.sockets].find(s=>s===ringer.sockets[0].server).attachment.id,'it says who rang');
  assert.equal(ringer.heard.filter(([k])=>k==='bells').length,0,'the ringer is not sent their own bells');
  ringer.link.playTune('ode-to-joy');pass(kit,net,10);
  assert.deepEqual(listener.heard.filter(([k])=>k==='tune').map(([,,v])=>v),['ode-to-joy']);
  assert.equal(old.heard.filter(([k])=>k==='bells'||k==='tune').length,0,'the old page hears nothing new');
  assert.ok(kit.sockets.every(s=>s.readyState===1),'nobody was cut off');
});

test('a page gathers what is played into phrases: at most one every 0.4 s however fast the batons go',()=>{
  const kit=makeTestRoom(),net=wire(kit);
  const ringer=page(net,kit);page(net,kit);
  // Ten bells a second for ten seconds, while walking.
  for(let i=0;i<100;i++){ringer.link.ring(i%BELL_COUNT);pass(kit,net,100);}
  const phrases=ringer.sent().filter(m=>m.t==='b');
  assert.ok(phrases.length<=26&&phrases.length>=24,'about 2.5 phrases a second: '+phrases.length);
  assert.equal(phrases.reduce((n,m)=>n+m.n.length,0),100,'every bell went');
  assert.ok(kit.sockets.every(s=>s.readyState===1),'a quick player is not mistaken for a flood');
  // Seventeen in one phrase: the sixteenth sends it at once and the next opens another.
  for(let i=0;i<17;i++)ringer.link.ring(i);
  pass(kit,net,phraseMs);
  assert.deepEqual(ringer.sent().filter(m=>m.t==='b').slice(-2).map(m=>m.n.length),[16,1]);
});

test('alone, or in a room from before the bells, a page sends no bells and is not cut off',()=>{
  const kit=makeTestRoom(),net=wire(kit);
  const alone=page(net,kit);
  alone.link.ring(3);alone.link.playTune('amazing-grace');pass(kit,net,1000);
  assert.equal(alone.sent().filter(m=>m.t==='b'||m.t==='tn').length,0,'nobody to hear');
  assert.equal(alone.link.heard,false);
  const oldKit=makeTestRoom({old:true}),oldNet=wire(oldKit,{maxVersion:2});
  const a=page(oldNet,oldKit),b=page(oldNet,oldKit);
  assert.equal(a.link.version,2,'the old room speaks protocol 2');
  a.link.ring(3);a.link.playTune('amazing-grace');pass(oldKit,oldNet,1000);
  assert.equal(a.sent().filter(m=>m.t==='b'||m.t==='tn').length,0);
  assert.ok(oldKit.sockets.every(s=>s.readyState===1),'neither page was cut off');
  b.link.dispose();a.link.dispose();
});

test('the room cuts off bells from a page that never said it knows them, and bells that break the rules',()=>{
  const kit=makeTestRoom();
  const socket=()=>({readyState:1,inbox:[],attachment:null,send(t){this.inbox.push(JSON.parse(t));},
    serializeAttachment(a){this.attachment=structuredClone(a);},deserializeAttachment(){return structuredClone(this.attachment);},close(code){this.closed=code;this.readyState=3;}});
  const v2=socket(),v3=socket(),other=socket();
  kit.room.join(v2,2);kit.room.join(v3,3);kit.room.join(other,3);
  kit.room.webSocketMessage(v2,encodeBells([[1,0]]));
  assert.equal(v2.closed,1008,'a protocol 2 page has no business sending bells');
  kit.room.webSocketMessage(v3,'{"t":"b","n":[[99,0]]}');
  assert.equal(v3.closed,1008,'no such bell');
  for(let i=0;i<20;i++)kit.room.webSocketMessage(other,encodeBells([[1,0]]));
  assert.equal(other.closed,1008,'a flood of bells is a flood');
});

test('a listener’s tower rings other visitors’ phrases and tunes on their own gain, and silences them at once',()=>{
  const made=[],gains=[];
  const param=()=>({value:1,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
  const context={currentTime:10,destination:{},resume(){},
    createGain(){const g={gain:param(),connect(next){return next;},disconnect(){this.off=true;}};gains.push(g);return g;},
    createOscillator(){const o={frequency:{value:0},connect(next){return next;},start(t){this.at=t;},stop(){}};made.push(o);return o;}};
  const carillon=createCarillon({tower:{x:0,z:0},makeContext:()=>context});
  assert.ok(carillon.echo([[0,0],[5,250]]));
  const starts=[...new Set(made.map(o=>o.at))].sort();
  assert.ok(Math.abs(starts[1]-starts[0]-.25)<1e-9,'the second bell 0.25 s after the first, as played');
  assert.equal(carillon.playing,false,'another visitor’s bells are not this visitor’s tune');
  const ode=tunes.find(t=>t.id==='ode-to-joy');
  const before=made.length;carillon.echoTune(ode);
  assert.equal((made.length-before)/8,schedule(ode).length,'every note of the tune');
  assert.equal(carillon.othersPlaying,true);
  carillon.silenceOthers();
  assert.equal(carillon.othersPlaying,false);
  assert.ok(gains.some(g=>g.off),'what was ringing is cut off');
  assert.ok(carillon.echo([[1,0]]),'and the next phrase rings again');
});

test('the first year’s Twinkle is a real tune of real bells, with its apology',()=>{
  const twinkle=tunes.find(t=>t.id==='twinkle-first-year');
  assert.ok(twinkle,'in the list');
  assert.equal(twinkle.popup,'Sorry, a first year is taking their turn on the bells.');
  assert.ok(twinkle.notes.every(n=>bellIndex(n.note)>=0),'every note is a bell');
  assert.ok(twinkle.notes.some(n=>/s\d$/.test(n.note)),'with a wrong bell or two');
});

test('the Menu switch is on unless turned off, shown only with Other visitors, and remembered',async()=>{
  const html=await readFile(here+'/../dist/index.html','utf8'),app=await readFile(here+'/../dist/app.js','utf8');
  assert.match(html,/<button id="othersBellsMenu" type="button" aria-pressed="true" hidden>Others at the carillon <span id="othersBellsStatus" aria-hidden="true">On<\/span><\/button>/);
  assert.match(app,/othersBellsOn=localStorage\.getItem\(othersBellsKey\)!=='off'/,'on by default');
  assert.match(app,/\$\('othersBellsMenu'\)\.hidden=!shown;/);
  assert.match(app,/if\(!othersBellsOn\)\{carillon\?\.silenceOthers\(\)/,'turning it off silences what is ringing');
  assert.match(app,/if\(name!=='play'\)\{carillon\?\.stop\(\);carillon\?\.silenceOthers\(\);\}/,'indoors and on the title, nothing from others');
});
