import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {smoothAlumnaeValley} from '../dist/alumnae-valley.js';

test('Lulu footway smoothing reduces short ripples while leaving the marsh and distant landscape intact',()=>{
  const before={...geo.dem,heights:Float32Array.from(geo.dem.heights)};
  const after={...before,heights:Float32Array.from(before.heights)};
  smoothAlumnaeValley(after,geo.paths);
  const a=[-313.7,-77.2],b=[-300,-100.5];
  const roughness=grid=>{
    const y=Array.from({length:41},(_,i)=>sampleGrid(grid,a[0]+(b[0]-a[0])*i/40,a[1]+(b[1]-a[1])*i/40));
    return Math.sqrt(y.slice(1,-1).reduce((sum,_,i)=>sum+(y[i]-2*y[i+1]+y[i+2])**2,0)/39);
  };
  assert.ok(roughness(after)<roughness(before)*.6,'path has less short-scale variation');
  let changed=0;
  for(let i=0;i<before.heights.length;i++){
    const d=Math.abs(after.heights[i]-before.heights[i]);if(d){changed++;assert.ok(d<=.25001);}
  }
  assert.ok(changed>0&&changed<250,'changes remain in the narrow footway corridor');
  for(const p of [[-338,-75],[-340,-55],[-380,-90],[-280,-90]])
    assert.equal(sampleGrid(after,...p),sampleGrid(before,...p),'marsh and distant sites remain unchanged');
});
