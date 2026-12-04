import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {addSocietyExterior} from '../dist/society-exteriors.js';
import {roomBuildingById} from '../dist/room-buildings.js';
import {exteriorApproachAt} from '../dist/room-directory.js';
import {campusCollision} from '../dist/world.js';
import {
  createShakespearePorch, shakespeareEast, shakespeareFoot, shakespearePaving, shakespearePoint,
} from '../dist/shakespeare-porch-site.js';

const ground=(x,z)=>sampleGrid(geo.dem,x,z);

test('Zeta Alpha uses its stepped house outline and its portico entrance',()=>{
  const entry=roomBuildingById.get('zeta-alpha');
  const building=geo.buildings[entry.footprint];
  assert.equal(building.structureId,'215978_893380');
  assert.equal(building.poly.length,12);
  const [a,b]=building.poly.slice(5,7);
  const mid=a.map((value,i)=>(value+b[i])/2);
  assert.ok(Math.hypot(mid[0]-entry.door[0],mid[1]-entry.door[1])<.02);
  const scene=new T.Scene(),bricks=new Batch(),trim=new Batch();
  assert.equal(addSocietyExterior(scene,building,ground,{bricks,trim}),true);
  assert.equal(bricks.pos.length,0);
  assert.ok(trim.pos.length>200);
  assert.ok(trim.pos.every(Number.isFinite)&&trim.col.every(Number.isFinite));
  const roof=scene.getObjectByName('Zeta Alpha House pediment and wings');
  assert.ok(roof.userData.walkableRoof);
  roof.geometry.computeBoundingBox();
  assert.ok(Math.abs(roof.geometry.boundingBox.max.y-45.6)<.15);
});

test('Shakespeare and Tau Zeta Epsilon have separate surveyed roof sections and architectural materials',()=>{
  for(const [name,label,expectedCrest] of [
    ['Shakespeare','Shakespeare House clay tile roofs',50.53],
    ['Tau Zeta Epsilon (TZE) House','Tau Zeta Epsilon polychrome slate roofs',43.96]
  ]){
    const scene=new T.Scene(),bricks=new Batch(),trim=new Batch();
    const building=geo.buildings.find(b=>b.name===name);
    assert.equal(addSocietyExterior(scene,building,ground,{bricks,trim}),true);
    const roof=scene.getObjectByName(label);assert.ok(roof?.userData.walkableRoof);
    const positions=roof.geometry.getAttribute('position');let highest=-Infinity;
    for(let i=0;i<positions.count;i++)highest=Math.max(highest,positions.getY(i));
    assert.ok(Math.abs(highest-expectedCrest)<.06);
    for(const batch of [bricks,trim]){
      assert.ok(batch.pos.length>300);
      assert.ok(batch.pos.every(Number.isFinite)&&batch.col.every(Number.isFinite)&&batch.uv.every(Number.isFinite));
    }
    for(const mesh of scene.children){
      const p=mesh.geometry.getAttribute('position');
      for(const attribute of Object.values(mesh.geometry.attributes))assert.ok(attribute.array.every(Number.isFinite));
      const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
      for(let j=0;j<p.count;j+=3){
        a.fromBufferAttribute(p,j);b.fromBufferAttribute(p,j+1);c.fromBufferAttribute(p,j+2);
        assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-13);
      }
    }
    assert.equal(Boolean(scene.getObjectByName('Shakespeare House leaded casements')),name==='Shakespeare');
  }
  assert.equal(addSocietyExterior(new T.Scene(),{name:'Jewett Arts Center'},ground,{}),false);
});


test('Shakespeare House has a continuous brick walk and two supported treads at its east porch',()=>{
  const {deck,foot}=createShakespearePorch(ground),walk=campusCollision(ground);
  const scene=new T.Scene(),trim=new Batch();
  addSocietyExterior(scene,geo.buildings[287],ground,{bricks:new Batch(),trim});
  const surfaces=[scene.getObjectByName('Shakespeare House brick porch walk'),trim.mesh(scene)];
  assert.ok(surfaces[0]?.material.map);
  scene.updateMatrixWorld(true);
  const {edge}=shakespeareEast;
  const section=[
    [17.30,12.45,null],[17.30,shakespeareFoot-.12,foot+.12],
    [17.30,edge+.12,foot+.24],[17.30,edge-.12,deck],[17.30,10.27,deck]
  ];
  const approach=[[4.8,12.54,null],[9.25,12.57,null],[11.8,12.78,null],[14.55,12.7,null],[19.2,15.8,null]];
  for(const [station,depth,exact] of [...approach,...section]){
    const [x,z]=shakespearePoint(station,depth),feet=walk.hAt(x,z);
    assert.ok(shakespearePaving(x,z));
    assert.ok(walk.canTraverse(x,z,feet));
    if(exact!==null)assert.ok(Math.abs(feet-exact)<.0001);
    const cast=new T.Raycaster(new T.Vector3(x,feet+.061,z),new T.Vector3(0,-1,0));
    const [top]=cast.intersectObjects(surfaces);
    assert.ok(Math.abs((top?.point.y??0)-feet)<.001,'the drawn surface supports the walker');
  }
  for(const direction of [-1,1]){
    let previous;
    for(let i=0;i<49;i++){
      const [x,z]=shakespearePoint(17.30,11.52+direction*(i-24)*.048);
      const y=walk.hAt(x,z);
      assert.ok(walk.canTraverse(x,z,y));
      if(previous!==undefined)assert.ok(Math.abs(y-previous)<.125);
      previous=y;
    }
  }
  const [grassX,grassZ]=shakespearePoint(12.7,14.9);
  assert.equal(exteriorApproachAt(...shakespearePoint(12.8,12.7))?.id,'shakespeare-house');
  assert.equal(exteriorApproachAt(...shakespearePoint(17.3,10.3))?.id,'shakespeare-house');
  assert.equal(exteriorApproachAt(grassX,grassZ),null);
  assert.equal(shakespearePaving(grassX,grassZ),false);
  assert.equal(walk.hAt(grassX,grassZ),ground(grassX,grassZ));
  const [wallX,wallZ]=shakespearePoint(17.30,9.6);
  assert.equal(walk.canTraverse(wallX,wallZ,deck),false,'the original wall remains solid');
});
