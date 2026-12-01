import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {academicRooms} from '../dist/room-catalog.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {buildDactylPressStudio} from '../dist/dactyl-press-studio.js';

test('Pendleton 312 keeps its entry aisle open beside two separate press workstations',()=>{
  const room=academicRooms.find(r=>r.id==='pendleton-west-312');
  assert.match(room.photoPage,/arts_online_course_preview_2\.pdf#page=15$/);
  assert.match(room.basis,/illustrative/);
  const group=new T.Group(),p=profileFor(room),b=roomBuilder(group);
  const solids=buildDactylPressStudio(group,b,p);
  assert.ok(group.getObjectByName('Daylight through glazing'));
  assert.ok(solids.some(([l,t,r,b])=>l<2.12&&r>2.12&&t<.62&&b>.62),'gray press bed');
  assert.ok(solids.some(([l,t,r,b])=>l< -2.19&&r> -2.19&&t<-.60&&b>-.60),'black roller press');
  for(let z=1.70;z<p.depth/2;z+=.10)
    assert.ok(solids.every(([l,t,r,b])=>r<-.33||l>.33||b<z-.33||t>z+.33),'open approach from hall');
  const mesh=b.finish();
  for(const obj of [mesh,...group.children].filter(o=>o.geometry)){
    const vertex=obj.geometry.getAttribute('position');assert.ok(vertex?.count>0);
    assert.ok(vertex.array.every(Number.isFinite));
  }
});
