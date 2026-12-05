import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import test from 'node:test';
import {buildRegister,pageFile,registerFile,renderPage,storeyRange,tolerance} from '../tools/build-building-register.mjs';
import {buildings as directory} from '../dist/room-directory.js';

// The building register (BUILDING-REGISTER.md, survey/building-register.json) is generated from the built
// campus and two hand-kept files. These checks keep it current and keep its disagreements in view.
const root=new URL('../',import.meta.url),read=name=>readFileSync(new URL(name,root),'utf8');
const committed=JSON.parse(read(registerFile)),fresh=buildRegister({previous:committed});

// Every disagreement the register finds today, one line each saying what it is. A disagreement not listed
// here fails; a listed one that is gone must be taken out. SURVEY-REBUILD.md and EXTERIOR-NOTES.md say more.
// eave: the median wall top along the outline against the LiDAR eave (tolerance in tools/build-building-register.mjs).
// sills: window sills more than 5 cm under the surveyed ground (the same test as tools/exterior-checks.mjs).
// storeys: window rows on the fullest wall against every stated storey reading in survey/building-records.json.
// year: the construction year against one an MHC inventory form states, more than two years apart.
const pinned={
  'bates-hall+freeman-hall+mcafee-hall':{
    eave:'the walls follow the 12.8 m surveyed rim; the 6 m LiDAR eave is one percentile over a footprint holding three halls',
    sills:'49 sills on nine long walls, up to 1.8 m under the surveyed ground'},
  'beebe-hall':{eave:'no wall face stands along a third of the outline, and the rest stop near 9.7 m against a 14.9 m surveyed rim'},
  'science-center':{eave:'walls 0.7 m under the surveyed rim, which itself lies 3.8 m under the LiDAR eave'},
  'shafer-hall':{eave:'walls 2.3 m over the LiDAR eave and 1 m under the 16.3 m surveyed rim'},
  'fiske-house':{eave:'walls 2 m over the LiDAR eave and 0.7 m over the surveyed rim',
    year:'the 1977 form says built 1870 as the Hunnewell School and moved here in 1893; MassGIS gives 1880'},
  'cheever-house':{year:'the 1978 form says built 1891, burned 1893 and rebuilt by 1894; MassGIS gives 1871, perhaps the estate'},
  'clapp-library':{eave:'walls 2.4 m over the LiDAR eave and 0.9 m over the surveyed rim',
    sills:'one pane at 37.09 m, 0.39 m under the surveyed ground'},
  'billings-hall+schneider-center':{eave:'walls follow the surveyed rim, which lies 2.9 m under the LiDAR eave'},
  'college-club':{eave:'walls 2.2 m over the LiDAR eave and 0.85 m over the surveyed rim'},
  'davis-garage':{eave:'walls follow the surveyed rim, 1.6 m over the LiDAR eave'},
  'campus-police':{eave:'walls follow the surveyed rim, 1.6 m over the LiDAR eave'},
  'shepard-house':{sills:'two of three sills on one 5.7 m wall, the deeper 1.4 m under'},
  'founders-hall+green-hall':{sills:'one Green Hall casement at 42.61 m, 0.9 m under, on a wall whose ground climbs 3 m'},
  'weaver-house':{sills:'two sills on two short walls, the deeper 0.73 m under'},
  'jewett-arts-center':{sills:'13 sills on two long walls, one climbing 5.5 m; the deepest 1.6 m under'},
  'presidents-house':{sills:'one row at 39.62 m and its neighbours, 13 sills up to 0.62 m under'},
  'pendleton-east+pendleton-west':{sills:'one window of the low east wing at 44.65 m, 0.55 m under'},
  'physical-plant':{sills:'four sills on two walls whose ground climbs 3.7 and 4.9 m, the deepest 1.8 m under',
    storeys:'three rows on a 38 m wall where Sanborn 1912 and 1919 mark two storeys at most'},
  'stone-center+health-services':{sills:'one sill 1.3 m under the ground'},
  'child-study-center':{sills:'two sills on a 24 m wall whose ground climbs 3 m, the deeper 2 m under'},
  'munger-hall':{sills:'six sills on two walls, up to 0.78 m under'},
  'lake-house':{sills:'13 sills on three walls, the deepest 1.5 m under at 40.86 m'},
  'butler-boathouse':{sills:'four sills on the 15 m shore wall, 0.07 m under'},
  'stone-davis-hall':{sills:'two sills on two walls, by 0.12 m'},
  'zeta-alpha':{storeys:'a second row of one pane over a one-storey house (Sanborn 1912 and 1919)'},
  'slater-international-center':{storeys:'a second row of one pane where Sanborn 1919 marks one storey, low for a society house'}
};

