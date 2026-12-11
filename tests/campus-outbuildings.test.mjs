import assert from 'node:assert/strict';
import test from 'node:test';
import {exteriorChecks} from '../tools/exterior-checks.mjs';
import {outbuildingFootprints} from '../dist/campus-outbuildings.js';

// The three photographed timber outbuildings are drawn by their own module, with the
// openings their panoramas show, and each keeps a door on its model-room entrance.
const {rows}=exteriorChecks();
const row=i=>rows.find(r=>r.footprint===i);

test('the photographed outbuildings leave the generic path',()=>{
  assert.deepEqual(outbuildingFootprints,[288,308,309]);
  for(const i of outbuildingFootprints){
    assert.ok(row(i).drawnBy.includes('campus-outbuildings'),i+' is drawn by campus-outbuildings');
    assert.ok(!row(i).drawnBy.includes('campus-buildings'),i+' no longer has generic walls');
  }
});

test('each outbuilding has the photographed openings and a door at its entrance',()=>{
  // 288: the north overhead door's lower-wing window, two high lights on the north-west block,
  // and a square window under a smaller light on the south face. 308: no windows seen.
  // 309: two sash windows west of the entrance door.
  assert.deepEqual(outbuildingFootprints.map(i=>row(i).windows),[5,0,2]);
  for(const i of outbuildingFootprints){
    assert.ok(row(i).doors>=1,i+' has a door');
    assert.ok(row(i).doorGap<=.1,i+' door stands on its entrance');
  }
});

test('the other unnamed footprints keep the generic walls',()=>{
  for(const i of [284,285,286,304,305,307])assert.ok(row(i).drawnBy.includes('campus-buildings'),i+' stays generic');
});
