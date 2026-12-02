// A tree's shade lies on the ground. It was once a level disc at the height of
// the trunk, which on a slope hovered knee-high on the downhill side and laid a
// pale band across the legs of anyone walking through it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {shadeLift,shadeOnGround} from '../dist/survey-trees.js';
import {walkLift} from '../dist/path-surface.js';

// Where the corners and centre of the instanced unit plane land, as Instances.mesh places it.
function corners([x,y,z,sx,sy,sz,,rotation,tilt,pitch]){
  const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(pitch,rotation,tilt,'YXZ');o.updateMatrix();
  return [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[0,0]].map(([u,v])=>new T.Vector3(u,0,v).applyMatrix4(o.matrix));
}

test('on a slope the shade follows the ground at every corner',()=>{
  const slope=(x,z)=>50+.08*x-.05*z;
  for(const angle of [0,.7,2.2,-1.1]){
    for(const p of corners(shadeOnGround(slope,10,20,14,9,angle))){
      assert.ok(Math.abs(p.y-slope(p.x,p.z)-shadeLift)<.005,`within 5 mm of the ground at heading ${angle}`);
    }
  }
});

test('on level ground the shade is level',()=>{
  const [, y,,,,,,,tilt,pitch]=shadeOnGround(()=>40,0,0,12,10,.4);
  assert.equal(tilt,0);assert.equal(Math.abs(pitch),0);assert.equal(y,40+shadeLift);
});

test('the shade lies above the paving, so it falls across paths too',()=>{
  assert.ok(shadeLift>walkLift);
});

test('a step in the ground cannot stand the shade on edge',()=>{
  const terrace=x=>x>0?46:40;
  const [,,,,,,,,tilt,pitch]=shadeOnGround(terrace,0,0,12,10,0);
  assert.ok(Math.abs(tilt)<=.3&&Math.abs(pitch)<=.3,'the tilt is limited to about 17 degrees');
});
