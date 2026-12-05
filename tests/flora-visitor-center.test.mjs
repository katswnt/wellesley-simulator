import assert from 'node:assert/strict';
import test from 'node:test';
import {entrancePortals,matchingRooms,nearestPortal,roomsIn} from '../dist/room-directory.js';
import {crossesThreshold} from '../dist/walk-in.js';

test('the photographed Visitor Center leaf is a local arrival for Global Flora without an interior threshold',()=>{
  const portals=entrancePortals.filter(p=>p.building.id==='global-flora');
  assert.equal(portals.length,1);
  const [visitor]=portals;
  assert.deepEqual(visitor.door,[311.65,-57.42]);
  assert.deepEqual(visitor.arrival,[312.51,-60.51]);
  assert.equal(visitor.approachLabel,'Botanic Gardens Visitor Center');
  assert.equal(visitor.exteriorOnly,true);
  for(const [x,z] of [visitor.door,visitor.arrival,[310.42,-60.16],[313.57,-59.68]]){
    assert.equal(nearestPortal(x,z),visitor);
  }
  for(const [x,z] of [[306.2,-57.3],[294,-55],[312.6,-67.6]]){
    assert.notEqual(nearestPortal(x,z),visitor,'the courtyard and drive are outside the arbor approach');
  }
  assert.equal(crossesThreshold(visitor,{x:312.3,z:-59.1},{x:311.96,z:-58.65,move:'ground'}),false);
  for(const query of ['Global Flora','Visitor Center','Botanic Gardens','MFG'])assert.ok(
    matchingRooms(query).some(({building})=>building.id==='global-flora'),query);
  assert.equal(roomsIn('global-flora').length,3);
});
