import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {roomBuilder,profileFor} from '../dist/indoor-kit.js';
import {roomsIn,walkInRoom} from '../dist/room-directory.js';
import {buildVisitorRoom} from '../dist/additional-visitor-models.js';

test('the President’s House opens into the dated reception and has a clear route back past the seating',()=>{
  const rooms=roomsIn('presidents-house');
  assert.equal(rooms.length,1);
  const room=rooms[0];
  assert.equal(walkInRoom('presidents-house'),room.id);
  assert.equal(room.id,'presidents-house-graduates-reception-2019');
  assert.match(room.basis,/2019/);
  const group=new T.Group(),builder=roomBuilder(group),profile=profileFor(room);
  const {solids}=buildVisitorRoom(group,builder,profile,room);
  builder.finish();
  assert.equal(solids.length,6,'seat cluster, console and sideboard');
  const clear=(x,z)=>solids.every(([l,t,r,b])=>x<l-.22||x>r+.22||z<t-.22||z>b+.22);
  for(let i=0;i<=40;i++){
    const t=i/40;
    assert.ok(clear(room.entryPose.x*t,profile.depth/2*(1-t)+room.entryPose.z*t),'spawn to return threshold');
    assert.ok(clear(0,profile.depth/2-t*(profile.depth-.35)),'usable front-to-back aisle');
  }
  const meshes=group.children;
  assert.ok(meshes.some(m=>m.name==='Wood flooring'));
  assert.ok(meshes.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)));
  assert.ok(meshes.length<=4,'batch the room surfaces');
});
