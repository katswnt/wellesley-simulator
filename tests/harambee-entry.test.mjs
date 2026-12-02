import assert from 'node:assert/strict';
import test from 'node:test';
import {harambeeDeckBase,harambeeDeckRise,harambeeEntryPoint,harambeeTreadPlan} from '../dist/harambee-entry-site.js';
import {entrancePortals} from '../dist/room-directory.js';
import {reversed,rules,terrain,walk} from './support/campus-walker.mjs';

test('Harambee’s six treads and landing reach the covered porch in both directions',()=>{
  const approach=[harambeeEntryPoint(3.6,-6.8),harambeeEntryPoint(3.6,.62)];
  const ascent=walk(approach);
  assert.ok(ascent.open);
  assert.ok(ascent.rise>=.16&&ascent.rise<.21);
  assert.ok(walk(reversed(approach)).open);
  assert.equal(harambeeTreadPlan.length,6);
  assert.equal(rules.hAt(...approach[1]),harambeeDeckBase(terrain)+harambeeDeckRise);
  for(const side of [1.3,5.9]){
    assert.equal(walk([harambeeEntryPoint(side,-1.2),harambeeEntryPoint(3.6,-1.2)]).open,false);
  }
});

test('the wheelchair pin remains separate from the stepped front entrance',()=>{
  const mapped=entrancePortals.find(p=>p.building.id==='harambee-house');
  assert.deepEqual(mapped.door,[-90.5,250.5]);
  assert.deepEqual(mapped.arrival,[-89.33,247.52]);
  assert.ok(walk([mapped.arrival,[-90.25,249.8]]).open);
});
