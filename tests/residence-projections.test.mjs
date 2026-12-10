import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {cleanSurveys} from '../dist/survey-clean.js';
import {createResidenceExteriors} from '../dist/residence-exteriors.js';
import {campusCollision} from '../dist/world.js';
import {lakeSouth,lakePoint,frenchStairBay,frenchDrive,frenchGardenPorches,frenchGarden,dowerNorthPorch,dowerNorth} from '../dist/residence-projections-site.js';

// Parts that stand out from residence walls no photograph reaches, read from the laser survey's
// building returns: each is drawn where the walker meets it.
const ground=(x,z)=>sampleGrid(geo.dem,x,z);
cleanSurveys(geo.buildings,ground);
const walk=campusCollision(ground);
const draw=i=>{
  const parts=Object.fromEntries(['bricks','trim','roofs','gothicWindows','roundWindows','plainWindows'].map(k=>[k,new Batch()]));
  assert.equal(createResidenceExteriors(geo,ground,parts)(geo.buildings[i]),true);
  return parts;
};
// Highest drawn point within r of a plan point.
const peak=(batch,[x,z],r)=>{
  let h=-Infinity;
  for(let i=0;i<batch.pos.length;i+=3)if(Math.hypot(batch.pos[i]-x,batch.pos[i+2]-z)<r)h=Math.max(h,batch.pos[i+1]);
  return h;
};
const near=(batch,[x,z],y,r)=>{
  for(let i=0;i<batch.pos.length;i+=3)if(Math.hypot(batch.pos[i]-x,batch.pos[i+1]-y,batch.pos[i+2]-z)<r)return true;
  return false;
};
const blocked=([x,z])=>!walk.canTraverse(x,z,walk.hAt(x,z));

test('Lake House’s south end carries its outside chimney, the hooded door and the dormer over it',()=>{
  const {bricks,trim}=draw(50),{chimney:c,entry:e,dormer:d}=lakeSouth,mid=(c.from+c.to)/2;
  assert.ok(near(bricks,lakePoint(c.from,c.depth),c.top,.05)&&near(bricks,lakePoint(c.to,c.depth),c.top,.05),'the stack’s front reaches its surveyed top');
  assert.ok(near(trim,lakePoint(c.from-.07,c.depth+.07),c.top+.14,.05),'the stack carries its cap');
  assert.ok(blocked(lakePoint(mid,c.depth/2)),'the walker keeps outside the chimney');
  assert.ok(near(trim,lakePoint(e.t,e.depth),e.ridge,.05),'the hood’s ridge is drawn at its depth');
  const dormer=peak(trim,lakePoint(d.t,-d.set-.3),.4);
  assert.ok(dormer>d.eave&&dormer<d.ridge+.2,`the dormer rises to ${dormer.toFixed(2)} m`);
});

test('French House’s drive side carries the round stair bay with its cone roof, and the walker keeps outside it',()=>{
  const {trim}=draw(215),{t,d,r,eave,apex}=frenchStairBay;
  assert.ok(near(trim,frenchDrive(t,d+r),eave,.05),'the drum’s front reaches the eave');
  assert.ok(near(trim,frenchDrive(t,d),apex,.05),'the cone rises to its apex');
  for(const out of [.3,d,d+r-.2])assert.ok(blocked(frenchDrive(t,out)),`the bay blocks ${out.toFixed(1)} m out`);
});

test('French House’s garden side carries its two flat porch roofs on posts',()=>{
  const {trim}=draw(215);
  for(const p of frenchGardenPorches.porches){
    assert.ok(near(trim,frenchGarden(p.from,p.depth),p.top,.05),`the porch roof at ${p.top} m reaches its outer corner`);
    for(const t of p.posts)assert.ok(blocked(frenchGarden(t,p.depth-.2)),`the post at ${t} m stops the walker`);
  }
});

test('Dower’s north end has a lean-to porch on two posts over a door',()=>{
  const {trim}=draw(70),{from,to,depth,high,low}=dowerNorthPorch;
  assert.ok(near(trim,dowerNorth(from-.1,depth+.1),low,.05),'the porch roof’s low edge');
  assert.ok(near(trim,dowerNorth(to+.1,0),high,.05),'the porch roof meets the wall');
  for(const t of [from+.15,to-.15])assert.ok(blocked(dowerNorth(t,depth-.15)),`the post at ${t.toFixed(2)} m stops the walker`);
  assert.ok(!blocked(dowerNorth((from+to)/2,depth-.6)),'the walker can stand under the porch roof');
});
