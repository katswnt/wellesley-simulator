import assert from 'node:assert/strict';
import test from 'node:test';
import {contains,edgeDistance} from '../dist/landscape-kit.js';
import {jewettColonnade,jewettColumns,jewettPoint,towerNorthPortal,towerPorchBase} from '../dist/campus-passages.js';
import {towerPlan} from '../dist/tower-court-passages.js';
import {walk,reversed,rules} from './support/campus-walker.mjs';
import {openings,closed} from './support/campus-openings.mjs';

const footprint=name=>rules.walkingGeo.buildings.find(b=>b.name===name);
const sampled=line=>line.slice(1).flatMap((b,i)=>{
  const a=line[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.1);
  return Array.from({length:n+1},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);
});

test('every opening drawn on a College building outside the Quad is walkable both ways',()=>{
  assert.equal(openings.length,31);
  for(const {name,building,line,oneWay} of openings){
    // The line is only an opening if the building's footprint would close it.
    const b=footprint(building);assert.ok(b,name);
    assert.ok(sampled(line).some(([x,z])=>contains(b.poly,x,z)||edgeDistance(b.poly,x,z)<.35),name+' misses '+building);
    const out=walk(line);
    assert.ok(out.open,name+' is blocked at '+out.at?.map(n=>n.toFixed(2))+' by '+out.by);
    assert.ok(out.rise<.36,name+' has a '+out.rise.toFixed(2)+' m step');
    // A walk that ends at a door or wall turns round and leaves the way it came.
    const back=walk(oneWay?[...line,...reversed(line).slice(1)]:reversed(line));
    assert.ok(back.open,name+' is blocked returning at '+back.at?.map(n=>n.toFixed(2))+' by '+back.by);
  }
});

test('masonry, glass and columns beside the openings stay solid',()=>{
  for(const {name,line} of closed){
    const out=walk(line);
    assert.equal(out.open,false,name);
    assert.match(out.by,/Tower Court|Jewett/,name);
  }
});

test('the Jewett colonnades release only the ground under the overhang',()=>{
  const at=(u,v,feet)=>jewettColonnade(...jewettPoint(u,0,v).filter((_,i)=>i!==1),feet);
  assert.equal(jewettColumns.length,26);
  for(const [u,v] of jewettColumns){
    assert.equal(at(u,v,44),false);
    // Each column stands under the overhang, with open floor on its bay side.
    assert.ok(Math.abs(v+.53)<.001||Math.abs(v+16.49)<.001);
    assert.equal(at(u+2.2>58?u-2.2:u+2.2,v,44),true);
  }
  assert.equal(at(30,-.6,44),true);assert.equal(at(30,-16.4,44),true);
  assert.equal(at(30,-.6,52),false,'the slab soffit stops a raised walker');
  assert.equal(at(30,-.6,60.5),false,'the roof stays solid');
  assert.equal(at(30,-8.5,44),false,'the ground storey stays solid');
  assert.equal(at(30,.6,44),false);assert.equal(at(-1,-8,44),false);
});

test('the Tower Court north arch follows its drawn jambs and crown',()=>{
  const at=(u,v,feet=towerPorchBase)=>towerNorthPortal(...towerPlan(u,v),feet);
  assert.equal(at(0,-8.14),true);assert.equal(at(1.5,-8.14),true);
  assert.equal(at(1.82,-8.14),false,'the jamb is 1.82 m from the centre');
  assert.equal(at(0,-8.14,towerPorchBase+2.1),false,'the crown is 3.5 m above the pavement');
  assert.equal(at(2.1,-7),true);assert.equal(at(2.1,-7.6),false,'the north wall is 42 cm thick');
  assert.equal(at(0,-9),false);assert.equal(at(0,-6),false,'the drive rule takes over in the lane');
});
