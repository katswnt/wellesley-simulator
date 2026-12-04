import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {contains} from '../dist/landscape-kit.js';
import {buildWhitinDome} from '../dist/whitin-domes.js';
import {roomBuilder} from '../dist/indoor-kit.js';
import {addWhitinObservatory} from '../dist/whitin-exterior.js';
import {currentBuildingFootprint} from '../dist/kao-site.js';
import {buildWaterQuery,sampleGrid} from '../dist/swimming.js';
import {carveGround} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {nearestPortal} from '../dist/room-directory.js';
import {createWhitinWestEntry,whitinWestBands,whitinWestPoint,whitinWestSteps} from '../dist/whitin-west-entry.js';
import {exteriorLookouts,portraitLookouts} from '../dist/exterior-lookouts.js';

test('both south lookout compositions fit the three dome silhouettes on their walking screens',()=>{
  const building=geo.buildings.find(v=>v.name==='Whitin Observatory');
  for(const [lookouts,aspect] of [[exteriorLookouts,760/456],[portraitLookouts,390/690]]){
    const [x,z,tx,tz,pitch]=lookouts['whitin-observatory'],yaw=Math.atan2(tx-x,tz-z);
    const camera=new T.PerspectiveCamera(72,aspect,.1,1000);
    camera.position.set(x,sampleGrid(geo.dem,x,z)+1.62,z);
    camera.lookAt(x+Math.sin(yaw)*Math.cos(pitch),camera.position.y-Math.sin(pitch),z+Math.cos(yaw)*Math.cos(pitch));
    camera.updateMatrixWorld();
    for(const dome of currentBuildingFootprint(building).domes){
      for(let i=0;i<32;i++){
        const a=i*Math.PI/16,p=new T.Vector3(dome.x+Math.cos(a)*dome.radius,dome.equator,dome.z+Math.sin(a)*dome.radius);
        const image=p.project(camera);
        assert.ok(Math.abs(image.x)<1&&Math.abs(image.y)<1,'visible dome at aspect '+aspect);
      }
    }
  }
});

test('three shuttered Whitin domes rise clear of the surveyed roofs on the mapped building',()=>{
  const building=geo.buildings.find(b=>b.name==='Whitin Observatory'),scene=new T.Scene();
  const doc=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  try{
    globalThis.document={createElement:()=>({getContext:()=>paint})};
    assert.ok(addWhitinObservatory(scene,building,()=>45));
  }finally{globalThis.document=doc;}
  const glass=scene.children.find(mesh=>mesh.material.map);
  const roofs=scene.children.filter(mesh=>mesh.userData.walkableRoof);
  assert.ok(glass&&glass.geometry.attributes.uv.count===glass.geometry.attributes.position.count);
  assert.equal(roofs.length,2);
  assert.equal(scene.children.length,4);
  const count=scene.children.reduce((n,mesh)=>n+mesh.geometry.attributes.position.count/3,0);
  assert.ok(count<8500,'bounded exterior geometry: '+count);
  const rounded=scene.children.find(mesh=>mesh.name.includes('ribbed domes'));
  const down=new T.Vector3(0,-1,0);
  const corrected=currentBuildingFootprint(building);
  const profiles=[[229.76,-209.83,3.94,55.86],[242,-188.89,2.32,54.23],[245.33,-179.35,2.89,55.55]];
  for(const [i,[cx,cz,radius,peakY]] of profiles.entries()){
    assert.ok(contains(corrected.poly,cx,cz));
    const heightAt=(x,z)=>new T.Raycaster(new T.Vector3(x,70,z),down).intersectObjects(roofs)[0];
    const peak=heightAt(cx,cz),shoulder=heightAt(cx+radius*.73,cz);
    assert.equal(peak.object,rounded);
    assert.ok(Math.abs(peak.point.y-peakY)<.17,'surveyed apex '+i);
    assert.equal(shoulder.object,rounded);
    assert.ok(shoulder.point.y<peak.point.y-.35,'hemispherical shoulder '+i);
    const {bearing,opening,equator}=corrected.domes[i],sn=Math.sin(bearing),cs=Math.cos(bearing);
    const depth=off=>new T.Raycaster(new T.Vector3(cx+sn*radius*2+cs*off,equator+.44*radius,
      cz+cs*radius*2-sn*off),new T.Vector3(-sn,0,-cs)).intersectObject(rounded)[0]?.distance;
    assert.ok(depth(0)>depth(opening+.10)+.12,'the photographed open shutter reveals the recessed interior '+i);
  }
});

