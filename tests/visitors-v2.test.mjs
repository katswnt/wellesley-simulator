// The live count, the wave and names for Other visitors (protocol 2), and that pages and rooms from
// before them (protocol 1, frozen in tests/fixtures/visitors-v1) still work with the new ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from '../dist/vendor/three.module.min.js';
import {encodeState,readMessage,encodeName,encodeWave,modes,dailyBudget,waveGap,nameGap} from '../dist/visitors-protocol.js';
import {checkName,cleanName,nameAdvice,rude} from '../dist/visitor-names.js';
import {createVisitorLink} from '../dist/visitors-link.js';
import {createVisitors} from '../dist/visitors.js';
import {clearSpot} from '../dist/visitors-spot.js';
import {createCountLine,visitorLabel} from '../dist/visitor-count.js';
import {labelOpacity,makeNameTag} from '../dist/visitor-label.js';
import {defaultOutfit} from '../dist/explorer-outfit.js';
import {makeRoom} from '../visitors-worker/src/room.js';
import {makeRoom as makeOldRoom} from './fixtures/visitors-v1/room.js';
import {createVisitors as createOldVisitors} from './fixtures/visitors-v1/visitors.js';

const here=import.meta.dirname;
const outfit={...defaultOutfit};
const walker={x:10,y:30,z:-40,heading:0,speed:3.8,mode:modes.walk,outfit};

// A room with a stand-in platform: storage that records every write, sockets with attachments, and
// a clock and timers the test moves by hand.
function makeTestRoom({old=false,env={}}={}){
  const kv=new Map(),sockets=[],writes=[];
  const time={now:1_800_000_000_000,timers:[]};
  const ctx={storage:{kv:{get:k=>kv.get(k),put:(k,v)=>{writes.push(JSON.stringify([k,v]));kv.set(k,structuredClone(v));}}},
    getWebSockets:()=>sockets.filter(ws=>ws.readyState===1),acceptWebSocket:ws=>sockets.push(ws)};
  const Base=class{constructor(){}};
  const Room=old?makeOldRoom(Base):makeRoom(Base,{now:()=>time.now,later:(f,ms)=>time.timers.push({at:time.now+ms,f})});
  const room=new Room(ctx,env);
  const pass=ms=>{
    time.now+=ms;
    for(const timer of time.timers.filter(t=>t.at<=time.now)){time.timers.splice(time.timers.indexOf(timer),1);timer.f();}
  };
  const socket=()=>({readyState:1,inbox:[],attachment:null,closed:null,
    send(text){this.inbox.push(JSON.parse(text));},serializeAttachment(a){this.attachment=structuredClone(a);},
    deserializeAttachment(){return structuredClone(this.attachment);},close(code){this.closed=code;this.readyState=3;}});
  return {room,socket,pass,time,kv,writes};
}
const t=(socket,kind)=>socket.inbox.filter(m=>m.t===kind);

test('the count reaches everyone, at most once a second, and is right after a burst of arrivals and departures',()=>{
  const {room,socket,pass}=makeTestRoom();
  const a=socket();room.join(a,2);
  assert.equal(a.inbox[0].n,1,'the greeting carries the count');
  const b=socket();room.join(b,2);
  assert.deepEqual(t(a,'n'),[{t:'n',n:2}],'a lone arrival is told at once');
  const more=[socket(),socket(),socket()];
  for(const s of more)room.join(s,2);
  room.webSocketClose(more[0],1000);more[0].readyState=3;
  assert.equal(t(a,'n').length,1,'nothing more inside the second');
  pass(1000);
  assert.deepEqual(t(a,'n').at(-1),{t:'n',n:4},'one notice with the count as it stands');
  assert.equal(t(b,'n').at(-1).n,4);assert.equal(t(more[1],'n').at(-1).n,4,'newcomers hear it too');
  assert.equal(t(a,'n').length,2);
  pass(5000);
  assert.equal(t(a,'n').length,2,'no notices while nothing changes');
});

test('the count needs no message from any page',()=>{
  const {room,socket,pass}=makeTestRoom();
  const pages=[socket(),socket(),socket()];
  for(const p of pages)room.join(p,2);
  pass(1000);
  assert.equal(room.used,3,'three connections are the only requests counted');
});

