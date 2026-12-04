import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {entrancePortals} from '../dist/room-directory.js';
import {entranceInlay} from '../dist/entrance-inlay.js';
import {addEntranceInlay} from '../dist/entrance-inlay-3d.js';
import {crossesThreshold} from '../dist/walk-in.js';

test('every active threshold inlay straddles the working entry depth and points into its room',()=>{
  assert.equal(entranceInlay(null),null);
  assert.equal(entranceInlay({door:[0,0],arrival:[0,0]}),null);
  const scene=new T.Scene(),slope=(x,z)=>30+.04*x-.02*z,setDoor=addEntranceInlay(scene,slope);
  const [mesh]=scene.children;assert.equal(mesh.visible,false);
  for(const portal of entrancePortals.filter(portal=>!portal.exteriorOnly)){
    setDoor(portal);assert.equal(mesh.visible,true);
    const shapes=entranceInlay(portal),middle=poly=>poly.reduce(([x,z],[u,v])=>[x+u/poly.length,z+v/poly.length],[0,0]);
    const [x,z]=middle(shapes[0]),[px,pz]=middle([shapes[1][0],shapes[2][1]]);
    assert.ok(crossesThreshold(portal,{x:px,z:pz},{x,z,move:'ground'}));
    const pos=mesh.geometry.attributes.position;
    for(const [idx,[xx,zz]] of shapes.flat().entries()){
      assert.ok(Math.hypot(pos.getX(idx)-xx,pos.getZ(idx)-zz)<.001);
      assert.ok(Math.abs(pos.getY(idx)-slope(xx,zz)-.016)<.001);
    }
    const version=pos.version;setDoor(portal);assert.equal(pos.version,version);
  }
  setDoor(null);assert.equal(mesh.visible,false);
});

test('the cue rests on a raised exterior step and ignores an overhead roof',()=>{
  const scene=new T.Scene(),g=new T.BufferGeometry(),rows=[];
  for(const y of [.24,4])rows.push(-4,y,-4,-4,y,4,4,y,4,-4,y,-4,4,y,4,4,y,-4);
  g.userData.campusBatch=true;g.setAttribute('position',new T.Float32BufferAttribute(rows,3));scene.add(new T.Mesh(g));
  addEntranceInlay(scene,()=>0)({door:[0,0],arrival:[0,3]});
  const pos=scene.getObjectByName('Active entrance inlay').geometry.attributes.position;
  for(let i=0;i<pos.count;i++)assert.ok(Math.abs(pos.getY(i)-.256)<.001);
});
