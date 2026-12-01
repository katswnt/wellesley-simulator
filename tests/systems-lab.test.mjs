import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {academicRooms} from '../dist/room-catalog.js';
import {roomBuilder,profileFor} from '../dist/indoor-kit.js';
import {buildShell} from '../dist/indoor-architecture.js';
import {systemsLabBenches} from '../dist/systems-lab.js';

test('Science L037 includes all 22 documented workstations, illustrated trainer boards and a working doorway',t=>{
  const previous=globalThis.document;
  const ctx=new Proxy({},{get:(_,key)=>key==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
  const room=academicRooms.find(r=>r.id==='science-center-l037'),p=profileFor(room),group=new T.Group(),b=roomBuilder(group);
  assert.match(room.basis,/proportions.*2020/);assert.ok(Math.abs(p.width/p.depth-.745)<.005);
  assert.equal(systemsLabBenches().reduce((n,s)=>n+s.seats,0),room.workstations);assert.equal(room.workstations,22);
  const shell=buildShell(group,p,room,b);assert.ok(shell.door.isOpen);
  assert.equal(shell.furniture.length,8);
  for(const [l,t,r,bottom] of shell.furniture){
    assert.ok(l>.65||r<-.65,'accessible center aisle');assert.ok(Math.max(-l,r)<p.width/2);
    assert.ok(t>=-p.depth/2&&bottom<p.depth/2-.85,'clear entry and cross aisle');
  }
  const atlas=group.getObjectByName('Systems Lab displays and circuit trainers');
  // Each screen, keyboard, circuit trainer and projection is one atlas quad.
  assert.equal(atlas.geometry.attributes.position.count,6*(22*2+14+1));
  assert.ok(atlas.geometry.attributes.uv.array.every(v=>v>=0&&v<=1));
  const detailed=b.finish().geometry.getAttribute('position');
  assert.ok(detailed.array.every(Number.isFinite)&&detailed.count/3<8000);
});