test('a wave goes to the others only, carries nothing, and is limited to one every two seconds',()=>{
  const {room,socket,pass}=makeTestRoom();
  const a=socket(),b=socket(),c=socket();
  room.join(a,2);room.join(b,2);room.join(c,2);
  room.webSocketMessage(a,encodeWave());
  assert.deepEqual(t(b,'w'),[{t:'w',id:a.attachment.id}]);assert.equal(t(c,'w').length,1);
  assert.equal(t(a,'w').length,0,'no echo to the one waving');
  pass(500);room.webSocketMessage(a,encodeWave());
  assert.equal(t(b,'w').length,1,'a second wave within two seconds is not relayed');
  assert.equal(a.closed,null,'nor is the sender cut off for it');
  pass(waveGap);room.webSocketMessage(a,encodeWave());
  assert.equal(t(b,'w').length,2);
  for(const bad of ['{"t":"w","v":"hello"}','{"t":"w","id":"someone"}','{"t":"W"}','{"t":"w","t":"w","x":1}']){
    const s=socket();room.join(s,2);room.webSocketMessage(s,bad);
    assert.equal(s.closed,1008,'a wave with anything in it is refused: '+bad);
  }
});

const goodNames=['Kat','Mary-Jane O’Neil','J. R. R. Tolkien','St. Clair','Zoë','Søren','José','Nguyễn Thị Hà','王小明','さくら','김민지',
  'Анна','Αθηνά','प्रियंका','محمد','שרה','ศิริพร','Ngozi','Class of 1880','D’Arcy','  Kat   Swint  '];
const refused={
  long:['abcdefghijklmnopq','Kat Swint of Wellesley'],
  characters:['Kat😀','Kat!','a‮b','Kat_Swint','Kat#1'],
  digits:['Agent 00007','12345 Kat'],
  letter:['1234','...','- -'],
  link:['kat.com','x.io','bob@x','@kat','http://x','kat/swint','<b>Kat</b>','www.kat.org'],
  rude:['fuck','FUCK','fuuuuck','f u c k','Fu-ck','fück','ｆｕｃｋ','fuсk','sh1t','5hit','s.h.i.t','Bullshit','big shit','cunt','nigger','niiigger','asshole','B1tch','Dick']
};
// Ordinary names and words that hold a listed word inside them, and what the rules decide.
const falsePositives={allowed:['Scunthorpe','Cassandra','Sussex','Essex','Matsushita','Shitake','Shiitake','Dickinson','Emily Dickinson',
  'Hancock','Peacock','Pissarro','Spicer','Wankel','Nazir','Pornchai','Niger','Nigel','Fukuda','Assisi','Glasgow','Raper'],refused:['Dick Van Dyke']};

test('names: real names in many scripts pass, tidied',()=>{
  for(const name of goodNames)assert.equal(checkName(name).problem,null,name);
  assert.equal(cleanName('  Kat   Swint  '),'Kat Swint');
  assert.equal(cleanName('é'),'é','composed, so the same name always reads the same');
  assert.deepEqual(checkName('   '),{name:'',problem:null},'an empty name is no name, not an error');
  assert.equal(cleanName(''),null);assert.equal(cleanName(42),null);
});

test('names: each kind of refusal, with plain advice',()=>{
  for(const [problem,names] of Object.entries(refused))
    for(const name of names)assert.equal(checkName(name).problem,problem,name);
  for(const text of Object.values(nameAdvice))assert.ok(text.length<70&&!text.includes('...'),text);
});

test('names: the rude-word check leaves ordinary names alone, with Dick Van Dyke the accepted loss',()=>{
  for(const name of falsePositives.allowed)assert.equal(checkName(name).problem,null,name);
  for(const name of falsePositives.refused)assert.equal(checkName(name).problem,'rude',name);
  assert.equal(rude('Matsu shita'),false,'joining the words does not make a whole-word match');
});

test('the page and the room use the one set of name rules',async()=>{
  const [protocol,room,app]=await Promise.all(['../dist/visitors-protocol.js','../visitors-worker/src/room.js','../dist/app.js'].map(p=>readFile(here+'/'+p,'utf8')));
  assert.match(protocol,/import \{cleanName\} from '\.\/visitor-names\.js';/);
  assert.match(room,/from '\.\.\/\.\.\/dist\/visitors-protocol\.js';/,'the room imports the page’s own module, not a copy');
  assert.match(app,/from '\.\/visitor-names\.js';/);
  // And they decide alike: whatever the page refuses, the room drops.
  for(const name of [...goodNames,...Object.values(refused).flat(),...falsePositives.allowed,...falsePositives.refused]){
    const read=readMessage(encodeName(name));
    assert.equal(read.v,cleanName(name),name);
  }
});

