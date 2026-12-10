import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {campusCollision} from '../dist/world.js';
import {additionalBuildings} from '../dist/additional-buildings.js';
import {addWabanHouse} from '../dist/waban-exterior.js';
import {wabanFootprint,wabanPorchPassage,wabanDeckRise,wabanSteps,wabanRails} from '../dist/waban-site.js';
import {createParkour} from '../dist/parkour.js';
import * as T from '../dist/vendor/three.module.min.js';

test('Waban plan, rendered ranges, and walking collision share the corrected south edge',()=>{
  const house=geo.buildings[15];
  assert.deepEqual(house.poly,wabanFootprint);
  assert.equal(house.roofSurvey,undefined);
  const trim=new Batch(),roofs=new Batch(),plainWindows=new Batch();
  addWabanHouse(house,()=>36,{trim,roofs,plainWindows});
  const y=roofs.pos.filter((_,i)=>i%3===1);
  const z=roofs.pos.filter((_,i)=>i%3===2);
  assert.ok(Math.max(...y)>45.8&&Math.max(...y)<46.2);
  assert.ok(Math.min(...y)<41.6);
  assert.ok(Math.max(...z)>747.2); // the canted bay projects south
  const walk=campusCollision(()=>36);
  assert.equal(walk.canTraverse(240,744,36),false);
  assert.equal(walk.canTraverse(237,746.8,36),false);
  assert.equal(walk.canTraverse(233.1,735.9,36),true);
  assert.equal(wabanPorchPassage(233.1,735.9,36),true);
  assert.equal(walk.canTraverse(231.9,735.9,36),true);
  assert.equal(walk.rooted(233.1,735.9,0),true);
  // The raised deck is footing, reached up two treads; the railing is shut.
  assert.ok(Math.abs(walk.hAt(233.1,735.9)-36-wabanDeckRise)<1e-9);
  const treads=[0,1].map(k=>walk.hAt(wabanSteps.x-wabanSteps.tread*(k+.5),735.9)-36);
  assert.ok(treads[0]>treads[1]&&treads[1]>0&&wabanDeckRise-treads[0]<.25&&treads[1]<.25,'treads rise in even steps');
  for(const [x0,z0,x1,z1] of wabanRails)assert.equal(walk.canTraverse((x0+x1)/2,(z0+z1)/2,36+wabanDeckRise),false);
  const entry=additionalBuildings.find(b=>b[0]==='waban-house');
  assert.deepEqual(entry[4],[235.1,735.9]);
  assert.deepEqual(entry[5],[231.9,735.9]);
  const scene=new T.Scene(),roofMesh=roofs.mesh(scene);
  roofMesh.userData.walkableRoof=true;
  const climb=createParkour({scene,geo,groundHeight:()=>36,canTraverse:walk.canTraverse,passageAt:walk.passageAt});
  assert.ok(Math.abs(climb.support(239.6,733.8,46.2)-46.05)<.12,'main roof is actual footing');
  assert.ok(Math.abs(climb.support(247,742.2,44)-43.72)<.12,'lower east roof is actual footing');
  assert.equal(climb.canOccupy(233.1,735.9,36+wabanDeckRise),true,'the porch deck stays open');
});
