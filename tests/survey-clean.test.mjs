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
const raw=new Map(surveyed.map(([i,s])=>[i,{v:s.v.slice(),t:s.t.slice(),spikes:spikes(s)}]));
cleanSurveys(geo.buildings,null);
// Share of the roof surface steeper than 60 degrees.
const steep=({v,t})=>{
  let all=0,over=0;
  for(let i=0;i<t.length;i+=3){
    const [a,b,c]=[0,1,2].map(k=>[0,1,2].map(j=>v[3*t[i+k]+j]/10)),p=b.map((x,j)=>x-a[j]),q=c.map((x,j)=>x-a[j]);
    const n=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],area=Math.hypot(...n)/2;
    all+=area;if(Math.hypot(n[0],n[2])>Math.abs(n[1])*Math.tan(Math.PI/3))over+=area;
  }
  return over/all;
};
const middle=list=>[...list].sort((a,b)=>a-b)[list.length>>1];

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

test('the East dorms are flat roofs joined by walls, not by slanted roof faces',()=>{
  const s=geo.buildings[72].roofSurvey,was=raw.get(72),before=steep(was),after=steep(s);
  assert.ok(before>.2,'the raw mesh bridges its roof levels with steep faces');
  assert.ok(after<.01,(100*after).toFixed(1)+'% of the roof is still steeper than 60 degrees');
  const walls=s.edges.slice(1);
  assert.ok(walls.length>100,'each step should stand on a wall ring');
  for(const [a,b] of walls)assert.ok(Math.abs(s.v[3*a+1]-s.v[3*b+1])<=22,'a step wall keeps a level top');
  // Every foot repeats a surveyed point in plan, so the roof still covers the same ground.
  const plan=new Set();for(let i=0;i<was.v.length;i+=3)plan.add(was.v[i]+'/'+was.v[i+2]);
  for(let i=was.v.length;i<s.v.length;i+=3)assert.ok(plan.has(s.v[i]+'/'+s.v[i+2]));
});

test('no knot of points stands clear of the Stone-Davis ridge',()=>{
  const now=heights(geo.buildings[66].roofSurvey),was=raw.get(66).v.filter((_,i)=>i%3===1);
  assert.ok(Math.max(...was)-middle(was)>75,'the raw survey peaks more than 7.5 m above the middle of the roof');
  assert.ok(Math.max(...now)-middle(now)<=70,(Math.max(...now)-middle(now))/10+' m above the middle of the roof');
  assert.ok(now.filter(y=>y>=600).length>=50,'the pitched roof keeps its ridge');
});
