import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {makeGrounds} from '../dist/campus-grounds.js';
import {campusCollision,campusFooting} from '../dist/world.js';
import {contains,foot} from '../dist/landscape-kit.js';
import {addWildlife} from '../dist/wildlife.js';
import {severanceGreenGeese} from '../dist/wildlife-habitat.js';
import {modeledKinds,wildlifeGeometry} from '../dist/wildlife-models.js';
import {seasonOf,seasons,wildlifeActive,wildlifeKinds,wildlifeLevels,wildlifeVoices} from '../dist/wildlife-rules.js';
import {wildlifeSites} from '../dist/wildlife-sites.js';

// The campus as the game builds it, without a browser: texture paint calls go nowhere.
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};
const terrain=buildTerrain(new T.Scene(),geo);
const {hAt,lowerAt,rooted}=campusCollision(terrain.groundHeight);
const grounds=makeGrounds(new T.Scene(),geo,hAt,rooted,terrain.waterAt,terrain.bridgeHeight,()=>false,terrain.groundHeight);
const {groundHeight:footing}=campusFooting(terrain,grounds,lowerAt);
const phases=['day','dusk','night'];

function wildlife(options={}){
  const scene=new T.Scene(),voices=[];
  const wild=addWildlife(scene,{geo,ground:hAt,footing,water:terrain.waterSample,blocked:rooted,paths:grounds.paths,season:'summer',reducedMotion:false,
    onVoice:(kind,x,z)=>voices.push({kind,x,z}),...options});
  return {scene,wild,voices};
}
const camera=new T.PerspectiveCamera(60,16/9,.18,3200);
// Stand the walker somewhere and let time pass, a sixtieth of a second at a time.
function stand(wild,at,seconds,clock={t:0}){
  camera.position.set(at.x,hAt(at.x,at.z)+1.6,at.z);camera.rotation.set(0,0,0);camera.updateMatrixWorld(true);
  for(let i=0;i<seconds*60;i++){clock.t+=1/60;wild.update(1/60,clock.t,camera,at,'high');}
  return clock;
}
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const inBuilding=(x,z)=>geo.buildings.some(b=>contains(b.poly,x,z)&&!(b.holes||[]).some(h=>contains(h,x,z)));
const onPath=(x,z)=>grounds.paths.some(s=>{const q=foot(x,z,s.a,s.b);return Math.hypot(q[0]-x,q[1]-z)<s.width/2;});
const out=(kind,season,phase,more={})=>wildlifeActive(kind,{season,phase,...more});

test('the season follows the calendar in Wellesley',()=>{
  assert.equal(seasonOf(new Date('2026-03-01T12:00:00-05:00')),'spring');
  assert.equal(seasonOf(new Date('2026-07-10T15:00:00-04:00')),'summer');
  assert.equal(seasonOf(new Date('2026-11-30T23:00:00-05:00')),'autumn');
  assert.equal(seasonOf(new Date('2026-12-01T01:00:00-05:00')),'winter');
  // Midnight in Wellesley, not in Greenwich, turns the month.
  assert.equal(seasonOf(new Date('2026-06-01T02:00:00Z')),'spring');
});

test('geese, squirrels and turkeys stay all year and keep to daylight and dusk',()=>{
  for(const kind of ['goose','squirrel','turkey'])for(const season of seasons){
    assert.ok(out(kind,season,'day')&&out(kind,season,'dusk'),`${kind} in ${season}`);
    assert.equal(out(kind,season,'night'),false,`${kind} at night`);
  }
});

test('swans, mallards, herons and robins are gone in winter and out in the warm seasons',()=>{
  for(const kind of ['swan','mallard','heron','robin']){
    for(const phase of phases)assert.equal(out(kind,'winter',phase),false,`${kind} in winter`);
    for(const season of ['spring','summer','autumn'])assert.ok(out(kind,season,'day')&&out(kind,season,'dusk')&&!out(kind,season,'night'),`${kind} in ${season}`);
  }
});

test('the hawk circles by day in dry weather and at no other time',()=>{
  for(const season of seasons){
    assert.ok(out('hawk',season,'day'));
    assert.equal(out('hawk',season,'dusk'),false);assert.equal(out('hawk',season,'night'),false);
    assert.equal(out('hawk',season,'day',{weather:{kind:'rain'}}),false);
  }
});

test('cottontails come out at dusk only',()=>{
  for(const season of seasons){
    assert.ok(out('cottontail',season,'dusk'));
    assert.equal(out('cottontail',season,'day'),false);assert.equal(out('cottontail',season,'night'),false);
  }
});

test('fireflies blink on dry summer evenings and are done before midnight',()=>{
  assert.ok(out('firefly','summer','dusk')&&out('firefly','summer','night',{hour:21.5}));
  assert.equal(out('firefly','summer','day'),false);
  assert.equal(out('firefly','summer','night',{hour:23.75}),false);
  assert.equal(out('firefly','summer','night',{hour:2}),false);
  assert.equal(out('firefly','summer','dusk',{weather:{kind:'rain'}}),false);
  for(const season of ['spring','autumn','winter'])for(const phase of phases)assert.equal(out('firefly',season,phase),false,season);
});

test('frogs call on spring and summer evenings and never in winter',()=>{
  for(const season of ['spring','summer'])assert.ok(out('frog',season,'dusk')&&out('frog',season,'night')&&!out('frog',season,'day'));
  for(const season of ['autumn','winter'])for(const phase of phases)assert.equal(out('frog',season,phase),false);
});

test('every kind states its hours and seasons, and an unknown kind is never out',()=>{
  for(const [kind,rule] of Object.entries(wildlifeKinds)){
    assert.ok(rule.name&&rule.phases.length&&rule.seasons.length,kind);
    assert.ok(rule.phases.every(p=>phases.includes(p))&&rule.seasons.every(s=>seasons.includes(s)),kind);
  }
  assert.equal(wildlifeActive('unicorn',{season:'summer',phase:'day'}),false);
  assert.ok(wildlifeVoices.every(kind=>wildlifeKinds[kind]));
});

const {wild:placed}=wildlife({sites:false});
const of=kind=>placed.animals.filter(a=>a.kind===kind);

