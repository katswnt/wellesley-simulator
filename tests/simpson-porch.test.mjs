import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildWaterQuery,sampleGrid} from '../dist/swimming.js';
import {carveGround} from '../dist/terrain.js';
import {Batch} from '../dist/landscape-kit.js';
import {createCampusHouseExteriors} from '../dist/campus-house-exteriors.js';
import {campusCollision} from '../dist/world.js';
import {nearestPortal} from '../dist/room-directory.js';
import {kaoLobby,kaoUpperEntrance} from '../dist/kao-site.js';
import {createSimpsonPorch,simpsonPoint,simpsonPorch,simpsonPorchPaving,
  simpsonStairBands,simpsonStairFoot} from '../dist/simpson-porch-site.js';

const {grid}=carveGround(geo.dem,buildWaterQuery(geo));
const ground=(x,z)=>sampleGrid(grid,x,z);
const porch=createSimpsonPorch(ground),collision=campusCollision(ground);

test('Simpson’s modeled green treads and approach hold the avatar through to the existing sill',()=>{
  const batches={bricks:new Batch(),trim:new Batch(),roofs:new Batch()};
  assert.ok(createCampusHouseExteriors(geo,ground,batches)(geo.buildings[77]));
  const mesh=batches.trim.mesh(new T.Scene()),down=new T.Vector3(0,-1,0);
  const support=(s,d)=>{
    const p=simpsonPoint(s,d),y=collision.hAt(...p);
    const hit=new T.Raycaster(new T.Vector3(p[0],y+.10,p[1]),down).intersectObject(mesh)[0];
    assert.ok(hit&&Math.abs(hit.point.y-y)<.003,`render and support agree at ${s}, ${d}`);
    assert.ok(collision.canTraverse(...p,y),`unobstructed tread at ${s}, ${d}`);
    return y;
  };
  assert.ok(porch.rise>.13&&porch.rise<.16);
  let previous=support(0,simpsonStairFoot+.006);
  for(const {start,end} of [...simpsonStairBands].reverse()){
    const d=(start+end)/2,y=support(0,d);
    assert.ok(Math.abs(y-previous-porch.rise)<.001);
    for(const s of [-.61,.61])assert.equal(support(s,d),y);
    previous=y;
  }
  assert.equal(previous,porch.sill);
  for(const d of [2.48,2.68,4.39,6.51,8.07])
    for(const s of [-.63,0,.53])support(s,d);
});

test('Simpson rails guard both edges and preserve both adjacent Kao arrivals',()=>{
  for(const side of [-1,1]){
    for(const d of [.57,1.4,1.76,2.16]){
      const point=simpsonPoint(simpsonPorch.rail*side,d);
      assert.ok(!collision.canTraverse(...point,collision.hAt(...point)));
      assert.equal(collision.canTraverse(...point,porch.railTop(d)-.01),false);
      assert.equal(collision.canTraverse(...point,porch.railTop(d)+.01),true);
    }
    const turf=simpsonPoint(2.1*side,2.8);
    assert.equal(simpsonPorchPaving(...turf),false);
  }
  assert.ok(!collision.canTraverse(...simpsonPoint(0,-.1),porch.sill));
  assert.ok(!simpsonPorchPaving(...simpsonPoint(.8,simpsonPorch.walkEnd+.04)));
  assert.equal(nearestPortal(325.53,53.51).building.id,'stone-center');
  assert.deepEqual(nearestPortal(325.53,53.51).door,[324,50.7]);
  for(const entry of [kaoLobby,kaoUpperEntrance]){
    assert.equal(simpsonPorchPaving(...entry.arrival),false);
    assert.ok(collision.canTraverse(...entry.arrival));
    assert.equal(nearestPortal(...entry.arrival).building.id,'health-services');
    assert.deepEqual(nearestPortal(...entry.arrival).door,entry.door);
  }
});
