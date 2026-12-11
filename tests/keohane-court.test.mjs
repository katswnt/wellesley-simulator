import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch,contains} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {addKeohaneDoor} from '../dist/keohane-door.js';
import {keohaneDoor2,keohaneDoorPoint,keohaneDoorFront,keohanePlanter} from '../dist/keohane-door-site.js';
import {nearestPortal} from '../dist/room-directory.js';
import {roomBuildingById} from '../dist/room-buildings.js';
import {crossesThreshold} from '../dist/walk-in.js';
import {campusCollision} from '../dist/world.js';
import {addSurveyWalls,addSurveyRoof} from '../dist/survey-roof.js';
import {beginKeohaneCourt,createKeohaneFloor} from '../dist/keohane-court.js';
import {keohaneBridges,keohanePoint,keohanePassage,keohaneStair} from '../dist/keohane-walk.js';
import {keohaneStairTower} from '../dist/keohane-inner-site.js';

const building=geo.buildings.find(b=>b.name==='Keohane Sports Center');
const ground=(x,z)=>sampleGrid(geo.dem,x,z);
const point=(s,h=0,v=0)=>new THREE.Vector3(...keohanePoint(s,h,v));

test('Keohane’s two distinct overhead links remain open only to a grounded person along the exterior court',()=>{
  const west=geo.paths.find(p=>p.points[0][0]===-477.2&&p.points.at(-1)[0]===-440.2);
  assert.equal(west.kind,'footway');
  let runs=0,active=false;
  for(let s=-1;s<43;s+=.12){
    const {x,z}=point(s),concrete=contains(building.poly,x,z)&&!building.holes.some(r=>contains(r,x,z));
    if(concrete){assert.ok(keohanePassage(x,z,ground(x,z)),String(s));if(!active)runs++;}
    active=concrete;
  }
  assert.equal(runs,2);
  for(const bridge of keohaneBridges){
    const s=(bridge.outer+bridge.inner)/2,{x,z}=point(s);
    assert.ok(!keohanePassage(x,z,bridge.ceiling-.2));
    const side=point(s,0,2.5);assert.ok(!keohanePassage(side.x,side.z,ground(side.x,side.z)));
  }
  const court=point(20);assert.ok(!keohanePassage(court.x,court.z));
});

test('Keohane’s measured walls have true line-of-sight openings, roof overhead and intact jambs',()=>{
  const scene=new THREE.Scene(),surfaces=Object.fromEntries(['modernWall','trim','plainWindows','doors','bricks','roofs'].map(k=>[k,new Batch()]));
  const finish=beginKeohaneCourt(building,ground,surfaces),roofs=new Batch();
  const prefix=[-5,0,0,0,-5,0,0,0,-5];surfaces.doors.pos.push(...prefix);
  surfaces.doors.col.push(...Array(9).fill(1));surfaces.doors.uv.push(...Array(6).fill(0));
  addSurveyWalls(surfaces.modernWall,surfaces.trim,building.roofSurvey,42,'#826956','#bbb6ac');
  addSurveyRoof(roofs,building.roofSurvey,'#888888');
  finish();const meshes=[...Object.values(surfaces),roofs].map(b=>{
    assert.equal(b.uv.length,b.pos.length*2/3);assert.equal(b.col.length,b.pos.length);
    return b.mesh(scene);
  }).filter(Boolean);
  assert.deepEqual(surfaces.doors.pos.slice(0,9),prefix);
  function through(a,b){
    const d=b.clone().sub(a),len=d.length();
    return new THREE.Raycaster(a,d.normalize(),0,len).intersectObjects(meshes);
  }
  for(const bridge of keohaneBridges){
    const lo=Math.min(bridge.outer,bridge.inner)-.7,hi=Math.max(bridge.outer,bridge.inner)+.7;
    const y=bridge.ceiling-1.22;
    assert.deepEqual(through(point(lo,y),point(hi,y)),[]);
    assert.deepEqual(through(point(hi,y,.6),point(lo,y,.6)),[]);
    assert.ok(through(point(lo,y,2.2),point(hi,y,2.2)).length);
    assert.ok(through(point(lo,bridge.ceiling+.8),point(hi,bridge.ceiling+.8)).length);
    const up=through(point((lo+hi)/2,y),point((lo+hi)/2,69));
    assert.ok(Math.abs(up[0].point.y-bridge.ceiling)<.02);
    assert.ok(up.at(-1).point.y>bridge.ceiling+1.7);
  }
  const {steps,height}=createKeohaneFloor(ground,building.holes[0]);
  for(const [a,b,c,d] of steps){
    const mid=[a,b,c,d].reduce((sum,q)=>sum.add(new THREE.Vector3(...q)),new THREE.Vector3()).multiplyScalar(.25);
    const top=height(mid.x,mid.z);
    const tread=through(mid.clone().setY(top+.05),mid.clone().setY(top-.05));
    assert.ok(tread.length&&Math.abs(tread[0].point.y-top)<.005);
  }
});

