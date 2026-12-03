import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {campusCollision} from '../dist/world.js';
import {clubBridgeWay,clubCrossing,clubRoofLevel,crossingPoint,clubBridgeBarrier} from '../dist/college-club-site.js';
import {addClubWing} from '../dist/college-club-exterior.js';
import {Batch} from '../dist/landscape-kit.js';

test('the College Club south roof, walls and planting mask cover the same addition',()=>{
  const ground=()=>36,collision=campusCollision(ground),bricks=new Batch(),roofs=new Batch(),trim=new Batch();
  addClubWing(ground,{bricks,roofs,trim});
  assert.ok(collision.solid(351.3,412.8));
  assert.ok(collision.rooted(351.3,412.8,0));
  assert.ok(!collision.solid(353,423));
  const heights=roofs.pos.filter((_,i)=>i%3===1);
  assert.equal(Math.min(...heights),clubRoofLevel);
  assert.ok(Math.max(...heights)>clubRoofLevel+.6);
});

test('the public way follows both banks and the parapets flank a continuous clear aisle',()=>{
  assert.deepEqual(geo.paths.find(p=>p.osmWay===clubBridgeWay).points,clubCrossing);
  for(let s=0;s<=1;s+=.05){
    assert.equal(clubBridgeBarrier(...crossingPoint(1,s)),false);
    if(s>.01&&s<.99)for(const side of [-1,1])assert.ok(clubBridgeBarrier(...crossingPoint(1,s,side*.9)));
  }
});
