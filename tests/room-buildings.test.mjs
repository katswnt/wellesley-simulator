import {cornerEntrances,cornerHit} from '../dist/quad-corner-porches.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {currentBuildingFootprint} from '../dist/kao-site.js';
import {shepardBay,shepardWalkingFootprint} from '../dist/shepard-house-site.js';
import {makeTowerPassages,towerPlan} from '../dist/tower-court-passages.js';
import {contains, edgeDistance} from '../dist/landscape-kit.js';
import {roomBuildings, roomBuildingById} from '../dist/room-buildings.js';

import {wangNorthEntry,wangNorthPassage} from '../dist/wang-north-entry.js';

const presentBuildings=geo.buildings.map(currentBuildingFootprint).map(shepardWalkingFootprint);
function walkable(x, z) {
  const [l, t, r, b] = geo.bounds;
  if (x <= l+4 || x >= r-4 || z <= t+4 || z >= b-4) return false;
  if (geo.water.some(w => contains(w.poly, x, z) && !w.holes?.some(h => contains(h, x, z)))) return false;
  return !presentBuildings.some(b => (contains(b.poly, x, z) || edgeDistance(b.poly, x, z) < .35)
    && !b.holes?.some(h => contains(h, x, z)));
}

test('each exterior jump arrives on clear ground facing the selected facade', () => {
  assert.equal(roomBuildingById.size, roomBuildings.length);
  for (const building of roomBuildings) {
    const {id, door:[dx,dz], arrival:[x,z], yaw, footprint} = building;
    const wall = presentBuildings[footprint].poly;
    const tower=id==='tower-court';
    if(tower){
      const rear=towerPlan(0,-1.27);
      assert.ok(contains(wall,dx,dz) && Math.hypot(rear[0]-dx,rear[1]-dz)<.012,'Tower door lies in the rear wall of its covered drive');
    }else if(id==='cazenove-hall'){
      assert.deepEqual([dx,dz],cornerEntrances[0].door,'Cazenove recessed leaf');
    }else if(id==='campus-center'){
      assert.deepEqual([dx,dz],wangNorthEntry.door,'Campus Center recessed north leaf');
    }else{
      const leafOffset=id==='shafer-hall'?.12:id==='pomeroy-hall'?.07:.012;
      assert.ok(edgeDistance(wall, dx, dz)<leafOffset, id+' door on facade');
    }
    const arrivalDistance=Math.hypot(dx-x,dz-z);
    for (const offset of [0, .34, .69, 1].map(t=>t*(arrivalDistance-.9))) {
      const px=x+offset*Math.sin(yaw),pz=z+offset*Math.cos(yaw);
      assert.ok(walkable(px,pz)||(tower&&makeTowerPassages().canPass(px,pz))||(id==='cazenove-hall'&&cornerHit(px,pz))||(id==='campus-center'&&wangNorthPassage(px,pz,wangNorthEntry.sill)),id+' approach clearance');
    }
    const expectedDistance=id==='shepard-house'?3.2-shepardBay.depth:3.2;
    assert.ok(Math.abs(arrivalDistance-expectedDistance) < .02, id+' arrival distance');
    assert.equal(yaw, Math.atan2(dx-x, dz-z));
    assert.ok(geo.landmarks.every(p => Math.hypot(p.x-x, p.z-z) > 3), id+' keeps own arrival');
    for (const other of roomBuildings) {
      if(other===building)continue;
      // Davis and Collins flank the same covered plaza passage. Their public
      // doors are roughly 10.6 m apart and give each wing its own approach.
      const sharedArtsPassage=[id,other.id].includes('davis-museum')&&[id,other.id].includes('collins-cinema');
      assert.ok(Math.hypot(other.door[0]-dx, other.door[1]-dz)>(sharedArtsPassage?10:14), id+' separate from '+other.id);
    }
  }
});

test('all fifteen residence halls, including wings sharing footprints, have their own portal', () => {
  const names = 'beebe-hall cazenove-hall munger-hall pomeroy-hall shafer-hall claflin-hall lake-house severance-hall tower-court bates-hall freeman-hall mcafee-hall stone-davis-hall casa-cervantes french-house'.split(' ');
  assert.deepEqual(roomBuildings.filter(b=>names.includes(b.id) && b.category==='residence').map(b=>b.id).sort(), names.sort());
  const lookup = id => roomBuildingById.get(id);
  assert.equal(lookup('homestead-instead').footprint, 68);
  assert.equal(lookup('dower-orchard').footprint, 70);
  assert.equal(lookup('cedar-lodge').footprint, 229);
  assert.equal(lookup('global-flora').footprint, 76);
  assert.equal(lookup('bates-hall').footprint, lookup('freeman-hall').footprint);
  assert.equal(lookup('tower-court').footprint, lookup('claflin-hall').footprint);
  assert.equal(lookup('founders-hall').footprint, lookup('green-hall').footprint);
  assert.ok(lookup('pendleton-east').center[0] > lookup('pendleton-west').center[0]);
  assert.ok(lookup('french-house').center[0] > lookup('bates-hall').center[0]);
});

test('every published room resolves to an exterior door and every exterior can be entered', async () => {
  const {buildings,roomsIn,nearestEntrance} = await import('../dist/room-directory.js');
  const {academicRooms} = await import('../dist/room-catalog.js');
  const {residenceRooms} = await import('../dist/residence-rooms.js');
  const {gardenRooms} = await import('../dist/garden-rooms.js');
  const {societyRooms} = await import('../dist/society-rooms.js');
  for (const room of [...academicRooms,...residenceRooms,...gardenRooms,...societyRooms]) {
    assert.ok(roomBuildingById.has(room.buildingId), room.name+' resolves to '+room.buildingId);
  }
  assert.equal(buildings.length, roomBuildings.length);
  for (const b of buildings) {
    assert.ok(roomsIn(b.id).length, b.name);
    assert.equal(nearestEntrance(...b.arrival)?.id, b.id, b.name+' outside arrival');
    assert.equal(nearestEntrance(...b.door)?.id, b.id, b.name+' entrance threshold');
  }
});
