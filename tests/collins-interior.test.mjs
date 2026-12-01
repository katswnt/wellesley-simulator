import assert from 'node:assert/strict';
import test from 'node:test';
import {academicRooms} from '../dist/room-catalog.js';
import {profileFor} from '../dist/indoor-kit.js';
import {furnishAcademic} from '../dist/academic-props.js';

function furnished(id){
  const room=academicRooms.find(r=>r.id===id),boxes=[],backs=[];
  const solids=furnishAcademic({box:(...args)=>boxes.push(args),round(){},shape:(...args)=>backs.push(args)},profileFor(room),room);
  return {room,boxes,backs,solids};
}

test('Collins pairs each gray seat with an ochre shell and leaves the center aisle clear',()=>{
  const {room,boxes,backs,solids}=furnished('collins-cinema-screening-room');
  const cushions=boxes.filter(b=>b[3]===.44&&b[4]===.085&&b[6]==='#706a71');
  assert.equal(room.capacity,175);assert.equal(cushions.length,175);assert.equal(backs.length,175);
  for(const [i,[,x,,z,,,,wood]] of backs.entries()){
    assert.equal(wood,'#b98246');assert.equal(x,cushions[i][0]);
    assert.ok(z>cushions[i][2]);
  }
  assert.ok(boxes.some(b=>b[5]===4.7&&b[6]==='#514c4e'),'side landing has a rail');
  assert.ok(solids.every(([left,,right])=>right<-.35||left>.35),'seat banks and landing keep the full aisle open');
  const ordinary=furnished('founders-hall-120');
  assert.equal(ordinary.backs.length,0);
  assert.ok(ordinary.boxes.some(b=>b[6]==='#697d82'));
});
