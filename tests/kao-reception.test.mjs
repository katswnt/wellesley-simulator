import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {roomsIn,walkInRoom} from '../dist/room-directory.js';
import {roomBuilder,profileFor} from '../dist/indoor-kit.js';
import {buildVisitorRoom} from '../dist/additional-visitor-models.js';

test('Kao walk-in opens the photographed public reception and its visitor aisle',()=>{
  const rooms=roomsIn('health-services'),room=rooms.find(r=>r.id===walkInRoom('health-services'));
  assert.ok(rooms.every(r=>r.id!=='health-services-model-room'));
  assert.equal(room.id,'health-services-kao-reception');
  assert.equal(room.preferredEntry,true);
  assert.match(room.name,/First-floor reception/);
  assert.match(room.photoPage,/HealthCentr-reception-sumr25/);
  const p=profileFor(room),group=new T.Group(),b=roomBuilder(group);
  const {solids}=buildVisitorRoom(group,b,p,room);
  b.finish();
  const clear=(x,z)=>solids.every(([l,t,r,b])=>x<l-.22||x>r+.22||z<t-.22||z>b+.22);
  for(const [x,z] of [[0,p.depth/2-.33],[room.entryPose.x,room.entryPose.z],[1.55,room.entryPose.z]])assert.ok(clear(x,z));
  for(let z=room.entryPose.z;z>-p.depth/2+.35;z-=.10)assert.ok(clear(1.55,z),'Public aisle beside counter at '+z);
  assert.ok(group.getObjectByName('Peach slipper chairs and sage sofa'));
  assert.ok(group.getObjectByName('Wooded outlook through the two glass walls'));
  assert.ok(group.getObjectByName('Mottled blue-green reception carpet'));
  let triangles=0;
  for(const mesh of group.children){
    const positions=mesh.geometry.attributes.position;
    assert.ok(positions.array.every(Number.isFinite));triangles+=(mesh.geometry.index?.count??positions.count)/3;
  }
  assert.ok(triangles<6500,'lobby remains suitable for the phone renderer');
});
