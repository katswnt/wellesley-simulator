import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {Batch,contains} from '../dist/landscape-kit.js';
import {addButlerExterior} from '../dist/butler-exterior.js';
import {butlerRoof,butlerWalls,butlerRib,butlerPoint} from '../dist/butler-roof.js';

test('the boathouse roof has four lake ridges, three offset land ridges and open water at the old dock notch',()=>{
  const {v,t,edges:[rim]}=butlerRoof;
  assert.deepEqual([0,1,2,3,4,5,6,7,8].filter(i=>butlerRib(i,2.7)[1]>38.5),[1,3,5,7]);
  assert.deepEqual([0,1,2,3,4,5,6,7,8].filter(i=>butlerRib(i,23)[1]>38.5),[2,4,6]);
  const roofPoly=rim.map(i=>[v[i*3]/10,v[i*3+2]/10]);
  assert.equal(contains(roofPoly,-417.3,55.2),false,'north launch deck is uncovered');
  assert.equal(contains(butlerWalls,-417.3,55.2),false);
  // Heights independently sampled from the 2021 point cloud at alternating
  // waterside and landside crests and a midspan saddle station.
  function heightAt(x,z){
    for(let i=0;i<t.length;i+=3){
      const a=t.slice(i,i+3).map(j=>v.slice(3*j,3*j+3).map(dm=>dm/10));
      const [x0,y0,z0]=a[0],[x1,y1,z1]=a[1],[x2,y2,z2]=a[2];
      const d=(x1-x0)*(z2-z0)-(z1-z0)*(x2-x0);
      if(Math.abs(d)<1e-6)continue;
      const u=((x-x0)*(z2-z0)-(z-z0)*(x2-x0))/d,w=((z-z0)*(x1-x0)-(x-x0)*(z1-z0))/d;
      if(u>=-.001&&w>=-.001&&u+w<=1.001)return y0+u*(y1-y0)+w*(y2-y0);
    }
  }
  for(const [s,d,measured] of [[12,3,38.9],[15,20,38.4],[20,20,38.5],[23,5,38.5],[26,3,37.2],[28,11,37.8],[34,17,36.8]]){
    const [x,,z]=butlerPoint(s,d,0);
    assert.ok(Math.abs(heightAt(x,z)-measured)<.23,s+', '+d+' roof station');
  }
  const edgeCount=new Map();
  for(let i=0;i<t.length;i+=3)for(let k=0;k<3;k++){
    const a=t[i+k],b=t[i+(k+1)%3],key=a<b?a+','+b:b+','+a;
    edgeCount.set(key,(edgeCount.get(key)??0)+1);
  }
  assert.ok([...edgeCount.values()].every(n=>n===1||n===2));
  assert.equal([...edgeCount.values()].filter(n=>n===1).length,rim.length,'one closed roof perimeter');
});

test('the four eave lights share a local dusk mesh and the modeled public leaf faces its entrance',()=>{
  const scene=new T.Scene(),trim=new Batch(),roofs=new Batch();
  addButlerExterior(()=>34.61,trim,roofs,scene);
  assert.ok((trim.pos.length+roofs.pos.length)/9<1100,'roof, shell, trim and entry stay batched');
  const glow=scene.getObjectByName('Butler launch door lights');
  assert.ok(glow?.isMesh);assert.equal(glow.visible,false);
  scene.userData.setBoathouseTime('dusk');assert.equal(glow.visible,true);
  scene.userData.setBoathouseTime('night');assert.equal(glow.material.opacity,1);
  scene.userData.setBoathouseTime('day');assert.equal(glow.visible,false);
  const a=glow.geometry.attributes.position.array;
  const stations=new Set();
  for(let i=0;i<a.length;i+=3){
    const x=a[i]+418.5,z=a[i+2]-51.5;
    stations.add(Math.round((x*.1298+z*.99154-12.024)/5.514));
    assert.ok(x*.99154-z*.1298<3.65,'lights face open lake');
  }
  assert.deepEqual([...stations].sort(),[0,1,2,3]);
  const [s]=butlerRib(4,22.1),[x,,z]=butlerPoint(s,22.1,0);
  assert.ok(Math.hypot(x+393.97,z-68.62)<.05,'paired leaf centered under middle land gable');
});
