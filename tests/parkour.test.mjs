import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createParkour} from '../dist/parkour.js';

const shell=[[0,0],[22,0],[22,18],[0,18]];
const hole=[[6,6],[6,13],[13,13],[13,6]];
const building={name:'Science Center',height:9,poly:shell,holes:[hole],volumes:[{poly:[[15,3],[19,3],[19,9],[15,9]],roofY:13}]};
const data={bounds:[-120,-120,120,120],buildings:[building]};
const opts={airborne:true,forwardX:0,forwardZ:1,ledge:true};
function make(scene=new T.Scene()) {
  return createParkour({geo:data,scene,groundHeight:()=>0,canWalk:(x,z)=>z>-40});
}
function near(a,b,tol=.0001){assert.ok(Math.abs(a-b)<tol,`Expected ${a} to be within ${tol} of ${b}`);}
test('facade, flat roof, upper volume, courtyard, egress and water/bounds',()=>{
  const p=make();
  assert.equal(p.canOccupy(4,4,.2),false);
  assert.equal(p.canOccupy(4,4,9.1),true);
  assert.equal(p.canOccupy(17,5,9.1),false);
  assert.equal(p.canOccupy(17,5,13),true);
  near(p.support(17,5,18),13);
  assert.equal(p.canOccupy(9,8,.2),true);
  near(p.support(9,8,11),0);
  near(p.support(4,4,12),9.06);
  near(p.support(4,-1,12),0);
  assert.equal(p.canOccupy(-1,-70,8),false);
  assert.equal(p.canOccupy(118,10,8),false);
});
test('supports use rendered roof triangles instead of the approximate pitch',()=>{
  const scene=new T.Scene(), geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute([1,9,2, 5,13,2, 3,11,5],3));
  const roof=new T.Mesh(geom,new T.MeshBasicMaterial());roof.userData.walkableRoof=true;scene.add(roof);
  const p=make(scene);near(p.support(3,3,19),11);
  assert.equal(p.canOccupy(3,3,10),false);
});
test('a coping within reach is caught from the air and climbed over; one out of reach is not',()=>{
  const p=make(),pos=new T.Vector3(3,.4,-.49),v=new T.Vector3(0,6.5,6);
  // The roof is 9.06 m up. Nothing carries the walker up the face of the wall.
  for(const y of [.4,3,7.05]) {
    pos.set(3,y,-.49);
    assert.equal(p.update(pos,pos.clone(),v,1/60,opts),false,'no hold at '+y+' m');
    assert.equal(p.mode,'air');assert.equal(p.normal,null);near(pos.y,y);
  }
  assert.equal(p.jump(pos,v),false,'a jump in open air is not a climb');
  pos.set(3,7.2,-.49);
  assert.ok(p.update(pos,pos.clone(),v,1/60,opts));
  assert.equal(p.mode,'ledge');near(p.normal.z,-1);near(pos.y,9.06-1.56);near(v.length(),0);
  for(let frame=0;frame<30;frame++){assert.ok(p.update(pos,pos.clone(),v,1/60,opts));assert.equal(p.mode,'ledge');}
  near(pos.y,9.06-1.56);
  assert.equal(p.jump(pos,v),true);
  for(let frame=0;frame<35&&p.mode==='climb';frame++) {
    const prev=pos.clone();assert.ok(p.update(pos,prev,v,1/60,opts));
    if(pos.z>0)assert.ok(p.canOccupy(pos.x,pos.z,pos.y));
  }
  assert.equal(p.mode,'air');assert.ok(pos.z>0);near(pos.y,9.06);
  assert.ok(p.canOccupy(pos.x,pos.z,pos.y));
});
test('a dropped ledge keeps an outward clearance impulse and cannot be caught again at once',()=>{
  const p=make(),pos=new T.Vector3(4,8,-.49),v=new T.Vector3(0,-1,1);
  assert.equal(p.drop(v),false,'nothing to drop from in the air');
  assert.ok(p.update(pos,pos.clone(),v,1/60,opts));assert.equal(p.mode,'ledge');
  assert.ok(p.drop(v));assert.ok(v.z<0);assert.ok(v.y<=0);assert.equal(p.mode,'air');
  pos.set(4,8,-.49);v.set(0,-1,1);
  assert.equal(p.update(pos,pos.clone(),v,1/60,opts),false);
  for(let frame=0;frame<24;frame++)p.update(pos,pos.clone(),v,1/60,opts);
  assert.equal(p.mode,'ledge','the hold returns after the cooldown');
});
test('the ledge switch, a grounded walker, and heading away from the wall do not start a hold',()=>{
  const pos=new T.Vector3(4,8,-.49);
  for(const state of [{...opts,ledge:false},{...opts,airborne:false},{...opts,forwardZ:-1}]) {
    const p=make(),v=new T.Vector3(0,1,-1);
    assert.equal(p.update(pos,pos.clone(),v,1/60,state),false);
    assert.equal(p.mode,'air');
  }
  // Switching the hold off, or landing, lets go of a ledge already held.
  for(const state of [{...opts,ledge:false},{...opts,airborne:false}]) {
    const p=make(),v=new T.Vector3(0,1,1),at=pos.clone();
    assert.ok(p.update(at,at.clone(),v,1/60,opts));assert.equal(p.mode,'ledge');
    p.update(at,at.clone(),v,1/60,state);assert.equal(p.mode,'air');
  }
});

test('an offscreen roof retains its sloped support after the renderer culls its triangle',()=>{
  const scene=new T.Scene(),geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    1,9,2, 5,13,2, 3,11,5, 500,20,500, 502,20,500, 500,20,504
  ],3));
  geometry.setIndex([3,4,5,3,4,5]);geometry.setDrawRange(0,3);geometry.userData.culledTriangleList=true;
  const roof=new T.Mesh(geometry,new T.MeshBasicMaterial());roof.userData.walkableRoof=true;scene.add(roof);
  near(make(scene).support(3,3,19),11);
});
