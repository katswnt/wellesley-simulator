import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {roomsIn,walkInRoom} from '../dist/room-directory.js';
import {buildCampusInterior} from '../dist/campus-interiors.js';
import {roomBuilder,profileFor} from '../dist/indoor-kit.js';

test('the Houghton entrance keeps the upper sanctuary and offers the opening-era lower worship hall',()=>{
  const rooms=roomsIn('houghton-chapel'),upper='houghton-chapel-sanctuary',lower='houghton-chapel-multifaith-worship-hall';
  assert.equal(walkInRoom('houghton-chapel'),upper);
  const room=rooms.find(r=>r.id===lower);
  assert.equal(room.model,'multifaith-worship');
  assert.match(room.geometryBasis,/2008–09/);
  assert.ok(room.photoPage.endsWith('FF-2009-03.pdf#page=6'));
  assert.notEqual(room.id,rooms.find(r=>r.model==='chapel').id);
  const profile=profileFor(room),group=new T.Group(),builder=roomBuilder(group);
  const {solids}=buildCampusInterior(group,builder,profile,room);builder.finish();
  const wood=group.getObjectByName('Mesquite block floor'),linen=group.getObjectByName('Linen and resin screens');
  assert.ok(wood.material.map.isDataTexture&&linen.material.map.isDataTexture);
  wood.geometry.computeBoundingBox();
  const size=wood.geometry.boundingBox.getSize(new T.Vector3());
  assert.ok(Math.abs(size.x-8.4)<.01&&Math.abs(size.z-19.1)<.01);
  const blocked=(x,z)=>solids.some(([l,t,r,b])=>x>l-.21&&x<r+.21&&z>t-.21&&z<b+.21);
  for(const x of [-2.28,2.28])for(const z of [-6.9,-2.3,2.3,6.9])assert.ok(blocked(x,z),'existing crypt column');
  assert.ok(blocked(4.2,0),'solid closed linen panel');
  // Trace the default approach, the center between the flexible chair banks,
  // both side openings, the full concrete surround, and the building exit.
  const checkRoute=points=>{
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i],steps=Math.ceil(Math.hypot(u-x,v-z)/.1);
      for(let j=0;j<=steps;j++)assert.ok(!blocked(x+(u-x)*j/steps,z+(v-z)*j/steps),'clear segment '+i);
    }
  };
  checkRoute([[room.entryPose.x,room.entryPose.z],[0,10.5],[0,0],[0,-10.45],[-5.05,-10.45],[-5.05,10.5],[5.03,10.5],[5.03,-10.45],[0,-10.45]]);
  for(const sign of [-1,1])checkRoute([[sign*5.1,sign*2.98],[sign*3.8,sign*2.98]]);
  checkRoute([[room.views.center.x,room.views.center.z],[0,profile.depth/2]]);
});
