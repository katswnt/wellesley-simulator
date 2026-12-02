import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {buildings} from '../dist/room-directory.js';
import {cleanSurveys} from '../dist/survey-clean.js';

const college=new Set(buildings.map(b=>b.footprint).filter(i=>i!=null));
const heights=s=>s.v.filter((_,i)=>i%3===1);
// A wall-top sample more than 2.5 m above or below both of its neighbours.
const spikes=s=>s.edges.reduce((n,ring)=>n+ring.filter((id,i)=>{
  const y=k=>s.v[3*ring[(i+k+ring.length)%ring.length]+1]/10,a=y(-1),b=y(0),c=y(1);
  return b-Math.max(a,c)>2.5||Math.min(a,c)-b>2.5;
}).length,0);
const surveyed=geo.buildings.map((b,i)=>[i,b.roofSurvey]).filter(([i,s])=>s&&college.has(i));
const raw=new Map(surveyed.map(([i,s])=>[i,{v:s.v.slice(),spikes:spikes(s)}]));
cleanSurveys(geo.buildings,null);

test('cleaning levels the wall tops of College buildings',()=>{
  const before=[...raw.values()].reduce((n,r)=>n+r.spikes,0),after=surveyed.reduce((n,[,s])=>n+spikes(s),0);
  assert.ok(before>100,'the raw survey is expected to be noisy');
  assert.ok(after<=12,after+' wall-top spikes remain');
});

test('the pit in the Jewett roof is filled and curved roofs are left alone',()=>{
  const jewett=geo.buildings[47].roofSurvey;
  assert.ok(Math.min(...heights(jewett))-Math.min(...raw.get(47).v.filter((_,i)=>i%3===1))>50,'the lowest Jewett roof point should rise by more than 5 m');
  for(const i of [73,76])assert.deepEqual([...geo.buildings[i].roofSurvey.v],[...raw.get(i).v]);
});

test('cleaning never raises a roof above its measured top and runs once',()=>{
  for(const [i,s] of surveyed)assert.ok(Math.max(...heights(s))<=Math.max(...raw.get(i).v.filter((_,k)=>k%3===1)),'footprint '+i);
  const once=surveyed.map(([,s])=>s.v.slice());
  cleanSurveys(geo.buildings,null);
  surveyed.forEach(([,s],k)=>assert.deepEqual([...s.v],[...once[k]]));
});
