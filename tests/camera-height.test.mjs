import test from 'node:test';
import assert from 'node:assert/strict';
import {followCameraHeight} from '../dist/camera-height.js';

test('the camera descends steadily while feet take successive Jewett risers',()=>{
  for(const fps of [30,60,120]){
    const state={y:47.6,velocity:0},dt=1/fps;
    let lastStride=0;
    for(let i=1;i<=fps*2;i++){
      const floor=47.6-Math.min(13,Math.floor(i*dt*7/(4.57/13)))*(2.16/13);
      const stride=followCameraHeight(state,floor,0,dt);
      assert.ok(stride<=1e-10,'no upward bounce');
      assert.ok(Math.abs(stride-lastStride)<36*dt*dt,'no one-frame step impact');
      lastStride=stride;
    }
    assert.ok(Math.abs(state.y-45.44)<1e-6,'rests at the lower landing');
  }
});

test('free vertical movement follows the explorer and teleporting resets the camera level',()=>{
  const state={y:42,velocity:0};
  for(const y of [42.15,42.28,42.34,42.29,42.12,42]){
    const previous=state.y;
    assert.equal(followCameraHeight(state,y,y-previous,1/60),y-previous);
    assert.equal(state.y,y);
  }
  followCameraHeight(state,41.8,0,1/60);
  assert.ok(state.velocity<0);
  followCameraHeight(state,65,0,0,true);
  assert.deepEqual(state,{y:65,velocity:0});
});