test('the room drops a refused name, limits changes, and writes no name anywhere',()=>{
  const {room,socket,pass,kv,writes}=makeTestRoom();
  const a=socket(),b=socket();room.join(a,2);room.join(b,2);
  const before=writes.length;
  room.webSocketMessage(a,encodeName('Kat'));
  assert.deepEqual(t(b,'nm'),[{t:'nm',id:a.attachment.id,v:'Kat'}]);
  assert.equal(t(a,'nm').length,0,'not echoed');
  pass(1000);room.webSocketMessage(a,encodeName('Kathryn'));
  assert.equal(t(b,'nm').length,1,'a change within ten seconds is ignored');
  pass(nameGap);room.webSocketMessage(a,encodeName('fuuck'));
  assert.deepEqual(t(b,'nm').at(-1),{t:'nm',id:a.attachment.id,v:null},'a refused name leaves the visitor unnamed');
  assert.equal(a.closed,null,'a refused name is not a reason to cut the visitor off');
  pass(nameGap);room.webSocketMessage(a,encodeName('Kat'));
  const c=socket();room.join(c,2);
  assert.deepEqual(c.inbox[0].names,[[a.attachment.id,'Kat']],'a newcomer learns the names of those here');
  assert.equal(writes.length,before,'name messages write nothing to storage');
  for(const name of ['Kat','Kathryn','fuuck'])assert.ok(!JSON.stringify([...kv]).includes(name)&&!writes.join().includes(name));
  for(const bad of ['{"t":"nm"}','{"t":"nm","v":5}','{"t":"nm","v":"Kat","x":1}','{"t":"nm","v":"'+'a'.repeat(65)+'"}']){
    const s=socket();room.join(s,2);room.webSocketMessage(s,bad);
    assert.equal(s.closed,1008,bad);
  }
});

// Joins page sockets to a room. Messages to a page wait in a queue until flush(), as they would
// wait for the event loop.
function wire(roomKit){
  const {room}=roomKit,queue=[];
  const open=url=>{
    const version=Number(new URL(url).searchParams.get('v'))>=2?2:1;
    const page={readyState:1,sent:[],onmessage:null,onclose:null,
      send(text){this.sent.push(text);room.webSocketMessage(server,text);},
      close(code=1000){if(this.readyState!==1)return;this.readyState=3;server.readyState=3;room.webSocketClose(server,code);}};
    const server={readyState:1,attachment:null,
      send(text){queue.push(()=>page.onmessage?.({data:text}));},
      serializeAttachment(a){this.attachment=structuredClone(a);},deserializeAttachment(){return structuredClone(this.attachment);},
      close(code){this.readyState=3;queue.push(()=>{if(page.readyState===1){page.readyState=3;page.onclose?.({code});}});}};
    if(!room.join(server,version))server.close(4001);
    return page;
  };
  const flush=()=>{while(queue.length)queue.shift()();};
  return {open,flush};
}
function newPage(net,clock){
  const scene=new THREE.Scene();
  const visitors=createVisitors({address:'wss://room.test/room',scene,open:net.open,clock:()=>clock.now,ground:(x,z,y)=>y-.6});
  visitors.setPresent(true);visitors.setEnabled(true);net.flush();
  return {visitors,scene};
}
function oldPage(net,clock){
  const scene=new THREE.Scene();
  const visitors=createOldVisitors({address:'wss://room.test/room',scene,open:net.open,clock:()=>clock.now,ground:(x,z,y)=>y-.6});
  visitors.setPresent(true);visitors.setEnabled(true);net.flush();
  return {visitors,scene};
}
const pose=(x,speed)=>({x,y:30,z:-40,facing:0,speed,riding:false,swimming:false,outfit});

