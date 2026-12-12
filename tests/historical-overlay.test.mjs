import {test} from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {neighbours,outlines} from '../dist/college-hall-overlay.js';

test('unlabelled present-day overlay uses the original survey elevations and positions',()=>{
  const buildings=neighbours(geo);
  for(const i of [51,50,57,287])assert.ok(buildings.includes(geo.buildings[i]));
  const {lines,triangles}=outlines(buildings,()=>32);
  assert.ok(lines.length>0&&lines.length%6===0&&lines.every(Number.isFinite));
  assert.ok(triangles.length>0&&triangles.length%9===0&&triangles.every(Number.isFinite));
  const survey=geo.buildings[287].roofSurvey;
  const one=outlines([geo.buildings[287]],()=>32);
  const i=survey.t[0]*3;
  assert.deepEqual(one.triangles.slice(0,3),survey.v.slice(i,i+3).map(v=>v/10));
});
