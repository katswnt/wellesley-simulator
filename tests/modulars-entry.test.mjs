import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import * as T from '../dist/vendor/three.module.min.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {modularEntryPlan,modularEntryHeight} from '../dist/modulars-entry-site.js';

const ground=buildTerrain(new T.Scene(),geo).groundHeight;
const walk=campusCollision(ground),P=modularEntryPlan(ground);
const at=(s,n)=>{const [x,,z]=P.entry.point(s,0,n);return [x,z];};

// The College photograph from the east path: the south block's east door stands four risers over the path,
// with a deck in front, the ramp running north along the wall, and the stair straight out toward the path.
test('the Modular buildings’ east entrance stands four risers over the path, and the walker stands on it',()=>{
  assert.equal(P.steps,4);
  const path=P.entry.sill(P.door,P.n+.6);
  assert.ok(P.floor-path>.6&&P.floor-path<.85,`floor ${(P.floor-path).toFixed(2)} m over the path`);
  assert.ok(Math.abs(walk.hAt(...at(P.door,1))-P.floor)<.001,'the deck is a floor');
  for(let j=0;j<P.steps-1;j++)assert.ok(Math.abs(walk.hAt(...at(P.door,P.n+(j+.5)*P.tread))-(P.floor-(j+1)*P.riser))<.001,`tread ${j+1}`);
  // The ramp climbs steadily from its foot by the north corner to the deck.
  const ramp=[0,.25,.5,.75,.99].map(t=>walk.hAt(...at(P.rampStart+t*(P.left-P.rampStart),.8)));
  for(let k=1;k<ramp.length;k++)assert.ok(ramp[k]>ramp[k-1]);
  assert.ok(Math.abs(walk.hAt(...at(P.left-.01,.8))-P.floor)<.01,'the ramp meets the deck');
  assert.ok(Math.abs(ramp[0]-P.entry.sill(P.rampStart,.8))<.15,'the ramp starts at the ground');
  // The walk-in door on the second block has its landing.
  const L=P.landing,[x,,z]=P.landingFace.point(L.door,0,.6);
  assert.ok(Math.abs(modularEntryHeight(x,z,ground)-L.floor)<.001);
});

test('the deck and ramp rails stop the walker, and the stair and ramp foot let it through',()=>{
  assert.equal(walk.canTraverse(...at((P.left+P.door)/2,P.n),P.floor),false,'deck rail');
  assert.equal(walk.canTraverse(...at((P.rampStart+P.left)/2,P.rw),P.floor),false,'ramp rail');
  assert.equal(walk.canTraverse(...at(P.door,P.n),P.floor),true,'top of the stair');
  assert.equal(walk.canTraverse(...at(P.rampStart+.3,.8),P.rampBase),true,'foot of the ramp');
});
