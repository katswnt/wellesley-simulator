import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {BEAT_MS,VISITORS_ENDPOINT,countsVisitors,createVisitorCount,newVisitorId,sendBeat,visitorLabel} from '../dist/visitor-count.js';
import {VISITOR_TTL_MS,handleVisitors,visitorKey} from '../api/_visitors.js';

const here=import.meta.dirname;
const ada='0f8fad5b-d9cb-469f-a165-70867728950e',bea='7c9e6679-7425-40de-944b-e07fc1f90ae7';

// A request as the Function sees it.
function request(body,{method='POST',headers={},raw=false}={}){
  const text=raw?body:JSON.stringify(body);
  return {method,url:'https://wellesleysimulator.katswint.com/api/visitors',
    headers:new Headers({'content-type':'application/json',...headers}),
    body:text===undefined?null:new Response(text).body};
}
// The four sorted-set commands the handler uses, with Redis's own meaning, over a Map.
function fakeRedis(options={}){
  const {fail=false}=options,canned='answer' in options;
  const sets=new Map(),commands=[];
  const set=key=>sets.get(key)??sets.set(key,new Map()).get(key);
  const ops={
    zadd:(key,{score,member})=>{const added=+!set(key).has(member);set(key).set(member,score);return added;},
    zremrangebyscore:(key,min,max)=>{let gone=0;for(const [member,score] of set(key))if(score>=min&&score<=max){set(key).delete(member);gone++;}return gone;},
    zcard:key=>set(key).size,
    zrem:(key,member)=>+set(key).delete(member),
  };
  const call=(name,args)=>{
    commands.push(name);
    if(fail)throw new Error('redis down');
    return ops[name](...args);
  };
  return {sets,commands,zrem:async(...args)=>call('zrem',args),pipeline(){
    const queue=[],chain={exec:async()=>canned?options.answer:queue.map(([name,args])=>call(name,args))};
    for(const name of ['zadd','zremrangebyscore','zcard'])chain[name]=(...args)=>{queue.push([name,args]);return chain;};
    return chain;
  }};
}
const beatAt=async(redis,id,at,extra={})=>{
  const response=await handleVisitors(request({id,...extra}),{redis,now:()=>at});
  return {status:response.status,body:await response.json(),headers:response.headers};
};

test('each tab in view is counted once, however often it says it is here',async()=>{
  const redis=fakeRedis();
  assert.deepEqual((await beatAt(redis,ada,1_000)).body,{count:1});
  assert.deepEqual((await beatAt(redis,bea,2_000)).body,{count:2});
  const again=await beatAt(redis,ada,61_000);
  assert.equal(again.status,200);
  assert.deepEqual(again.body,{count:2});
  assert.equal(again.headers.get('cache-control'),'no-store');
  assert.deepEqual(redis.commands.slice(-3),['zadd','zremrangebyscore','zcard'],'one heartbeat is one round trip of three commands');
});

test('a tab that goes quiet drops out after the time to live, and not before',async()=>{
  const redis=fakeRedis();
  await beatAt(redis,ada,0);
  assert.equal((await beatAt(redis,bea,VISITOR_TTL_MS-1)).body.count,2,'still inside the window');
  assert.equal((await beatAt(redis,bea,VISITOR_TTL_MS+1)).body.count,1,'the quiet tab has gone');
  assert.ok(VISITOR_TTL_MS>=2*BEAT_MS,'one lost heartbeat must not drop a visitor');
});

test('a tab that is hidden or closed leaves at once',async()=>{
  const redis=fakeRedis();
  await beatAt(redis,ada,0);await beatAt(redis,bea,10);
  const left=await beatAt(redis,ada,20,{leave:true});
  assert.equal(left.status,200);
  assert.deepEqual(left.body,{left:true});
  assert.equal((await beatAt(redis,bea,30)).body.count,1);
  assert.equal((await beatAt(redis,'never-seen-before-0001',40,{leave:true})).status,200,'leaving twice, or without arriving, is not an error');
});