test('every kind of animal has a place on the map',()=>{
  for(const kind of modeledKinds)assert.ok(of(kind).length>0,kind);
  assert.ok(placed.groups.some(g=>g.kind==='frog'));
  assert.ok(of('goose').length>=20&&of('squirrel').length>=60);
});

test('geese stand on dry lawn near the lake, never in a building or on a path',()=>{
  // The Severance Green gaggle is the one exception, tested on its own below.
  for(const g of placed.groups.filter(g=>g.kind==='goose'&&!g.site)){
    assert.ok(g.animals.length>=3,'a flock');
    for(const a of g.animals){
      assert.ok(!terrain.waterAt(a.x,a.z),'dry');
      assert.equal(inBuilding(a.x,a.z),false,'outside');assert.equal(rooted(a.x,a.z,.5),false,'free ground');
      assert.equal(onPath(a.x,a.z),false,'off the path');
      assert.ok(Math.abs(a.y-footing(a.x,a.z))<.01,'feet on the ground');
      const shore=terrain.waterSample.shoreAt(a.x,a.z);
      assert.ok(shore.distance<60,`within a short walk of the water (${shore.distance.toFixed(0)} m)`);
    }
    assert.ok(terrain.waterAt(...g.refuge)&&terrain.waterAt(...g.wade),'water to flee to');
  }
});

test('swans and mallards float on open water at the level of its surface',()=>{
  for(const kind of ['swan','mallard'])for(const a of of(kind)){
    const body=terrain.waterSample.waterBody(a.x,a.z);
    assert.ok(body,`${kind} on water`);
    assert.ok(a.y<=body.surface&&a.y>body.surface-.3,'riding at the waterline');
    assert.equal(inBuilding(a.x,a.z),false);assert.equal(rooted(a.x,a.z,1),false);
    assert.ok(terrain.waterSample.shoreAt(a.x,a.z).distance>=1,'clear of the bank');
  }
  for(const a of of('swan'))assert.equal(terrain.waterSample.waterBody(a.x,a.z).body.name,'Lake Waban');
});

test('no animal on land starts inside a building, in the water or on a path',()=>{
  for(const kind of ['squirrel','robin','cottontail','turkey','sparrow','junco','crow','jay','chipmunk','deer'])for(const a of of(kind)){
    assert.equal(inBuilding(a.x,a.z),false,kind);assert.equal(rooted(a.x,a.z,.4),false,kind);
    assert.ok(!terrain.waterAt(a.x,a.z),kind);assert.equal(onPath(a.x,a.z),false,kind);
  }
  const heron=placed.groups.find(g=>g.kind==='heron');
  assert.ok(heron.perches.length>=2);
  for(const p of heron.perches)assert.ok(terrain.waterSample.shoreAt(p.x,p.z).distance<4&&!inBuilding(p.x,p.z),'a heron wades at the edge');
});

test('each squirrel lives beside a trunk it can climb',()=>{
  for(const g of placed.groups.filter(g=>g.kind==='squirrel')){
    assert.ok(g.tree&&g.tree.base>1.5,'a trunk with a clear bole');
    for(const a of g.animals)assert.ok(far(a,g.tree)<14);
  }
});

test('a goose walks away from the walker and takes to the water',()=>{
  const {wild,voices}=wildlife({sites:false});wild.setTime('day');
  const flock=wild.groups.find(g=>g.kind==='goose');
  // Come up on the flock from the landward side, at a walk.
  const inland=Math.atan2(flock.x-flock.shore[0],flock.z-flock.shore[1]);
  const walker={x:flock.x+Math.sin(inland)*45,z:flock.z+Math.cos(inland)*45},clock=stand(wild,walker,1);
  const nearest=()=>flock.animals.reduce((best,a)=>far(a,walker)<far(best,walker)?a:best);
  assert.ok(flock.animals.every(a=>a.state==='idle'),'undisturbed at a distance');
  const states=new Set();
  // Walk at the nearest goose for a while, stopping short of it by a set distance.
  function follow(seconds,short){
    for(let i=0;i<seconds*60;i++){
      const a=nearest(),gap=far(a,walker);
      if(gap>short){walker.x+=(a.x-walker.x)/gap*1.4/60;walker.z+=(a.z-walker.z)/gap*1.4/60;}
      stand(wild,walker,1/60,clock);
      for(const b of flock.animals){states.add(b.state);assert.ok(Number.isFinite(b.x+b.y+b.z+b.heading)&&!inBuilding(b.x,b.z));}
    }
  }
  follow(30,14.5);
  assert.ok(flock.animals.some(a=>a.state==='alert'),'heads up at fifteen metres');
  assert.ok(flock.animals.every(a=>far(a,{x:a.ox,z:a.oz})<7),'but nobody has left');
  assert.ok(voices.some(v=>v.kind==='goose'),'the sentinel honks');
  const bird=nearest(),before={x:bird.x,z:bird.z},from={...walker};
  follow(12,8.5);
  const moved={x:bird.x-before.x,z:bird.z-before.z};
  assert.ok(Math.hypot(moved.x,moved.z)>3,'it moved off');
  assert.ok(moved.x*(before.x-from.x)+moved.z*(before.z-from.z)>0,'away from the walker, not towards');
  // Followed, never close enough to put them up, they go down to the water and swim.
  follow(60,8.5);
  assert.ok(!states.has('fly'),'nobody was rushed into the air');
  assert.ok(states.has('swim')||states.has('float'),'they swam');
  assert.ok(flock.animals.some(a=>terrain.waterAt(a.x,a.z)),'some of the flock is afloat');
  assert.ok(flock.animals.every(a=>terrain.waterAt(a.x,a.z)||far(a,walker)>5),'none is underfoot');
  // Left alone, they come ashore and walk home.
  walker.x=flock.x+Math.sin(inland)*150;walker.z=flock.z+Math.cos(inland)*150;
  stand(wild,walker,180,clock);
  assert.ok(flock.animals.every(a=>!terrain.waterAt(a.x,a.z)&&far(a,{x:a.ox,z:a.oz})<9),'back on their lawn');
});

const severanceGreen=geo.greens.find(g=>g.name==='Severance Green');
const gaggleOf=wild=>wild.groups.find(g=>g.site===severanceGreenGeese.name);

