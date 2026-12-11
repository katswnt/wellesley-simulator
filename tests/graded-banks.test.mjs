import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {gradeBanks,gradedBanks} from '../dist/graded-banks.js';

// Banks graded down to the ground the photographs show (dist/graded-banks.js).
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};
const ground=buildTerrain(new T.Scene(),geo).groundHeight;

test('a graded bank only ever lowers the ground under it',()=>{
  const grid={...geo.dem,heights:geo.dem.heights.slice()};
  gradeBanks(grid);
  let lowered=0;
  for(let i=0;i<grid.heights.length;i++){
    assert.ok(grid.heights[i]<=geo.dem.heights[i],`raised at node ${i}`);
    if(grid.heights[i]<geo.dem.heights[i]-.05)lowered++;
  }
  assert.ok(lowered>=6&&lowered<60,lowered+' nodes lowered');
  assert.ok(gradedBanks.every(b=>!b.raise),'no bank raises the survey');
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
