import assert from 'node:assert/strict';
import test from 'node:test';
import {Batch} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {addEastLodge} from '../dist/east-lodge.js';
import {eastLodgeBlocks,eastLodgeGatewayPiers,eastLodgePorchPosts} from '../dist/east-lodge-site.js';
import {campusCollision} from '../dist/world.js';
import {roomBuildingById} from '../dist/room-buildings.js';

const ground=(x,z)=>sampleGrid(geo.dem,x,z);

test('East Lodge roof, porch and gateway keep the mapped entrance walk open',()=>{
  const batches=Object.fromEntries(['stone','trim','roofs','plainWindows','doors'].map(k=>[k,new Batch()]));
  const roof=addEastLodge(geo.buildings[71],ground,batches);
  assert.ok(roof.ridge-roof.eaves>3,'the gatehouse has a steep main roof');
  assert.ok(batches.roofs.pos.length>0&&batches.stone.pos.length>0);
  const mapped=roomBuildingById.get('east-lodge').door;
  assert.ok(Math.hypot(mapped[0]-roof.door[0],mapped[1]-roof.door[1])<.2,'door stays on the mapped portal');
  const walk=campusCollision(ground);
  assert.equal(walk.canTraverse(597.5,246.15),true,'gateway footway remains open');
  assert.equal(walk.canTraverse(595.44,241.76),true,'mapped door approach remains open');
  for(const pier of eastLodgeGatewayPiers)assert.equal(walk.canTraverse(pier.x,pier.z),false);
  for(const post of eastLodgePorchPosts)assert.equal(eastLodgeBlocks(post.x,post.z),true);
  assert.equal(eastLodgeBlocks(602.38,241.07),true,'projecting window bay blocks the walker');
});