test('the committed register matches a fresh build',()=>{
  assert.deepEqual(committed.tolerance,fresh.tolerance);
  assert.deepEqual(committed.buildings.map(b=>b.key),fresh.buildings.map(b=>b.key),'one entry per College footprint, in the same order');
  for(const [i,b] of fresh.buildings.entries()){
    const was=committed.buildings[i];
    // The local reference collection may be absent here, so only the Street View links (kept in the repo) are compared.
    for(const part of ['ids','footprint','names','outline','measured','modelled','recorded','assumptions','disagreements'])
      assert.deepEqual(was[part],b[part],`${b.key}: ${part} is out of date; run node tools/build-building-register.mjs`);
    assert.deepEqual(was.references.streetView,b.references.streetView,`${b.key}: Street View links are out of date`);
  }
  assert.equal(read(pageFile),renderPage(committed),'BUILDING-REGISTER.md is out of date; run node tools/build-building-register.mjs');
});

test('every College footprint is in the register, and the measures are not blind',()=>{
  const list=fresh.buildings;
  assert.equal(list.length,72);
  assert.equal(new Set(list.flatMap(b=>b.ids)).size,directory.length);
  // A measure that silently goes blind would pass every check below.
  assert.ok(list.filter(b=>b.modelled.wallTop).length>=70,'wall tops are read on 70 footprints');
  assert.ok(list.filter(b=>b.modelled.wallTop?.coverage>=.9).length>=60,'walls cover most outlines');
  assert.ok(list.filter(b=>b.modelled.windowRows>0).length>=60,'window rows are read on 60 footprints');
  assert.ok(list.every(b=>b.measured.walls.length>=3&&b.measured.walls.every(w=>w.groundMax>=w.groundMin)),'every wall has its ground');
  assert.ok(list.filter(b=>b.recorded&&Object.keys(b.recorded).length).length>=35,'inventory facts reach 35 footprints');
});

test('disagreements are pinned, not hidden',()=>{
  const found={},problems=[];
  for(const b of fresh.buildings)for(const d of b.disagreements){
    (found[b.key]??={})[d.kind]=d.note;
    if(!pinned[b.key]?.[d.kind])problems.push(`new: ${b.key} ${d.kind}: ${d.note}`);
  }
  for(const [key,kinds] of Object.entries(pinned))for(const kind of Object.keys(kinds))
    if(!found[key]?.[kind])problems.push(`fixed: ${key} ${kind} no longer disagrees; take it out of the pinned list`);
  assert.deepEqual(problems,[]);
  assert.ok(tolerance.under>0&&tolerance.over>0);
});

test('the hand-kept records and assumptions name real buildings, sources and code',()=>{
  const ids=new Set(directory.map(b=>b.id)),anchors=new Map();
  const slug=h=>h.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu,'').trim().replace(/\s+/g,'-');
  const anchorsIn=doc=>anchors.get(doc)||anchors.set(doc,new Set(read(doc).split('\n').filter(l=>/^#/.test(l)).map(l=>slug(l.replace(/^#+\s*/,''))))).get(doc);
  const records=JSON.parse(read('survey/building-records.json')).buildings;
  for(const [id,facts] of Object.entries(records)){
    assert.ok(ids.has(id),id+' is a directory building');
    for(const [field,fact] of Object.entries(facts))assert.ok(fact.source&&fact.value!==undefined,`${id} ${field} has a value and a source`);
  }
  const assumptions=JSON.parse(read('survey/building-assumptions.json')).buildings;
  for(const [id,list] of Object.entries(assumptions)){
    assert.ok(ids.has(id),id+' is a directory building');
    for(const a of list){
      for(const field of ['what','why','source','where'])assert.ok(a[field],`${id}: ${a.what} has ${field}`);
      for(const where of a.where.split('; '))assert.ok(existsSync(new URL(where.split(' ')[0],root)),`${id}: ${where} exists`);
      if(a.stated){const [doc,anchor]=a.stated.split('#');assert.ok(anchorsIn(doc).has(anchor),`${id}: ${a.stated} is a section`);}
    }
  }
});

test('a storey reading allows the main mass up to its tallest part, and page references are not counts',()=>{
  // Munger, as its 1989 form gives it: 3 storeys on the main block, 4 at the downhill wing ends.
  assert.deepEqual(storeyRange({value:3,parts:{'main block':'3 storeys (p.3)','wings':'4 storeys: 1 of cut stone + 3 of brick (p.3)'}}),[3,4]);
  // Oakwoods: 3 on the north, 2 facing the lake; "(p.4)" must not read as a fourth storey.
  assert.deepEqual(storeyRange({value:3,parts:{'central block':'3 storeys on the north, 2 on the south (p.3)','east ell':'2 storeys with a garage below (p.4)'}}),[3,3]);
  assert.deepEqual(storeyRange({value:3,halfStorey:true,basement:true}),[3,5]);
  assert.deepEqual(storeyRange({value:2,parts:{a:'see pp. 4-6'}}),[2,2]);
});
