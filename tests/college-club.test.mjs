import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {campusCollision} from '../dist/world.js';
import {buildTerrain} from '../dist/terrain.js';
import {buildWaterQuery} from '../dist/swimming.js';
import {createPavementSurface} from '../dist/path-surface.js';
import {clubBridgeWay,clubCrossing,clubRoofLevel,crossingPoint,clubBridgeBarrier} from '../dist/college-club-site.js';
import {addClubCrossing,addClubWing} from '../dist/college-club-exterior.js';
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

test('the College Club asphalt approaches rest on dry banks on both renderers, with lake water under the stone span',()=>{
  const terrain=buildTerrain(new Scene(),geo),ground=terrain.groundHeight,canvasWater=buildWaterQuery(geo);
  const meshSurface=createPavementSurface();
  addClubCrossing(new Batch(),new Batch(),meshSurface,ground);
  for(const index of [0,2,3])for(const t of [.18,.32,.50,.68,.85,.95]){
    const p=crossingPoint(index,t),paving=meshSurface.groundAt(...p);
    assert.ok(paving!=null&&Math.abs(paving-ground(...p))<.4,`asphalt floats at ${index}/${t}`);
    assert.equal(terrain.bridgeHeight(...p),null);
    for(const wet of [terrain.waterSample,canvasWater])assert.equal(wet.waterBody(...p),null);
  }
  const mid=crossingPoint(1,.5),deck=terrain.bridgeHeight(...mid);
  assert.ok(Math.abs(deck-35.195)<.01);
  for(const wet of [terrain.waterSample,canvasWater]){
    assert.equal(wet(...mid,deck),null);
    assert.equal(wet(...mid,32.5).body.name,'Lake Waban');
    for(const side of [-1,1])assert.equal(wet(...crossingPoint(1,.5,side*3)).body.name,'Lake Waban');
  }
});
