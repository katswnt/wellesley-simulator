import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {roomBuildingById} from '../dist/room-buildings.js';
import {createPlaceNames,campusName,placeReach} from '../dist/place-name.js';
import {slaterArrival} from '../dist/slater-entry-site.js';
import {placeNameAudit,legacyName,stations} from '../tools/audit-place-names.mjs';

// The location card read "Clapp Library" beside Slater's portico: it named the nearest of
// thirteen landmarks, and knew a door only for a walker on foot. The audit stands at every
// entrance and walks every outline. node tools/audit-place-names.mjs prints the rows.
const names=createPlaceNames(geo,id=>id!=='whitin-house');
const line=r=>`${r.building} (${r.kind}, ${r.mode}) at ${r.x}, ${r.z}: the card says ${r.name}`;

test('at every door and along every wall the card names that building, on foot or riding',()=>{
  const {wrong,summary}=placeNameAudit();
  assert.deepEqual(wrong.map(line),[]);
  // Every building is walked, and a station is read whether or not the door is known.
  const all=stations(),doors=all.filter(s=>s.kind==='door'),walls=all.filter(s=>s.kind==='wall');
  assert.ok(doors.length>=150&&walls.length>=2900,`${doors.length} door and ${walls.length} wall stations`);
  for(const building of roomBuildingById.values()){
    if(building.id==='whitin-house')continue;
    assert.ok(doors.some(s=>s.building===building.name),building.name+' has no door station');
    assert.ok(walls.some(s=>s.building.split(' / ').includes(building.name)),building.name+' has no wall station');
  }
  for(const mode of ['foot','riding','bare'])assert.equal(summary[mode].stations,all.length);
  // A name that is no building stays rare: Tupelo Lane, a garden, the fountain, the Quadrangle.
  assert.ok(summary.riding.vague<=60,summary.riding.vague+' stations name no building');
});

test('the audit catches the card as it was',()=>{
  const {summary,wrong}=placeNameAudit(legacyName);
  assert.equal(summary.foot.wrongAtDoors,0);
  // Hundreds of stations, not an exact count: the count moves whenever a door or an arrival is moved.
  assert.ok(summary.riding.wrongAtDoors>=40&&summary.riding.wrong>=500,JSON.stringify(summary.riding));
  assert.ok(summary.foot.wrong>=300,JSON.stringify(summary.foot));
  // The owner's report: riding up to Slater, the card said Clapp Library.
  assert.ok(wrong.some(r=>r.building==='Slater International Center'&&r.kind==='door'&&r.mode==='riding'&&r.name==='Clapp Library'));
  assert.equal(legacyName(...slaterArrival),'Clapp Library');
});

test('Slater is named at its portico, and open places keep their names',()=>{
  const slater=roomBuildingById.get('slater-international-center');
  assert.equal(names.at(...slaterArrival),slater.name);
  assert.equal(names.at(...slaterArrival,{door:slater}),slater.name);
  // 30 m out on the lake lawn Slater is still the nearest named walls; Clapp is 100 m off.
  assert.equal(names.at(-156,296),slater.name);
  // An entrance reaches 14 m. Beside a neighbour's wall the wall is named, not the far door.
  assert.equal(names.at(-316,-250.7,{door:roomBuildingById.get('campus-police')}),'Davis Parking Facility');
  // Each atlas landmark is still named where the atlas sets a visitor down.
  for(const mark of geo.landmarks){
    const expected=roomBuildingById.get(mark.id)?.name??mark.name;
    assert.equal(names.at(...mark.arrival),expected,mark.id+' at its arrival');
  }
  assert.equal(names.at(-184,-250),'Hazard Quadrangle');
  assert.equal(names.at(-212,-225),'Beebe Hall');
  assert.equal(names.at(-132,65),'Severance Green');
  assert.equal(names.at(-99,314.7),'Tupelo Lane');
  assert.equal(names.at(900,300),campusName);
  assert.deepEqual(placeReach,{building:60,landmark:120,spread:20,arrival:14});
});

test('halls that share a footprint are told apart, and a house not standing is not named',()=>{
  for(const id of ['founders-hall','green-hall','tower-court','claflin-hall','severance-hall','bates-hall','freeman-hall','mcafee-hall',
    'collins-cinema','davis-museum','pendleton-east','pendleton-west','billings-hall','schneider-center','health-services','stone-center']){
    const building=roomBuildingById.get(id);
    assert.equal(names.at(...building.arrival),building.name,id);
  }
  const house=roomBuildingById.get('whitin-house');
  assert.notEqual(names.at(...house.arrival),house.name);
  assert.equal(createPlaceNames(geo).at(...house.arrival),house.name);
});
