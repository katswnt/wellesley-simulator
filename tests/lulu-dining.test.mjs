import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {buildLuluDining} from '../dist/lulu-dining.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {roomsIn,walkInRoom} from '../dist/room-directory.js';

test('the pictured Lulu seating room has a level aisle from the hall to the window tables',()=>{
  const id='campus-center-dining-seating',rooms=roomsIn('campus-center'),room=rooms.find(r=>r.id===id);
  assert.equal(walkInRoom('campus-center'),'campus-center-main-stair');
  assert.ok(rooms.some(r=>r.id==='campus-center-tishman-commons'));
  assert.match(room.basis,/supplied seating-area photograph/i);
  const prev=globalThis.document,ctx=new Proxy({}, {get:()=>()=>ctx});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  try{
    const group=new T.Group(),p=profileFor(room),b=roomBuilder(group);
    assert.equal(buildLuluDining(group,b,p,rooms.find(r=>r.kind==='circulation')),null);
    const {solids}=buildLuluDining(group,b,p,room);b.finish();
    assert.equal(solids.length,45,'five large tables with five chairs each, plus five pairs at the windows');
    assert.equal(group.children.length,4,'panorama, plank floor and two furniture/structure batches');
    assert.ok(group.getObjectByName('Lulu dining · snow-lined canopy through the window wall').material.map.isCanvasTexture);
    const clear=(x,z)=>Math.abs(x)<p.width/2-.21 && Math.abs(z)<p.depth/2-.21 &&
      !solids.some(([l,t,r,b])=>x>l-.21&&x<r+.21&&z>t-.21&&z<b+.21);
    const checkLine=(x,z,tx,tz)=>{
      for(let i=0;i<=60;i++)assert.ok(clear(x+(tx-x)*i/60,z+(tz-z)*i/60),'aisle blocked on '+[x,z,tx,tz]);
    };
    assert.ok(clear(room.entryPose.x,room.entryPose.z));
    checkLine(0,p.depth/2-.22,room.entryPose.x,room.entryPose.z);
    checkLine(room.entryPose.x,room.entryPose.z,-.82,2.05);
    checkLine(-.82,2.05,-.82,-2.16);
    assert.ok(!clear(.89,-.10),'the large foreground table blocks walking');
    for(const obj of group.children){obj.geometry.dispose();obj.material.map?.dispose();obj.material.dispose();}
  }finally{globalThis.document=prev;}
});
