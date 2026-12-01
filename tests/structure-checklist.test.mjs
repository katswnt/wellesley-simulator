import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {geo} from '../dist/map-data.js';
import {buildings,roomsIn,walkInRoom} from '../dist/room-directory.js';
import {footprintReview} from '../tools/survey-footprint-index.mjs';
import {collegeBuildingIndex} from '../tools/college-building-index.mjs';
import {campusSculptures} from '../dist/sculpture-sites.js';

test('every mapped campus footprint and College directory code is accounted for',async()=>{
  const guide=await readFile(new URL('../dist/field-guide/structures/index.html',import.meta.url),'utf8');
  const seenCodes=new Set(collegeBuildingIndex.map(record=>record.code));
  assert.equal(seenCodes.size,78);
  for(const record of collegeBuildingIndex){
    assert.ok(guide.includes('<td>'+record.code+'</td>'),record.code);
    for(const i of record.footprints)assert.ok(geo.buildings[i],record.name);
  }
  const pictured=new Set([302,303]); // Integrated components of the same conservatory visit.
  for(const [i,[onCampus,,features]] of footprintReview){
    const mapped=buildings.some(b=>b.footprint===i);
    if(!onCampus&&!features.length&&!mapped)continue;
    if(mapped||pictured.has(i))continue;
    assert.equal(geo.buildings[i].structureId,'216611_893639','Unaccounted footprint '+i);
    assert.ok(guide.includes('Mapped structure '+i));
  }
  for(const b of buildings){
    assert.ok(guide.includes('?outside='+b.id+'"'),b.name+' has an exterior link');
    assert.ok(guide.includes('?inside='+b.id+'"'),b.name+' has a visit link');
    assert.ok(roomsIn(b.id).some(r=>r.id===walkInRoom(b.id)),b.name+' entry room resolves');
  }
});

test('all nine outdoor sculptures can be visited from the field guide',async()=>{
  const guide=await readFile(new URL('../dist/field-guide/index.html',import.meta.url),'utf8');
  assert.equal(campusSculptures.length,9);
  for(const work of campusSculptures)assert.ok(guide.includes('../?art='+work.id+'"'),work.name);
});

test('every directory exterior links its photo comparison, planting notes and distinct walkable view',async()=>{
  const {exteriorReviews}=await import('../tools/structure-checklist.mjs');
  const {exteriorLookouts}=await import('../dist/exterior-lookouts.js');
  const guide=await readFile(new URL('../dist/field-guide/structures/index.html',import.meta.url),'utf8');
  const blocks=[...guide.matchAll(/<details class="exterior-record" id="review-([\w-]+)">([\s\S]*?)<\/details>/g)];
  assert.equal(blocks.length,buildings.length);
  for(const [,id,html] of blocks){
    const record=exteriorReviews.get(id);
    assert.ok(record?.observed && record.flora && record.comparison && record.source.startsWith('http'),id);
    assert.ok(Object.hasOwn(exteriorLookouts,id));
    const i=Object.keys(exteriorLookouts).indexOf(id);
    assert.ok(html.includes('facade-col-'+(i%9)+' facade-row-'+Math.floor(i/9)),id+' maps to its image');
    assert.ok(html.includes('?facade='+id+'"'),id+' can be visited');
  }
});

test('the Quad checklist faces Beebe and Cazenove from the lawn and keeps College Road separately walkable',async()=>{
  const {exteriorLookouts}=await import('../dist/exterior-lookouts.js');
  const {exteriorViews}=await import('../dist/exterior-views.js');
  const guide=await readFile(new URL('../dist/field-guide/structures/index.html',import.meta.url),'utf8');
  const [hallX,hallZ]=buildings.find(b=>b.id==='beebe-hall').center;
  const [quadX,quadZ,targetX]=exteriorLookouts['beebe-hall'];
  const [roadX,roadZ]=exteriorViews['beebe-college-road'].arrival;
  assert.ok(quadX>hallX&&targetX<quadX,'the lawn station looks west toward Beebe');
  assert.ok(roadX<hallX&&roadZ>hallZ&&Math.hypot(roadX-quadX,roadZ-quadZ)>55);
  const [,lawnZ,,arcadeZ]=exteriorLookouts['cazenove-hall'];
  assert.ok(lawnZ>buildings.find(b=>b.id==='cazenove-hall').center[1]&&arcadeZ<lawnZ,'the arcade is seen from the Quad');
  const [,card]=guide.match(/id="review-beebe-hall">([\s\S]*?)<\/details>/);
  assert.match(card,/href="[^"]*\?facade=beebe-hall"/);
  assert.match(card,/href="[^"]*\?visit=beebe-college-road"/);
});