test('the record holds a random id and a time, and nothing about the sender',async()=>{
  const redis=fakeRedis();
  await handleVisitors(request({id:ada,name:'Ada',email:'ada@example.com'},{headers:{'user-agent':'Browser/1','x-forwarded-for':'203.0.113.9',cookie:'a=b'}}),{redis,now:()=>5});
  assert.deepEqual([...redis.sets],[[visitorKey(),new Map([[ada,5]])]]);
});

test('preview deployments and production keep separate counts',async()=>{
  assert.equal(visitorKey('production'),'visitors:production');
  assert.equal(visitorKey('preview'),'visitors:preview');
  assert.equal(visitorKey(undefined),'visitors:development');
  const redis=fakeRedis();
  await handleVisitors(request({id:ada}),{redis,key:visitorKey('preview')});
  const live=await handleVisitors(request({id:bea}),{redis,key:visitorKey('production')});
  assert.deepEqual(await live.json(),{count:1});
  const route=await readFile(here+'/../api/visitors.js','utf8');
  assert.match(route,/visitorKey\(process\.env\.VERCEL_ENV\)/);
});

test('anything that is not a heartbeat from this site is refused before the store is touched',async()=>{
  const redis=fakeRedis();
  const status=async req=>(await handleVisitors(req,{redis})).status;
  assert.equal(await status(request({id:ada},{method:'GET'})),405);
  assert.equal(await status(request({id:ada},{headers:{origin:'https://elsewhere.example'}})),403);
  assert.equal(await status(request({id:ada},{headers:{origin:'null'}})),403);
  assert.equal(await status(request({id:ada},{headers:{origin:'https://wellesleysimulator.katswint.com'}})),200);
  assert.equal(await status(request({id:ada},{headers:{'content-type':'text/plain'}})),415);
  assert.equal(await status(request('{"id":',{raw:true})),400);
  assert.equal(await status(request({id:'x'.repeat(300)})),413);
  for(const id of [undefined,null,7,'','short','has spaces in the id!!','a'.repeat(65),'<script>alert(1)</script>'])
    assert.equal(await status(request({id})),400,`id ${JSON.stringify(id)}`);
  assert.equal(await status(request([ada])),400);
  assert.deepEqual(redis.commands,['zadd','zremrangebyscore','zcard'],'only the one good heartbeat reached the store');
});

test('when the store is down or answers nonsense the reply says so and gives no count',async()=>{
  for(const redis of [fakeRedis({fail:true}),fakeRedis({answer:[1,0,'many']}),fakeRedis({answer:[1,0,0]}),fakeRedis({answer:null})]){
    const response=await handleVisitors(request({id:ada}),{redis});
    assert.equal(response.status,503);
    assert.deepEqual(await response.json(),{error:'count_unavailable'});
  }
  assert.equal((await handleVisitors(request({id:ada,leave:true}),{redis:fakeRedis({fail:true})})).status,503);
  assert.equal((await handleVisitors(request({id:ada}),{})).status,503,'a deployment without the database');
});

test('the label reads naturally for one, for many, and for nothing',()=>{
  assert.equal(visitorLabel(1,'en-US'),'You have the campus to yourself');
  assert.equal(visitorLabel(2,'en-US'),'2 people on campus now');
  assert.equal(visitorLabel(1234,'en-US'),'1,234 people on campus now');
  assert.equal(visitorLabel(1234,'de-DE'),'1.234 people on campus now');
  for(const none of [0,-3,1.5,NaN,null,undefined,'12'])assert.equal(visitorLabel(none,'en-US'),'');
});

test('the local preview server is never asked, and every other host is',()=>{
  for(const host of ['localhost','127.0.0.1','[::1]',''])assert.equal(countsVisitors(host),false,host);
  for(const host of ['wellesleysimulator.katswint.com','wellesley-simulator.vercel.app','wellesley-simulator-git-feat-visitor-count.vercel.app'])assert.equal(countsVisitors(host),true,host);
});

