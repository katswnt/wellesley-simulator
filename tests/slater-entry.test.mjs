import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {Batch} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {createCampusHouseExteriors} from '../dist/campus-house-exteriors.js';
import {createGame} from '../dist/game.js';
import {createMapGame} from '../dist/walk-map.js';
import {entrancePortals,nearestPortal} from '../dist/room-directory.js';
import {crossesThreshold} from '../dist/walk-in.js';
import {createSlaterEntry,slaterEntry,slaterPoint,slaterDoor,slaterArrival} from '../dist/slater-entry-site.js';

const scene=new T.Scene(),terrain=buildTerrain(scene,geo),ground=terrain.groundHeight;
const walk=campusCollision(ground),porch=createSlaterEntry(ground),s=slaterEntry.center;
const portal=entrancePortals.find(p=>p.building.id==='slater-international-center');

test('Slater’s four risers join the drawn patio and deck to the door sill',()=>{
  const parts=Object.fromEntries(['bricks','trim','roofs'].map(key=>[key,new Batch()]));
  assert.ok(createCampusHouseExteriors(geo,ground,parts)(geo.buildings[63]));
  // The deck and steps are trim; the patio is laid with the brick texture.
  const meshes=['trim','bricks'].map(key=>parts[key].mesh(new T.Scene()));
  for(const mesh of meshes)mesh.updateMatrixWorld(true);
  const stations=[.55,1.55,...porch.treads.map(tread=>(tread.front+tread.back)/2),3.36,4.3,5.3,6.6,8.2,8.95];
  // The steps lie mostly north of the door: they end 0.83 m south of its middle.
  for(const offset of [-1,0,.7])for(const d of stations){
    const [x,z]=slaterPoint(s+offset,d),y=walk.hAt(x,z);
    const hits=new T.Raycaster(new T.Vector3(x,y+.3,z),new T.Vector3(0,-1,0)).intersectObjects(meshes);
    assert.ok(hits.length&&Math.abs(hits[0].point.y-y)<.002,`footing and mesh differ at ${offset}, ${d}`);
  }
  const descending=[porch.floor,...porch.treads.map(tread=>tread.top),porch.toe];
  assert.equal(descending.length,5);
  for(let i=1;i<descending.length;i++){
    assert.ok(descending[i-1]-descending[i]>.15&&descending[i-1]-descending[i]<.19);
  }
  assert.deepEqual(portal.door,slaterDoor);
  assert.deepEqual(portal.arrival,slaterArrival);
  assert.equal(walk.hAt(...portal.door),porch.floor);
});

function browser(t){
  const context=new Proxy({measureText:()=>({width:40})},{get:(obj,key)=>obj[key]??(()=>{})});
  class Element extends EventTarget{
    style={};dataset={};clientWidth=390;clientHeight=844;
    setAttribute(){}append(){}replaceChildren(){}remove(){}getContext(){return context;}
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

for(const mode of ['3D','Canvas'])test(mode+' follows the Slater steps to the door and keeps both stair rails solid',t=>{
  const element=browser(t);
  const game=mode==='3D'?createGame({
    scene,camera:new T.PerspectiveCamera(),renderer:{domElement:element},
    geo:walk.walkingGeo,groundHeight:walk.hAt,passageAt:walk.passageAt,canTraverse:walk.canTraverse
  }):createMapGame(element,geo).game;
  t.after(()=>game.dispose());
  const station=d=>slaterPoint(s,d);
  function follow(start,end){
    const [x,z]=start,[tx,tz]=end;
    game.start({x,z,yaw:Math.atan2(tx-x,tz-z)});
    game.setTouchMove(0,1);
    let entered=false,maxStep=0;
    for(let i=1;i<=220;i++){
      const before=game.state;
      game.update(1/60,i/60);
      const now=game.state;
      maxStep=Math.max(maxStep,Math.abs(now.y-before.y));
      assert.equal(now.airborne,false);
      if(nearestPortal(now.x,now.z)===portal&&crossesThreshold(portal,before,now))entered=true;
      if(Math.hypot(now.x-tx,now.z-tz)<.09)return {entered,maxStep};
    }
    return null;
  }
  const up=follow(station(11.1),station(.55));
  assert.ok(up?.entered);
  const down=follow(station(.55),station(11.1));
  assert.ok(down);
  if(mode==='3D')assert.ok(up.maxStep<.19&&down.maxStep<.19);
  for(const side of [-1,1])assert.equal(follow(station(2.65),slaterPoint(s+side*3.75,2.65)),null);
});
