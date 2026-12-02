import test from 'node:test';
import assert from 'node:assert/strict';
import {createPavementSurface} from '../dist/path-surface.js';

test('footing follows the rendered diagonal across a sloping path',()=>{
  const surface=createPavementSurface();
  surface.quad([0,0,0],[0,2,2],[12,4,2],[12,0,0]);
  assert.equal(surface.groundAt(3,1.5),2);
  assert.equal(surface.groundAt(9,.5),1);
  assert.equal(surface.groundAt(12,2),4);
});

test('the walk-off uses the drawn verge and stops at the real path edge',()=>{
  const surface=createPavementSurface();
  surface.quad([0,3,0],[0,1,2],[12,1,2],[12,3,0]);
  assert.equal(surface.groundAt(5,1),2);
  assert.ok(Math.abs(surface.groundAt(5,2)-1)<1e-9);
  assert.equal(surface.groundAt(5,2.001),null);
  assert.equal(surface.groundAt(12.001,1),null);
});

test('where a road and an apron overlap, the higher surface wins',()=>{
  const surface=createPavementSurface();
  surface.triangle([0,3,0],[0,3,4],[4,3,4]);
  surface.triangle([0,4,4],[0,4,0],[4,4,4]);
  assert.equal(surface.groundAt(1,2),4);
});

test('bridge triangles are separate from ground below them',()=>{
  const surface=createPavementSurface();
  surface.triangle([0,1,0],[0,1,4],[4,1,4]);
  surface.triangle([0,4,0],[0,4,4],[4,4,4],true);
  assert.equal(surface.groundAt(1,2),1);
  assert.equal(surface.deckAt(1,2),4);
  assert.equal(surface.deckAt(3,2),null);
});