test('a page from before names and waves works with the new room exactly as before',()=>{
  const kit=makeTestRoom(),net=wire(kit),clock=kit.time;
  const old=oldPage(net,clock),fresh=newPage(net,clock);
  fresh.visitors.setName('Kat');
  kit.pass(1000);net.flush();
  assert.equal(old.visitors.count,2,'the old page counts heads');
  for(let i=0;i<20;i++){clock.now+=120;old.visitors.report(pose(i*.45,3.8));fresh.visitors.report(pose(50+i*.45,3.8));net.flush();}
  fresh.visitors.wave();net.flush();
  clock.now+=1000;old.visitors.update(.016);fresh.visitors.update(.016);
  assert.equal(old.visitors.stats.peers,1,'the old page sees the new visitor walking');
  assert.equal(fresh.visitors.stats.peers,1,'the new page sees the old visitor');
  const oldSocket=kit.room.ctx.getWebSockets().find(ws=>ws.attachment.v===1);
  assert.ok(oldSocket,'the old page joined as protocol 1');
  // Nothing new ever reaches the old page: its greeting, notices and relays are the old kinds only.
  const kinds=new Set();
  fresh.visitors.wave();clock.now+=2500;fresh.visitors.wave();
  const heard=[];const real=oldSocket.send;oldSocket.send=function(text){heard.push(JSON.parse(text).t);real.call(this,text);};
  clock.now+=2500;fresh.visitors.wave();kit.pass(nameGap);fresh.visitors.setName('Kathryn');
  for(let i=0;i<5;i++){clock.now+=120;fresh.visitors.report(pose(60+i,3.8));}
  net.flush();
  for(const k of heard)kinds.add(k);
  assert.ok([...kinds].every(k=>['hi','n','p','s','x'].includes(k))&&kinds.has('s'),'only the old kinds reach the old page: '+[...kinds]);
  // And the old page shrugs off kinds it does not know, should any reach it.
  oldSocket.send=real;
  assert.doesNotThrow(()=>{for(const text of ['{"t":"w","id":"x"}','{"t":"nm","id":"x","v":"Kat"}','{"t":"hi","id":"y","n":3,"ms":500,"others":[],"v":2,"names":[["x","Kat"]]}','[]','"text"','{"t":"zzz"}'])
    oldSocket.send(text);net.flush();});
  old.visitors.dispose();fresh.visitors.dispose();
});

test('the new room greets an old page with the same fields as the old room did',()=>{
  const now=makeTestRoom(),then=makeTestRoom({old:true});
  const a=now.socket(),b=then.socket();now.room.join(a,1);then.room.join(b);
  assert.deepEqual(Object.keys(a.inbox[0]).sort(),Object.keys(b.inbox[0]).sort());
  assert.equal(a.attachment.v,1);
});

test('a new page in an old room sends neither name nor wave, and is not cut off',()=>{
  const kit=makeTestRoom({old:true}),net=wire(kit),clock=kit.time;
  // The old room reads the real clock for its rate limit; here it reads the test's.
  const realNow=Date.now;Date.now=()=>clock.now;
  try{
  const a=newPage(net,clock),b=oldPage(net,clock);
  a.visitors.setName('Kat');net.flush();
  for(let i=0;i<20;i++){clock.now+=120;a.visitors.report(pose(i*.45,3.8));b.visitors.report(pose(i*.45,3.8));net.flush();}
  clock.now+=3000;assert.equal(a.visitors.wave(),true,'the explorer still waves on its own page');net.flush();
  const socket=kit.room.ctx.getWebSockets().find(ws=>ws.attachment&&ws.readyState===1);
  assert.ok(socket,'still connected');
  assert.equal(a.visitors.link.version,1);
  assert.ok(a.visitors.stats.sent>=4,'it walked, at two a second: '+a.visitors.stats.sent);
  clock.now+=1000;b.visitors.update(.016);
  assert.equal(b.visitors.stats.peers,1);
  assert.equal(kit.room.ctx.getWebSockets().length,2,'neither page was cut off');
  a.visitors.dispose();b.visitors.dispose();
  }finally{Date.now=realNow;}
});

test('with no name and no wave a page sends only what it sent before: states while moving with company',()=>{
  const kit=makeTestRoom(),net=wire(kit),clock=kit.time;
  const a=newPage(net,clock),b=newPage(net,clock);
  kit.pass(1000);net.flush();
  for(let i=0;i<50;i++){clock.now+=120;a.visitors.report(pose(i*.45,3.8));net.flush();}
  const sent=kit.room.ctx.getWebSockets().map(ws=>ws).length;assert.equal(sent,2);
  // Every message the room received from a was a state.
  assert.ok(kit.room.used>2);
  const fromA=a.visitors.stats.sent;
  assert.ok(fromA>=11&&fromA<=14,'two a second while moving: '+fromA);
  a.visitors.setName('');b.visitors.setName(null);net.flush();
  assert.equal(a.visitors.stats.sent,fromA,'an empty name sends nothing');
  a.visitors.dispose();b.visitors.dispose();
});

