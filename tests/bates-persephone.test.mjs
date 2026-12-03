import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {campusCollision} from '../dist/world.js';
import {addBatesPersephone} from '../dist/bates-persephone.js';
import {persephoneSite} from '../dist/bates-persephone-site.js';

test('Persephone stands on ground outside Bates without blocking the approach',()=>{
  const scene=new T.Scene(),ground=()=>3.4;
  const work=addBatesPersephone(scene,ground);
  assert.equal(work.position.y,ground());
  assert.equal(work.children.filter(part=>part.name.startsWith('carved bud face')).length,4);
  const walk=campusCollision(ground);
  assert.equal(walk.canTraverse(persephoneSite.x,persephoneSite.z),false);
  assert.equal(walk.canTraverse(450.5,163),true); // courtyard approach
  assert.equal(walk.canTraverse(446,121),true); // service drive
});
