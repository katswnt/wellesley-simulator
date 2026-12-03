import assert from 'node:assert/strict';
import test from 'node:test';
import {Batch} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {addCampusStairs,campusStairHeight,stairBarrier,towerLakeStair,towerLakeLanding,towerLakeLowerStair,towerLakePosts} from '../dist/campus-stairs.js';
import {walk,reversed,rules} from './support/campus-walker.mjs';

const raw=(x,z)=>sampleGrid(geo.dem,x,z);
const at=(p,s,v=0)=>[p.x+s*p.dx-v*p.dz,p.z+s*p.dz+v*p.dx];

test('Tower Court flight and turn follow the measured levels and photographed post row',()=>{
  for(const [route,s,expected] of [[towerLakeStair,2.6,47.425],[towerLakeStair,13.9,43.335],
    [towerLakeLanding,0,43.28],[towerLakeLanding,19,43.26],[towerLakeLowerStair,4.8,41.245]]){
    assert.ok(Math.abs(campusStairHeight(raw,...at(route,s))-expected)<.005,route.name+' at '+s);
  }
  assert.equal(towerLakePosts.length,5);
  const batch=new Batch();addCampusStairs(batch,raw);
  assert.ok(batch.pos.every(Number.isFinite));
});

test('both game walking routes traverse the main flight, turning landing, and lower steps in both directions',()=>{
  const east=[[-265.7,120],[-265.7,126],[-265.7,139],[-265.7,140.8],[-252,140.8]];
  const lower=[[-265.7,120],[-265.7,139],[-269,140.8],[-269,142],[-269,147],[-269,149]];
  for(const route of [east,lower])for(const points of [route,reversed(route)]){
    const result=walk(points);
    assert.equal(result.open,true,JSON.stringify(result));
    assert.ok(result.rise<.23,'no unwalkable riser');
  }
  for(const z of [129,133,136]){
    const y=rules.hAt(-264,z);
    assert.equal(stairBarrier(raw,-264,z,y),true,'middle rail');
    assert.equal(stairBarrier(raw,-265.7,z,y),false,'clear walking lane');
  }
  assert.equal(stairBarrier(raw,-260,143,43.3),false,'open between columns');
  assert.equal(stairBarrier(raw,-269,143,43.3),false,'lower stair opening');
  assert.equal(stairBarrier(raw,-272,143,43.3),true,'separate stone post');
});
