import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../dist/vendor/three.module.min.js';
import {academicRooms} from '../dist/room-catalog.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {buildScienceFocus} from '../dist/science-focus.js';

function make(id){
  const room=academicRooms.find(r=>r.id===id),group=new Group(),batch=roomBuilder(group),profile=profileFor(room);
  const model=buildScienceFocus(group,batch,profile,room);batch.finish();return {room,group,model,profile};
}
function walk(points,height,solids){
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[x2,z2]=points[i],steps=Math.ceil(Math.hypot(x2-x,z2-z)/.1);
    let last=height(x,z);
    for(let j=0;j<=steps;j++){
      const a=x+(x2-x)*j/steps,b=z+(z2-z)*j/steps,h=height(a,b);
      assert.ok(Math.abs(h-last)<.15,'Smooth step at '+[a,b]);last=h;
      assert.ok(!solids.some(([l,t,r,s])=>a>l-.19&&a<r+.19&&b>t-.19&&b<s+.19),'Obstacle on walk at '+[a,b]);
    }
  }
}
test('Focus opens on the bridge with a continuous two-way route to the café and a ground-level exit',()=>{
  const {room,model,profile,group}=make('science-center-focus');
  const {x,z}=room.entryPose;assert.equal(model.heightAt(x,z),10.2);
  const path=[[x,z],[-3.7,z],[-3.7,15.3],[-7.6,15.3],[-7.6,-4.4],[-5,-4.4],[-.15,-4.4],[-.15,-7.8],[7.85,-7.8],[7.85,19],[0,19],[0,profile.depth/2]];
  walk(path,model.heightAt,model.solids);walk(path.reverse(),model.heightAt,model.solids);
  assert.ok(group.getObjectByName('Sage Hall · red brick'));assert.ok(group.getObjectByName('Focus · skylights and western glazing'));
  assert.ok(group.getObjectByName('Focus · curved orange café floor'));
});
test('two independent Science Center studies have finite geometry and fit the software renderer',()=>{
  for(const id of ['science-center-focus','science-center-study-lounge']){
    const {group,room,model}=make(id);let tris=0,calls=0;
    group.traverse(obj=>{
      if(!obj.geometry)return;calls++;
      const p=obj.geometry.getAttribute('position');tris+=(obj.geometry.index?.count||p.count)/3;
      assert.ok(p.array.every(Number.isFinite));
    });
    assert.ok(calls<=12);assert.ok(tris<20000,id+' '+tris);assert.ok(model.solids.length>4);
    assert.equal(room.kind,'atrium');assert.ok(room.entryPose&&room.photoPage);
    if(id.endsWith('lounge')){assert.ok(group.getObjectByName('Study lounge · red sculpture'));assert.equal(model.heightAt(room.entryPose.x,room.entryPose.z),2.26);
      walk([[room.entryPose.x,room.entryPose.z],[-4.85,room.entryPose.z],[-4.85,.92],[-4.65,.92],[-4.65,-.55],[-2.58,-.55]],model.heightAt,model.solids);}
  }
});
