import assert from 'node:assert/strict';
import test from 'node:test';
import {Batch} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {shaferRack} from '../dist/fixture-data.js';
import {addCampusFixtures} from '../dist/campus-fixtures.js';
import {addQuadForecourts,gradeQuadForecourts,quadForecourtHeight,shaferRackHeight} from '../dist/quad-forecourts.js';
import {createPavementSurface} from '../dist/path-surface.js';
import {buildWaterQuery,sampleGrid} from '../dist/swimming.js';
import {carveGround} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';

const {grid}=carveGround(geo.dem,buildWaterQuery(geo));
const before={...grid,heights:grid.heights.slice()};
gradeQuadForecourts(grid);
const ground=(x,z)=>sampleGrid(grid,x,z),rules=campusCollision(ground);
const paint=new Batch(),surface=createPavementSurface();
addQuadForecourts(paint,surface,ground);

test('the Quad doors and their neighboring forecourts have continuous footing',()=>{
  const height=(x,z)=>Math.max(rules.hAt(x,z),surface.groundAt(x,z)??-Infinity);
  const paths=[
    [[-206.60,-211.7],[-212.01,-211.7]],
    [[-209.35,-211.70],[-209.35,-200.30]],
    [[-152.20,-214.40],[-152.20,-210.20]],
    [[-150.70,-214.40],[-148.01,-214.40]]
  ];
  for(const ends of paths)for(const [a,b] of [ends,ends.toReversed()]){
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.03);
    let last=height(...a);
    for(let i=0;i<=n;i++){
      const f=i/n,x=a[0]+f*(b[0]-a[0]),z=a[1]+f*(b[1]-a[1]),next=height(x,z);
      assert.ok(rules.canTraverse(x,z,last),`blocked at ${x}, ${z}`);
      assert.ok(Math.abs(last-next)<.21,`unexpected step ${(next-last).toFixed(2)} m at ${x}, ${z}`);
      last=next;
    }
  }
  for(const [x,z] of [[-211.5,-202.4],[-151.5,-211.1]]){
    assert.equal(surface.groundAt(x,z),quadForecourtHeight(x,z));
    assert.equal(rules.hAt(x,z),surface.groundAt(x,z));
    assert.ok(ground(x,z)<surface.groundAt(x,z));
    assert.ok(rules.rooted(x,z,0),'keep grass off the paving');
  }
  for(const p of [[-205,-191],[-156.25,-206],[-180,-230]])assert.equal(ground(...p),sampleGrid(before,...p));
});

test('all four rack loops have both feet seated above the paved Shafer pad',()=>{
  const rails=new Batch(),road=new Batch(),walk=new Batch(),[x,z]=shaferRack;
  addCampusFixtures(rails,road,walk,ground);
  const feet=[];
  for(let i=0;i<rails.pos.length;i+=3){
    const [u,y,v]=rails.pos.slice(i,i+3);
    if(Math.abs(Math.abs(u-x)-.032)>1e-8||Math.abs(v-z)>2||Math.abs(y-shaferRackHeight)>1e-8)continue;
    assert.equal(surface.groundAt(u,v),shaferRackHeight);
    assert.ok(ground(u,v)<y-.04);
    if(!feet.some(d=>Math.abs(d-v)<.04))feet.push(v);
  }
  assert.equal(feet.length,8);
});
