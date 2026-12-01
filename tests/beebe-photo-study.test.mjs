import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {nearestPortal,roomsIn,walkInRoom} from '../dist/room-directory.js';
import {featuredRooms} from '../dist/places.js';
import {createPlanFloor} from '../dist/indoor-floor-plan.js';
import {residentialFloorPlans} from '../dist/residential-floor-plans.js';

test('the representative Beebe bedroom frames its illustrated desk wall and keeps its hall door usable',()=>{
  const id=walkInRoom('beebe-hall');
  assert.equal(id,'beebe-hall-bedroom-and-hall');
  const plan=residentialFloorPlans.find(plan=>plan.rooms[0].id===id),group=new T.Group();
  const catalog=new Map(roomsIn('beebe-hall').map(room=>[room.id,room]));
  const floor=createPlanFloor(group,plan,catalog),entry=floor.spawn(id);
  const prints=group.getObjectByName('Beebe · original illustrated study prints');
  assert.ok(prints?.material.map.isDataTexture,'original artwork is available to both renderers offline');
  prints.geometry.computeBoundingBox();
  const box=prints.geometry.boundingBox;
  assert.ok(box.min.y<1.2&&box.max.y>2.4&&box.max.x-box.min.x>1.8,'arrangement extends from the desk to the wide upper print');
  const cam=new T.PerspectiveCamera(68,390/844,.05,35);
  cam.position.set(entry.x,1.62,entry.z);cam.rotation.set(entry.pitch,entry.yaw,0,'YXZ');cam.updateMatrixWorld();
  const focal=new T.Vector3(-.20,1.75,box.max.z).project(cam);
  assert.ok(Math.abs(focal.x)<.83&&Math.abs(focal.y)<.83,'small print grid visible from entry even at narrow FOV');
  const [[lx,d],[rx]]=plan.rooms[0].door,x=(lx+rx)/2;
  assert.equal(floor.roomAt(x,d-.35)?.id,id);
  const {door}=floor.nearestDoor(x,d+.70);
  const cross=()=>floor.contains(x,d);
  assert.ok(door.isOpen&&cross());
  assert.ok(door.toggle(x,d+.70));assert.ok(!cross());
  assert.ok(door.toggle(x,d+.70));assert.ok(cross());
  for(let z=d-.50;z<7.55;z+=.13)assert.ok(floor.contains(x,z),'clear path from the bedroom to the hall');
});

test('the illustrative Beebe hall changes carpet at its open casing and can be walked around the pale return',()=>{
  const id=walkInRoom('beebe-hall'),plan=residentialFloorPlans.find(p=>p.rooms[0].id===id);
  const group=new T.Group(),catalog=new Map(roomsIn('beebe-hall').map(room=>[room.id,room]));
  const floor=createPlanFloor(group,plan,catalog);
  const carpets=group.children.filter(mesh=>mesh.name==='Plan · corridor floor');
  assert.equal(carpets.length,2);
  const [berry,slate]=carpets.map(mesh=>mesh.material.map.image.data);
  assert.ok(berry[0]>berry[2]+30&&slate[2]>slate[0]+30,'berry and blue-gray carpet are distinct in both renderers');
  for(let z=5.65;z<=7.44;z+=.07)assert.ok(floor.contains(-1.32,z),'continuous through the casing');
  for(let x=-1.32;x>=-2.45;x-=.07)assert.ok(floor.contains(x,7.44),'room to turn in the blue-gray landing');
  for(let z=7.44;z<=9.88;z+=.07)assert.ok(floor.contains(-2.45,z),'continued walking past the wall return');
  assert.ok(!floor.contains(-1.25,8.30),'the visible wall return stops the walker');
  assert.equal(floor.roomAt(-2.45,9.88),undefined,'the turn leads only to illustrative hall space');
});

test('the Beebe threshold and hallway link face the working bedroom door, and direct bedroom links start inside',()=>{
  const [buildingId,id,view]=featuredRooms['beebe-hallway'];
  const catalog=new Map(roomsIn(buildingId).map(r=>[r.id,r]));
  const portal=nearestPortal(-216.35,-230.44);
  assert.equal(portal.building.id,buildingId);assert.equal(portal.view,view);
  assert.equal(walkInRoom(buildingId,portal),id);
  const floorFor=key=>createPlanFloor(new T.Group(),residentialFloorPlans.find(p=>p.rooms[0].id===key),catalog);
  const floor=floorFor(id),hall=floor.spawn(id,view);
  assert.ok(floor.contains(hall.x,hall.z));assert.equal(floor.roomAt(hall.x,hall.z),undefined);
  assert.equal(floor.nearestDoor(hall.x,hall.z)?.door.isOpen,true);
  for(let distance=0;distance<=2.2;distance+=.1)
    assert.ok(floor.contains(hall.x-Math.sin(hall.yaw)*distance,hall.z-Math.cos(hall.yaw)*distance));
  assert.equal(floor.roomAt(hall.x-Math.sin(hall.yaw)*2.2,hall.z-Math.cos(hall.yaw)*2.2)?.id,id);
  const [,deskId,deskView]=featuredRooms['beebe-bedroom'],desk=floor.spawn(deskId,deskView);
  assert.equal(floor.roomAt(desk.x,desk.z)?.id,id);
  assert.deepEqual(floor.spawn(id,'unknown'),desk);
  const numbered='beebe-hall-2018-110',separate=floorFor(numbered);
  assert.deepEqual(separate.spawn(numbered,view),separate.spawn(numbered));
});