test('Keohane court stairs meet both landings at ordinary riser heights and the upper court stays continuous',()=>{
  const {height}=createKeohaneFloor(ground,building.holes[0]);
  const {start,end}=keohaneStair;
  const at=(s,v)=>{
    const {x,z}=point(s,0,v);
    return Math.max(height(x,z)??-Infinity,ground(x,z));
  };
  for(const v of [-1.8,-.6,.5]){
    for(let s=start-.4;s<end+.35;s+=.01){
      assert.ok(Math.abs(at(s,v)-at(s+.01,v))<.20,`large riser at station ${s}, across ${v}`);
    }
    assert.ok(at(start-.1,v)-at(end+.1,v)>1.85);
  }
  for(let v=-4;v<.55;v+=.02){
    assert.ok(Math.abs(at(17.3,v)-at(17.3,v+.02))<.04,`upper court seam at ${v}`);
  }
});

test('Keohane door 2 leads to its photographed leaf while the separate access-map entry stays registered',()=>{
  const {height}=createKeohaneFloor(ground,building.holes[0]);
  const {canTraverse}=campusCollision(ground);
  const {door,arrival}=keohaneDoor2;
  const portal=nearestPortal(...arrival),accessible=roomBuildingById.get('keohane-sports-center');
  assert.deepEqual(portal.door,door);
  assert.deepEqual(nearestPortal(...accessible.arrival).door,accessible.door);
  assert.ok(Math.abs(height(...door)-height(...arrival))<.12);
  const atThreshold=keohaneDoorPoint(3,keohaneDoorFront+.31);
  assert.ok(canTraverse(...arrival));
  assert.ok(canTraverse(...atThreshold));
  assert.ok(!canTraverse(...keohaneDoorPoint(3,keohaneDoorFront-.2)));
  const planter=keohanePlanter.reduce(([x,z],[u,v])=>[x+u/4,z+v/4],[0,0]);
  assert.ok(!canTraverse(...planter));
  assert.ok(crossesThreshold(portal,{x:arrival[0],z:arrival[1]},{x:atThreshold[0],z:atThreshold[1],move:'ground'}));

  const scene=new THREE.Scene();
  const batches=Object.fromEntries(['bricks','trim','roofs','doors'].map(k=>[k,new Batch()]));
  addKeohaneDoor(batches,(x,z)=>height(x,z)??ground(x,z));
  const meshes=Object.values(batches).map(b=>b.mesh(scene));
  const [dx,dz]=door, [ax,az]=arrival, y=height(dx,dz)+1.3;
  const ray=new THREE.Raycaster(new THREE.Vector3(ax,y,az),new THREE.Vector3(dx-ax,0,dz-az).normalize());
  const hit=ray.intersectObjects(meshes)[0];
  assert.ok(hit&&Math.hypot(hit.point.x-dx,hit.point.z-dz)<.04);
});

// The octagonal stair tower at the court's west corner (Google Earth 3D, July 2014):
// drawn round the outline's arc, solid to a walker in the court, with its windows
// on the two faces the mesh shows.
test('Keohane’s stair tower stands drawn and solid where the court wraps it, with the court open before it',()=>{
  const t=keohaneStairTower;
  const walk=campusCollision(ground);
  for(let k=0;k<3;k++){
    const a=k*Math.PI/4,x=t.x+(t.apothem-.3)*Math.cos(a),z=t.z+(t.apothem-.3)*Math.sin(a);
    assert.equal(walk.solid(x,z,0,walk.hAt(x,z)),true,`open inside the tower's face ${k}`);
  }
  const ox=t.x+t.apothem+1.2,oz=t.z;
  assert.equal(walk.canTraverse(ox,oz,walk.hAt(ox,oz)),true,'the court in front of the east face');
  const s=Object.fromEntries(['modernWall','trim','plainWindows','doors','bricks','roofs'].map(k=>[k,new Batch()]));
  beginKeohaneCourt(building,ground,s,building.roofSurvey)();
  // Each face of the octagon is drawn in brick at its apothem, down into the court.
  let faces=0,low=Infinity;
  for(let i=0;i<s.bricks.pos.length;i+=9){
    const cx=(s.bricks.pos[i]+s.bricks.pos[i+3]+s.bricks.pos[i+6])/3,cz=(s.bricks.pos[i+2]+s.bricks.pos[i+5]+s.bricks.pos[i+8])/3;
    if(Math.abs(Math.hypot(cx-t.x,cz-t.z)-t.apothem)<.2){faces++;low=Math.min(low,s.bricks.pos[i+1],s.bricks.pos[i+4],s.bricks.pos[i+7]);}
  }
  assert.ok(faces>=16,'eight brick faces');
  assert.ok(low<ground(t.x+t.apothem+.5,t.z),'the court faces reach the paving');
  let lights=0;
  for(let i=0;i<s.plainWindows.pos.length;i+=18){
    const cx=s.plainWindows.pos[i],cz=s.plainWindows.pos[i+2];
    if(Math.hypot(cx-t.x,cz-t.z)<t.apothem+.3)lights++;
  }
  assert.equal(lights,t.windowFaces.length*t.windows.length*t.lights);
});
