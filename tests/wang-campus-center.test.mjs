import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.min.js';
import {Batch} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {addWangCampusCenter,wangApproachHeight,wangApproachPassage} from '../dist/wang-campus-center.js';

test('Wang retains the survey topology, corrects two undercroft returns and builds separate glazed curtain walls',()=>{
  const building=geo.buildings.find(b=>b.name==='Lulu Chow Wang Campus Center');
  const scene=new THREE.Scene(),batches={trim:new Batch(),roofs:new Batch(),modernWall:new Batch()};
  const original=globalThis.document;
  try{
    globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
    assert.equal(addWangCampusCenter(scene,building,(x,z)=>sampleGrid(geo.dem,x,z),batches),true);
  }finally{
    if(original===undefined)delete globalThis.document;else globalThis.document=original;
  }
  const survey=building.roofSurvey,positions=batches.roofs.pos;
  for(let i=0;i<survey.t.length;i++){
    const vi=3*survey.t[i];
    const [x,y,z]=survey.v.slice(vi,vi+3).map(n=>n/10);
    const corrected=y===39.5&&x===-283.1&&z===-122.9?55.94:y===39.5&&x===-282.1&&z===-121.2?56.16:y;
    assert.deepEqual(positions.slice(i*3,i*3+3),[x,corrected,z]);
  }
  assert.ok(scene.getObjectByName('Wang Campus Center slate and copper cladding'));
  const glass=scene.getObjectByName('Wang Campus Center curtain walls');
  assert.equal(glass.material.transparent,true);
  assert.ok(glass.material.opacity<.60&&glass.material.opacity>.25);
  assert.equal(glass.material.depthWrite,false);
  for(const batch of Object.values(batches))assert.ok(batch.pos.every(Number.isFinite));
  assert.equal(addWangCampusCenter(scene,{name:'Davis Garage'},()=>0,batches),false);
});

test('the Wang ramp joins College Road to the east doorway and remains solid above the entry',()=>{
  const route=[[-213.55,-126.02,40.48],[-222.9,-130.40,40.83],[-231.9,-134.55,41.25],
    [-239,-138.82,41.64],[-244.55,-143,41.98],[-247.95,-145.23,42.20],[-249.74,-145.47,42.24]];
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i];
    for(let j=0;j<10;j++){
      const t=j/10,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
      assert.ok(Math.abs(wangApproachHeight(x,z)-(a[2]+t*(b[2]-a[2])))<.005);
    }
  }
  assert.equal(wangApproachHeight(-249.74,-145.47),42.24);
  assert.equal(wangApproachHeight(-243.82305,-144.07775),41.98);
  assert.equal(wangApproachPassage(-249,-145.44,42.25),true);
  assert.equal(wangApproachPassage(-249,-145.44,46),false);
  assert.equal(wangApproachPassage(-225,-131),false);
  assert.equal(wangApproachHeight(-239,-147),null);
});