test('the surveyed southern metal drum is solid where drawn and the wood door faces the lawn',()=>{
  const b=geo.buildings.find(v=>v.name==='Whitin Observatory');
  const orig=b.poly.map(p=>[...p]),packed=b.roofSurvey.v.slice(),shape=currentBuildingFootprint(b);
  assert.deepEqual(b.poly,orig);assert.deepEqual(b.roofSurvey.v,packed);
  assert.equal(shape.poly.length,b.poly.length);
  assert.equal(contains(shape.poly,247.83,-179.38),true);
  assert.equal(contains(shape.poly,242.4,-179.38),false);
  assert.equal(contains(shape.poly,244.1,-183.8),true,'connector still meets the shifted cylinder');
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),scene=new T.Scene();
  const paint=new Proxy({},{get:()=>()=>paint}),doc=globalThis.document;
  try{
    globalThis.document={createElement:()=>({getContext:()=>paint})};
    addWhitinObservatory(scene,b,ground);
  }finally{globalThis.document=doc;}
  const ray=new T.Raycaster(new T.Vector3(226.90,ground(226.90,-204.9)+1.56,-201.67),new T.Vector3(0,0,-1));
  const hit=ray.intersectObjects(scene.children)[0];
  assert.ok(Math.abs(hit.point.z+204.87)<.03,'leaf matches the registered threshold');
  const paintAtLeaf=new T.Color().fromBufferAttribute(hit.object.geometry.attributes.color,hit.face.a);
  const timber=new T.Color('#775d49').toArray();
  assert.ok(paintAtLeaf.toArray().every((v,i)=>Math.abs(v-timber[i])<.001),'door remains timber');
});

test('a visitor can pass between the instruments and drum, beneath a real cut in each dome',()=>{
  for(const [id,width] of [['fitz-12',7.32],['clark-6',5.8]]){
    const group=new T.Group(),b=roomBuilder(group);
    const solids=buildWhitinDome(group,b,{width,depth:width},{id,name:id});
    b.finish();
    assert.equal(group.children.length,4);
    assert.ok(solids.some(([l,a,r,c])=>l<0&&r>0&&a<0&&c>0),'instrument pedestal is solid');
    const entryZ=width/2-.75;
    assert.ok(solids.every(([l,a,r,c])=>l>.21||r<-.21||a>entryZ+.21||c<entryZ-.21));
    const sky=group.children.find(mesh=>mesh.name==='Open observing slit');
    const shell=group.children.find(mesh=>mesh.name.startsWith('Whitin dome interior'));
    const a=sky.geometry.attributes.position;
    const p=new T.Vector3(),centroid=new T.Vector3();
    for(let i=0;i<a.count;i++)centroid.add(p.fromBufferAttribute(a,i));
    centroid.divideScalar(a.count);
    const origin=new T.Vector3(0,id==='fitz-12'?2.55:2.29,0);
    const ray=new T.Raycaster(origin,centroid.sub(origin).normalize());
    assert.equal(ray.intersectObjects([sky,shell])[0]?.object,sky);
  }
});

test('Whitin’s recessed west doorstep has matching treads and stops at its closed leaf',()=>{
  const b=geo.buildings[73],scene=new T.Scene();
  const {grid}=carveGround(geo.dem,buildWaterQuery(geo));
  const ground=(x,z)=>sampleGrid(grid,x,z);
  const entry=createWhitinWestEntry(ground),collision=campusCollision(ground);
  const paint=new Proxy({},{get:()=>()=>paint}),doc=globalThis.document;
  try{
    globalThis.document={createElement:()=>({getContext:()=>paint})};
    addWhitinObservatory(scene,b,ground);
  }finally{globalThis.document=doc;}
  const stone=scene.children.find(mesh=>mesh.name.includes('marble wings'));
  const down=new T.Vector3(0,-1,0);
  for(const [d,y] of [[1.6,entry.apronHeight(0,1.6)],
    ...whitinWestBands.map(({start,end,rises})=>[(start+end)/2,entry.base+rises*whitinWestSteps.rise])]){
    for(const s of [-.48,0,.48]){
      const [x,z]=whitinWestPoint(s,d),height=collision.hAt(x,z);
      const hit=new T.Raycaster(new T.Vector3(x,height+.10,z),down).intersectObject(stone)[0];
      assert.ok(hit&&Math.abs(hit.point.y-height)<.012,`paving and tread face at s=${s}, d=${d} match the walk floor (rendered ${hit?.point.y}, floor ${height})`);
      if(d<1.5)assert.equal(height,y);
      assert.ok(collision.canTraverse(x,z,height));
    }
  }
  const [x,z]=whitinWestPoint(0,2),[a,c]=whitinWestPoint();
  const wallHit=new T.Raycaster(new T.Vector3(x,entry.sill+1.25,z),new T.Vector3(a-x,0,c-z).normalize()).intersectObject(stone)[0];
  assert.ok(wallHit.distance>2.48&&wallHit.distance<2.59,'leaf is behind the wall plane');
  assert.ok(collision.canTraverse(...whitinWestPoint(0,-.23),entry.sill),'the threshold is reachable');
  assert.ok(!collision.canTraverse(...whitinWestPoint(0,-.38),entry.sill),'the closed leaf blocks passage');
  assert.ok(!collision.canTraverse(...whitinWestPoint(1.4,-.10),entry.sill),'the bay has solid jambs');
  for(const s of [-whitinWestSteps.rail,whitinWestSteps.rail])
    for(const d of [.11,.63,1.19])assert.ok(!collision.canTraverse(...whitinWestPoint(s,d),entry.base));
  assert.equal(collision.rooted(...whitinWestPoint(0,1.55),0),true);
  assert.equal(collision.rooted(...whitinWestPoint(2.0,1.55),0),false,'adjacent greenspace remains available');
  const departure=nearestPortal(234.51,-200.62);
  assert.equal(departure.building.id,'whitin-observatory');
  assert.deepEqual(departure.arrival,[234.51,-200.62]);
  assert.deepEqual(departure.door,[237.71,-200.64]);
});
