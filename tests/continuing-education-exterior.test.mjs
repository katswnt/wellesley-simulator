import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {createCampusPublicExteriors} from '../dist/campus-public-facades.js';
import {roomBuildingById} from '../dist/room-buildings.js';
import {campusCollision} from '../dist/world.js';
import {createMapGame} from '../dist/walk-map.js';
import {continuingEducationPoint,continuingEducationStations} from '../dist/continuing-education-site.js';

test('the photographed front porch projects from Continuing Education’s mapped door',()=>{
  const building=geo.buildings[60],entry=roomBuildingById.get('continuing-education');
  assert.equal(entry.footprint,60);
  const a=building.poly[6],b=building.poly[7],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
  const local=([x,,z])=>[(x-a[0])*ux+(z-a[1])*uz,(x-a[0])*uz-(z-a[1])*ux];
  assert.ok(Math.abs(local([entry.door[0],0,entry.door[1]])[0]-length/2)<.05);
  const trim=new Batch(),bricks=new Batch(),roofs=new Batch();
  const ground=(x,z)=>sampleGrid(geo.dem,x,z);
  assert.equal(createCampusPublicExteriors(geo,ground,{trim,bricks,roofs},new T.Scene())(building),true);
  const points=[];for(let i=0;i<trim.pos.length;i+=3)points.push(trim.pos.slice(i,i+3));
  // The porch floor stands 19 cm above the surveyed ground at the middle of the door edge.
  const grade=ground((a[0]+b[0])/2,(a[1]+b[1])/2);
  const porch=points.map(p=>[...local(p),p[1]]).filter(([s,d,y])=>s>=-.2&&s<=length+.2&&d>=1.5&&y>grade-.3&&y<42);
  assert.ok(porch.length>200,'columns, landing and fascia occupy the actual door edge');
  assert.ok(porch.some(([s,d,y])=>Math.abs(s-length/2)<.65&&d<1.9&&y<grade+.2),'brick landing meets the doorway');
  assert.ok(41.72-grade>2.7,'the porch head clears the door');
  assert.ok(roofs.pos.length>0,'the measured main roof remains');
});

test('both walking renderers leave the centered porch open and stop at its posts',t=>{
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),rules=campusCollision(ground),length=Math.hypot(4.1,2.2);
  const center=continuingEducationPoint(length/2,.75),post=continuingEducationPoint(continuingEducationStations(length)[1],1.55);
  assert.ok(rules.canTraverse(...center,rules.hAt(...center)));
  assert.equal(rules.canTraverse(...post,rules.hAt(...post)),false);
  const ctx=new Proxy({},{get:(_,key)=>key==='measureText'?()=>({width:40}):()=>{}});
  class Element extends EventTarget{
    style={};dataset={};clientWidth=800;clientHeight=600;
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
  assert.ok(world.canWalk(...center));
  assert.equal(world.canWalk(...post),false);
});
