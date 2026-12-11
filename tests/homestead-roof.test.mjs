import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {surveyEaves} from '../dist/survey-roof.js';
import {homesteadRoof,homesteadFrame,homesteadRoofHeight,homesteadRoofSurvey} from '../dist/homestead-roof.js';

const b=geo.buildings[68],survey=homesteadRoofSurvey(b.roofSurvey,b.poly),{world}=homesteadFrame(b.poly);

test('Homestead’s roof keeps the surveyed north eave and ridges and sets the photographed gables',()=>{
  // North side: the surveyed 41.8 m eave and the 46.7 m ridge 7 m back; the courtyard side falls to 43.2 m.
  assert.equal(homesteadRoofHeight(10,0),41.8);
  assert.equal(homesteadRoofHeight(10,7),46.7);
  assert.ok(Math.abs(homesteadRoofHeight(10,10.1)-43.2)<1e-9);
  // The east cross gable peaks on the north wall over its window column (edge 0, 3.3 m).
  assert.equal(homesteadRoofHeight(3.3,0),45.3);
  // The south block: 43.2 m eaves under its 46.2 m ridge, gabled at both ends.
  assert.equal(homesteadRoofHeight(15,25.05),43.2);
  assert.equal(homesteadRoofHeight(15,(homesteadRoof.south.v0+homesteadRoof.south.v1)/2),46.2);
  // The gable over the oriel bay rises off the link's west face.
  assert.equal(homesteadRoofHeight(19,homesteadRoof.oriel.center),45.3);
  // The drawn rim carries them, to the survey format's decimetre.
  const eaves=surveyEaves(survey);
  assert.ok(Math.abs(eaves(...world(3.3,0),0)-45.3)<.1);
  assert.ok(Math.abs(eaves(...world(15,25.05),0)-43.2)<.1);
});

test('Homestead’s roof is a closed rim on the footprint’s corners with a modest mesh',()=>{
  const ring=survey.edges[0],at=i=>[survey.v[3*i]/10,survey.v[3*i+2]/10];
  assert.equal(survey.edges.length,1);
  for(const p of b.poly)assert.ok(ring.some(i=>Math.hypot(at(i)[0]-p[0],at(i)[1]-p[1])<.06),`a corner at ${p}`);
  for(let k=0;k<ring.length;k++){
    const [x0,z0]=at(ring[k]),[x1,z1]=at(ring[(k+1)%ring.length]);
    assert.ok(Math.hypot(x1-x0,z1-z0)<1.0,'rim points stand under a metre apart');
  }
  assert.ok(survey.v.every(Number.isFinite)&&survey.t.every(i=>i>=0&&i<survey.v.length/3));
  assert.ok(survey.t.length/3<=1500,`${survey.t.length/3} triangles`);
  // The shared survey stays as it was.
  assert.notEqual(survey.v,b.roofSurvey.v);
});