test('a visitor id is random and fits what the server accepts',async()=>{
  const ids=new Set(Array.from({length:50},newVisitorId));
  assert.equal(ids.size,50);
  const redis=fakeRedis();
  for(const id of ids)assert.equal((await handleVisitors(request({id}),{redis})).status,200);
  const original=crypto.randomUUID;
  crypto.randomUUID=undefined;
  try{assert.equal((await handleVisitors(request({id:newVisitorId()}),{redis})).status,200,'the fallback id is accepted too');}
  finally{crypto.randomUUID=original;}
});

test('a heartbeat sends only the id, and reads every kind of answer',async()=>{
  const sent=[];
  const answering=(status,body)=>async(url,options)=>{sent.push({url,options});return new Response(body===undefined?null:JSON.stringify(body),{status});};
  assert.equal(await sendBeat(ada,{fetchImpl:answering(200,{count:7})}),7);
  const {url,options}=sent[0];
  assert.equal(url,VISITORS_ENDPOINT);
  assert.equal(options.method,'POST');
  assert.equal(options.credentials,'omit');
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.deepEqual(JSON.parse(options.body),{id:ada});
  for(const status of [404,405,501])assert.equal(await sendBeat(ada,{fetchImpl:answering(status)}),null,`${status}: no visitor count here`);
  assert.equal(await sendBeat(ada,{fetchImpl:answering(503,{error:'count_unavailable'})}),0);
  assert.equal(await sendBeat(ada,{fetchImpl:answering(200,{count:'7'})}),0);
  assert.equal(await sendBeat(ada,{fetchImpl:answering(200,{count:0})}),0);
  assert.equal(await sendBeat(ada,{fetchImpl:async()=>new Response('<html>',{status:200})}),0);
  assert.equal(await sendBeat(ada,{fetchImpl:async()=>{throw new TypeError('Failed to fetch');}}),0);
  const slow=await sendBeat(ada,{timeoutMs:20,fetchImpl:(_,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('aborted','AbortError'))))});
  assert.equal(slow,0);
});

// A page with two labels, a visibility switch and a clock the test turns by hand.
function page({hidden=false,hostname='wellesleysimulator.katswint.com',answers=[]}={}){
  const labels=[{textContent:''},{textContent:''}],listeners=[],beats=[],beacons=[];
  const doc={hidden,addEventListener:(type,listener)=>{assert.equal(type,'visibilitychange');listeners.push(listener);}};
  let ticking=null;
  const counter=createVisitorCount({labels:[...labels,null],doc,hostname,
    beat:async id=>{beats.push(id);return answers.length?answers.shift():3;},
    beacon:(url,body)=>beacons.push({url,body}),
    every:(tick,ms)=>{assert.equal(ms,BEAT_MS);assert.equal(ticking,null,'one timer at a time');ticking=tick;return 1;},
    cancel:()=>{ticking=null;}});
  const settle=()=>new Promise(resolve=>setImmediate(resolve));
  return {labels,beats,beacons,counter,settle,
    text:()=>labels.map(label=>label.textContent),
    running:()=>ticking!==null,
    minute:async()=>{await ticking?.();await settle();},
    show:async()=>{doc.hidden=false;for(const listener of listeners)listener();await settle();},
    hide:async()=>{doc.hidden=true;for(const listener of listeners)listener();await settle();}};
}

test('the labels follow the count while the page is in view',async()=>{
  const p=page({answers:[1,12]});
  await p.settle();
  assert.deepEqual(p.text(),['You have the campus to yourself','You have the campus to yourself']);
  await p.minute();
  assert.deepEqual(p.text(),['12 people on campus now','12 people on campus now']);
  assert.equal(new Set(p.beats).size,1,'one id for the life of the page');
  assert.equal(p.beacons.length,0);
});