test('the Severance Green gaggle is out by day and at dusk in every season',()=>{
  for(const season of seasons){
    const {scene,wild}=wildlife({sites:false,season}),gaggle=gaggleOf(wild);
    assert.ok(gaggle&&gaggle.kind==='goose'&&gaggle.landlocked,season);
    assert.ok(gaggle.animals.length>=5&&gaggle.animals.length<=9,`${season}: ${gaggle.animals.length} geese`);
    const geese=scene.children.find(o=>o.name==='Canada goose');
    for(const phase of ['day','dusk']){
      wild.setTime(phase);
      // From the Severance Green arrival, looking at the gaggle, on the lowest graphics level.
      const [x,z]=geo.landmarks.find(l=>l.id==='severance-green').arrival;
      camera.position.set(x,hAt(x,z)+1.6,z);camera.lookAt(gaggle.x,hAt(gaggle.x,gaggle.z)+.3,gaggle.z);camera.updateMatrixWorld(true);
      wild.update(1/60,1,camera,{x,z},'low');
      assert.ok(wild.active('goose')&&geese.visible&&geese.count>=gaggle.animals.length,`${season} ${phase}: ${geese.count} drawn`);
    }
  }
});

test('geese graze Severance Green and a pair stands on the footway across it',()=>{
  const gaggle=gaggleOf(placed);
  assert.equal(placed.groups.filter(g=>g.site).length,1,'one remembered site');
  for(const a of gaggle.animals){
    assert.ok(contains(severanceGreen.poly,a.x,a.z),'on Severance Green');
    assert.ok(!terrain.waterAt(a.x,a.z)&&!inBuilding(a.x,a.z)&&!rooted(a.x,a.z,.4),'dry, free ground');
    assert.ok(Math.abs(a.y-footing(a.x,a.z))<.01,'feet on the ground');
  }
  const standing=gaggle.animals.filter(a=>onPath(a.x,a.z));
  assert.ok(standing.some(a=>a.y>hAt(a.x,a.z)+.02),'feet clear the grass beneath the paving');
  assert.ok(standing.length>=2,`${standing.length} on the path`);
  assert.ok(gaggle.animals.some(a=>!onPath(a.x,a.z)),'the rest graze');
  // The path is the mapped footway between Severance Hall, the Jewett Arts Center and Clapp Library.
  const [a,b]=severanceGreenGeese.path;
  assert.ok(geo.paths.some(p=>p.points.some(q=>q[0]===a[0]&&q[1]===a[1])&&p.points.some(q=>q[0]===b[0]&&q[1]===b[1])),'a mapped footway');
  for(const a of standing){
    const q=foot(a.x,a.z,...severanceGreenGeese.path);
    assert.ok(Math.hypot(q[0]-a.x,q[1]-a.z)<.8,'on that footway');
  }
  const centre=name=>{const p=geo.buildings.find(b=>b.name.includes(name)).poly;return {x:p.reduce((s,q)=>s+q[0],0)/p.length,z:p.reduce((s,q)=>s+q[1],0)/p.length};};
  for(const name of ['Severance Hall','Jewett Arts Center','Clapp Library'])assert.ok(far(gaggle,centre(name))<190,name);
});

test('the Severance Green geese stand their ground, then waddle aside for the walker and come back',()=>{
  const {wild,voices}=wildlife({sites:false,season:'winter'});wild.setTime('day');
  const gaggle=gaggleOf(wild),rule=wildlifeKinds.goose;
  const [a,b]=severanceGreenGeese.path,length=Math.hypot(b[0]-a[0],b[1]-a[1]),u={x:(a[0]-b[0])/length,z:(a[1]-b[1])/length};
  // Walk the footway at a stroll, from 35 m on one side of the gaggle to 35 m past it.
  const walker={x:gaggle.x-u.x*35,z:gaggle.z-u.z*35},clock=stand(wild,walker,1);
  assert.ok(gaggle.animals.every(g=>g.state==='idle'),'grazing at a distance');
  const onFoot=gaggle.animals.filter(g=>onPath(g.x,g.z)),started=new Map(),states=new Set();
  let closest=Infinity;
  for(let i=0;i<70*60;i++){
    walker.x+=u.x*1.4/60;walker.z+=u.z*1.4/60;
    stand(wild,walker,1/60,clock);
    for(const g of gaggle.animals){
      states.add(g.state);
      if(g.state==='aside'&&!started.has(g))started.set(g,far(g,walker));
      closest=Math.min(closest,far(g,walker));
      assert.ok(!terrain.waterAt(g.x,g.z)&&!inBuilding(g.x,g.z)&&Number.isFinite(g.x+g.z+g.heading),'on dry ground');
    }
    if(i===Math.round((35-rule.flee-1)/1.4*60))assert.ok(onFoot.every(g=>onPath(g.x,g.z)),'still on the path just outside the approach distance');
  }
  assert.ok(voices.some(v=>v.kind==='goose'&&Math.hypot(v.x-gaggle.x,v.z-gaggle.z)<15),'one of them honks');
  assert.ok(!states.has('walk')&&!states.has('fly')&&!states.has('swim'),'no flight and no run for the lake');
  for(const g of onFoot)assert.ok(started.has(g)&&started.get(g)<=rule.flee,'the pair on the path moved aside once the walker was within the approach distance');
  assert.ok(closest>2.5,`nobody is underfoot (${closest.toFixed(1)} m)`);
  // The walker has gone by; the geese walk back to their places.
  stand(wild,walker,120,clock);
  assert.ok(gaggle.animals.every(g=>g.state==='idle'&&far(g,{x:g.ox,z:g.oz})<6.5),'back where they were');
  assert.ok(onFoot.every(g=>onPath(g.x,g.z)),'the pair is back on the path');
});

test('geese rushed at close quarters take to the air and come down on the lake',()=>{
  const {wild}=wildlife({sites:false});wild.setTime('day');
  const flock=wild.groups.find(g=>g.kind==='goose'),goose=flock.animals[0];
  const walker={x:goose.x+3,z:goose.z+3},clock=stand(wild,walker,1.5);
  assert.ok(flock.animals.some(a=>a.state==='fly'),'airborne');
  const flier=flock.animals.find(a=>a.state==='fly');
  stand(wild,walker,1.5,clock);
  assert.ok(flier.state!=='fly'||flier.y>hAt(flier.x,flier.z)+.5||terrain.waterAt(flier.x,flier.z),'climbing');
  stand(wild,walker,30,clock);
  assert.ok(flock.animals.every(a=>a.state!=='fly'),'landed');
  assert.ok(flock.animals.filter(a=>terrain.waterAt(a.x,a.z)).length>=flock.animals.length/2,'on the water');
});

