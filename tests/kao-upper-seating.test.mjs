import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {buildVisitorRoom} from '../dist/additional-visitor-models.js';
import {roomsIn,walkInRoom} from '../dist/room-directory.js';

test('the upper Kao terrace opens to an accessible seating aisle and a guarded stair opening',()=>{
  const upper=roomsIn('health-services').find(r=>r.id==='health-services-kao-upper-seating');
  assert.equal(walkInRoom('health-services'),'health-services-kao-reception');
  assert.match(upper.description,/trees/);assert.match(upper.photoPage,/2ndfloor/);
  const profile=profileFor(upper),group=new T.Group(),b=roomBuilder(group);
  const {solids,heightAt}=buildVisitorRoom(group,b,profile,upper);b.finish();
  const passable=(x,z)=>solids.every(([l,t,r,b])=>x<l-.21||x>r+.21||z<t-.21||z>b+.21);
  for(const pose of [upper.entryPose,upper.views.terrace]){
    assert.ok(passable(pose.x,pose.z));
    assert.equal(heightAt(pose.x,pose.z),0);
  }
  for(let z=profile.depth/2-.22;z>-profile.depth/2+.25;z-=.1)assert.ok(passable(0,z),'main aisle at '+z);
  assert.ok(!passable(.77,0),'rail separates seating from the flight');
  let previous=0;
  for(let z=2.26;z>-2.45;z-=.08){
    assert.ok(passable(2.01,z),'open stair route');
    const tread=heightAt(2.01,z);
    assert.ok(tread<=previous+.001&&previous-tread<.08,'smooth bounded descent');previous=tread;
  }
  assert.ok(previous< -1.7);
  for(const name of ['Leaf-patterned stair wall','Carpet around open stairwell','Woodland beside the terrace'])assert.ok(group.getObjectByName(name));
});
