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

test('oriented furniture footprints meet even a thin crossing or the edge of the next paving cell',()=>{
  const p=createPavementSurface();
  p.quad([7.9,0,-1],[8.1,0,-1],[8.1,0,1],[7.9,0,1]);
  // All four seat corners are outside this narrow strip.
  assert.ok(p.overlapsFootprint(7.55,0,0,1,.3));
  assert.ok(!p.overlapsFootprint(7.55,0,Math.PI/2,1,.3));
  assert.ok(p.overlapsFootprint(7.55,0,Math.PI/4,1,.3));
  assert.ok(!p.overlapsFootprint(7.55,1.75,-Math.PI/4,1,.3));
  p.triangle([16.1,1,0],[17,1,0],[17,1,1],true);
  assert.ok(p.overlapsFootprint(15.9,.1,0,.4,.12));
  assert.ok(!p.overlapsFootprint(15.9,.85,0,.4,.12));
});
