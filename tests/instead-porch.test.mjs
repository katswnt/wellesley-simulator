import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {Batch} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {buildWaterQuery,sampleGrid} from '../dist/swimming.js';
import {carveGround} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {createResidenceExteriors} from '../dist/residence-exteriors.js';
import {nearestPortal} from '../dist/room-directory.js';
import {createInsteadPorch,insteadPaving,insteadPoint,insteadPorch,
  insteadRailOffset,insteadStairFoot,insteadTreadBands,insteadWalkRow} from '../dist/instead-porch-site.js';

const {grid}=carveGround(geo.dem,buildWaterQuery(geo));
const ground=(x,z)=>sampleGrid(grid,x,z);
const porch=createInsteadPorch(ground),collision=campusCollision(ground);
const parts=Object.fromEntries(['bricks','trim','roofs','gothicWindows','roundWindows','plainWindows'].map(key=>[key,new Batch()]));
assert.ok(createResidenceExteriors(geo,ground,parts)(geo.buildings[68]));
const mesh=parts.trim.mesh(new T.Scene());
mesh.updateMatrixWorld(true);

function heightHit(s,d){
  const [x,z]=insteadPoint(s,d),y=collision.hAt(x,z);
  const hit=new T.Raycaster(new T.Vector3(x,y+.10,z),new T.Vector3(0,-1,0)).intersectObject(mesh)[0];
  assert.ok(hit&&Math.abs(hit.point.y-y)<.013,`surface must meet the walking height at ${s}, ${d}`);
  return y;
}

test('Instead has four exposed rises between the lawn and the rendered threshold',()=>{
  let height=heightHit(0,insteadStairFoot+.02);
  for(const {start,end} of [...insteadTreadBands].reverse()){
    const d=(start+end)/2;
    const next=heightHit(0,d);
    assert.ok(Math.abs(next-height-insteadPorch.rise)<.002);
    for(const s of [-.53,.53])assert.equal(heightHit(s,d),next);
    height=next;
  }
  assert.equal(height,porch.threshold);
  for(const d of [2.53,3.4,5.7]){
    const [l,r]=insteadWalkRow(d);
    for(const t of [.13,.5,.87])heightHit(l+(r-l)*t,d);
  }
  const [x,z]=insteadPoint(0,.73),[u,v]=insteadPoint(0);
  const hit=new T.Raycaster(new T.Vector3(x,height+1.34,z),new T.Vector3(u-x,0,v-z).normalize()).intersectObject(mesh)[0];
  assert.ok(hit&&Math.abs(Math.hypot(hit.point.x-u,hit.point.z-v)-.15)<.013,'the door leaf faces the landing');
});

test('Instead courtyard permits the stair centerline but blocks its rails and closed wall',()=>{
  for(let i=0;i<64;i++){
    const d=.40+i*.10,[x,z]=insteadPoint(0,d);
    assert.ok(collision.canTraverse(x,z,collision.hAt(x,z)));
  }
  for(const d of [.30,.72,1.21,1.75])for(const side of [-1,1]){
    const [x,z]=insteadPoint(side*insteadRailOffset,d);
    assert.ok(!collision.canTraverse(x,z,collision.hAt(x,z)));
  }
  assert.ok(!collision.canTraverse(...insteadPoint(0,-.10),porch.threshold));
  assert.ok(!insteadPaving(...insteadPoint(0,insteadPorch.end+.30)));
  assert.ok(!insteadPaving(428.73,335.68));
  const arrival=nearestPortal(428.73,335.68);
  assert.equal(arrival.building.id,'homestead-instead');
  assert.deepEqual(arrival.door,[431.69,334.46]);
  assert.deepEqual(arrival.arrival,[428.73,335.68]);
});