test('a squirrel runs to the nearest trunk and up it',()=>{
  const {wild}=wildlife({sites:false});wild.setTime('day');
  const group=wild.groups.find(g=>g.kind==='squirrel'),squirrel=group.animals[0],tree=group.tree;
  const from=Math.atan2(squirrel.x-tree.x,squirrel.z-tree.z);
  const walker={x:squirrel.x+Math.sin(from)*4,z:squirrel.z+Math.cos(from)*4};
  stand(wild,walker,4);
  assert.ok(['climb','cling'].includes(squirrel.state),squirrel.state);
  assert.ok(far(squirrel,tree)<tree.radius+.3,'on the trunk');
  assert.ok(squirrel.y>hAt(tree.x,tree.z)+1.5&&squirrel.y<hAt(tree.x,tree.z)+tree.base,'up the bole, below the branches');
});

test('robins flit and cottontails bolt away from the walker',()=>{
  for(const [kind,phase] of [['robin','day'],['cottontail','dusk']]){
    const {wild}=wildlife({sites:false});wild.setTime(phase);
    const animal=wild.groups.find(g=>g.kind===kind).animals[0];
    const walker={x:animal.x+2.5,z:animal.z+1},gap=far(animal,walker),clock={t:0};
    // The gap only ever opens: it never runs at the walker or past them.
    for(let i=0,last=gap;i<10;i++){
      stand(wild,walker,.25,clock);
      assert.ok(far(animal,walker)>=last-.05,`${kind} never closes on the walker`);last=far(animal,walker);
    }
    assert.ok(far(animal,walker)>gap+6,`${kind} got away (${far(animal,walker).toFixed(1)} m)`);
    assert.equal(inBuilding(animal.x,animal.z),false);
  }
});

test('the lawn birds, chipmunks, deer, beavers and the passing skein keep their seasons and hours',()=>{
  const all=['spring','summer','autumn','winter'],warm=['spring','summer','autumn'];
  const expect={sparrow:[all,['day','dusk']],junco:[['winter'],['day','dusk']],crow:[all,['day']],jay:[all,['day']],
    chipmunk:[warm,['day']],deer:[all,['dusk']],beaver:[warm,['dusk','night']],muskrat:[warm,['dusk']],skein:[all,['day','dusk']]};
  for(const [kind,[when,hours]] of Object.entries(expect))for(const season of seasons)for(const phase of phases)
    assert.equal(out(kind,season,phase),when.includes(season)&&hours.includes(phase),`${kind} in ${season} at ${phase}`);
  // A third of the squirrels keep to the drey in winter.
  const squirrels=placed.groups.filter(g=>g.kind==='squirrel'),denning=squirrels.filter(g=>g.seasons&&!g.seasons.includes('winter'));
  assert.ok(denning.length>squirrels.length*.25&&denning.length<squirrels.length*.4,`${denning.length} of ${squirrels.length}`);
});

test('animals live all over the campus, not only by the lake',()=>{
  const count=kind=>of(kind).length;
  assert.ok(count('squirrel')>=400,`${count('squirrel')} squirrels`);
  assert.ok(count('robin')>=200&&count('sparrow')>=300&&count('crow')>=80&&count('junco')>=80,'lawn birds');
  assert.ok(count('chipmunk')>=40&&count('jay')>=10,'chipmunks and jays');
  assert.ok(count('deer')>=2&&count('deer')<=12,'a few deer');
  assert.ok(count('goose')>=50&&count('mallard')>=50,'more waterfowl along the shore');
  for(const kind of ['beaver','muskrat'])for(const a of of(kind)){
    const body=terrain.waterSample.waterBody(a.x,a.z);
    assert.ok(body&&terrain.waterSample.shoreAt(a.x,a.z).distance>=2,`${kind} afloat clear of the bank`);
  }
  // The beaver swims off the shore where the College recorded its gnawing.
  for(const a of of('beaver'))assert.ok(wildlifeSites.beaver.some(b=>far(a,b)<80),'by the beaver transect');
  assert.ok(of('muskrat').every(a=>terrain.waterSample.waterBody(a.x,a.z).body.name!=='Lake Waban'),'muskrats on the ponds');
  for(const g of placed.groups.filter(g=>g.kind==='deer'))assert.ok(g.cover&&placed.habitat.cover(...g.cover,14)>=10||placed.habitat.wooded(...g.cover),'deer by the trees');
});

// The sample walk: where a visitor stands and which way they look (map metres, yaw from +z).
const look=(x,z,tx,tz)=>({x,z,yaw:Math.atan2(tx-x,tz-z)});
const sampleSpots={
  'Academic Quad':look(9,-45,-30,-40),'Severance Green':look(-121,44,-130,89),'Tower Court lawn':look(-262,104,-262,60),
  'Galen Stone Tower start':look(-38,33,17,26),'Founders and Green Hall':look(58,9,20,2),'Science Center path':look(168,-99,215,-89),
  'Paramecium Pond':look(17,-146,23,-190),'Lake path by the boathouse':look(-388,77,-420,120)
};
// Animals drawn by day at the eight spots on the automatic graphics level, after a visitor has stood
// three seconds. Before the campus-wide animals (11 December 2026) the totals were 37, 37, 37 and 30.
const censusFloor={spring:100,summer:100,autumn:100,winter:70};
// Of those, the ones within 20 m of the walker, where an animal is more than a speck. Before the
// animals that keep near the visitor (11 December 2026) it was two or more at only 2 of the 8 spots.
test('by day there are animals in view at most places in every season, some of them close',()=>{
  const where=new T.Matrix4(),p=new T.Vector3();
  for(const season of seasons){
    const {scene,wild}=wildlife({sites:false,season});wild.setTime('day',{hour:12});
    let total=0,lively=0,companionable=0,t=0;
    for(const [name,s] of Object.entries(sampleSpots)){
      const y=hAt(s.x,s.z)+1.6;
      camera.position.set(s.x,y,s.z);camera.lookAt(s.x+Math.sin(s.yaw),y-.05,s.z+Math.cos(s.yaw));camera.updateMatrixWorld(true);
      for(let i=0;i<180;i++){t+=1/60;wild.update(1/60,t,camera,{x:s.x,z:s.z},'auto');}
      let seen=0,close=0;
      for(const o of scene.children)if(o.isInstancedMesh&&o.visible)for(let i=0;i<o.count;i++){
        seen++;o.getMatrixAt(i,where);p.setFromMatrixPosition(where);
        if(Math.hypot(p.x-s.x,p.z-s.z)<20)close++;
      }
      total+=seen;if(seen>=3)lively++;if(close>=2)companionable++;
    }
    assert.ok(total>=censusFloor[season],`${season}: ${total} animals in view at the eight spots`);
    assert.ok(lively>=6,`${season}: ${lively} of 8 spots show three or more`);
    assert.ok(companionable>=6,`${season}: ${companionable} of 8 spots show two or more within 20 m`);
  }
});

