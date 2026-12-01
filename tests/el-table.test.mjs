import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {buildElTable} from '../dist/el-table.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {roomsIn,matchingRooms} from '../dist/room-directory.js';

test('Founders visitors can reach El Table’s two counter faces and its seating aisle',()=>{
  const room=roomsIn('founders-hall').find(r=>r.id==='founders-hall-el-table');
  assert.ok(matchingRooms('El Table').some(b=>b.rooms.includes(room)));
  const group=new T.Group(),b=roomBuilder(group),profile=profileFor(room),fixture=buildElTable(group,b,profile,room);b.finish();
  const blocked=(x,z)=>fixture.solids.some(([l,t,r,s])=>x>=l-.21&&x<=r+.21&&z>=t-.21&&z<=s+.21);
  for(let z=profile.depth/2-.24;z>.50;z-=.12)assert.ok(!blocked(0,z),'clear main approach');
  for(let z=.51;z>-3.3;z-=.12)assert.ok(!blocked(.65,z),'right aisle to mural and counter');
  for(let x=0;x>-4.0;x-=.12)assert.ok(!blocked(x,.94),'short face of the counter');
  assert.ok(!blocked(room.entryPose.x,room.entryPose.z));
  assert.ok(blocked(-2.3,-1.4));assert.ok(blocked(2.64,-1.02));
  const meshes=group.children.filter(m=>m.isMesh);
  assert.equal(meshes.length,3);assert.ok(meshes.reduce((s,m)=>s+m.geometry.attributes.position.count/3,0)<10000);
  for(const m of meshes)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
});
