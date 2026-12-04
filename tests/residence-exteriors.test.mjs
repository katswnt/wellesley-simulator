import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {createCampusHouseExteriors} from '../dist/campus-house-exteriors.js';
import {createResidenceExteriors} from '../dist/residence-exteriors.js';
import {mungerCourtHeight,mungerCourtBarrier} from '../dist/munger-court.js';
import {dowerPorch,dowerPorchPoint,dowerPorchHeight,dowerPorchBarrier,dowerPorchBase} from '../dist/dower-porch-site.js';
import {campusCollision} from '../dist/world.js';
import {roomBuildings} from '../dist/room-buildings.js';
import {residenceExteriorReview} from '../tools/residence-exterior-review.mjs';

test('all residence entries have a dated visual review or an explicit aerial comparison',()=>{
  const ids=roomBuildings.filter(b=>b.category==='residence').map(b=>b.id).sort();
  assert.deepEqual(residenceExteriorReview.map(b=>b.id).sort(),ids);
  for(const row of residenceExteriorReview){
    assert.ok(row.photoDate&&row.comparison&&row.flora&&row.observed);
    assert.ok(['https:','http:'].includes(new URL(row.source).protocol));
  }
});
test('the residential refinements preserve the survey roofs and finite original mesh geometry',()=>{
  const parts=Object.fromEntries(['bricks','trim','roofs','gothicWindows','roundWindows','plainWindows'].map(key=>[key,new Batch()]));
  const build=createResidenceExteriors(geo,(x,z)=>sampleGrid(geo.dem,x,z),parts);
  let roofs=0;
  for(const i of [50,52,66,68,70,72,81,215,229]){
    const b=geo.buildings[i];assert.equal(build(b),true);
    roofs+=b.roofSurvey.t.length/3;
  }
  assert.equal(build(geo.buildings[51]),false);
  assert.equal(parts.roofs.pos.length/9,roofs);
  for(const b of Object.values(parts))assert.ok(b.pos.every(Number.isFinite));
});
test('Munger’s two photographed stair flights reach the raised courtyard, with the middle wall closed',()=>{
  const h=(x,z)=>sampleGrid(geo.dem,x,z),p=(u,s)=>[-46.8+.99967*u-.0258*s,-261.30-.0258*u-.99967*s];
  for(const u of [-7.1,7.1]){
    let prev=-Infinity;
    for(let s=-7.0;s<=2;s+=.125){
      const [x,z]=p(u,s),y=mungerCourtHeight(x,z,h);assert.ok(y>=prev-1e-5);
      assert.equal(mungerCourtBarrier(x,z,y),false);prev=y;
    }
    assert.ok(Math.abs(prev-44.88)<.001);
  }
  assert.ok(mungerCourtBarrier(...p(0,0),42.4));
  assert.equal(mungerCourtHeight(...p(0,-3),h),null);
});

test('Dower’s front stairs lead onto a raised porch while its side rail stops walkers',()=>{
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),walk=campusCollision(ground);
  const t=dowerPorch.center,point=d=>dowerPorchPoint(t,d);
  const heights=[3.08,2.60,2.20].map(d=>dowerPorchHeight(...point(d),ground));
  assert.deepEqual(heights.map(y=>+(y-dowerPorchBase(ground)).toFixed(2)),[0,.12,.24]);
  for(const d of [3.08,2.60,2.20,1]){
    const [x,z]=point(d);assert.equal(walk.canTraverse(x,z,walk.hAt(x,z)),true);
  }
  const parts=Object.fromEntries(['bricks','trim','roofs','gothicWindows','roundWindows','plainWindows'].map(k=>[k,new Batch()]));
  createResidenceExteriors(geo,ground,parts)(geo.buildings[70]);
  const color=parts.trim.tint('#aa4e3b'),ys=[];
  for(let i=0;i<parts.trim.pos.length;i+=3){
    if(Math.abs(parts.trim.col[i]-color.r)<1e-8&&Math.abs(parts.trim.col[i+1]-color.g)<1e-8&&Math.abs(parts.trim.col[i+2]-color.b)<1e-8)ys.push(parts.trim.pos[i+1]);
  }
  assert.ok(ys.length&&Math.abs(Math.min(...ys)-(dowerPorchBase(ground)+dowerPorch.rise+.035))<1e-6,'door leaf meets the drawn landing');
  const side=dowerPorchPoint(t+dowerPorch.width/2,1.4);
  assert.equal(dowerPorchBarrier(...side,walk.hAt(...side),ground),true);
  assert.equal(walk.canTraverse(...side,walk.hAt(...side)),false);
});

test('Slater and Weaver retain their complete surveyed roof meshes',()=>{
  const parts=Object.fromEntries(['bricks','trim','roofs'].map(key=>[key,new Batch()]));
  const build=createCampusHouseExteriors(geo,(x,z)=>sampleGrid(geo.dem,x,z),parts);
  const houses=[63,69].map(i=>geo.buildings[i]);
  for(const house of houses)assert.equal(build(house),true);
  assert.equal(build(geo.buildings[68]),false);
  assert.equal(parts.roofs.pos.length/3,houses.reduce((sum,b)=>sum+b.roofSurvey.t.length,0));
  for(const batch of Object.values(parts))assert.ok(batch.pos.every(Number.isFinite));
});

test('Dower photographed long side retains a second row under its eave',()=>{
  const parts=Object.fromEntries(['bricks','trim','roofs','gothicWindows','roundWindows','plainWindows'].map(key=>[key,new Batch()]));
  createResidenceExteriors(geo,(x,z)=>sampleGrid(geo.dem,x,z),parts)(geo.buildings[70]);
  const [a,b]=[geo.buildings[70].poly[6],geo.buildings[70].poly[7]],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  const pane=parts.trim.tint('#70878a');let vertices=0;
  for(let i=0;i<parts.trim.pos.length;i+=3){
    const [x,y,z]=parts.trim.pos.slice(i,i+3),t=((x-a[0])*dx+(z-a[1])*dz)/len,dist=Math.abs((x-a[0])*dz-(z-a[1])*dx)/len;
    if(t>1&&t<len-1&&dist<.2&&Math.abs(y-42.20)<.001&&Math.abs(parts.trim.col[i]-pane.r)<1e-8&&Math.abs(parts.trim.col[i+1]-pane.g)<1e-8&&Math.abs(parts.trim.col[i+2]-pane.b)<1e-8)vertices++;
  }
  assert.ok(vertices>=12,'upper side glazing appears at multiple bays');
});