// Walk a route with the camera behind and above the walker, as the game has it.
function walkRoute(wild,route,{speed=1.4,each=()=>{}}={}){
  const view=new T.PerspectiveCamera(60,16/9,.18,3200),clock={t:0};
  for(let leg=1;leg<route.length;leg++){
    const [ax,az]=route[leg-1],[bx,bz]=route[leg],length=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/length,uz=(bz-az)/length;
    for(let s=0;s<length;s+=speed/60){
      const x=ax+ux*s,z=az+uz*s,y=hAt(x,z);
      view.position.set(x-ux*4.5,y+2.4,z-uz*4.5);view.lookAt(x+ux*10,y+1,z+uz*10);view.updateMatrixWorld(true);
      clock.t+=1/60;wild.update(1/60,clock.t,view,{x,z},'auto');
      each({x,z},view,clock);
    }
  }
}
test('a few animals keep near the walker, coming on only from out of sight and never onto a path',()=>{
  for(const season of ['summer','winter']){
    const {wild}=wildlife({sites:false,season});wild.setTime('day',{hour:12});
    const frustum=new T.Frustum(),ball=new T.Sphere(new T.Vector3(),.3),was=new Map(),placedAt=new Map();
    let samples=0,close=0,frames=0;
    walkRoute(wild,[[-60,-40],[9,-45],[58,9],[-38,33],[-121,44]],{each:(walker,view)=>{
      frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
      const inView=a=>!a.hidden&&frustum.intersectsSphere(ball.set(ball.center.set(a.x,a.y+.2,a.z),.3));
      for(const g of wild.company){
        if(g.placed&&!placedAt.get(g)){
          // A new place: on open grass the walker can see, 6 to 19 m off, not on a path or under a roof.
          const d=far(g,walker);
          assert.ok(d>=5.9&&d<=19.1,`${g.kind} placed ${d.toFixed(1)} m off`);
          assert.ok(!onPath(g.x,g.z)&&!inBuilding(g.x,g.z),`${g.kind} placed on a path or indoors`);
        }
        placedAt.set(g,g.placed);
        for(const a of g.animals){
          const now={x:a.x,z:a.z,shown:g.placed&&inView(a),hidden:a.hidden||!g.placed},then=was.get(a);
          // Nothing appears in plain view: whatever comes into the picture walks, runs or flies into it.
          if(then&&now.shown&&!then.shown)assert.ok(!then.hidden&&far(then,now)<2,`${a.kind} appeared in view (${season})`);
          was.set(a,now);
          if(g.placed&&!a.hidden&&a.state!=='climb'&&a.state!=='cling'&&a.state!=='descend')assert.equal(placed.habitat.underRoof(a.x,a.z)&&a.y<hAt(a.x,a.z)+30,false,`${a.kind} indoors (${a.state}, ${season})`);
        }
      }
      if(++frames%30)return;
      samples++;
      for(const g of [...wild.groups,...wild.company])if(g.active&&(!g.company||g.placed))for(const a of g.animals)if(inView(a)&&far(a,walker)<20)close++;
    }});
    assert.ok(close/samples>=1.5,`${season}: ${(close/samples).toFixed(2)} animals within 20 m on average along the walk`);
  }
});

test('with reduced motion the animals near the walker are simply there, out of view, and keep still',()=>{
  const {wild}=wildlife({sites:false,reducedMotion:true});wild.setTime('day',{hour:12});
  const spot=new Map();let placements=0;
  walkRoute(wild,[[-60,-40],[9,-45],[58,9]],{each:()=>{
    for(const g of wild.company)for(const a of g.animals){
      if(!g.placed){spot.delete(a);continue;}
      assert.ok(a.state!=='fly'&&a.state!=='arrive',`${a.kind} ${a.state}`);
      // Placed again somewhere else is a new place; in one place it does not stir.
      const was=spot.get(a),now={home:g.x+','+g.z,x:a.x,z:a.z};
      if(was&&was.home===now.home)assert.deepEqual(was,now,`${a.kind} moved`);else{spot.set(a,now);placements++;}
    }
  }});
  assert.ok(placements>=4,`${placements} placed`);
});

test('a nearby foraging spot inside the turning circle does not leave a squirrel running in circles',()=>{
  const {wild}=wildlife({sites:false});wild.setTime('day');
  const squirrel=wild.groups.find(g=>g.kind==='squirrel'&&!g.seasons).animals[0];
  const at={x:squirrel.ox+60,z:squirrel.oz};
  const clock=stand(wild,at,.1);
  // A quarter turn to a spot one turning radius away at full speed.
  const target={x:squirrel.x+2.6/5,z:squirrel.z};
  Object.assign(squirrel,{heading:0,moving:true,tx:target.x,tz:target.z,urge:10});
  stand(wild,at,1,clock);
  assert.ok(!squirrel.moving&&far(squirrel,target)<.12,'slowed, arrived and paused');
});

