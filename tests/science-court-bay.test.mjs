import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {campusCollision} from '../dist/world.js';
import {sampleGrid} from '../dist/swimming.js';
import {buildScienceHill} from '../dist/science-exteriors.js';
import {scienceCourtBay,scienceCourtWall,scienceCourtWalkingFootprint} from '../dist/science-court-bay.js';
import {entrancePortals} from '../dist/room-directory.js';

const ground=(x,z)=>sampleGrid(geo.dem,x,z),rules=campusCollision(ground);
const mapped=geo.buildings[75],wall=scienceCourtWall;
const {face,back}=scienceCourtBay;
const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));

function meshes(){
  const scene=new T.Scene(),original=globalThis.document;
  const brush=new Proxy({},{get:()=>()=>brush});
  globalThis.document={createElement:()=>({getContext:()=>brush})};
  try{
    assert.ok(buildScienceHill(scene,{buildings:[mapped]},ground).has(mapped));
  }finally{globalThis.document=original;}
  scene.updateMatrixWorld(true);
  return scene.children;
}

test('Science Center’s two lower glass faces track the solid footprint around the projecting corner',()=>{
  const geometry=meshes();
  const shell=rules.walkingGeo.buildings[75],p=scienceCourtWalkingFootprint(mapped).poly;
  assert.deepEqual(shell.poly,p);
  assert.deepEqual(p.slice(0,wall+1),mapped.poly.slice(0,wall+1));
  assert.equal(p[wall+1],face[1]);
  assert.deepEqual(p.slice(wall+2),mapped.poly.slice(wall+1));
  for(const [a,b] of [[face[0],face[1]],[face[1],face[2]]]){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const nx=(b[1]-a[1])/length,nz=(a[0]-b[0])/length;
    for(const t of [.27,.44,.65,.81]){
      const [x,z]=mix(a,b,t),y=ground(x,z)+1.25;
      const ray=new T.Raycaster(new T.Vector3(x+.68*nx,y,z+.68*nz),new T.Vector3(-nx,0,-nz),0,1.3);
      const hit=ray.intersectObjects(geometry)[0];
      assert.ok(hit&&Math.abs(hit.distance-.68)<.09,'visible glass lies on the collision edge');
      assert.ok(rules.canTraverse(x+.54*nx,z+.54*nz,ground(x,z)));
      assert.ok(!rules.canTraverse(x-.12*nx,z-.12*nz,ground(x,z)));
    }
  }
});

test('The low bay leaves the upper crossing and all four Science Center door arrivals in place',()=>{
  const [a,b]=[back[0],back[2]],[x,z]=back[1],geometry=meshes();
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/length,nz=(a[0]-b[0])/length;
  const ray=new T.Raycaster(new T.Vector3(x+2.5*nx,55,z+2.5*nz),new T.Vector3(-nx,0,-nz),0,3);
  const hit=ray.intersectObjects(geometry)[0];
  assert.ok(hit&&Math.abs(hit.distance-2.5)<.16,'upper glass remains on the straight spanning wall');
  const portals=entrancePortals.filter(p=>p.building.id==='science-center');
  assert.equal(portals.length,4);
  for(const p of portals)assert.ok(rules.canTraverse(...p.arrival,rules.hAt(...p.arrival)));
});
