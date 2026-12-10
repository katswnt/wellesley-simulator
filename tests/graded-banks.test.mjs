import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {gradeBanks,gradedBanks} from '../dist/graded-banks.js';
import {sillClearance} from '../dist/landscape-kit.js';

// Banks graded down to the ground the photographs show (dist/graded-banks.js).
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};
const ground=buildTerrain(new T.Scene(),geo).groundHeight;

test('a graded bank only ever lowers the ground under it, unless it is marked raise, which only raises',()=>{
  const grid={...geo.dem,heights:geo.dem.heights.slice()};
  gradeBanks(grid);
  let lowered=0,raised=0;
  const {x,z,step,cols}=geo.dem,raising=gradedBanks.filter(b=>b.raise);
  for(let i=0;i<grid.heights.length;i++){
    const px=x+(i%cols)*step,pz=z+Math.floor(i/cols)*step;
    const inRaise=raising.some(({frame,along:[s0,s1],out:[o0,o1]})=>{const [s,o]=frame(px,pz);return s>=s0&&s<=s1&&o>=o0&&o<=o1;});
    if(inRaise)assert.ok(grid.heights[i]>=geo.dem.heights[i],`lowered at node ${i}`);
    else assert.ok(grid.heights[i]<=geo.dem.heights[i],`raised at node ${i}`);
    if(grid.heights[i]<geo.dem.heights[i]-.05)lowered++;
    if(grid.heights[i]>geo.dem.heights[i]+.05)raised++;
  }
  assert.ok(lowered>=6&&lowered<60,lowered+' nodes lowered');
  assert.ok(raised>=8&&raised<40,raised+' nodes raised');
});

test('east of the green-door flight the grass is raised off the void fill at Founders’ south face, and held at 41 m',()=>{
  // July 2017 panorama from the head of the south stair (42.2924284,-71.3055077, heading 30):
  // grass to the oriel bays' stone base, their lowest lights (sills 42.1 m) just over it.
  const at=x=>{const t=(x-1.3)/16.2;return [1.3+16.2*t,74.2+5.9*t];};
  for(const x of [7,8,9.4,10.5,12,13.9,14.8,15.6]){
    const [fx,fz]=at(x);
    for(const o of [0,.4,1]){
      const g=ground(fx-.3422*o,fz+.9397*o);
      assert.ok(g+sillClearance<=42.1,`x ${x}, ${o} m out: ${g.toFixed(2)}`);
      // The raise is held at or under 41.0 m until the quad pass settles the lowest sills
      // (41.1-42.1 m) and the face line; ground the survey already has higher is left alone.
      const {foundersSouthEast:bank}=Object.fromEntries(gradedBanks.map((b,i)=>[b.raise?'foundersSouthEast':i,b]));
      assert.ok(bank.level(x-1.3,o)<=41.0+1e-9,`x ${x}, ${o} m out: the raise is over the hold`);
      if(x>=8)assert.ok(g<=41.0+.02,`x ${x}, ${o} m out: ${g.toFixed(2)} over the hold`);
      if(x>=8&&x<=15&&o<=.4)assert.ok(g>40.8,`x ${x}, ${o} m out: ${g.toFixed(2)} is still the void fill`);
    }
  }
});

test('from the north drive, Alumnae Hall’s north-west ground-floor window is clear of the bed',()=>{
  // July 2017 panorama 42.2949902,-71.3101852, heading 190: the three-light window
  // (sill 39.2 m, about 4.9 m along the north face) shows whole, brick and base course under it.
  const eye=[-385.8,ground(-385.8,-198.9)+1.6,-198.9];
  const [ax,az]=[-396.8,-183.3],[dx,dz]=[.9693,.2482];
  for(const s of [3.8,4.9,6.0])for(const y of [39.2,38.6]){
    const target=[ax+dx*s,y,az+dz*s];
    for(let t=.04;t<.96;t+=.02){
      const x=eye[0]+(target[0]-eye[0])*t,z=eye[2]+(target[2]-eye[2])*t,h=eye[1]+(target[1]-eye[1])*t;
      assert.ok(ground(x,z)<h,`bed over the sight line to ${s} m, ${y} m at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  assert.ok(Math.abs(ground(-391.93,-182.57)-38.25)<.1,'the foot of the face');
});