test('a squirrel left alone scampers up its trunk now and then, and a sparrow flits to another patch of grass',()=>{
  const {wild}=wildlife({sites:false});wild.setTime('day');
  const squirrel=wild.groups.find(g=>g.kind==='squirrel'&&!g.seasons).animals[0],states=new Set();
  const clock={t:0};
  for(let i=0;i<240&&!(states.has('cling')&&states.has('descend')&&squirrel.state==='idle');i++){stand(wild,{x:squirrel.ox+60,z:squirrel.oz},.25,clock);states.add(squirrel.state);}
  assert.ok(states.has('climb')&&states.has('cling')&&squirrel.state==='idle',`up and down again (${[...states]})`);
  const sparrow=wild.groups.find(g=>g.kind==='sparrow').animals[0],home={x:sparrow.hx,z:sparrow.hz};
  let flew=false;
  for(let i=0;i<240&&!flew;i++){stand(wild,{x:home.x+40,z:home.z},.25,clock);flew=sparrow.state==='fly';}
  assert.ok(flew,'took a short flight');
  stand(wild,{x:home.x+40,z:home.z},4,clock);
  assert.ok(sparrow.state!=='fly'&&far(sparrow,home)<12&&placed.habitat.lawn(sparrow.x,sparrow.z,.5),'and came down on the lawn near home');
});

test('a warm edge on each animal is brighter at dusk, so dark ones stand off the grass',()=>{
  const {scene,wild}=wildlife({sites:false});
  const material=scene.children.find(o=>o.isInstancedMesh).material;
  wild.setTime('day');const day=material.userData.rim.value.r;
  wild.setTime('dusk');const dusk=material.userData.rim.value.r;
  assert.ok(dusk>day&&dusk<.3,`${day} by day, ${dusk} at dusk`);
});

test('a chipmunk dashes for its hole and comes out again when the walker has gone',()=>{
  const {wild}=wildlife({sites:false});wild.setTime('day');
  const group=wild.groups.find(g=>g.kind==='chipmunk'),chipmunk=group.animals[0];
  const [hx,hz]=group.hole,from=Math.atan2(chipmunk.x-hx,chipmunk.z-hz);
  const walker={x:chipmunk.x+Math.sin(from)*4,z:chipmunk.z+Math.cos(from)*4},clock={t:0};
  for(let i=0;i<12&&!chipmunk.hidden;i++){stand(wild,walker,.25,clock);assert.equal(inBuilding(chipmunk.x,chipmunk.z),false);}
  assert.ok(chipmunk.hidden&&chipmunk.state==='hide','gone to ground');
  stand(wild,{x:walker.x+120,z:walker.z},40,clock);
  assert.ok(!chipmunk.hidden&&chipmunk.state==='idle','out again');
});

test('deer at the edge of the trees look up, then bound off into them with the white tail raised',()=>{
  const {wild}=wildlife({sites:false,season:'autumn'});wild.setTime('dusk');
  const group=wild.groups.find(g=>g.kind==='deer'),doe=group.animals[0],rule=wildlifeKinds.deer;
  const out=Math.atan2(doe.x-group.cover[0],doe.z-group.cover[1]);
  const walker={x:doe.x+Math.sin(out)*(rule.alarm-6),z:doe.z+Math.cos(out)*(rule.alarm-6)},clock=stand(wild,walker,1);
  assert.ok(group.animals.every(a=>a.state==='alert'),'heads up at forty metres');
  let flagged=false;
  for(let i=0;i<60&&!doe.hidden;i++){
    walker.x-=Math.sin(out)*.7;walker.z-=Math.cos(out)*.7;stand(wild,walker,.25,clock);
    flagged||=doe.flap>1;
    assert.ok(far(doe,walker)>8,'never close to the walker');assert.equal(inBuilding(doe.x,doe.z),false);
  }
  assert.ok(flagged,'the flag went up');
  assert.ok(doe.hidden,'gone into the trees');
  stand(wild,{x:walker.x+400,z:walker.z},200,clock);
  assert.ok(group.animals.every(a=>!a.hidden&&far(a,{x:a.ox,z:a.oz})<1),'back at the edge later');
});

test('a beaver swims its beat, and slaps and dives when someone comes close',()=>{
  const {wild}=wildlife({sites:false});wild.setTime('dusk');
  const group=wild.groups.find(g=>g.kind==='beaver'),beaver=group.animals[0];
  const shore=terrain.waterSample.shoreAt(beaver.x,beaver.z),clock=stand(wild,{x:beaver.x+80,z:beaver.z+80},20);
  assert.ok(far(beaver,{x:beaver.ox,z:beaver.oz})>2&&beaver.wake>.2,'swimming with a wake');
  assert.ok(terrain.waterAt(beaver.x,beaver.z),'on the water');
  stand(wild,{x:beaver.x+6,z:beaver.z},1,clock);
  assert.ok(beaver.hidden&&beaver.state==='under','dived');
  assert.ok(shore.distance>=0);
});

test('now and then a skein of geese crosses the sky, high over every roof',()=>{
  const {scene,wild,voices}=wildlife({sites:false});wild.setTime('day');
  const skein=wild.groups.find(g=>g.kind==='skein'),walker={x:0,z:20},clock={t:0};
  let seen=0,lowest=Infinity;
  for(let i=0;i<300;i++){
    stand(wild,walker,1,clock);
    if(skein.animals.some(a=>!a.hidden)){
      seen++;
      for(const a of skein.animals)if(!a.hidden)lowest=Math.min(lowest,a.y-hAt(Math.max(-1000,Math.min(900,a.x)),Math.max(-500,Math.min(1190,a.z))));
    }
  }
  assert.ok(seen>40&&seen<240,`overhead for ${seen} of 300 seconds`);
  assert.ok(lowest>60,`at least 60 m up (${lowest.toFixed(0)} m)`);
  assert.ok(voices.some(v=>v.kind==='goose'),'they call as they pass');
  // They are drawn in the goose mesh and add no draw call of their own.
  assert.ok(!scene.children.some(o=>o.name==='Canada geese in flight'));
});

