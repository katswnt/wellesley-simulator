import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {buildings} from '../dist/room-directory.js';
import {frenchDoor} from '../dist/residence-exteriors.js';

test('the French House walk-in point stands at its drawn front door on the Dover Road wall',()=>{
  const house=buildings.find(b=>b.id==='french-house'),poly=geo.buildings[house.footprint].poly;
  const a=poly[4],b=poly[5],len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  const along=(house.door[0]-a[0])*ux+(house.door[1]-a[1])*uz,off=(house.door[0]-a[0])*uz-(house.door[1]-a[1])*ux;
  assert.ok(Math.abs(off)<.1,'the door lies on the long north-east wall');
  assert.ok(Math.abs(len-along-frenchDoor)<.1,'the door is where the exterior draws it');
  // The arrival is outside, on the road side: north-east of the wall, toward Dover Road.
  const out=(house.arrival[0]-a[0])*uz-(house.arrival[1]-a[1])*ux;
  assert.ok(out>2.5&&out<4,'arrival '+out.toFixed(2)+' m in front of the door');
  const road=geo.paths.find(p=>p.name==='Dover Road');
  const reach=p=>Math.min(...road.points.map(q=>Math.hypot(q[0]-p[0],q[1]-p[1])));
  assert.ok(reach(house.arrival)<reach(house.door),'the door faces the road');
});
