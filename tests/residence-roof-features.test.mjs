import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {cleanSurveys} from '../dist/survey-clean.js';
import {createResidenceExteriors,frenchShed} from '../dist/residence-exteriors.js';
import {mungerNorthPoint} from '../dist/munger-north-entry.js';
import {homesteadFrame,homesteadRoof} from '../dist/homestead-roof.js';

// The game cleans the surveyed roofs before any exterior stands features on them; so does this.
const ground=(x,z)=>sampleGrid(geo.dem,x,z);
cleanSurveys(geo.buildings,ground);
const draw=i=>{
  const parts=Object.fromEntries(['bricks','trim','roofs','gothicWindows','roundWindows','plainWindows'].map(k=>[k,new Batch()]));
  assert.equal(createResidenceExteriors(geo,ground,parts)(geo.buildings[i]),true);
  return parts;
};
const near=(batch,[x,y,z],r)=>{
  for(let i=0;i<batch.pos.length;i+=3)if(Math.hypot(batch.pos[i]-x,batch.pos[i+1]-y,batch.pos[i+2]-z)<r)return true;
  return false;
};

test('Munger’s Central Street front carries a coped wall gable over each end bay',()=>{
  const {bricks}=draw(52);
  // Google Earth 3D: the gables stand over the outermost window columns, 21.7 m either side of
  // the door, and peak about 2.8 m over the surveyed eave, below the 58.5 m ridge.
  for(const side of [-1,1]){
    const [x,z]=mungerNorthPoint(side*21.7,.06);
    let peak=-Infinity;
    for(let i=0;i<bricks.pos.length;i+=3)if(Math.hypot(bricks.pos[i]-x,bricks.pos[i+2]-z)<.05)peak=Math.max(peak,bricks.pos[i+1]);
    assert.ok(peak>57.6&&peak<58.4,`the ${side<0?'west':'east'} gable peaks at ${peak.toFixed(2)} m`);
  }
});

test('the French House’s north-west roof carries the wide shed dormer Earth shows',()=>{
  const {trim}=draw(215),poly=geo.buildings[215].poly,[a,b]=[poly[3],poly[4]];
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  // Inward from the north-west end is toward the house's middle.
  const c=poly.reduce((s,p)=>[s[0]+p[0]/poly.length,s[1]+p[1]/poly.length],[0,0]);
  const sign=Math.sign((c[0]-a[0])*-uz+(c[1]-a[1])*ux),at=(t,d)=>[a[0]+ux*t-uz*d*sign,a[1]+uz*t+ux*d*sign];
  for(const t of [frenchShed.t-frenchShed.w/2,frenchShed.t+frenchShed.w/2]){
    const [x,z]=at(t,frenchShed.d);
    assert.ok(near(trim,[x,frenchShed.hi,z],.05),`the front's head corner at ${t.toFixed(2)} m`);
  }
});

test('Homestead’s dormers stand on its own roof: two on the south slope, one on the courtyard slope, two north and the box dormer',()=>{
  const {trim}=draw(68),{world}=homesteadFrame(geo.buildings[68].poly);
  // Plan points (u west along the north wall, v south of it) just inside each dormer's front,
  // and the eave under it: each dormer stands at least 1.5 m over its eave.
  const fronts={north:[[9.3,.3],[15.5,.3]],south:[[16.7,24.75],[10.4,24.75]],courtyard:[[6.8,9.8]],box:[[10.5,16.9]]};
  for(const [slope,points] of Object.entries(fronts))for(const [u,v] of points){
    const eave=slope==='north'?homesteadRoof.northEave:homesteadRoof.eave;
    const [x,z]=world(u,v);let high=-Infinity;
    for(let i=0;i<trim.pos.length;i+=3)if(Math.hypot(trim.pos[i]-x,trim.pos[i+2]-z)<.4)high=Math.max(high,trim.pos[i+1]);
    assert.ok(high>eave+1.5,`the ${slope} dormer at u ${u} reaches ${high.toFixed(2)} m`);
  }
});
