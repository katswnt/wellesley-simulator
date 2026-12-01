import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import { geo } from '../dist/map-data.js';
import { buildScienceHill } from '../dist/science-exteriors.js';

const [science,flora]=['Science Center','Global Flora Conservatory'].map(name=>geo.buildings.find(b=>b.name===name));
const paint=new Proxy({},{get:()=>()=>paint});
function build(buildings) {
  const original=globalThis.document,scene=new T.Scene();
  try {
    globalThis.document={createElement:()=>({getContext:()=>paint})};
    const drawn=buildScienceHill(scene,{buildings},()=>42);
    scene.updateMatrixWorld(true);
    return {drawn,scene};
  } finally {globalThis.document=original;}
}
function elevation(scene,x,z) {
  const ray=new T.Raycaster(new T.Vector3(x,80,z),new T.Vector3(0,-1,0));
  const roofs=scene.children.filter(mesh=>mesh.userData.walkableRoof);
  return ray.intersectObjects(roofs)[0]?.point.y;
}

test('Science Hill replaces the two surveyed footprints without taking over other buildings',()=>{
  const other=geo.buildings.find(b=>b!==science&&b!==flora);
  const {drawn,scene}=build([science,flora,other]);
  assert.deepEqual([...drawn],[science,flora]);
  assert.equal(scene.children.length,8);
  const total=scene.children.reduce((count,mesh)=>{
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite),mesh.name);
    return count+mesh.geometry.attributes.position.count/3;
  },0);
  assert.ok(total<11000,'both exteriors stay inside the local triangle budget');
  assert.equal(build([{...science,poly:science.poly.slice(0,5)}]).drawn.size,0);
});

test('the laboratory, Focus and Angle volume retain different measured horizontal roof levels',()=>{
  const {scene}=build([science]);
  for(const [[x,z],y] of [[[209,-21],56.23],[[216.3,-26.2],61.69],[[198.6,-87.7],64.12],[[232,-125],56.23]]) {
    assert.ok(Math.abs(elevation(scene,x,z)-y)<.12,`roof at ${x}, ${z}`);
  }
  assert.equal(elevation(scene,353,-80),undefined);
});

test('the translucent Global Flora roof climbs above the low south curb, with planted biomes under it',()=>{
  const {scene}=build([flora]);
  const shoulder=elevation(scene,277,-17),ridge=elevation(scene,277,-25);
  assert.ok(shoulder>44&&shoulder<48);
  assert.ok(ridge>51&&ridge<55&&ridge-shoulder>5);
  const roof=scene.children.find(m=>m.userData.walkableRoof);
  assert.equal(roof.material.transparent,true);
  assert.ok(roof.material.opacity>.25&&roof.material.opacity<.6);
  assert.ok(scene.children.some(m=>m.name.includes('tropical canopy')));
  assert.equal(elevation(scene,278,-5),undefined);
});

test('the north timber-spine lantern and east stair bay face their separate approaches',()=>{
  const {scene}=build([science]),p=science.poly;
  assert.ok(Math.abs(elevation(scene,245.2,-110.6)-60.41)<.05,'north lantern cap');
  assert.ok(elevation(scene,246,-103.8)<57,'lower pavilion at its opposite end');

  function hitFromOutside(a,b,t,y,meshName){
    const along=new T.Vector3(b[0]-a[0],0,b[1]-a[1]).normalize();
    const normal=new T.Vector3(along.z,0,-along.x);
    const eye=new T.Vector3(a[0],y,a[1]).addScaledVector(along,t).addScaledVector(normal,2.5);
    const ray=new T.Raycaster(eye,normal.negate(),0,3.2);
    return ray.intersectObjects(scene.children.filter(mesh=>mesh.name.includes(meshName)))[0]?.distance;
  }
  const glass='lab and timber curtain walls',zinc='ship-lapped zinc pavilions';
  const eastEnd=hitFromOutside(p[21],p[26],3.1,55.2,glass);
  assert.ok(Math.abs(eastEnd-1.34)<.03,'the stair lantern projects 1.28 m at the garden end');
  const length=Math.hypot(p[21][0]-p[20][0],p[21][1]-p[20][1]);
  const center=length*5.5/13;
  assert.ok(Math.abs(hitFromOutside(p[20],p[21],center,52.65,glass)-2.748)<.02,'lab glass is recessed');
  assert.equal(hitFromOutside(p[20],p[21],center,52.65,zinc),undefined,'no cladding behind the opening');
  assert.ok(Math.abs(hitFromOutside(p[20],p[21],center,54.4,zinc)-2.5)<.01,'continuous zinc spandrel');
});

test('the north and east Science approaches reach the visible door frames on foot',async()=>{
  const {entrancePortals,nearestPortal,walkInRoom}=await import('../dist/room-directory.js');
  const {crossesThreshold}=await import('../dist/walk-in.js');
  const {contains,edgeDistance}=await import('../dist/landscape-kit.js');
  const {scene}=build([science]);
  for(const point of [[249.17,-115.86],[276.97,-70.03]]){
    const portal=nearestPortal(...point);
    assert.deepEqual(portal.door,point);
    assert.equal(portal.building.id,'science-center');
    assert.ok(entrancePortals.includes(portal));
    assert.equal(walkInRoom(portal.building.id),'science-center-focus');
    const [x,z]=portal.door,[u,v]=portal.arrival,len=Math.hypot(u-x,v-z);
    const normal=new T.Vector3((u-x)/len,0,(v-z)/len);
    for(let d=3.2;d>=.9;d-=.1){
      const xx=x+normal.x*d,zz=z+normal.z*d;
      assert.ok(!contains(science.poly,xx,zz)&&edgeDistance(science.poly,xx,zz)>.35,'unobstructed walk to threshold');
    }
    const at=d=>({x:x+normal.x*d,z:z+normal.z*d,move:'ground'});
    assert.ok(crossesThreshold(portal,at(1.6),at(1.2)));
    const ray=new T.Raycaster(new T.Vector3(u,43.1,v),normal.negate(),0,len+.15);
    const frame=scene.children.find(m=>m.name.includes('concrete frame'));
    assert.ok(ray.intersectObject(frame).some(hit=>Math.abs(hit.distance-len)<.09),'centre stile at portal');
  }
});
