import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {visitorRooms} from '../dist/additional-visitor-rooms.js';
import {buildVisitorRoom} from '../dist/additional-visitor-models.js';
import {roomsIn,walkInRoom} from '../dist/room-directory.js';

test('the Davis deck has a clear pedestrian aisle and a solid footprint for each parked vehicle',()=>{
  const room=visitorRooms.find(r=>r.id==='davis-garage-visitor-deck'),p=profileFor(room),group=new T.Group(),b=roomBuilder(group);
  const {solids}=buildVisitorRoom(group,b,p,room);b.finish();
  assert.ok(group.children.filter(m=>m.name==='Parked vehicle').length===6);
  for(const [left,front,right,back] of solids){
    assert.ok([left,front,right,back].every(Number.isFinite));assert.ok(left<right&&front<back);
    assert.ok(right< -1.1||left>1.1,'main aisle remains clear to the return door');
  }
  const positions=group.children.flatMap(m=>Array.from(m.geometry.getAttribute('position').array));
  assert.ok(positions.every(Number.isFinite));
  assert.equal(buildVisitorRoom(group,b,p,{id:'another-placement'}),null);
});

test('walking into Simpson Cottage opens its photographed common area with a clear route past the furniture',()=>{
  const room=roomsIn('stone-center').find(r=>r.id===walkInRoom('stone-center'));
  assert.equal(room.id,'simpson-cottage-common-area');
  const p=profileFor(room),group=new T.Group(),builder=roomBuilder(group);
  const {solids}=buildVisitorRoom(group,builder,p,room);
  builder.finish();
  const clear=(x,z)=>solids.every(([l,t,r,b])=>x<l-.21||x>r+.21||z<t-.21||z>b+.21);
  assert.ok(clear(room.entryPose.x,room.entryPose.z));
  for(let z=p.depth/2;z>-p.depth/2+.4;z-=.1)assert.ok(clear(-1.40,z),'side aisle at '+z);
  assert.ok(group.getObjectByName('Daylight through glazing'));
  assert.ok(group.children.every(mesh=>mesh.geometry.attributes.position.count>0));
});
