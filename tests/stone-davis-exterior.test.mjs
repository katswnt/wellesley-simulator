import assert from 'node:assert/strict';
import test from 'node:test';
import {stoneDavisEntryPoint as entryPoint,stoneDavisThreshold,diningRotundas} from '../dist/stone-davis-site.js';
import {parkour,reversed,rules,walk} from './support/campus-walker.mjs';

test('Stone–Davis visitors can walk the photographed entrance steps in both directions',()=>{
  const approach=[entryPoint(0,7),entryPoint(0,.48)];
  const ascent=walk(approach);
  assert.ok(ascent.open);
  assert.ok(ascent.rise>=.14&&ascent.rise<=.16);
  assert.ok(walk(reversed(approach)).open);
  assert.equal(rules.hAt(...approach[1]),stoneDavisThreshold);
  assert.equal(walk([entryPoint(4.5,2),entryPoint(2.5,2)]).open,false);
});

test('each dining pavilion has a solid glazed wall and the adjoining path stays open',()=>{
  for(const {x,z,radius,roofY} of diningRotundas){
    assert.equal(walk([[x,z-radius-3],[x,z]]).open,false);
    assert.ok(parkour.canOccupy(x,z,roofY));
    assert.equal(parkour.support(x,z,roofY),roofY);
  }
  assert.ok(walk([[216,205],[219,214]]).open);
});
