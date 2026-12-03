import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {foundersTerrainHeight} from '../dist/campus-stairs.js';
import {campusCollision} from '../dist/world.js';
import {createMapGame} from '../dist/walk-map.js';
import {acornsPoint,acornsFloor,acornsTerraceHeight,acornsTerraceMap,acornsTerraceRails} from '../dist/acorns-lakeside-site.js';

const ground=(x,z)=>foundersTerrainHeight((u,v)=>sampleGrid(geo.dem,u,v),x,z);
const walk=campusCollision(ground),floor=acornsFloor(ground);
const at=(s,d)=>acornsPoint(s,d);

test('Acorns stair climbs from the lake lawn onto the terrace',()=>{
  const points=[4.18,3.9,3.5,3.1,2.7,2.4].map(d=>at(5.7,d));
  const heights=points.map(([x,z])=>walk.hAt(x,z));
  assert.equal(heights.at(-1),floor);
  for(let i=1;i<heights.length;i++){
    assert.ok(heights[i]>=heights[i-1]);
    assert.ok(heights[i]-heights[i-1]<.16);
  }
  for(const [x,z] of points)assert.ok(walk.canTraverse(x,z,walk.hAt(x,z)));
  assert.equal(acornsTerraceHeight(...at(8,1),ground),floor);
});

test('Acorns guard blocks the lake edge except at the stair opening',()=>{
  assert.ok(walk.solid(...at(8,2.55),.05,floor));
  assert.ok(walk.solid(...at(2,2.55),.05,floor));
  assert.ok(!walk.solid(...at(5.7,2.55),.05,floor));
  assert.ok(walk.canTraverse(...at(8,1),floor));
});

test('phone Canvas draws the Acorns terrace and follows its rail opening',t=>{
  const ctx=new Proxy({},{get:(_,key)=>key==='measureText'?()=>({width:40}):()=>{}});
  class Element extends EventTarget{
    style={};dataset={};clientWidth=390;clientHeight=844;
    setAttribute(){}append(){}replaceChildren(){}remove(){}getContext(){return ctx;}
  }
  const doc=new Element();doc.body=new Element();doc.createElement=()=>new Element();
  const win=new EventTarget();win.matchMedia=()=>new EventTarget();
  for(const [key,value] of Object.entries({document:doc,window:win,Path2D:class{moveTo(){}lineTo(){}closePath(){}}})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  const {game,world}=createMapGame(new Element(),geo);t.after(()=>game.dispose());
  assert.equal(acornsTerraceMap.length,2);
  assert.equal(acornsTerraceRails.length,4);
  for(const d of [4.18,3.5,2.7,2.4])assert.ok(world.canWalk(...at(5.7,d)));
  assert.ok(world.canWalk(...at(8,1)));
  assert.ok(!world.canWalk(...at(8,2.55)));
  assert.ok(!world.canWalk(...at(2,2.55)));
});