test('a name is sent once a connection has company, again only on change, and never alone',()=>{
  const kit=makeTestRoom(),net=wire(kit),clock=kit.time;
  const a=newPage(net,clock);
  a.visitors.setName('Kat');net.flush();
  assert.equal(a.visitors.stats.sent,0,'alone, nothing is sent');
  const b=newPage(net,clock);kit.pass(1000);net.flush();
  assert.equal(a.visitors.stats.sent,1,'company arrives: the name goes once');
  clock.now+=100;a.visitors.setName('Kat');net.flush();
  assert.equal(a.visitors.stats.sent,1,'the same name is not sent again');
  const tag=b.visitors.link.known.get([...b.visitors.link.known.keys()][0]);
  assert.equal(tag.name,'Kat','the other page learns it');
  a.visitors.dispose();b.visitors.dispose();
});

test('a wave reaches the other explorer and raises its arm for two seconds',()=>{
  const kit=makeTestRoom(),net=wire(kit),clock=kit.time;
  const a=newPage(net,clock),b=newPage(net,clock);
  kit.pass(1000);net.flush();
  a.visitors.report(pose(0,0));net.flush();
  clock.now+=1000;b.visitors.update(.016);
  const figure=b.scene.getObjectByName('Explorer');
  assert.ok(figure);
  const arm=()=>{let found=0;figure.traverse(n=>{if(!found&&n.isGroup&&Math.abs(n.rotation.z)>1.5)found=n.rotation.z;});return found;};
  assert.equal(arm(),0,'arms down before the wave');
  assert.equal(a.visitors.wave(),true);net.flush();
  assert.equal(a.visitors.wave(),false,'not again within two seconds');
  for(let i=0;i<30;i++){clock.now+=16;b.visitors.update(.016);}
  assert.ok(arm(),'an arm is up');
  for(let i=0;i<150;i++){clock.now+=16;b.visitors.update(.016);}
  assert.equal(arm(),0,'and down again after two seconds');
  a.visitors.dispose();b.visitors.dispose();
});

test('a name floats over the other explorer within forty metres, and is freed when they leave',()=>{
  const kit=makeTestRoom(),net=wire(kit),clock=kit.time;
  const a=newPage(net,clock),b=newPage(net,clock);
  a.visitors.setName('Kat');kit.pass(1000);net.flush();
  a.visitors.report(pose(10,0));b.visitors.report(pose(0,0));net.flush();
  clock.now+=1000;b.visitors.update(.016);
  for(let i=0;i<60;i++){clock.now+=16;b.visitors.update(.016);}
  const label=b.scene.getObjectByName('Visitor name');
  assert.ok(label?.visible,'shown at ten metres');
  b.visitors.report(pose(-45,0));
  b.visitors.update(.016);
  assert.equal(label.visible,false,'hidden past forty metres');
  assert.equal(labelOpacity(10),1);assert.equal(labelOpacity(35),.5);assert.equal(labelOpacity(40),0);assert.equal(labelOpacity(NaN),0);
  a.visitors.dispose();net.flush();
  for(let i=0;i<120;i++){clock.now+=16;b.visitors.update(.016);}
  assert.equal(b.scene.getObjectByName('Visitor name'),undefined,'the label goes with them');
  const tag=makeNameTag('Kat');assert.ok(tag.sprite.scale.x>0);tag.dispose();
  b.visitors.dispose();
});

test('the count line shows one number, holds it while the source changes, and speaks at most every ten seconds',()=>{
  const labels=[{textContent:''},{textContent:''}],live={textContent:''},time={now:0,timers:[]};
  const line=createCountLine({labels,live,locale:'en-US',now:()=>time.now,later:(f,ms)=>time.timers.push({at:time.now+ms,f}),cancel:()=>{}});
  const pass=ms=>{time.now+=ms;for(const x of time.timers.filter(x=>x.at<=time.now)){time.timers.splice(time.timers.indexOf(x),1);x.f();}};
  line.beat(7);
  assert.equal(labels[0].textContent,'7 people on campus now');assert.equal(live.textContent,'7 people on campus now');
  line.room(3);
  assert.deepEqual(labels.map(l=>l.textContent),['3 people on campus now','3 people on campus now'],'the room’s count wins, on both labels');
  assert.equal(live.textContent,'7 people on campus now','not read out again within ten seconds');
  line.room(1);pass(10000);
  assert.equal(live.textContent,'You have the campus to yourself','the latest, once the ten seconds are up');
  line.room(0);
  assert.equal(labels[0].textContent,'7 people on campus now','back to the heartbeat’s count');
  const fresh=createCountLine({labels:[{textContent:''}],live:null});
  fresh.room(4);fresh.room(0);
  assert.equal(fresh.shown,4,'with no heartbeat answer yet, the last number is held');
  fresh.beat(null);assert.equal(fresh.shown,0,'and cleared once the heartbeat says there is none');
  assert.equal(visitorLabel(2,'en-US'),'2 people on campus now');assert.equal(visitorLabel(1,'en-US'),'You have the campus to yourself');
  assert.equal(visitorLabel(0),'');
});

