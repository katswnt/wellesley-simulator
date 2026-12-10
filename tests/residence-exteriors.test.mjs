import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {createCampusHouseExteriors} from '../dist/campus-house-exteriors.js';
import {createResidenceExteriors} from '../dist/residence-exteriors.js';
import {homesteadRoofSurvey} from '../dist/homestead-roof.js';
import {mungerCourtHeight,mungerCourtBarrier} from '../dist/munger-court.js';
import {dowerPorch,dowerPorchPoint,dowerPorchHeight,dowerPorchBarrier,dowerPorchBase} from '../dist/dower-porch-site.js';
import {campusCollision} from '../dist/world.js';
import {stoneDavisOriel,stoneDavisOrielPoint} from '../dist/stone-davis-oriel-site.js';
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
    // Homestead draws its own roof (homestead-roof.js); every other house draws its survey.
    roofs+=(i===68?homesteadRoofSurvey(b.roofSurvey,b.poly):b.roofSurvey).t.length/3;
  }
  assert.equal(build(geo.buildings[51]),false);
  assert.equal(parts.roofs.pos.length/9,roofs);
  for(const b of Object.values(parts))assert.ok(b.pos.every(Number.isFinite));
});
test('Munger’s court stair climbs beside each pavilion, turns inward and meets over the closed door wall',()=>{
  const h=(x,z)=>sampleGrid(geo.dem,x,z),p=(u,s)=>[-46.8+.99967*u-.0258*s,-261.30-.0258*u-.99967*s],axis=.61;
  const walk=campusCollision(h);
  for(const side of [-1,1]){
    // Up the lower flight, across the corner landing, up the inward flight, then onto the court.
    const route=[[3.8,2.4],[3.8,7.5],[0,7.5],[0,11]];
    let prev=h(...p(axis+side*3.8,2.4)),steps=0;
    for(let leg=1;leg<route.length;leg++){
      const [a0,s0]=route[leg-1],[a1,s1]=route[leg],n=Math.ceil(Math.hypot(a1-a0,s1-s0)/.05);
      for(let i=1;i<=n;i++){
        const [x,z]=p(axis+side*(a0+(a1-a0)*i/n),s0+(s1-s0)*i/n),y=walk.hAt(x,z);
        assert.ok(y>=prev-.02&&y-prev<.2,`a tread of ${(y-prev).toFixed(2)} m at ${x.toFixed(1)}, ${z.toFixed(1)}`);
        assert.equal(walk.canTraverse(x,z,y),true);
        if(y-prev>.05)steps++;
        prev=y;
      }
    }
    assert.equal(steps,18);
    assert.ok(Math.abs(prev-45.78)<.001);
    // The foot stands on the lawn and the head on the surveyed court.
    assert.ok(Math.abs(mungerCourtHeight(...p(axis+side*3.8,3.31),h)-h(...p(axis+side*3.8,3.2)))<.2);
    assert.ok(Math.abs(mungerCourtHeight(...p(axis+side*3,14.19),h)-h(...p(axis+side*3,14.3)))<.03);
    // Stringers, the pavilion and the court's edge keep a walker from stepping through a wall.
    const flight=mungerCourtHeight(...p(axis+side*3.8,5),h);
    assert.ok(mungerCourtBarrier(...p(axis+side*2.7,5),flight));
    assert.ok(mungerCourtBarrier(...p(axis+side*4.9,4.5),flight));
    assert.ok(mungerCourtBarrier(...p(axis+side*8,8),42.8)&&mungerCourtBarrier(...p(axis+side*8,11.9),45.78));
    assert.equal(mungerCourtBarrier(...p(axis+side*8,9),46.52),false);
    assert.ok(mungerCourtBarrier(...p(axis+side*3.8,8.6),44.6)&&mungerCourtBarrier(...p(axis+side*3,8.6),45.78));
  }
  assert.ok(mungerCourtBarrier(...p(axis,6.4),42.9));
  assert.equal(mungerCourtHeight(...p(axis,5),h),null);
  assert.equal(mungerCourtBarrier(...p(axis,8.6),45.78),false);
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
  const side=dowerPorchPoint(dowerPorch.to,1.4);
  assert.equal(dowerPorchBarrier(...side,walk.hAt(...side),ground),true);
  assert.equal(walk.canTraverse(...side,walk.hAt(...side)),false);
});

test('Stone–Davis’s College Road oriel stands proud of the wall and the walker keeps outside it',()=>{
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),walk=campusCollision(ground);
  const {from,to,depth}=stoneDavisOriel,mid=(from+to)/2;
  for(const d of [.3,depth/2,depth-.1]){
    const [x,z]=stoneDavisOrielPoint(mid,d);assert.equal(walk.canTraverse(x,z,walk.hAt(x,z)),false);
  }
  const [x,z]=stoneDavisOrielPoint(mid,depth+1.2);assert.equal(walk.canTraverse(x,z,walk.hAt(x,z)),true);
  const parts=Object.fromEntries(['bricks','trim','roofs','gothicWindows','roundWindows','plainWindows'].map(k=>[k,new Batch()]));
  createResidenceExteriors(geo,ground,parts)(geo.buildings[66]);
  const [ax,az]=stoneDavisOrielPoint(0,0),[bx,bz]=stoneDavisOrielPoint(1,0),ux=bx-ax,uz=bz-az;let front=0;
  for(let i=0;i<parts.bricks.pos.length;i+=3){
    const dx=parts.bricks.pos[i]-ax,dz=parts.bricks.pos[i+2]-az,t=dx*ux+dz*uz,d=dz*ux-dx*uz;
    if(t>from-.01&&t<to+.01&&Math.abs(d-depth)<.01)front++;
  }
  assert.ok(front>=4,'the oriel front is drawn at its full depth');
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