test('the observatory identifies both photographed elevations and the door to the Fitz/Clark dome',async()=>{
  const {exteriorLookouts}=await import('../dist/exterior-lookouts.js');
  const {exteriorViews}=await import('../dist/exterior-views.js');
  const [,,towardX,towardZ]=exteriorLookouts['whitin-observatory'];
  const [southX,southZ]=exteriorLookouts['whitin-observatory'];
  const [northX,northZ]=exteriorViews['whitin-exterior'].arrival;
  assert.ok(southZ>towardZ&&southX<towardX&&northZ<towardZ&&northX<southX);
  const guide=await readFile(new URL('../dist/field-guide/structures/index.html',import.meta.url),'utf8');
  const card=guide.split('id="review-whitin-observatory">')[1].split('</details>')[0];
  for(const destination of ['facade=whitin-observatory','visit=whitin-exterior','outside=whitin-observatory&amp;room=whitin-observatory-fitz-clark-dome'])assert.ok(card.includes(destination),destination);
});

test('evidence-gap links lead to each affected building’s exterior or visit details',async()=>{
  const {exteriorReviews}=await import('../tools/structure-checklist.mjs');
  const guide=await readFile(new URL('../dist/field-guide/structures/index.html',import.meta.url),'utf8');
  const [,index]=guide.match(/<details id="reference-gaps"[^>]*>([\s\S]*?)<\/details>/);
  const groups=[...index.matchAll(/<h3>([^<]+) \((\d+)\)<\/h3><ul>([\s\S]*?)<\/ul>/g)];
  const expected=new Map([
    ['Street photograph still needed',buildings.filter(b=>exteriorReviews.get(b.id).status==='unverified')],
    ['Only aerial evidence',buildings.filter(b=>exteriorReviews.get(b.id).status==='aerial')],
    ['Partial photographic evidence',buildings.filter(b=>exteriorReviews.get(b.id).status==='partial')],
    ['Interior represented by an exterior exhibit',buildings.filter(b=>roomsIn(b.id).every(r=>r.kind==='architectural-study'))]
  ]);
  assert.equal(groups.length,[...expected.values()].filter(items=>items.length).length);
  for(const [,label,count,html] of groups){
    const entries=expected.get(label);
    assert.equal(Number(count),entries.length);
    const prefix=label.startsWith('Interior')?'visit-info-':'evidence-';
    const targets=[...html.matchAll(/href="#([^"]+)"/g)].map(match=>match[1]);
    assert.deepEqual(targets,entries.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(b=>prefix+b.id));
    for(const target of targets)assert.ok(guide.includes('id="'+target+'"'),target+' has a destination');
  }
});

test('the greenhouse annexes retain separate planting evidence and visitor routes',async()=>{
  const guide=await readFile(new URL('../dist/field-guide/structures/index.html',import.meta.url),'utf8');
  const rows=[...guide.matchAll(/<tr><th scope="row">([^<]+)<\/th>(.*?)<\/tr>/g)];
  const annex=name=>rows.find(([,title])=>title===name)?.[2];
  const visitor=annex('Botanic Gardens Visitor Center');
  assert.ok(visitor?.includes('id="visitor-center-planting"')&&visitor.includes('outside=global-flora'));
  assert.match(visitor,/College entrance photograph/);
  assert.match(visitor,/FeatureServer\/13\/719/);
  assert.match(visitor,/FeatureServer\/24\/5/);
  assert.match(annex('Durant Camellia Pavilion'),/large camellia/);
  assert.doesNotMatch(annex('Durant Camellia Pavilion'),/visitor-center-planting/);
});

test('the Pendleton East photo lookout faces its Quad frontage across the lawn',async()=>{
  const {exteriorLookouts}=await import('../dist/exterior-lookouts.js');
  const {exteriorReviews}=await import('../tools/structure-checklist.mjs');
  const [x,z,tx,tz]=exteriorLookouts['pendleton-east'];
  // The south wall runs from (-11.7,-76.5) to (20.1,-58.8) in footprint 48.
  const distance=(px,pz)=>(31.8*(pz+76.5)-17.7*(px+11.7))/Math.hypot(31.8,17.7);
  assert.ok(distance(x,z)>20&&distance(x,z)<50);
  assert.ok(Math.abs(distance(tx,tz))<2);
  const east=exteriorReviews.get('pendleton-east');
  assert.equal(east.viewLabel,'View from the Academic Quad lawn');
  assert.match(east.source,/DSC09683/);
  assert.ok(east.references.some(([name])=>name.includes('East atrium')));
});
