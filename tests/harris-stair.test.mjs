import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {createPavementSurface} from '../dist/path-surface.js';
import {addHarrisStair} from '../dist/harris-stair-mesh.js';
import {createHarrisStair,harrisCheeks,harrisLowerPlanting,harrisStairPaving,harrisStairRibbon,harrisTreadLines,harrisUpperTreadLines,upperWalls} from '../dist/harris-stair.js';
import {reversed,rules,terrain,walk} from './support/campus-walker.mjs';

const southWalk=[[47.8,54.4],[45.15,52.96],[43.58,52.11],[42,50.8],[40.52,50.65],[39.5,49.28],[41.7,44.9],[43.3,41.8],[45,38.4],[42.3,37.1]];
const stair=createHarrisStair(terrain);
const middle=points=>points[0].map((a,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);

test('Harris stair replaces only the narrow mapped way and its south approach',()=>{
  const ribbons=geo.paths.filter(harrisStairRibbon);
  assert.equal(ribbons.length,2);
  assert.deepEqual(ribbons[0].points,[[40.8,50.6],[47.8,54.4]]);
  assert.deepEqual(ribbons[1].points,[[43.3,41.8],[41.7,44.9],[39.2,49.7],[40.8,50.6]]);
  assert.equal(harrisTreadLines.length,23);
  assert.equal(harrisUpperTreadLines.length,15);
  for(const [x,z] of harrisLowerPlanting)assert.equal(harrisStairPaving(x,z),false);
  assert.equal(stair.height(47.8,55.8),null);
});

test('Harris treads and approaches share visible and walking heights',()=>{
  const surface=createPavementSurface(),paving=new Batch(),stone=new Batch();
  addHarrisStair(paving,stone,surface,terrain);
  for(const {face} of stair.slabs){
    const [x,,z]=middle(face);
    const rendered=surface.groundAt(x,z);
    assert.notEqual(rendered,null);
    assert.ok(Math.abs(rendered-stair.height(x,z))<1e-6);
    assert.ok(Math.abs(rendered-rules.hAt(x,z))<1e-6);
  }
  for(const points of [southWalk,reversed(southWalk)]){
    const result=walk(points);
    assert.equal(result.open,true,JSON.stringify(result));
    // The path now descends continuously. The old uphill lip on the
    // descent was the abrupt transition to the unsupported ribbon.
    if(points===southWalk)assert.ok(result.rise>.12&&result.rise<.21);
    else assert.ok(result.rise<.02,'no uphill step on the descent');
  }
  for(const [x,z] of upperWalls.map(middle))assert.equal(rules.canTraverse(x,z,stair.height(x,z)??-Infinity),false);
  for(const cheek of harrisCheeks){
    const [x,z]=middle(cheek);
    assert.equal(rules.canTraverse(x,z,terrain(x,z)),false);
  }
});
