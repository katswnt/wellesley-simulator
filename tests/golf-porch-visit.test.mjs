import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../dist/vendor/three.module.min.js';
import {buildGolfPorch} from '../dist/golf-porch-visit.js';
import {golfEntrance,golfPoint,golfPosts,golfPostDepth,golfWidth} from '../dist/golf-porch-site.js';
import {nearestPortal,roomsIn,walkInRoom} from '../dist/room-directory.js';

test('the fairway entrance opens the documented outdoor Golf House porch',()=>{
  const [room]=roomsIn('nehoiden-golf-house'),portal=nearestPortal(...golfEntrance.door);
  assert.equal(room.name,'Golf House porch');assert.equal(walkInRoom(portal.building.id,portal),room.id);
  assert.equal(portal.building.id,'nehoiden-golf-house');
  assert.deepEqual(portal.arrival,golfEntrance.arrival);
  assert.match(room.basis,/enclosed interior layout and finishes remain unverified/);
  assert.match(room.photoPage,/nehoidengolf\.com\/golf#coursetour/);assert.match(room.source,/docs.google.com/);
  assert.equal(walkInRoom('nehoiden-house'),'nehoiden-house-model-room');
});

test('the player can cross the open bay onto the fairway and cannot enter the enclosed wing or posts',()=>{
  const group=new Group(),[room]=roomsIn('nehoiden-golf-house'),model=buildGolfPorch(group,[room]);
  const seat=model.spawn(room.id);assert.ok(model.contains(seat.x,seat.z));
  for(let d=0;d<=4.75;d+=.05){
    const x=seat.x-d*Math.sin(seat.yaw),z=seat.z-d*Math.cos(seat.yaw);
    assert.ok(model.contains(x,z),'clear return between the actual post positions');
    if(z<-.73)assert.ok(model.isExit(x,z));
  }
  const center=golfWidth/2;
  assert.ok(model.contains(center-11.75,5),'the northeast bay is open through the side');
  for(const s of golfPosts)assert.ok(!model.contains(center-s,golfPostDepth),'timber post is solid');
  assert.ok(!model.contains(0,4),'enclosed building is solid');
  assert.equal(model.roomAt(seat.x,seat.z)?.id,room.id);
  assert.ok(Number.isFinite(model.heightAt(seat.x,seat.z)));
  assert.deepEqual(golfPoint(11.75,0),golfEntrance.door);
  for(const name of ['Golf House · open timber corner','Golf House · surveyed hipped roof','Surveyed crowns beyond the porch','Sixth fairway · surveyed ground'])
    assert.ok(group.getObjectByName(name),name);
});
