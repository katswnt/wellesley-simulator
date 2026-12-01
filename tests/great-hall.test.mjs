import assert from 'node:assert/strict';
import test from 'node:test';
import {statSync} from 'node:fs';
import * as T from '../dist/vendor/three.module.min.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {buildGreatHall} from '../dist/great-hall.js';
import {roomsIn,walkInRoom} from '../dist/room-directory.js';
import {roomBuildingById} from '../dist/room-buildings.js';

const tower=roomBuildingById.get('tower-court'),rooms=roomsIn(tower.id);
const hall=rooms.find(r=>r.id==='tower-court-great-hall');
function built(photo) {
  const scene=new T.Group(),builder=roomBuilder(scene),p=profileFor(hall);
  const model=buildGreatHall(scene,builder,p,hall,photo);
  builder.finish();
  return {scene,model,p,meshes:scene.getObjectsByProperty('isMesh',true)};
}
function blocked(solids,x,z){return solids.some(([l,t,r,b])=>x>l-.21&&x<r+.21&&z>t-.21&&z<b+.21);}

test('Tower walk-in opens the photo-modeled Great Hall and preserves the separate Princess Suite',()=>{
  assert.equal(walkInRoom(tower.id),hall.id);
  assert.equal(hall.parlorModel,'tower-great-hall');
  assert.ok(hall.features.includes('memorial-fireplace')&&hall.geometryBasis.includes('2024'));
  assert.ok(hall.basis.includes('approximate'));
  const suite=rooms.find(r=>r.id==='tower-court-princess-suite');
  assert.ok(suite);
  assert.equal(buildGreatHall(null,null,null,suite),null);
});
test('both modeled galleries have a clear central aisle and the fireplace approach stays walkable',()=>{
  const {model,p,meshes}=built({});
  assert.deepEqual([p.width,p.depth,p.height],[15.5,17.2,5.85]);
  for(const s of model.solids){
    assert.ok(s.every(Number.isFinite)&&s[0]<s[2]&&s[1]<s[3]);
    assert.ok(s[0]>=-p.width/2&&s[2]<=p.width/2&&s[1]>=-p.depth/2&&s[3]<=p.depth/2);
  }
  for(let z=-p.depth/2+.3;z<=p.depth/2-.25;z+=.1)assert.equal(blocked(model.solids,0,z),false);
  for(let x=hall.entryPose.x;x>-.9;x-=.07)assert.equal(blocked(model.solids,x,0),false);
  assert.ok(blocked(model.solids,-3.65,4.15),'trestle table');
  assert.ok(blocked(model.solids,5.48,-5.25),'grand piano');
  assert.ok(blocked(model.solids,-p.width/2+.45,0),'stone hearth');
  let triangles=0;
  for(const mesh of meshes){const position=mesh.geometry.attributes.position;assert.ok(position.array.every(Number.isFinite));triangles+=position.count/3;}
  assert.equal(meshes.length,4);assert.ok(triangles>3000&&triangles<26000);
  const art=meshes.find(m=>m.name.startsWith('Hand-drawn'));
  assert.ok(art.material.map&&art.geometry.attributes.uv.array.every(n=>n>=0&&n<=1));
  assert.ok(statSync(new URL('../dist/assets/great-hall-finishes.webp',import.meta.url)).size<36000);
});
test('an unavailable finish image still constructs a fully walkable hall',()=>{
  const {model,meshes}=built(null);
  assert.ok(meshes.length===3&&model.solids.length>25);
  assert.equal(blocked(model.solids,hall.entryPose.x,hall.entryPose.z),false);
});

function buildStudy(id){
  const room=rooms.find(r=>r.id===id),scene=new T.Group(),b=roomBuilder(scene),p=profileFor(room);
  const model=buildGreatHall(scene,b,p,room,{});b.finish();
  const faces=scene.getObjectsByProperty('isMesh',true).reduce((count,m)=>count+m.geometry.attributes.position.count/3,0);
  return {room,model,p,faces};
}

test('the undated Tower furnishings retain both galleries and a clear runner past the claret sofas and settles',()=>{
  const {room,model,p,faces}=buildStudy('tower-court-great-hall-claret');
  assert.equal(walkInRoom(tower.id),hall.id);
  assert.equal(room.evidence,'resident-photo');assert.match(room.basis,/undated/);
  assert.deepEqual([p.width,p.depth,p.height],[15.5,17.2,5.85]);
  assert.ok(room.features.includes('carved-settles')&&room.features.includes('hand-lettered-signs'));
  assert.ok(faces>4500&&faces<28000);
  for(const s of [-1,1]){
    assert.ok(blocked(model.solids,s*4.03,-2.05),'carved settle');
    assert.ok(blocked(model.solids,s*3.06,2.20),'claret sofa');
  }
  for(let z=-p.depth/2+.31;z<p.depth/2-.25;z+=.12)assert.equal(blocked(model.solids,0,z),false);
  assert.equal(blocked(model.solids,room.entryPose.x,room.entryPose.z),false);
  assert.equal(blocked(model.solids,room.views.windows.x,room.views.windows.z),false);
});

test('Tower dining furniture leaves two continuous routes past the columns and communal table',()=>{
  const {room,model,p,faces}=buildStudy('tower-court-dining-room');
  assert.equal(room.evidence,'resident-photo');assert.match(room.basis,/date.*unconfirmed/);
  assert.ok(faces>1700&&faces<15000);
  assert.ok(blocked(model.solids,0,-.43),'communal table');
  for(const s of [-1,1]){
    assert.ok(blocked(model.solids,s*5.12,1.5),'round table');
    assert.ok(blocked(model.solids,s*3.08,4.6),'column');
    for(let z=-p.depth/2+.38;z<p.depth/2-.25;z+=.12)assert.equal(blocked(model.solids,s*1.97,z),false);
  }
  for(let x=-1.97;x<=1.97;x+=.10)assert.equal(blocked(model.solids,x,room.entryPose.z),false);
  for(const rect of model.solids){
    assert.ok(rect.every(Number.isFinite));assert.ok(rect[0]>=-p.width/2&&rect[2]<=p.width/2&&rect[1]>=-p.depth/2&&rect[3]<=p.depth/2);
  }
});
