import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {buildShell} from '../dist/indoor-architecture.js';
import {roomsIn,walkInRoom} from '../dist/room-directory.js';

test('The three Beebe photo bedrooms have independent, walkable entries and original wall art',t=>{
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
  t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
  const rooms=roomsIn('beebe-hall').filter(room=>room.beebeStudy);
  assert.equal(rooms.length,3);assert.equal(walkInRoom('beebe-hall'),'beebe-hall-bedroom-and-hall');
  for(const room of rooms){
    assert.equal(room.number,undefined);assert.equal(room.evidence,'resident-photo');assert.equal(room.accuracy,'illustrative');
    const group=new T.Group(),b=roomBuilder(group),p=profileFor(room);
    const {furniture,door}=buildShell(group,p,room,b);assert.ok(door.isOpen);
    const clear=(x,z)=>furniture.every(([l,t,r,bt])=>x<l-.21||x>r+.21||z<t-.21||z>bt+.21);
    const {x,z}=room.entryPose;
    assert.ok(clear(x,z),'spawn clear for '+room.name);
    for(let k=0;k<=30;k++){
      const dx=x*k/30,dz=p.depth/2+(z-p.depth/2)*k/30;
      assert.ok(clear(dx,dz)&&!door.blocks(dx,dz),room.name+' walkable entrance');
    }
    assert.ok(door.toggle(0,p.depth/2-.65));assert.ok(door.blocks(0,p.depth/2));
    const decorated=group.getObjectByName('Original Beebe wall prints');assert.ok(decorated);
    const cards=decorated.geometry.attributes.position.count/6;
    assert.ok(cards>=16&&cards<=100);
    const pos=b.finish().geometry.attributes.position;
    assert.ok(pos.array.every(Number.isFinite));assert.ok(pos.count/3<12500);
    if(room.beebeStudy==='string-light-double'){
      const other=room.views.prints;assert.ok(clear(other.x,other.z));assert.equal(room.occupancy,2);
      assert.ok(group.getObjectByName('Navy pennant'));assert.ok(cards>70);
    }else if(room.beebeStudy==='eaves-bedroom'){
      assert.ok(group.getObjectByName('Terracotta mountain print'));
      const points=decorated.geometry.attributes.position.array;
      const slope=1.6/(p.width/2-.18);
      for(let i=0;i<points.length;i+=3)assert.ok(Math.abs(points[i+1]-(p.height-(points[i]-.18)*slope-.045))<.004);
    }
  }
});
