import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {campusCollision} from '../dist/world.js';
import {createFacultyHouseExteriors} from '../dist/faculty-house-exteriors.js';
import {cheeverPorch,cheeverPorchPoint} from '../dist/cheever-porch-site.js';

const ground=(x,z)=>sampleGrid(geo.dem,x,z);

// Each drawn porch column has a block of its own, so the walker stops at it
// rather than passing through, and the door between the pairs stays open.
test('Cheever House porch draws four front columns in two pairs, each solid to the walker',()=>{
  const walk=campusCollision(ground),{center,front,back,columns}=cheeverPorch;
  assert.equal(columns.length,4);
  for(const [t,d] of [...columns.map(dx=>[center+dx,front]),[center-2.81,back],[center+2.81,back]]){
    const [x,z]=cheeverPorchPoint(t,d);assert.equal(walk.solid(x,z,0,walk.hAt(x,z)),true);
  }
  const [x,z]=cheeverPorchPoint(center,front);assert.equal(walk.solid(x,z,0,walk.hAt(x,z)),false);
  const trim=new Batch();
  createFacultyHouseExteriors(geo,ground,{trim,roofs:new Batch(),bricks:new Batch()})(geo.buildings[16]);
  // Vertices of each drawn column ring sit within 0.21 m of its station.
  for(const dx of columns){
    const [cx,cz]=cheeverPorchPoint(center+dx,front);let near=0;
    for(let i=0;i<trim.pos.length;i+=3)if(Math.hypot(trim.pos[i]-cx,trim.pos[i+2]-cz)<.21)near++;
    assert.ok(near>=60,`a column is drawn ${dx} m from the door`);
  }
});
