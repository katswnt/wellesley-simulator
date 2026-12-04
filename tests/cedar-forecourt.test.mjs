import test from 'node:test';
import assert from 'node:assert/strict';
import {cedarForecourt} from '../dist/service-courts.js';
import {parkingAt} from '../dist/parking.js';
import {contains} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';

test('Cedar forecourt joins the approach without covering the building or nearby tree',()=>{
  assert.ok(parkingAt(633.39,282.84));
  assert.ok(parkingAt(633,278));
  assert.equal(contains(cedarForecourt,644.2,281.2),false);
  for(let x=628;x<642;x+=.25)for(let z=276;z<289;z+=.25){
    assert.equal(contains(cedarForecourt,x,z)&&contains(geo.buildings[229].poly,x,z),false);
  }
});

test('Cedar stair follows the estimated raised porch and reaches the existing ground',async()=>{
  const {cedarPorchStair,campusStairHeight,cedarPorchPlan,cedarPorchTreads}=await import('../dist/campus-stairs.js');
  const p=cedarPorchStair,at=(s)=>[p.x+p.dx*s,p.z+p.dz*s],ground=()=>45.70;
  assert.equal(p.rows[2][2],3);
  assert.ok(Math.abs(campusStairHeight(ground,...at(0))-46.255)<.001);
  assert.ok(Math.abs(campusStairHeight(ground,...at(1.85))-45.725)<.001);
  assert.equal(cedarPorchPlan.length,4);assert.equal(cedarPorchTreads.length,4);
});
