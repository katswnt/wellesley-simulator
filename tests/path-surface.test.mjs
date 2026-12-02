// A visitor stands on the drawn pavement, not in the ground under it. The
// ribbons are lifted above the terrain, and the standing height must rise by
// the same amount wherever a ribbon is drawn (feet were once buried to the ankle).
import test from 'node:test';
import assert from 'node:assert/strict';
import {kerb,pavementLift,roadLift,walkLift} from '../dist/path-surface.js';

const walk={a:[0,0],b:[20,0],width:2.3,road:false};
const road={a:[0,10],b:[20,10],width:6,road:true};

test('the standing height on a walk is the height the walk is drawn at',()=>{
  assert.equal(pavementLift([walk],10,0),walkLift);
  assert.equal(pavementLift([walk],10,1.1),walkLift,'near the edge of the paving');
  assert.equal(pavementLift([walk],10,-(2.3/2+kerb)),walkLift,'on the kerb strip');
});

test('a road is drawn lower than a walk and stood on at its own height',()=>{
  assert.equal(pavementLift([road],10,10),roadLift);
  assert.equal(pavementLift([walk,road],10,10),roadLift);
});

test('the lawn beside a path is not lifted',()=>{
  assert.equal(pavementLift([walk],10,3),0);
  assert.equal(pavementLift([walk],-4,0),0,'beyond the end of the path');
  assert.equal(pavementLift([],10,0),0);
});

test('the lift eases off beyond the kerb with no jump',()=>{
  const edge=2.3/2+kerb;let last=walkLift;
  for(let d=0;d<=.4;d+=.02){
    const lift=pavementLift([walk],10,edge+d);
    assert.ok(lift<=last+1e-9&&last-lift<.012,`a smooth fall at ${d.toFixed(2)} m`);
    last=lift;
  }
  assert.equal(last,0);
});

test('where two paths cross, the higher surface is the one stood on',()=>{
  const across={a:[10,-5],b:[10,15],width:2.3,road:false};
  assert.equal(pavementLift([road,across],10,10),walkLift);
});
