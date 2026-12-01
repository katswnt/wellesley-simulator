import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createParkour} from '../dist/parkour.js';

const shell=[[0,0],[22,0],[22,18],[0,18]];
const hole=[[6,6],[6,13],[13,13],[13,6]];
const building={name:'Science Center',height:9,poly:shell,holes:[hole],volumes:[{poly:[[15,3],[19,3],[19,9],[15,9]],roofY:13}]};
const data={bounds:[-120,-120,120,120],buildings:[building]};
const opts={airborne:true,forwardX:0,forwardZ:1,run:true,wallrun:true,ledge:true};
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
test('jumping toward a wall with sprint held runs up its face and climbs over the coping',()=>{
  const p=make(),pos=new T.Vector3(3,.4,-.49),v=new T.Vector3(0,6.5,6);
  for(let frame=0;frame<180 && p.mode!=='ledge';frame++) {
    const prev=pos.clone();pos.z+=.07;
    assert.ok(p.update(pos,prev,v,1/60,opts));
    assert.ok(pos.z<0);
  }
  assert.equal(p.mode,'ledge');near(p.normal.z,-1);near(pos.y,9.06-1.56);
  assert.equal(p.jump(pos,v),true);
  for(let frame=0;frame<35&&p.mode==='climb';frame++) {
    const prev=pos.clone();assert.ok(p.update(pos,prev,v,1/60,opts));
    if(pos.z>0)assert.ok(p.canOccupy(pos.x,pos.z,pos.y));
  }
  assert.equal(p.mode,'air');assert.ok(pos.z>0);near(pos.y,9.06);
  assert.ok(p.canOccupy(pos.x,pos.z,pos.y));
});
test('wall launch and dropped ledge retain an outward clearance impulse',()=>{
  const p=make(),pos=new T.Vector3(4,.9,-.49),v=new T.Vector3(0,4,6);
  assert.ok(p.update(pos,pos.clone(),v,1/60,opts));assert.equal(p.mode,'wall-run');
  assert.ok(p.jump(pos,v));assert.ok(v.z<0 && v.y>5);assert.equal(p.mode,'air');
  assert.equal(p.update(pos,pos.clone(),v,1/60,opts),false);
  p.reset();pos.set(4,8,-.49);v.set(0,-1,1);
  assert.ok(p.update(pos,pos.clone(),v,1/60,opts));assert.equal(p.mode,'ledge');
  assert.ok(p.drop(v));assert.ok(v.z<0);assert.equal(p.mode,'air');
});
test('per-ability switches, grounded state, and camera looking away do not start a wall action',()=>{
  const pos=new T.Vector3(4,1.1,-.49);
  for(const state of [{...opts,wallrun:false},{...opts,enabled:false},{...opts,airborne:false},{...opts,forwardZ:-1,run:false}]) {
    const p=make(),v=new T.Vector3(0,1,-1);
    assert.equal(p.update(pos,pos.clone(),v,1/60,state),false);
    assert.equal(p.mode,'air');
  }
  const p=make(),v=new T.Vector3(0,1,1);
  pos.y=8;assert.equal(p.update(pos,pos.clone(),v,1/60,{...opts,wallrun:false,ledge:false}),false);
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
