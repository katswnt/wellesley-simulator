import test from 'node:test';
import assert from 'node:assert/strict';
import {batesCourtyardLevel,batesCourtyardTables} from '../dist/bates-courtyard-site.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {createMapGame} from '../dist/walk-map.js';
import {campusCollision} from '../dist/world.js';

const ground=(x,z)=>sampleGrid(geo.dem,x,z);
const court=campusCollision(ground);

test('the Bates turnaround joins the level roof courtyard on foot',()=>{
  const z=121;
  let previous=court.hAt(446,z);
  for(let x=446;x>=414;x-=.1){
    const y=court.hAt(x,z);
    assert.ok(court.canTraverse(x,z,previous),`east approach at ${x},${z}`);
    assert.ok(Math.abs(y-previous)<.08,`continuous approach grade at ${x},${z}`);
    if(x<445)assert.ok(court.rooted(x,z),`paved approach at ${x},${z}`);
    previous=y;
  }
  assert.equal(previous,batesCourtyardLevel);
});

test('the service yard stays below the Bates roof and the courtyard edges block',()=>{
  const service=[404,120], deck=[418,120];
  assert.ok(court.canTraverse(...service));
  assert.ok(court.hAt(...deck)-court.hAt(...service)>4);
  assert.equal(court.hAt(...service),ground(...service));
  for(const p of [[411.1,120],[429,107],[433,106.8],[421,101],[424,109],
    ...batesCourtyardTables.map(({x,z})=>[x,z])]){
    assert.equal(court.canTraverse(...p,batesCourtyardLevel),false);
  }
  assert.equal(court.canTraverse(...deck,court.hAt(...service)),false);
});

test('the canvas walking map keeps the east route open and the west edge closed',t=>{
  const ctx=new Proxy({},{get:(_,key)=>key==='measureText'?()=>({width:40}):()=>{}});
  class Element extends EventTarget{
    style={};dataset={};clientWidth=800;clientHeight=600;
    setAttribute(){}append(){}replaceChildren(){}remove(){}getContext(){return ctx;}
  }
  const doc=new Element();doc.body=new Element();doc.createElement=()=>new Element();
  const win=new EventTarget();win.matchMedia=()=>new EventTarget();
  for(const [key,value] of Object.entries({
    document:doc,window:win,Path2D:class{moveTo(){}lineTo(){}closePath(){}}
  })){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  const {game,world}=createMapGame(new Element(),geo);
  t.after(()=>game.dispose());
  for(let x=440;x>=414;x-=.25)assert.ok(world.canWalk(x,121));
  assert.ok(world.canWalk(404,120));
  assert.equal(world.canWalk(411.1,120),false);
  assert.equal(world.canWalk(429,107),false);
  assert.equal(world.canWalk(421,101),false);
  assert.equal(world.canWalk(424,109),false);
});
