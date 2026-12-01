import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {limitTreeInstances} from '../dist/tree-instance-culling.js';
import {createCampusBatchCulling} from '../dist/campus-batch-culling.js';

test('tree distance selection keeps original transforms, tints and tile bounds across revisits',()=>{
  const sites=[[-30,12],[89,18],[2,-8],[19,16],[-95,57],[3,0],[55,-13]];
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),sites.length);
  const matrix=new T.Matrix4(),tint=new T.Color();
  const colors=sites.map(([x,z],i)=>{
    matrix.makeRotationY(i/10).setPosition(x,i,z);
    mesh.setMatrixAt(i,matrix);
    const color=new T.Color(i/8,(7-i)/8,.5);
    mesh.setColorAt(i,color);
    return color;
  });
  mesh.computeBoundingSphere();
  const bounds=mesh.boundingSphere.clone();
  for(const [cx,cz,range] of [[0,0,31],[80,20,36],[5,0,5],[700,700,20],[-183,123,500],[0,0,31]]){
    limitTreeInstances(mesh,cx,cz,range);
    const ids=[];
    for(let slot=0;slot<mesh.count;slot++){
      mesh.getMatrixAt(slot,matrix);mesh.getColorAt(slot,tint);
      const i=matrix.elements[13],expected=new T.Matrix4().makeRotationY(i/10).setPosition(sites[i][0],i,sites[i][1]);
      assert.deepEqual([...new Float32Array(expected.elements)],matrix.elements);
      assert.ok(tint.equals(colors[i]));
      ids.push(i);
    }
    const expected=sites.flatMap(([x,z],i)=>Math.hypot(x-cx,z-cz)<=range?[i]:[]);
    assert.deepEqual(ids.sort((a,b)=>a-b),expected);
    assert.equal(mesh.visible,expected.length>0);assert.ok(mesh.boundingSphere.equals(bounds));
    const versions=[mesh.instanceMatrix.version,mesh.instanceColor.version];
    limitTreeInstances(mesh,cx,cz,range);
    assert.deepEqual([mesh.instanceMatrix.version,mesh.instanceColor.version],versions);
  }
});

function staticBatch(){
  const positions=[];
  const centers=[[-400,-600],[-210,-600],[5,-320],[190,-470],[505,-200],[48,240],[360,11],[-387,200]];
  for(let i=0;i<6400;i++){
    const [x,z]=centers[i%centers.length],y=i%12;
    positions.push(x,y,z,x+1,y,z+2,x+1,y+1,z);
  }
  // The centroid of this long roof triangle is beyond the initial view.
  positions.push(3,2,-50,700,2,-10,730,9,-30);
  const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.userData.campusBatch=true;
  return new T.Mesh(geo,new T.MeshBasicMaterial());
}
test('static material batches retain every potentially visible triangle in raster order when the view turns or resizes',()=>{
  const scene=new T.Scene(),mesh=staticBatch(),moving=staticBatch(),untagged=staticBatch();
  moving.position.x=1;untagged.geometry.userData.campusBatch=false;
  const small=new T.Mesh(new T.PlaneGeometry(2,2).toNonIndexed());small.geometry.userData.campusBatch=true;
  scene.add(mesh,moving,small,untagged);
  const camera=new T.PerspectiveCamera(52,390/690,.18,1500);
  const cull=createCampusBatchCulling(scene);
  assert.equal(moving.geometry.index,null);assert.equal(small.geometry.index,null);assert.equal(untagged.geometry.index,null);
  const {geometry}=mesh,position=geometry.attributes.position;
  const bounds=[];
  for(let i=0;i<position.count;i+=3){
    const box=new T.Box3();
    for(let j=i;j<i+3;j++)box.expandByPoint(new T.Vector3().fromBufferAttribute(position,j));
    bounds.push(box);
  }
  const poses=[[0,0,0,.565],[0,0,1.57,.565],[140,150,-1,1.777],[30,100,-.16,.565],[0,0,0,.565]];
  let first;
  for(const [x,z,yaw,aspect] of poses){
    camera.position.set(x,3,z);camera.rotation.y=yaw;camera.aspect=aspect;camera.updateProjectionMatrix();
    cull(camera);
    const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const vertices=Math.min(geometry.drawRange.count,position.count);
    assert.equal(mesh.visible,vertices>0);
    const included=new Set();let previous=-1;
    for(let i=0;i<vertices;i+=3){
      const [a,b,c]=geometry.index.array.subarray(i,i+3);
      assert.ok(a>previous);assert.equal(a%3,0);assert.equal(b,a+1);assert.equal(c,a+2);
      included.add(a/3);previous=a;
    }
    for(const [i,box] of bounds.entries())if(frustum.intersectsBox(box))assert.ok(included.has(i),'visible triangle '+i);
    if(yaw===0){
      assert.ok(included.size<bounds.length*.6);assert.ok(included.has(bounds.length-1));
      if(first)assert.deepEqual(included,first);else first=included;
    }
    const version=geometry.index.version;
    cull(camera);assert.equal(geometry.index.version,version);
  }
});
