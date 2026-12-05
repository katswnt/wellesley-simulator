import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {Batch} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {createResidenceExteriors} from '../dist/residence-exteriors.js';
import {createGame} from '../dist/game.js';
import {createMapGame} from '../dist/walk-map.js';
import {entrancePortals,nearestPortal} from '../dist/room-directory.js';
import {crossesThreshold} from '../dist/walk-in.js';
import {createLakeHouseEntry,lakeHouseEntry,lakeHousePoint,lakeHousePortal} from '../dist/lake-house-entry-site.js';
import {createLakeHouseEastApproach,lakeHouseEastPoint,lakeHouseEastPortal} from '../dist/lake-house-east-site.js';

const scene=new T.Scene(),ground=buildTerrain(scene,geo).groundHeight;
const collision=campusCollision(ground),entry=createLakeHouseEntry(ground),p=lakeHousePoint;
const portal=entrancePortals.find(candidate=>candidate.door===lakeHousePortal.door);
const eastPortal=entrancePortals.find(candidate=>candidate.door===lakeHouseEastPortal.door);

function houseTrim(){
  const parts=Object.fromEntries(['bricks','trim','roofs','gothicWindows','roundWindows','plainWindows'].map(key=>[key,new Batch()]));
  assert.ok(createResidenceExteriors(geo,ground,parts)(geo.buildings[50]));
  const mesh=parts.trim.mesh(new T.Scene());
  mesh.updateMatrixWorld(true);
  return mesh;
}
test('Lake House’s lakeside stair, landing and raised walk meet the rendered arch',()=>{
  const mesh=houseTrim();
  for(const {s0,s1,d0,d1} of entry.panels)for(const f of [.22,.72]){
    const point=p((s0+s1)/2,d0+(d1-d0)*f),y=collision.hAt(...point),[x,z]=point;
    const hit=new T.Raycaster(new T.Vector3(x,y+.23,z),new T.Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert.ok(hit&&Math.abs(hit.point.y-y)<.002,`footing and mesh differ at ${point}`);
  }
  assert.equal(collision.hAt(...portal.arrival),lakeHouseEntry.floor);
  assert.equal(collision.hAt(...portal.door),lakeHouseEntry.floor);
  const [x,z]=portal.arrival,[dx,dz]=portal.door;
  const forward=new T.Vector3(dx-x,0,dz-z).normalize();
  const hit=new T.Raycaster(new T.Vector3(x,lakeHouseEntry.floor+1.56,z),forward).intersectObject(mesh)[0];
  assert.ok(hit&&Math.hypot(hit.point.x-dx,hit.point.z-dz)<.027,'door leaf is at the registered threshold');
});

test('Lake House’s covered east entry meets the road without a riser',()=>{
  const mesh=houseTrim(),east=createLakeHouseEastApproach(ground);
  for(const s of [-.66,0,.66])for(const d of [.10,1.3,2.4,4.15,6.8]){
    const [x,z]=lakeHouseEastPoint(s,d),y=collision.hAt(x,z);
    const hit=new T.Raycaster(new T.Vector3(x,y+.20,z),new T.Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert.ok(hit&&Math.abs(hit.point.y-y)<.032,'east approach surface meets its walking height');
  }
  const [x,z]=eastPortal.arrival,[dx,dz]=eastPortal.door;
  const forward=new T.Vector3(dx-x,0,dz-z).normalize();
  const hit=new T.Raycaster(new T.Vector3(x,east.sill+1.52,z),forward).intersectObject(mesh)[0];
  assert.ok(hit&&Math.hypot(hit.point.x-dx,hit.point.z-dz)<.16,'glazed leaf on its registered wall');
  assert.equal(nearestPortal(...lakeHouseEastPortal.arrival),eastPortal);
  assert.equal(nearestPortal(...lakeHousePortal.arrival),portal);
});

function browser(t){
  const ctx=new Proxy({measureText:()=>({width:40})},{get:(obj,key)=>obj[key]??(()=>{})});
  class Element extends EventTarget{
    style={};dataset={};clientWidth=390;clientHeight=844;
    setAttribute(){}append(){}replaceChildren(){}remove(){}getContext(){return ctx;}
  }
  const doc=new Element();doc.body=new Element();doc.createElement=()=>new Element();
  const win=new EventTarget();win.matchMedia=()=>new EventTarget();
  const globals={document:doc,window:win,Path2D:class{moveTo(){}lineTo(){}closePath(){}}};
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  return new Element();
}

for(const mode of ['3D','Canvas'])test(mode+' connects the lakeside and covered east doors and keeps their rails solid',t=>{
  const element=browser(t);
  const game=mode==='3D'?createGame({
    scene,camera:new T.PerspectiveCamera(),renderer:{domElement:element},geo:collision.walkingGeo,
    groundHeight:collision.hAt,passageAt:collision.passageAt,canTraverse:collision.canTraverse,
  }):createMapGame(element,geo).game;
  t.after(()=>game.dispose());
  function follow([start,...targets],atDoor=portal){
    game.start({x:start[0],z:start[1],yaw:Math.atan2(targets[0][0]-start[0],targets[0][1]-start[1])});
    let frame=0,maxStep=0,entered=false;
    for(const [x,z] of targets){
      let remaining=Infinity;
      for(let i=0;i<340;i++){
        const before=game.state,dx=x-before.x,dz=z-before.z;
        remaining=Math.hypot(dx,dz);
        if(remaining<.10)break;
        const c=Math.cos(before.yaw),s=Math.sin(before.yaw);
        game.setTouchMove((-dx*c+dz*s)/remaining,(dx*s+dz*c)/remaining);
        game.update(1/60,++frame/60);
        const now=game.state;
        assert.equal(now.airborne,false);
        maxStep=Math.max(maxStep,Math.abs(now.y-before.y));
        if(nearestPortal(now.x,now.z)===atDoor&&crossesThreshold(atDoor,before,now))entered=true;
      }
      if(remaining>=.10)return null;
    }
    return {entered,maxStep};
  }
  const north=[p(7.5,3.4),p(5.4,2.6),p(4.93,1.07),p(0,1.07),p(0,.54)];
  const south=[p(-15.5,3.45),p(-13.7,2.55),p(-13.1,1.05),p(-.19,1.05),p(0,1.18),p(0,.54)];
  for(const route of [north,south]){
    const approach=follow(route),returning=follow([...route].reverse());
    assert.ok(approach?.entered);
    assert.ok(returning&&!returning.entered);
    if(mode==='3D')assert.ok(approach.maxStep<.24&&returning.maxStep<.24);
  }
  assert.ok(follow([portal.arrival,p(0,.54)])?.entered);
  assert.equal(follow([p(0,1.15),p(0,2.65)]),null);
  assert.equal(follow([p(6,3.45),p(-6,3.45)])?.entered,false);
  const east=lakeHouseEastPoint,route=[8.8,6.9,3.0,1.6,.52].map(d=>east(0,d));
  const approach=follow(route,eastPortal),returning=follow(route.slice().reverse(),eastPortal);
  assert.ok(approach?.entered);
  assert.ok(returning&&!returning.entered);
  if(mode==='3D')assert.ok(approach.maxStep<.07&&returning.maxStep<.07);
  for(const side of [-1,1])assert.equal(follow([east(0,1.6),east(side*1.71,1.6)],eastPortal),null);
});
