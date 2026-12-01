import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {geo} from '../dist/map-data.js';
import {buildings,roomsIn} from '../dist/room-directory.js';
import {designByFootprint,designForBuilding} from '../tools/design-sources.mjs';

const guide=slug=>readFile(new URL('../dist/field-guide/'+(slug?slug+'/':'')+'index.html',import.meta.url),'utf8');

test('Every named footprint and room directory building has an attributed architectural reference',()=>{
  const namedFootprints=geo.buildings.flatMap((b,i)=>b.name?[i]:[]);
  const needed=new Set([...namedFootprints,...buildings.map(b=>b.footprint)]);
  assert.deepEqual(new Set(designByFootprint.keys()),needed);
  for(const record of [...designByFootprint.values(),...buildings.map(designForBuilding)]){
    assert.ok(record.text.length>45);
    assert.ok(record.sources.length>0);
    for(const [name,url] of record.sources) {
      assert.ok(name.length>4);
      assert.equal(new URL(url).protocol,'https:');
    }
  }
});

test('Shared footprints distinguish the library, chapel, arts projects and documented common rooms',()=>{
  const record=id=>designForBuilding(buildings.find(b=>b.id===id));
  assert.match(record('freeman-hall').text,/lounge/);
  assert.match(record('mcafee-hall').text,/fireplace/);
  assert.match(record('pomeroy-hall').text,/trusses/);
  assert.match(record('collins-cinema').text,/screening theater/);
  assert.match(record('pendleton-east').text,/West wing/);
  assert.match(record('pendleton-west').text,/orchestra rehearsal/);
  assert.match(record('clapp-library').text,/Shepley Bulfinch/);
  assert.match(designByFootprint.get(65).text,/multifaith/i);
  assert.match(designByFootprint.get(77).text,/Simpson Hall was demolished and Simpson Cottage preserved/);
});

test('Public guide describes residence architecture and separates archival drawings from current buildings',async()=>{
  const [residence,academic,society,main,campus]=await Promise.all([guide('residences'),guide('learning-spaces'),guide('societies'),guide(''),guide('structures')]);
  assert.doesNotMatch(residence,/es300-2018-we-cycle\.pdf#page=|Source page [0-9]|College floor drawings/);
  assert.match(academic,/es300-2018-we-cycle\.pdf#page=/);
  assert.match(residence,/Finegold Alexander Architects/);
  assert.match(residence,/College housing photographs/);
  assert.match(main,/Campus architecture/);
  assert.match(society,/tau-zeta-epsilon-visitor-parlor/);
  for(const b of buildings){
    const text={residence,academic,society,campus}[b.category];
    assert.ok(text.includes('id="'+b.id+'"'));
    assert.ok(roomsIn(b.id).length>0);
    for(const [,url] of designForBuilding(b).sources)assert.ok(text.includes(url.replaceAll('&','&amp;')),url);
  }
});
