import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {foundersTerrainHeight} from '../dist/campus-stairs.js';
import {campusCollision} from '../dist/world.js';
import {acornsPoint,acornsFloor,acornsTerraceHeight} from '../dist/acorns-lakeside-site.js';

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