test('birds put up by the walker never fly through a building, and nothing waits on a path',()=>{
  const {wild}=wildlife({sites:false,season:'winter'});wild.setTime('day');
  const clock={t:0},onPaving=new Map(),flew=new Set();
  // Walk the length of the Academic Quad and on past Founders and Green Hall.
  const route=[[-60,-40],[9,-45],[58,9],[-38,33],[-121,44]];
  for(let leg=1;leg<route.length;leg++){
    const [ax,az]=route[leg-1],[bx,bz]=route[leg],length=Math.hypot(bx-ax,bz-az);
    for(let s=0;s<length;s+=1.4/4){
      stand(wild,{x:ax+(bx-ax)*s/length,z:az+(bz-az)*s/length},.25,clock);
      for(const g of [...wild.groups,...wild.company]){
        if(!g.active||g.kind==='skein'||g.site||g.company&&!g.placed)continue;
        for(const a of g.animals){
          if(a.state==='fly')flew.add(a.kind);
          if(a.hidden||a.state==='climb'||a.state==='cling'||a.state==='descend')continue;
          assert.equal(placed.habitat.underRoof(a.x,a.z)&&a.y<hAt(a.x,a.z)+30,false,`${a.kind} inside a building`);
          if(onPath(a.x,a.z))onPaving.set(a,(onPaving.get(a)??0)+.25);else onPaving.delete(a);
          assert.ok((onPaving.get(a)??0)<20,`${a.kind} stood on the path for twenty seconds`);
        }
      }
    }
  }
  assert.ok(flew.has('sparrow')||flew.has('junco'),`small birds were put up (${[...flew]})`);
});

test('the heron lifts off for another shore and croaks as it goes',()=>{
  const {wild,voices}=wildlife({sites:false});wild.setTime('day');
  const group=wild.groups.find(g=>g.kind==='heron'),heron=group.animals[0],home=group.perches[0];
  const walker={x:heron.x-12,z:heron.z},clock=stand(wild,walker,2);
  assert.equal(heron.state,'fly');assert.ok(voices.some(v=>v.kind==='heron'));
  assert.ok(heron.y>hAt(heron.x,heron.z)||terrain.waterAt(heron.x,heron.z));
  stand(wild,walker,90,clock);
  assert.equal(heron.state,'idle');
  assert.ok(far(heron,home)>100,'on a different shore');
  assert.ok(group.perches.some(p=>far(heron,p)<1));
});

test('swans paddle away over the water and never climb the bank',()=>{
  const {wild}=wildlife({sites:false});wild.setTime('day');
  const swan=wild.groups.find(g=>g.kind==='swan').animals[0];
  const walker={x:swan.x+6,z:swan.z},gap=far(swan,walker);
  stand(wild,walker,6);
  assert.ok(far(swan,walker)>gap+3);assert.ok(terrain.waterAt(swan.x,swan.z));
});

test('reduced motion keeps every animal in its place however close the walker comes',()=>{
  let reduced=true;
  const {wild}=wildlife({sites:false,reducedMotion:()=>reduced});wild.setTime('day');
  for(const kind of ['goose','squirrel','robin','turkey','heron','sparrow','crow','jay']){
    const animal=wild.groups.find(g=>g.kind===kind).animals[0],home={x:animal.x,y:animal.y,z:animal.z};
    stand(wild,{x:animal.x+2,z:animal.z+1},3);
    assert.equal(animal.state,'idle',kind);
    assert.deepEqual({x:animal.x,y:animal.y,z:animal.z},home,`${kind} stayed put`);
  }
  wild.setTime('dusk');
  const rabbit=wild.groups.find(g=>g.kind==='cottontail').animals[0],form={x:rabbit.x,z:rabbit.z};
  stand(wild,{x:rabbit.x+2,z:rabbit.z},3);
  assert.deepEqual({x:rabbit.x,z:rabbit.z},form);
  for(const kind of ['deer','beaver']){
    const animal=wild.groups.find(g=>g.kind===kind).animals[0],home={x:animal.x,z:animal.z};
    stand(wild,{x:animal.x+3,z:animal.z+2},3);
    assert.ok(animal.state==='idle'&&!animal.hidden,kind);assert.deepEqual({x:animal.x,z:animal.z},home,`${kind} stayed put`);
  }
  // No skein crosses the sky.
  stand(wild,{x:0,z:0},200);
  assert.ok(wild.groups.find(g=>g.kind==='skein').animals.every(a=>a.hidden));
  wild.setTime('day');
  const chipmunk=wild.groups.find(g=>g.kind==='chipmunk').animals[0],burrow={x:chipmunk.x,z:chipmunk.z};
  stand(wild,{x:chipmunk.x+2,z:chipmunk.z},3);
  assert.ok(chipmunk.state==='idle'&&!chipmunk.hidden);assert.deepEqual({x:chipmunk.x,z:chipmunk.z},burrow);
  // Turning the setting on while animals are fleeing sends them home at once.
  reduced=false;wild.setTime('day');
  const flock=wild.groups.find(g=>g.kind==='goose'),goose=flock.animals[0],walker={x:goose.x+4,z:goose.z+4};
  const clock=stand(wild,walker,3);
  assert.ok(flock.animals.some(a=>a.state!=='idle'));
  reduced=true;stand(wild,walker,.5,clock);
  assert.ok(flock.animals.every(a=>a.state==='idle'&&a.x===a.ox&&a.z===a.oz));
});

test('only the kinds in season are drawn, and a change of season or hour takes effect at once',()=>{
  const {scene,wild}=wildlife({sites:false,season:'winter'});
  const drawn=()=>new Set(scene.children.filter(o=>o.visible&&(o.isPoints||o.count>0)).map(o=>o.name));
  const swan=wild.groups.find(g=>g.kind==='swan'),goose=wild.groups.find(g=>g.kind==='goose');
  const at={x:(swan.x+goose.x)/2,z:(swan.z+goose.z)/2};
  const look=()=>{camera.position.set(at.x,400,at.z);camera.rotation.set(-Math.PI/2,0,0);camera.updateMatrixWorld(true);wild.update(1/60,1,camera,at,'high');return drawn();};
  wild.setTime('day');
  let seen=look();
  assert.equal(wild.season,'winter');
  assert.ok(seen.has('Canada goose')&&!seen.has('Mute swan')&&!seen.has('Mallard')&&!seen.has('American robin')&&!seen.has('Fireflies'));
  wild.setSeason('summer');seen=look();
  assert.ok(seen.has('Canada goose')&&seen.has('Mute swan'));
  wild.setTime('night',{hour:22});seen=look();
  assert.ok(!seen.has('Canada goose')&&!seen.has('Mute swan'));
  wild.setSeason('nonsense');assert.equal(wild.season,'summer');
});

