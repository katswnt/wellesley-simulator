import test from 'node:test';
import assert from 'node:assert/strict';
import {contains} from '../dist/campus-passages.js';
import {clubTerraceCore,clubTerracePoint,addClubTerrace} from '../dist/club-terrace-site.js';
import {geo} from '../dist/map-data.js';

test('the terrace core follows the lakeside wall without entering the building',()=>{
  const core=clubTerraceCore,building=geo.buildings[67].poly;
  assert.ok(contains(core,...clubTerracePoint(12,2)));
  assert.ok(!contains(core,...clubTerracePoint(12,5)),'does not assert an outer route');
  for(let s=5;s<=22;s+=.5)for(let d=.05;d<=4;d+=.5)
    assert.ok(!contains(building,...clubTerracePoint(s,d)),'paving stays outside the footprint');
  const quads=[],ground=(x,z)=>x*.01+z*.02;
  addClubTerrace({quad:(...v)=>quads.push(v)},ground);
  assert.ok(quads.length>60);
  for(const quad of quads)for(const [x,y,z] of quad.slice(0,4))
    assert.ok(y-ground(x,z)>=.034&&y-ground(x,z)<.05,'paving follows the walking ground closely');
});