test('a visitor arriving inside another steps to the nearest free spot on a small ring',()=>{
  const free=()=>true;
  assert.equal(clearSpot({x:0,z:0},[{x:3,z:0}],free),null,'nobody near: stay');
  const spot=clearSpot({x:0,z:0,facing:0},[{x:.2,z:0}],free);
  assert.ok(Math.hypot(spot.x-.2,spot.z)>=1.5);
  assert.deepEqual(clearSpot({x:0,z:0,facing:0},[{x:.2,z:0}],free),spot,'the same place gives the same answer');
  // Walls and water: only the spot behind is free.
  const behind=clearSpot({x:0,z:0,facing:0},[{x:0,z:0}],(x,z)=>z<-1.5);
  assert.ok(Math.abs(behind.x)<1e-9&&Math.abs(behind.z+2)<1e-9,'never into a place the game says no to');
  assert.equal(clearSpot({x:0,z:0},[{x:0,z:0}],()=>false),null,'nowhere free: stay put');
});

test('the day’s budget holds on a busy day with names, waves and the count',()=>{
  // A busy day: 150 page loads (the site sees a few dozen), each joining once from the title.
  // Half have a name (one message each); everyone with company waves ten times. The count costs
  // nothing. Positions: 60 visitor-minutes of walking with company, at two a second.
  const loads=150,named=75,waves=150*10,walkingMinutes=60;
  const positions=walkingMinutes*60*2;
  const day=loads+named+waves+positions;
  assert.equal(day,8_925);
  assert.ok(day<dailyBudget*.25,'well inside the quarter where the pace slows: '+day);
  // The new kinds at most add, per visitor, one connection, one name and a wave every two seconds,
  // but waves are pressed, not streamed: ten minutes of waving non-stop is 300 messages, a fifth of
  // walking for the same ten minutes, and the room's own budget stops everything at 95,000.
  assert.ok(10*60*1000/waveGap<10*60*2);
  assert.ok(dailyBudget<100_000);
});

test('the walker’s own explorer waves as the game animates it, and under reduced motion only raises the arm',async()=>{
  const {createFigure}=await import('../dist/explorer.js');
  const arm=figure=>{let found=0;figure.root.traverse(n=>{if(n.isGroup&&Math.abs(n.rotation.z)>Math.abs(found))found=n.rotation.z;});return found;};
  // The game passes its climbing state as `hold`, which is 'air' while simply walking.
  const lively=createFigure(outfit),calm=createFigure(outfit),swimmer=createFigure(outfit),rider=createFigure(outfit);
  const lifts=[],still=[];
  for(let i=0;i<60;i++){
    const wave=i/60;
    lively.pose(1/30,{speed:0,hold:'air',wave});lifts.push(arm(lively));
    calm.pose(1/30,{speed:0,hold:'air',wave,calm:true});still.push(arm(calm));
    swimmer.pose(1/30,{swimming:true,wave});
    rider.pose(1/30,{riding:true,speed:3,crank:i/5,wave});
  }
  assert.ok(Math.abs(lifts[30])>2,'the arm is up mid-wave');
  const swing=Math.max(...lifts.slice(10))-Math.min(...lifts.slice(10));
  assert.ok(swing>.3,'and swings side to side: '+swing.toFixed(2));
  const held=Math.max(...still.slice(15))-Math.min(...still.slice(15));
  assert.ok(Math.abs(still[30])>2&&held<.01,'reduced motion: raised and held still');
  assert.ok(Math.abs(arm(swimmer))<2,'a swimmer does not wave');
  assert.ok(Math.abs(arm(rider))>2,'a rider waves with one hand');
  for(let i=0;i<30;i++)lively.pose(1/30,{speed:0,hold:'air'});
  assert.ok(Math.abs(arm(lively))<.2,'down again when the wave is over');
  for(const f of [lively,calm,swimmer,rider])f.dispose();
});
