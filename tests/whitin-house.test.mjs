import assert from 'node:assert/strict';
import test from 'node:test';
import {Scene} from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {addWhitinHouseSite} from '../dist/whitin-house.js';
import {inWhitinHouseClearing,whitinHouseIndex} from '../dist/whitin-house-site.js';
import {roomBuildingById} from '../dist/room-buildings.js';

test('the former Observatory House switches between its surveyed roof and the planted clearing',()=>{
  const scene=new Scene(),building=geo.buildings[whitinHouseIndex];
  const change=addWhitinHouseSite(scene,building,()=>46);
  const house=scene.getObjectByName('Whitin House (spring 2023)');
  const garden=scene.getObjectByName('Whitin House clearing (spring 2025)');
  assert.deepEqual([house.visible,garden.visible],[false,true]);
  change(true);assert.deepEqual([house.visible,garden.visible],[true,false]);
  const roof=house.children.find(m=>m.userData.walkableRoof);
  const positions=roof.geometry.getAttribute('position'),{v,t}=building.roofSurvey;
  assert.equal(positions.count,t.length);
  for(let i=0;i<t.length;i++){
    const expected=v.slice(t[i]*3,t[i]*3+3);
    assert.deepEqual([positions.getX(i),positions.getY(i),positions.getZ(i)].map(n=>Math.round(n*10)),expected);
  }
  const facade=house.children.find(m=>m!==roof).geometry.getAttribute('position');
  const near=(x,y,z)=>Array.from({length:facade.count},(_,i)=>i).some(i=>
    Math.hypot(facade.getX(i)-x,facade.getY(i)-y,facade.getZ(i)-z)<.04);
  // Projected balcony has a visible underside above the entry and an open veranda at the south side.
  assert.ok(near(251.19,50.17,-157.68));
  assert.ok(near(255.03,47.17,-145.23));
  assert.equal(roomBuildingById.get('whitin-house').footprint,whitinHouseIndex);
  assert.deepEqual(roomBuildingById.get('whitin-house').door,[253,-155.35]);
  assert.ok(building.poly.every(point=>inWhitinHouseClearing(...point)));
  assert.equal(inWhitinHouseClearing(242,-197),false,'the neighboring Observatory stays solid in both eras');
  change(false);assert.deepEqual([house.visible,garden.visible],[false,true]);
});
