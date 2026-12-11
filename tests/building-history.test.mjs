import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance} from '../dist/landscape-kit.js';
import {buildings} from '../dist/room-directory.js';
import {buildingHistory,inventoryCopy,inventoryLayer,inventoryReach,inventoryRecord} from '../tools/building-history.mjs';

const byId=new Map(buildings.map(b=>[b.id,b]));
const guides={residence:'residences',academic:'learning-spaces',society:'societies',campus:'structures'};

test('each history fact attaches to the intended building',()=>{
  assert.equal(buildingHistory.length,45);
  assert.equal(new Set(buildingHistory.map(f=>f.building)).size,45,'no building carries two records');
  for(const fact of buildingHistory) {
    const building=byId.get(fact.building);
    assert.ok(building,fact.building+' is in the directory');
    const {poly}=geo.buildings[building.footprint];
    assert.ok(contains(poly,...fact.at)||edgeDistance(poly,...fact.at)<=inventoryReach,fact.mhc+' lies on the footprint of '+fact.building);
  }
  const attached=Object.fromEntries(buildingHistory.map(f=>[f.building,f.mhc]));
  // Halls that share one mapped footprint each take their own record.
  for(const [id,mhc] of Object.entries({'tower-court':'WEL.465','claflin-hall':'WEL.436','severance-hall':'WEL.459','founders-hall':'WEL.439','green-hall':'WEL.443',
    'bates-hall':'WEL.484','freeman-hall':'WEL.483','mcafee-hall':'WEL.482','houghton-chapel':'WEL.450','beebe-hall':'WEL.433','stone-center':'WEL.460',
    'weaver-house':'WEL.452','cheever-house':'WEL.135','physical-plant':'WEL.479'}))assert.equal(attached[id],mhc,id);
  assert.equal(attached['pendleton-east'],attached['pendleton-west'],'one record covers both halves of Pendleton Hall');
  assert.equal(attached['billings-hall'],attached['schneider-center']);
});

test('doubtful inventory matches are left out',()=>{
  const used=new Set(buildingHistory.map(f=>f.mhc));
  // Sage Hall and its greenhouses, the Claflin Annex, and Gray House do not describe what stands on those footprints now.
  for(const mhc of ['WEL.457','WEL.441','WEL.473'])assert.ok(!used.has(mhc),mhc);
  for(const id of ['science-center','casa-cervantes','science-modulars','health-services'])assert.ok(!buildingHistory.some(f=>f.building===id),id);
});

test('the generated history holds only the fields intended',()=>{
  for(const fact of buildingHistory) {
    assert.deepEqual(Object.keys(fact),['building','mhc','name','year','makers','styles','at']);
    assert.match(fact.mhc,/^WEL\.\d+$/);
    assert.ok(fact.name&&!/Wellesley College$/.test(fact.name)||fact.name==='Wellesley College Library'||fact.name==='Wellesley College Club',fact.name);
    assert.ok(fact.year===null||Number.isInteger(fact.year)&&fact.year>=1800&&fact.year<=2000);
    assert.ok(Array.isArray(fact.makers)&&Array.isArray(fact.styles));
    assert.ok(!fact.styles.includes('No style')&&!fact.styles.includes('Not researched'));
    assert.ok(fact.at.length===2&&fact.at.every(Number.isFinite));
  }
  assert.ok(inventoryLayer.startsWith('https://arcgisserver.digital.mass.gov/'));
});

test('each fact shows in its building’s field guide entry with a link to its inventory record',async()=>{
  const pages=new Map();
  for(const fact of buildingHistory) {
    const slug=guides[byId.get(fact.building).category];
    if(!pages.has(slug))pages.set(slug,await readFile(new URL('../dist/field-guide/'+slug+'/index.html',import.meta.url),'utf8'));
    const page=pages.get(slug),start=page.indexOf('<section class="guide-building" id="'+fact.building+'">');
    assert.ok(start>=0,fact.building);
    const entry=page.slice(start,page.indexOf('</section>',start));
    assert.ok(entry.includes('number '+fact.mhc+(fact.year?', built in '+fact.year:'')+'.'),fact.building+' states its record');
    assert.ok(entry.includes('href="'+inventoryRecord(fact.mhc)+'"'),fact.building+' links its record');
    assert.ok(entry.includes('href="'+inventoryCopy(fact.mhc).replaceAll('&','&amp;')+'"'));
    assert.equal(entry.split('Massachusetts Historical Commission inventory lists').length,2,'once only');
  }
  for(const page of pages.values())assert.equal(page.split('Massachusetts Historical Commission inventory lists').length-1,
    buildingHistory.filter(f=>pages.get(guides[byId.get(f.building).category])===page).length);
});

test('a landmark card for a building with a record carries the same note as the building’s own entry',async()=>{
  const {places}=await import('../dist/places.js');
  const overview=await readFile(new URL('../dist/field-guide/index.html',import.meta.url),'utf8');
  const recorded=places.filter(place=>buildingHistory.some(f=>f.building===place.id)).map(place=>place.id);
  assert.deepEqual(recorded,['tower-court','houghton-chapel']);
  for(const place of places){
    const start=overview.indexOf('<section id="'+place.id+'">');
    assert.ok(start>=0,place.id);
    const card=overview.slice(start,overview.indexOf('</section>',start));
    const fact=buildingHistory.find(f=>f.building===place.id);
    assert.equal(card.split('Massachusetts Historical Commission inventory lists').length-1,fact?1:0,place.id);
    if(!fact)continue;
    // The note is the entry's, word for word, links included.
    const slug=guides[byId.get(place.id).category];
    const page=await readFile(new URL('../dist/field-guide/'+slug+'/index.html',import.meta.url),'utf8');
    const from=page.indexOf('<p>The Massachusetts Historical Commission inventory lists',page.indexOf('<section class="guide-building" id="'+place.id+'">'));
    const note=page.slice(from,page.indexOf('MassGIS copy of the record</a></p>',from)+'MassGIS copy of the record</a></p>'.length);
    assert.ok(note.includes('number '+fact.mhc)&&card.includes(note),place.id+' repeats its entry’s note');
  }
  assert.equal(overview.split('Massachusetts Historical Commission inventory lists').length-1,recorded.length);
});
