import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {windowBank,buildWindowBank} from '../dist/room-windows.js';
import {residenceRooms} from '../dist/residence-rooms.js';
import {furnishResidence} from '../dist/residential-props.js';

function create(room) {
  const profile=profileFor(room),bank=windowBank(room),group=new T.Group(),joinery=roomBuilder(group);
  const material=new T.MeshBasicMaterial({map:new T.Texture()});
  const obstacles=buildWindowBank(group,joinery,profile,bank,material,'#eee','#777','#999');
  const glass=group.getObjectByName('Window bank glazing');
  assert.equal(glass.material,material,'All sections share one source texture');
  return {profile,obstacles,glass,joinery};
}

test('the eighteen historical projecting bays and Shafer turret use canted panes beyond their sill',()=>{
  const rooms=residenceRooms.filter(r=>r.features?.includes('multi-sided-window-bay'));
  assert.equal(rooms.filter(r=>r.evidence==='historic-room').length,18);
  for(const room of rooms) {
    const {profile,obstacles,glass}=create(room);
    const sections=room.features.includes('turret')?5:3;
    const positions=glass.geometry.attributes.position,normals=glass.geometry.attributes.normal;
    assert.equal(positions.count,sections*6,room.id);
    assert.ok(normals.getX(0)>.2 && normals.getX(positions.count-1)<-.2,room.id+' has facing side casements');
    glass.geometry.computeBoundingBox();const {min,max}=glass.geometry.boundingBox;
    assert.ok(min.z< -profile.depth/2-.6 && max.z<=-profile.depth/2+.001);
    assert.ok(min.x> -profile.width/2 && max.x< profile.width/2 && min.y>.6 && max.y<profile.height);
    assert.deepEqual(obstacles,[],room.id+' has no seat in its walkable floor');
  }
  assert.equal(windowBank(residenceRooms.find(r=>r.id==='beebe-hall-single')),null);
});

test('named casements span one panorama and their fixtures clear the bedroom furnishings',()=>{
  for(const [id,sections] of [['severance-hall-212',4],['severance-hall-232-a',8],['claflin-hall-bench-window-triple',4]]){
    const room=residenceRooms.find(r=>r.id===id);
    const {profile,obstacles,glass,joinery}=create(room),uv=glass.geometry.attributes.uv;
    assert.equal(uv.count,sections*6);
    for(let i=0;i<sections;i++){
      assert.ok(Math.abs(uv.getX(6*i)-i/sections)<.00001);
      assert.ok(Math.abs(uv.getX(6*i+1)-(i+1)/sections)<.00001);
    }
    const furniture=furnishResidence(joinery,profile,room);
    for(const [l,t,r,b] of obstacles)for(const [l2,t2,r2,b2] of furniture){
      assert.ok(l>=r2 || r<=l2 || t>=b2 || b<=t2,id+' keeps room fixtures distinct');
    }
    assert.equal(obstacles.length,id==='severance-hall-232-a'?0:1);
  }
});