test('a hidden tab stops asking and says it has left; coming back starts again',async()=>{
  const p=page();
  await p.settle();
  await p.hide();
  assert.equal(p.running(),false);
  assert.equal(p.beacons.length,1);
  assert.equal(p.beacons[0].url,VISITORS_ENDPOINT);
  assert.equal(p.beacons[0].body.type,'application/json');
  assert.deepEqual(JSON.parse(await p.beacons[0].body.text()),{id:p.beats[0],leave:true});
  await p.hide();
  assert.equal(p.beacons.length,1,'it only leaves once');
  await p.show();
  assert.equal(p.beats.length,2);
  assert.equal(p.running(),true);
  const background=page({hidden:true});
  await background.settle();
  assert.equal(background.beats.length,0,'a tab opened in the background is not counted until it is looked at');
  assert.equal(background.beacons.length,0);
});

test('where there is no count the labels stay empty and the page stops asking',async()=>{
  const local=page({hostname:'localhost'});
  await local.settle();await local.show();
  assert.equal(local.beats.length,0);
  assert.deepEqual(local.text(),['','']);
  const absent=page({answers:[null]});
  await absent.settle();
  assert.equal(absent.running(),false);
  await absent.hide();await absent.show();
  assert.equal(absent.beats.length,1);
  assert.equal(absent.beacons.length,0);
  assert.deepEqual(absent.text(),['','']);
});

test('a failed heartbeat clears the labels; three in a row end it, one success resets the tally',async()=>{
  const p=page({answers:[5,0,0,4,0,0,0]});
  await p.settle();
  assert.deepEqual(p.text(),['5 people on campus now','5 people on campus now']);
  await p.minute();
  assert.deepEqual(p.text(),['',''],'no stale number is left on screen');
  await p.minute();await p.minute();
  assert.deepEqual(p.text(),['4 people on campus now','4 people on campus now']);
  await p.minute();await p.minute();
  assert.equal(p.running(),true);
  await p.minute();
  assert.equal(p.running(),false);
  assert.deepEqual(p.text(),['','']);
  await p.hide();await p.show();
  assert.equal(p.beats.length,7,'it does not start again');
});

test('the count is on the title card and the map card, and is not read out every minute',async()=>{
  const html=await readFile(here+'/../dist/index.html','utf8');
  const app=await readFile(here+'/../dist/app.js','utf8');
  const css=await readFile(here+'/../dist/styles.css','utf8');
  assert.match(html.match(/<section id="title"[\s\S]*?<\/section>/)[0],/<p id="titleVisitors" class="visitors"><\/p>/);
  assert.match(html.match(/<aside id="mapCard"[\s\S]*?<\/aside>/)[0],/<p id="hudVisitors" class="visitors"><\/p>/);
  assert.doesNotMatch(html,/<p id="(?:title|hud)Visitors"[^>]*(?:aria-live|role=)/,'a number that changes by itself is not a live region');
  assert.match(app,/createCountLine\(\{labels:\[\$\('titleVisitors'\),\$\('hudVisitors'\)\],live:\$\('visitorsLive'\)\}\)/);
  assert.match(app,/createVisitorCount\(\{onCount:n=>\{\n  countLine\.beat\(n\);/,'the heartbeat feeds the same single line');
  assert.match(css,/\.visitors\{[^}]*font-variant-numeric:tabular-nums/);
  assert.match(css,/\.visitors:empty\{visibility:hidden\}/,'no empty badge when there is no count, and its line keeps its space');
  // On the title card the count is a plain line of the card, below the buttons. An empty line keeps
  // its height, so nothing in the card moves when the count arrives or goes.
  assert.match(css,/\.visitors:empty::after\{content:"\\a0"\}/);
  assert.doesNotMatch(css.match(/#titleVisitors\{[^}]*\}/)[0],/position:absolute/,'a line of the card, not a tab on its edge');
  const card=html.match(/<section id="title"[\s\S]*?<\/section>/)[0];
  assert.ok(card.indexOf('id="titleVisitors"')>card.indexOf('id="titleCustomize"'),'below the buttons, so it cannot push them');
  assert.doesNotMatch(css,/\.visitors::before/,'no status dot');
  const policy=JSON.parse(await readFile(here+'/../vercel.json','utf8')).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
  assert.match(policy,/connect-src 'self'/,'the heartbeat goes to this site only');
});
