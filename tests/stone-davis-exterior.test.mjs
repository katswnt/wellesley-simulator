import assert from 'node:assert/strict';
import test from 'node:test';
import {stoneDavisEntryPoint as entryPoint,stoneDavisThreshold,stoneDavisSteps,diningRotundas} from '../dist/stone-davis-site.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {addStoneDavisSteps,createStoneDavisApron} from '../dist/stone-davis-exterior.js';
import {Batch} from '../dist/landscape-kit.js';
import * as THREE from '../dist/vendor/three.module.min.js';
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
  // The lawn east of the forecourt's fieldstone wall runs on to the dining pavilions.
  assert.ok(walk([[220.5,203.5],[219,214]]).open);
});

test('the visible concrete fills the Stone-Davis approach and joins the lowest tread',()=>{
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),{front,rise,steps}=stoneDavisSteps;
  const {height}=createStoneDavisApron(ground),bottom=stoneDavisThreshold-rise*steps;
  const batch=new Batch(),scene=new THREE.Scene();
  addStoneDavisSteps(batch,ground);
  const mesh=batch.mesh(scene);
  for(const d of [front+.05,front+.8,front+2.0,front+5.5,front+6.9])for(const u of [-3,-2,0,2,3]){
    const [x,z]=entryPoint(u,d),y=height(x,z);
    assert.ok(Number.isFinite(y));
    assert.ok(Math.abs(rules.hAt(x,z)-y)<.001);
    const hit=new THREE.Raycaster(new THREE.Vector3(x,y+.028,z),new THREE.Vector3(0,-1,0),0,.065).intersectObject(mesh)[0];
    assert.ok(hit&&Math.abs(hit.point.y-y)<.001);
  }
  assert.ok(Math.abs(height(...entryPoint(0,front+.001))-bottom)<.001);
});
