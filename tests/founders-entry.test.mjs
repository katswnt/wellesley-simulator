import assert from 'node:assert/strict';
import test from 'node:test';
import {exteriorViews} from '../dist/exterior-views.js';
import {nearestEntrance} from '../dist/room-directory.js';
import {roomBuildingById} from '../dist/room-buildings.js';

test('the north quad doorway and accessible Founders entrance both enter Founders',()=>{
  const quad=exteriorViews['founders-hall-entry'];
  for(const point of [quad.arrival,quad.target,roomBuildingById.get('founders-hall').door]){
    assert.equal(nearestEntrance(...point)?.id,'founders-hall');
  }
  assert.equal(nearestEntrance(...roomBuildingById.get('green-hall').door)?.id,'green-hall');
  assert.equal(exteriorViews['green-hall-entry'],undefined);
});
