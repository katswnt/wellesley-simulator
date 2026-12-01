import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {buildShell} from '../dist/indoor-architecture.js';
import {matchingRooms} from '../dist/room-directory.js';

test('JAC 465 opens onto a walkable circuit around the wet island, with seven enlarger bays',()=>{
  const [room]=matchingRooms('JAC465').flatMap(result=>result.rooms);
  assert.equal(room.id,'jewett-arts-center-465');
  assert.match(room.source,/darkroom\/node\/42360$/);
  assert.match(room.basis,/illustrative/);
  const group=new T.Group(),p=profileFor(room),b=roomBuilder(group);
  const {door,furniture}=buildShell(group,p,room,b);
  const geometry=b.finish().geometry;
  assert.ok(door);
  assert.ok(group.getObjectByName('Amber safelight spill'));
  assert.ok(!group.getObjectByName('Daylight through glazing'));
  assert.equal(furniture.length,3);
  const radius=.23;
  const clear=(x,z)=>furniture.every(([l,t,r,b])=>x<l-radius||x>r+radius||z<t-radius||z>b+radius);
  const {x,z}=room.entryPose;
  const route=[[0,p.depth/2],[0,z],[x,z],[x,-2.08],[2.62,-2.08],[2.62,2.51],[0,2.51],[0,p.depth/2]];
  for(let i=1;i<route.length;i++){
    const [a,b]=route[i-1],[c,d]=route[i];
    for(let j=0;j<=32;j++)assert.ok(clear(a+(c-a)*j/32,b+(d-b)*j/32),'aisle obstructed');
  }
  const pos=geometry.getAttribute('position'),color=geometry.getAttribute('color');
  assert.ok(pos.count<30000);
  assert.ok(pos.array.every(Number.isFinite));
  // On each bank the lit rectangle on the enlarger head faces the visitor.
  const face=new T.Color('#c4a55c'),normal=geometry.getAttribute('normal');
  let rearFaces=0,sideFaces=0;
  for(let i=0;i<pos.count;i++){
    if(Math.abs(color.getX(i)-face.r)>1e-6||Math.abs(color.getY(i)-face.g)>1e-6)continue;
    if(pos.getZ(i)<-3&&normal.getZ(i)>.99)rearFaces++;
    if(pos.getX(i)>3&&normal.getX(i)<-.99)sideFaces++;
  }
  assert.equal(rearFaces,4*6);
  assert.equal(sideFaces,3*6);
});
