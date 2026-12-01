import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {buildPhotoRoom} from '../dist/academic-photo-rooms.js';
import {featuredRooms} from '../dist/places.js';
import {roomsIn,walkInRoom,entrancePortals} from '../dist/room-directory.js';

test('the Founders and Whitin photo visits open at walkable views and retain their other destinations',()=>{
  const ctx=new Proxy({}, {get:()=>()=>ctx}),prior=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  try{
    for(const [visit,positions] of [
      ['founders-entry-window',[[0,1.87],[.44,-.14],[.44,-1.4]]],
      ['founders-classroom',[[0,2.75],[-1.85,.58],[-1.0,-.4]]],
      ['whitin-corridor',[[0,6.0],[-.40,5.65],[0,-5.65]]],
      ['whitin-seminar',[[0,3.76],[1.91,2.91],[1.91,-2.89]]]
    ]){
      const [building,id]=featuredRooms[visit],room=roomsIn(building).find(r=>r.id===id);
      const group=new T.Group(),b=roomBuilder(group),p=profileFor(room),{solids}=buildPhotoRoom(group,b,p,room);b.finish();
      assert.equal(room.kind,'photo-interior');
      for(let i=1;i<positions.length;i++)for(let j=0;j<=30;j++){
        const t=j/30,x=positions[i-1][0]*(1-t)+positions[i][0]*t,z=positions[i-1][1]*(1-t)+positions[i][1]*t;
        assert.ok(!solids.some(([l,n,r,f])=>x>l-.21&&x<r+.21&&z>n-.21&&z<f+.21),visit+' visitor path');
      }
      assert.ok(group.children.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)));
    }
    assert.equal(walkInRoom('whitin-observatory'),'whitin-observatory-glass-corridor');
    assert.ok(entrancePortals.some(p=>p.roomId==='whitin-observatory-fitz-clark-dome'));
    assert.equal(walkInRoom('founders-hall'),'founders-hall-entry-window');
    assert.ok(roomsIn('founders-hall').some(r=>r.id===featuredRooms['el-table'][1]));
  }finally{if(prior)globalThis.document=prior;else delete globalThis.document;}
});
