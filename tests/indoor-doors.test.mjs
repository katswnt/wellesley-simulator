import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../dist/vendor/three.module.min.js';
import {createRoomDoor} from '../dist/indoor-doors.js';

test('door rotates around its hinge and stops crossing the closed opening',()=>{
  const parent=new Group();
  const door=createRoomDoor(parent,{hinge:[.73,2],closedEnd:[-.73,2],swing:Math.PI/2});
  assert.equal(door.isOpen,true);
  assert.equal(door.blocks(0,2),false);
  assert.equal(door.blocks(.73,1.3),true);
  assert.equal(door.toggle(0,2),false,'the visitor is standing in the doorway');
  assert.equal(door.isOpen,true);
  assert.equal(door.toggle(0,1.45),true);
  assert.equal(door.isOpen,false);
  assert.equal(door.blocks(0,2),true);
  assert.equal(door.blocks(.73,1.3),false);
  assert.equal(door.toggle(.73,1.3),false,'the visitor is in the open leaf position');
  assert.equal(door.toggle(0,2.6),true);
  assert.equal(door.near(0,2),0);
});
