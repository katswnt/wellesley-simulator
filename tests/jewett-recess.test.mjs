import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {campusCollision} from '../dist/world.js';
import {jewettPoint,jewettRecess,jewettDockDoors,jewettRecessBed,jewettRecessBedGround} from '../dist/campus-passages.js';
import {yardWallHeight} from '../dist/yard-walls.js';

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
    // Clear on the mulch beside it.
    assert.ok(free(jewettRecess.columnU,v+1.2),`clear of column at v ${v}`);
  }
});

// The passage planter's mulch runs back under the slab to the set-back wall, from the
// loading dock to the recess's south end, with both round columns standing in it (July
// 2017 view from the Davis plaza). The planter's kerb face, on the line in
// dist/jewett-planter-site.js, stops a walker on the drive; one who climbs it stands on
// the mulch, and the bed is level with the planter's own mulch where they meet.
test('the planter’s bed runs under Jewett’s slab from the dock, round both columns, behind a kerb a walker can climb',()=>{
  const bed=jewettRecessBed,at=(u,v)=>{const [x,,z]=jewettPoint(u,0,v);return [x,z];};
  assert.ok(Math.abs(bed.n-jewettRecess.n)<.05,'the bed starts where the recess does, at the dock');
  for(const v of [-66,-63.5,-60,-57,-54]){
    const [x,z]=at(.6,v),mulch=jewettRecessBedGround(v)+bed.mulch;
    assert.ok(Math.abs(hAt(x,z)-mulch)<.01,`mulch level at v ${v}`);
    assert.ok(canTraverse(x,z,hAt(x,z)),`the bed is walkable at v ${v}`);
    // Where the planter meets the bed the two mulch levels agree.
    const [px,pz]=at(-1.0,v),[bx,bz]=at(-.6,v);
    assert.ok(Math.abs(yardWallHeight(px,pz)-hAt(bx,bz))<.03,`planter and bed meet level at v ${v}`);
    // The kerb face holds a walker on the drive below its top.
    const [kx,kz]=at(-1.62,v),top=jewettRecessBedGround(v)+bed.height;
    assert.equal(canTraverse(kx,kz,top-.3),false,`kerb holds a walker on the drive at v ${v}`);
  }
  // Both columns stand in the bed.
  for(const v of jewettRecess.columns){
    const [x,z]=at(jewettRecess.columnU,v+.6);
    assert.ok(Math.abs(hAt(x,z)-jewettRecessBedGround(v+.6)-bed.mulch)<.01,`mulch round the column at v ${v}`);
  }
});

// North of the recess the lower west wall is drawn at u -0.78 + (v + 41.42) * 0.05 / -39.78
// (about u -0.74 along the dock, dist/jewett-arts.js), with the outline 4 cm behind it.
// The ground pass's loading dock (dist/yard-walls.js) runs on under that wall to u -0.45,
// so the walkable deck is the strip from the dock's edge to the wall face: the walker's
// centre reaches to within its 0.35 m clearance of the brick, the whole dock's length.
// At the white double doors the walker stops 0.35 m off the door leaves instead.
test('a walker walks Jewett’s whole loading dock up to the wall and climbs both of its flights',()=>{
  const wall=v=>-.78+(v+41.42)*(.05/-39.78),{face,n,s}=jewettDockDoors;
  const atDoors=v=>v>n-.35&&v<s+.35;
  for(let v=-80.6;v<=-67.3;v+=.25){
    const reach=atDoors(v)?face-.4:wall(v)-.4;
    for(let u=-1.85;u<=reach;u+=.05)assert.ok(free(u,v),`dock open at u ${u.toFixed(2)}, v ${v.toFixed(2)}`);
    assert.equal(free(wall(v)-.2,v),false,`the wall holds at v ${v.toFixed(2)}`);
    if(v>n&&v<s)assert.equal(free(face-.3,v),false,`the doors hold at v ${v.toFixed(2)}`);
  }
  // One continuous walk: up the six risers from the yard, the length of the dock beside the
  // wall and the doors and back, then up the five risers to the bank, with no step taller than a riser.
  // (The yard's level answers on the landing's exact north line, v -83.2, so no sample is put there.)
  const legs=[[-5,-80.1],[-1.6,-80.1],[-1.6,-67.4],[-1.15,-67.4],[-1.15,-71.9],[-1.3,-72.2],[-1.3,-75.4],[-1.15,-75.7],[-1.15,-80.5],[-1.2,-81.0],[-1.2,-81.5],[-.9,-82.5],[-.9,-83.15],[-.9,-83.27],[-.9,-85]];
  let prev=null;
  for(let i=0;i+1<legs.length;i++){
    const [a,b]=[legs[i],legs[i+1]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05);
    for(let k=0;k<=n;k++){
      const u=a[0]+(b[0]-a[0])*k/n,v=a[1]+(b[1]-a[1])*k/n,[x,,z]=jewettPoint(u,0,v),h=hAt(x,z);
      assert.ok(canTraverse(x,z,h),`walk blocked at u ${u.toFixed(2)}, v ${v.toFixed(2)}`);
      if(prev!==null)assert.ok(Math.abs(h-prev)<.3,`step of ${(h-prev).toFixed(2)} m at u ${u.toFixed(2)}, v ${v.toFixed(2)}`);
      prev=h;
    }
  }
});
