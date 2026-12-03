import assert from 'node:assert/strict';
import test from 'node:test';
import {currentBuildingFootprint} from '../dist/kao-site.js';
import {Batch,contains} from '../dist/landscape-kit.js';
import {addLakesideWing,lakesideStructureIndex} from '../dist/lakeside-wing.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {campusCollision} from '../dist/world.js';

test('lakeside Structure 35 gains a solid hip and recessed link outside its mapped shell',()=>{
  const original=geo.buildings[lakesideStructureIndex];
  const augmented=currentBuildingFootprint(original,lakesideStructureIndex);
  const roofSurvey=JSON.stringify(original.roofSurvey);
  const ground=(x,z)=>sampleGrid(geo.dem,x,z);
  const wall=new Batch(),trim=new Batch(),roofs=new Batch();
  addLakesideWing(original.poly,ground,{wall,trim,roofs},'#983f25','#555f65');
  assert.equal(JSON.stringify(original.roofSurvey),roofSurvey);
  const heights=roofs.pos.filter((_,i)=>i%3===1);
  assert.equal(Math.max(...heights),46.3);
  assert.ok(heights.includes(45.22));
  assert.ok(heights.includes(44.2));

  const walk=campusCollision(ground);
  for(const spot of [[-687.3,892.3],[-685.1,896.6]]){
    assert.ok(!contains(original.poly,...spot)&&contains(augmented.poly,...spot));
    assert.equal(walk.canTraverse(...spot,ground(...spot)),false);
  }
  for(const spot of [[-693,890],[-682,888],[-676,901],[-698,896]]){
    assert.equal(walk.canTraverse(...spot,ground(...spot)),true);
  }
});
