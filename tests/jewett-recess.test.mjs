import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {campusCollision} from '../dist/world.js';
import {jewettPoint,jewettRecess} from '../dist/campus-passages.js';

// The music wing's lower west wall stands back under the slab beside the Davis
// link (September 2012 Street View). A walker can step in under the slab and
// is stopped by the back wall and by each of the two round columns.
const ground=(x,z)=>sampleGrid(geo.dem,x,z);
const {canTraverse,hAt}=campusCollision(ground);
const free=(u,v)=>{const [x,,z]=jewettPoint(u,0,v);return canTraverse(x,z,hAt(x,z));};

test('a walker can step into the Jewett recess under the slab',()=>{
  const mid=(jewettRecess.n+jewettRecess.s)/2;
  for(const v of [jewettRecess.n+1,mid,jewettRecess.s-1])
    for(const u of [-2,-.78,0,.5])assert.ok(free(u,v),`open at u ${u}, v ${v}`);
  // The set-back wall itself stays solid.
  assert.equal(free(jewettRecess.back+.2,mid),false,'back wall');
  // Outside the recess the outline still holds.
  assert.equal(free(0,jewettRecess.n-1.5),false,'wall north of the recess');
  assert.equal(free(0,jewettRecess.s+1.5),false,'wall south of the recess');
});

test('each round column under the Jewett slab stops the walker',()=>{
  for(const v of jewettRecess.columns){
    assert.equal(free(jewettRecess.columnU,v),false,`column at v ${v}`);
    assert.equal(free(jewettRecess.columnU,v+.3),false,`beside column at v ${v}`);
    assert.ok(free(jewettRecess.columnU,v+1.2),`clear of column at v ${v}`);
  }
});
