import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {buildings} from '../dist/room-directory.js';
import {collegeFootprints,planFace,sillHeight} from '../dist/campus-buildings.js';

test('every directory building stands on a College footprint and the town does not',()=>{
  const college=collegeFootprints(geo);
  for(const b of buildings)if(b.footprint!=null)assert.ok(college.has(b.footprint),b.id);
  const town=geo.buildings.length-college.size;
  assert.ok(town>300&&town<340,town+' town footprints');
});

test('a generic wall face keeps whole storeys under its wall top on one floor datum',()=>{
  const face=planFace({len:30,count:6,width:1.54,rise:3.6,glazing:2.4,floors:3,ground:t=>40+t*.02,top:()=>48.2,shared:40.6});
  assert.equal(face.bays.length,6);
  assert.equal(face.datum,40.6);
  assert.equal(face.storeys,2);
  assert.ok(face.datum+3.6*(face.storeys-1)+sillHeight+2.4<=48.2);
});
