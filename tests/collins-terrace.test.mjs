import assert from 'node:assert/strict';
import test from 'node:test';
import {addCollinsTerrace} from '../dist/collins-terrace.js';
import {Batch} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';

test('the Collins café planting stays low and inside the 2025 pavement cut-out',()=>{
  const ground=(x,z)=>sampleGrid(geo.dem,x,z);
  const batch=new Batch();
  addCollinsTerrace(batch,ground);
  const boundary=new Set();
  let tallest=0;
  for(let i=0;i<batch.pos.length;i+=3){
    const [x,y,z]=batch.pos.slice(i,i+3);
    const radial=Math.hypot(x+139.69,z+29.19);
    const height=y-ground(x,z)-.175;
    assert.ok(radial<4.47&&height>=0,'foliage stays above the terrace and within its measured radius');
    if(radial>4.45)boundary.add([x,z].join(','));
    tallest=Math.max(tallest,height);
  }
  assert.ok(boundary.size>=32,'the paving retains its circular lip');
  assert.ok(tallest>.10&&tallest<.18,'low growth leaves the existing tree canopy unobstructed');
  assert.ok(batch.pos.length/9<=350,'cut-out shares the small existing courtyard batch');
});
