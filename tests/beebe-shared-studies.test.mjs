import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../dist/vendor/three.module.min.js';
import {roomsIn} from '../dist/room-directory.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {buildShell} from '../dist/indoor-architecture.js';

test('the two unnumbered Beebe shared spaces have their own materials and a clear working entrance',()=>{
  const studies=roomsIn('beebe-hall').filter(room=>room.beebeSharedStudy);
  assert.equal(studies.length,2);
  for(const room of studies){
    const p=profileFor(room),group=new Group(),b=roomBuilder(group),{furniture,door}=buildShell(group,p,room,b);
    assert.equal(room.number,undefined);assert.equal(room.evidence,'resident-photo');
    const passable=(x,z)=>!furniture.some(([l,t,r,bt])=>x>l-.20&&x<r+.20&&z>t-.20&&z<bt+.20);
    for(let i=0;i<=16;i++){
      const k=i/16,x=room.entryPose.x*k,z=p.depth/2+(room.entryPose.z-p.depth/2)*k;
      assert.ok(passable(x,z)&&!door.blocks(x,z),'entry path through '+room.name);
    }
    assert.ok(door.toggle(0,p.depth/2-.71));assert.ok(door.blocks(0,p.depth/2));
    if(room.beebeSharedStudy==='corridor'){
      assert.ok(group.getObjectByName('Beebe · cranberry checker carpet'));
      assert.ok(furniture[0][0]>.8&&furniture[0][3]<-p.depth*.30,'fountain on far right');
      for(let z=-p.depth/2+.25;z<p.depth/2;z+=.25)assert.ok(passable(0,z));
    }else{
      assert.ok(group.getObjectByName('Beebe · original violet and rose upholstery'));
      assert.ok(group.getObjectByName('Beebe · dusty rose carpet'));
      assert.ok(furniture.length>=7,'piano, seating and tables have footprints');
    }
    const positions=b.finish().geometry.attributes.position;
    assert.ok(positions.count<18000&&positions.array.every(Number.isFinite));
  }
});
