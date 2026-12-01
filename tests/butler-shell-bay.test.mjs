import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {campusRooms} from '../dist/campus-rooms.js';
import {buildCampusInterior} from '../dist/campus-interiors.js';
import {roomBuilder,profileFor} from '../dist/indoor-kit.js';

test('the Butler wet bay joins two plank fingers to the landing and keeps walkers out of the shell channels',()=>{
  const rooms=campusRooms.filter(room=>room.buildingId==='butler-boathouse'),room=rooms.find(r=>r.model==='shell-bay');
  assert.deepEqual(rooms.map(r=>r.model).sort(),['boats','quarterdeck','shell-bay']);
  const profile=profileFor(room),group=new T.Group(),b=roomBuilder(group),model=buildCampusInterior(group,b,profile,room);
  b.finish();assert.ok(model.contains(room.entryPose.x,room.entryPose.z));
  const D=profile.depth/2,step=profile.width/6;
  for(let z=-D+.23;z<=D-.3;z+=.05){
    assert.ok(model.contains(step,z)&&model.contains(-step,z),'continuous fingers');
    if(z<D-2.2)assert.ok(!model.contains(0,z)&&!model.contains(2*step,z),'water outside dock');
  }
  for(let x=-step;x<step;x+=.05)assert.ok(model.contains(x,D-.56),'connected return landing');
  const glazing=group.getObjectByName('Butler wet bay · gridded lake doors, clerestories and reflections');
  const pos=glazing.geometry.attributes.position;
  assert.ok(pos.count>=100);
  assert.equal(pos.count/2,[...Array(pos.count).keys()].filter(i=>pos.getY(i)<-.18).length,'matching real and reflected panels');
  assert.equal(group.getObjectByName('Butler wet bay · water above reflected glazing').material.transparent,true);
});
