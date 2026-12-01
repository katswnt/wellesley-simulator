import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {campusRooms} from '../dist/campus-rooms.js';
import {buildCampusInterior} from '../dist/campus-interiors.js';
import {roomBuilder,profileFor} from '../dist/indoor-kit.js';

function make(room){
  const profile=profileFor(room),group=new T.Group(),b=roomBuilder(group);
  const fixture=buildCampusInterior(group,b,profile,room);b.finish();
  return {group,profile,...fixture};
}
function blocked(solids,x,z,r=.21){return solids.some(([l,t,b,v])=>x>l-r&&x<b+r&&z>t-r&&z<v+r);}

test('all public campus rooms build finite, bounded furniture with a traversable entrance',()=>{
  assert.equal(new Set(campusRooms.map(r=>r.id)).size,campusRooms.length);
  for(const room of campusRooms){
    const {profile,group,solids,contains}=make(room),{width:w,depth:d}=profile;
    assert.ok(room.description&&room.basis&&room.features.length>=2,room.name);
    for(const link of [room.source,room.photoPage,...room.sources??[]].filter(Boolean))assert.equal(new URL(link).protocol,'https:');
    for(const rect of solids){
      const [l,t,r,b]=rect;
      assert.ok(rect.every(Number.isFinite)&&l<r&&t<b,room.id+' obstacle');
      assert.ok(l>=-w/2-.01&&r<=w/2+.01&&t>=-d/2-.01&&b<=d/2+.01,room.id+' containment');
    }
    for(const z of [d/2-.05,d/2-.45,d/2-.75,d/2-1.0]){
      assert.ok(!blocked(solids,0,z)&&(!contains||contains(0,z)),room.id+' clear entrance');
    }
    let triangles=0;
    for(const m of group.children){
      const pos=m.geometry.getAttribute('position');triangles+=pos.count/3;
      assert.ok(pos.array.every(Number.isFinite),room.id+' vertices');
    }
    assert.ok(group.children.length<6&&triangles>200&&triangles<16000,room.id+' GPU budget');
  }
});
test('the chapel aisles, auditorium rake and swimming deck reflect their venues',()=>{
  const model=key=>make(campusRooms.find(r=>r.model===key));
  const chapel=model('chapel');
  assert.ok(chapel.contains(11,0)&&!chapel.contains(11,11),'two transepts form the transverse arm');
  for(let z=-11;z<15;z+=.13)assert.ok(!blocked(chapel.solids,0,z),'central processional aisle');
  assert.ok(blocked(chapel.solids,1.5,chapel.solids[0][1]+.22));
  const auditorium=model('auditorium');
  assert.ok(auditorium.heightAt(0,10)>auditorium.heightAt(0,-8));
  assert.ok(Math.abs(auditorium.heightAt(0,auditorium.profile.depth/2))<.001);
  const pool=model('pool');assert.ok(blocked(pool.solids,0,0));
  assert.ok(!blocked(pool.solids,pool.profile.width/2-1,0),'walkable perimeter deck');
  const boats=model('boats');for(let z=-5;z<=5;z+=.25)assert.ok(!blocked(boats.solids,0,z));
});
