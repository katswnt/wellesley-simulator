import test from 'node:test';
import assert from 'node:assert/strict';
import {crossings,shaferRack} from '../dist/fixture-data.js';
import {addCampusFixtures} from '../dist/campus-fixtures.js';
import {geo} from '../dist/map-data.js';
import {Batch,contains,edgeDistance} from '../dist/landscape-kit.js';

test('marked approaches share actual road and footway nodes; Shafer parking is beside its west wall',()=>{
  for(const [node,,,x,z,dx,dz] of crossings) {
    const paths=geo.paths.filter(p=>p.points.some(([px,pz])=>Math.hypot(x-px,z-pz)<.15));
    assert.ok(paths.some(p=>p.kind==='footway'),String(node));
    assert.ok(paths.some(p=>['primary','service'].includes(p.kind)),String(node));
    assert.ok(Math.abs(Math.hypot(dx,dz)-1)<.00001);
  }
  assert.deepEqual(crossings.filter(row=>!row.at(-1)).map(row=>row[0]).sort(),
    [11097305657,2593326410].sort());
  assert.equal(crossings.filter(row=>row.at(-1)>0).length,4);
  const wall=geo.buildings.find(b=>b.name==='Shafer Hall').poly;
  assert.equal(contains(wall,...shaferRack),false);
  assert.ok(edgeDistance(wall,...shaferRack)>1 && edgeDistance(wall,...shaferRack)<2);
});

test('surveyed paint sits above raised path ribbons; all fixtures fit in the existing batch',()=>{
  const road=new Batch(),walk=new Batch(),paint=new Batch();
  const [,,,x,z]=crossings[0];
  road.quad([x-12,8,z-12],[x-12,8,z+12],[x+12,8,z+12],[x+12,8,z-12],'#777777');
  addCampusFixtures(paint,road,walk,()=>7);
  let atFirstCrossing=0;
  for(let i=0;i<paint.pos.length;i+=3) {
    const [px,y,pz]=paint.pos.slice(i,i+3);
    assert.ok(Number.isFinite(px+y+pz));
    if(Math.hypot(px-x,pz-z)<11){atFirstCrossing++;assert.ok(y>8 && y<8.1);}
  }
  assert.ok(atFirstCrossing>80);
  assert.ok(paint.pos.length/9<1000);
});