test('voices name a kind and a place and nothing makes a sound itself',()=>{
  const {wild,voices}=wildlife({sites:false,season:'spring'});
  const pond=wild.groups.find(g=>g.kind==='frog');
  wild.setTime('dusk');stand(wild,{x:pond.x+20,z:pond.z},40);
  assert.ok(voices.some(v=>v.kind==='frog'),'frogs by a pond on a spring evening');
  for(const v of voices)assert.ok(wildlifeVoices.includes(v.kind)&&Number.isFinite(v.x)&&Number.isFinite(v.z));
  const source=['wildlife.js','wildlife-habitat.js','wildlife-models.js','wildlife-rules.js','wildlife-site-models.js']
    .map(name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8')).join('\n');
  assert.doesNotMatch(source,/AudioContext|new Audio|fetch\(|XMLHttpRequest|\.mp3|\.ogg|\.glb|\.png|\.jpg/);
});

test('a graphics level decides how many animals are shown and moved',()=>{
  assert.ok(wildlifeLevels.low.share<wildlifeLevels.auto.share&&wildlifeLevels.auto.share<=wildlifeLevels.high.share);
  assert.ok(wildlifeLevels.low.steps<wildlifeLevels.auto.steps&&wildlifeLevels.auto.steps<wildlifeLevels.high.steps);
  const {scene,wild}=wildlife({sites:false});wild.setTime('day');
  const at={x:-209,z:180},count=grade=>{
    camera.position.set(at.x,250,at.z);camera.rotation.set(-Math.PI/2,0,0);camera.updateMatrixWorld(true);
    wild.update(1/60,1,camera,at,grade);
    return scene.children.reduce((n,o)=>n+(o.isInstancedMesh&&o.visible?o.count:0),0);
  };
  const low=count('low'),high=count('high');
  assert.ok(low>0&&low<high*.7,`${low} of ${high}`);
});

test('each animal is a small model made in code, no taller than the animal',()=>{
  const tallest={goose:.95,swan:1,mallard:.4,heron:1.4,squirrel:.4,robin:.25,hawk:.3,cottontail:.3,turkey:1,sparrow:.18,crow:.4,deer:1.9,beaver:.25};
  for(const kind of modeledKinds){
    const geometry=wildlifeGeometry(kind),triangles=geometry.attributes.position.count/3;
    assert.ok(triangles>=40&&triangles<=220,`${kind}: ${triangles} triangles`);
    assert.ok(geometry.attributes.position.array.every(Number.isFinite));
    geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox;
    assert.ok(max.y-min.y<=tallest[kind],`${kind} stands ${(max.y-min.y).toFixed(2)} m`);
  }
});

test('the site data keeps only a place, a kind and a bench\'s own name',()=>{
  const kinds={beaver:['stump','gnawed-tree','felled-tree'],birdHouses:['bird-house'],benches:['bench','stone-bench','stone-seat','log-seat']};
  assert.deepEqual(Object.keys(wildlifeSites).sort(),Object.keys(kinds).sort());
  const [west,north,east,south]=geo.bounds;
  for(const [layer,rows] of Object.entries(wildlifeSites)){
    assert.ok(rows.length>0,layer);
    for(const row of rows){
      assert.deepEqual(Object.keys(row).sort(),layer==='benches'?['kind','name','x','z']:['kind','x','z'],layer);
      assert.ok(Number.isFinite(row.x)&&Number.isFinite(row.z)&&row.x>west&&row.x<east&&row.z>north&&row.z<south,'on the map');
      assert.ok(kinds[layer].includes(row.kind),row.kind);
    }
  }
  for(const bench of wildlifeSites.benches){
    assert.equal(typeof bench.name,'string');
    assert.ok(bench.name.length>3&&bench.name.length<40);
    assert.doesNotMatch(bench.name,/@|https?:|\d{3}/);
  }
  const text=readFileSync(new URL('../dist/wildlife-sites.js',import.meta.url),'utf8');
  assert.doesNotMatch(text,/creator|editor|username|globalid|objectid|notes?"|photo|https?:|@/i);
});

test('recorded sites are modelled on free ground and add two meshes',()=>{
  const {scene,wild}=wildlife();
  for(const [layer,rows] of Object.entries(wildlifeSites)){
    assert.equal(wild.sites.placed[layer].length,rows.length,layer);
    for(const site of wild.sites.placed[layer]){
      assert.ok(!terrain.waterAt(site.x,site.z)&&!inBuilding(site.x,site.z),`${layer} on dry open ground`);
    }
  }
  assert.equal(wild.sites.meshes.length,2);
  for(const mesh of wild.sites.meshes){
    assert.ok(scene.children.includes(mesh)&&mesh.name);
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  }
});

for(const [name,place] of [['the tower start view',()=>{const t=geo.landmarks.find(p=>p.id==='galen-stone-tower');return {at:t.arrival,target:[t.x,14,t.z]};}],
  ['the Academic Quad',()=>({at:[9,-45],target:[-30,0,-40]})]])
test(`wildlife adds at most 20,000 triangles and 8 draw calls to ${name}`,()=>{
  const {at:[x,z],target}=place();
  const view=new T.PerspectiveCamera(60,16/9,.18,3200),frustum=new T.Frustum();
  view.position.set(x,terrain.groundHeight(x,z)+2.3,z);view.lookAt(target[0],view.position.y+target[1],target[2]);view.updateMatrixWorld(true);
  frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
  let worst={calls:0,triangles:0};
  for(const season of seasons){
    const {scene,wild}=wildlife({season});
    scene.updateMatrixWorld(true);
    for(const phase of phases){
      wild.setTime(phase);wild.update(1/60,1,view,{x,z},'high');
      let calls=0,triangles=0;
      scene.traverseVisible(o=>{
        if(!(o.isMesh||o.isPoints)||(o.frustumCulled&&!frustum.intersectsObject(o)))return;
        if(o.isInstancedMesh&&!o.count)return;
        calls++;
        if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);
      });
      assert.ok(calls<=8,`${season} ${phase}: ${calls} draw calls`);
      assert.ok(triangles<=20000,`${season} ${phase}: ${triangles} triangles`);
      if(calls>worst.calls||triangles>worst.triangles)worst={calls:Math.max(calls,worst.calls),triangles:Math.max(triangles,worst.triangles)};
    }
  }
  assert.ok(worst.calls>0,'something is drawn from the tower');
});
