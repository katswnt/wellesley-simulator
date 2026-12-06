import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {Batch} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {createFacultyEastExteriors} from '../dist/faculty-east-exteriors.js';
import {createGame} from '../dist/game.js';
import {createMapGame} from '../dist/walk-map.js';
import {entrancePortals,nearestPortal} from '../dist/room-directory.js';
import {crossesThreshold} from '../dist/walk-in.js';
import {
  createRidgewayEntry,ridgewayEntry,ridgewayPoint,ridgewayPiers,ridgewayDoor,ridgewayArrival,
} from '../dist/ridgeway-entry-site.js';

const scene=new T.Scene(),ground=buildTerrain(scene,geo).groundHeight;
const walk=campusCollision(ground),entry=createRidgewayEntry(ground);
const {center,floor,porchFront}=ridgewayEntry;
const station=(d,s=0)=>ridgewayPoint(center+s,d);
const portal=entrancePortals.find(p=>p.building.id==='ridgeway-apartments');

test('Ridgeway’s paved approach, treads, porch and recessed door agree with the walking surface',()=>{
  const parts=Object.fromEntries(['trim','roofs'].map(key=>[key,new Batch()]));
  assert.ok(createFacultyEastExteriors(geo,ground,parts)(geo.buildings[159]));
  const mesh=parts.trim.mesh(new T.Scene());
  mesh.updateMatrixWorld(true);
  const treadMids=entry.treads.map(({near,far})=>(near+far)/2);
  for(const d of [.5,3.2,...treadMids,6.42,7.3,8.4,9.1,10.3,11.4])for(const offset of [-.78,0,.78]){
    const [x,z]=station(d,offset),y=walk.hAt(x,z);
    const hits=new T.Raycaster(new T.Vector3(x,y+.3,z),new T.Vector3(0,-1,0)).intersectObject(mesh);
    assert.ok(hits.length&&Math.abs(hits[0].point.y-y)<.002,`footing and mesh differ at ${offset}, ${d}`);
  }
  const descending=[floor,...entry.treads.map(step=>step.y),entry.base];
  assert.equal(descending.length,6);
  for(let i=1;i<descending.length;i++){
    assert.ok(descending[i-1]-descending[i]>.11&&descending[i-1]-descending[i]<.21);
  }
  assert.deepEqual(portal.door,ridgewayDoor);
  assert.deepEqual(portal.arrival,ridgewayArrival);
  assert.equal(walk.hAt(...portal.arrival),floor);
  assert.equal(walk.hAt(...portal.door),floor);
  const [x,z]=station(5.2),[dx,dz]=portal.door,y=floor+1.52;
  const forward=new T.Vector3(dx-x,0,dz-z).normalize();
  const hits=new T.Raycaster(new T.Vector3(x,y,z),forward).intersectObject(mesh);
  assert.ok(hits.length&&Math.hypot(hits[0].point.x-dx,hits[0].point.z-dz)<.13,
    'the open arch leads to the recessed rendered door');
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

for(const mode of ['3D','Canvas'])test(mode+' walks between Norfolk Terrace and Ridgeway’s door with solid stairs and piers',t=>{
  const element=browser(t);
  const game=mode==='3D'?createGame({
    scene,camera:new T.PerspectiveCamera(),renderer:{domElement:element},
    geo:walk.walkingGeo,groundHeight:walk.hAt,passageAt:walk.passageAt,canTraverse:walk.canTraverse,
  }):createMapGame(element,geo).game;
  t.after(()=>game.dispose());
  function follow([x,z],[tx,tz],drop=false){
    game.start({x,z,yaw:Math.atan2(tx-x,tz-z)});
    game.setTouchMove(0,1);
    let entered=false,maxStep=0;
    for(let i=1;i<=320;i++){
      const before=game.state;
      game.update(1/60,i/60);
      const now=game.state;
      maxStep=Math.max(maxStep,Math.abs(now.y-before.y));
      if(!drop)assert.equal(now.airborne,false);
      if(nearestPortal(now.x,now.z)===portal&&crossesThreshold(portal,before,now))entered=true;
      if(Math.hypot(now.x-tx,now.z-tz)<.10)return {entered,maxStep};
    }
    return null;
  }
  const up=follow(station(15),station(.53)),down=follow(station(.53),station(15));
  assert.ok(up?.entered);
  assert.ok(down);
  if(mode==='3D')assert.ok(up.maxStep<.23&&down.maxStep<.23);
  assert.ok(follow(portal.arrival,station(.53))?.entered);
  // The single rail, on the low side, stops a walker; the open side steps down to the lawn.
  assert.equal(follow(station(5.4),station(5.4,-2.1)),null);
  assert.ok(follow(station(5.4),station(5.4,2.1),true));
  for(const s of ridgewayPiers.slice(1,-1)){
    assert.equal(follow(ridgewayPoint(s,3.2),ridgewayPoint(s,porchFront+.8)),null);
  }
});
