import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {addWestonTerrace} from '../dist/weston-terrace.js';

test('Weston Terrace preserves both surveyed roofs and the separate six- and four-bay garden edges',()=>{
  for(const [index,count,end] of [[238,6,3],[292,4,1]]){
    const b=geo.buildings[index],trim=new Batch(),roofs=new Batch();
    assert.ok(addWestonTerrace(b,geo.buildings,()=>50,{trim,roofs}));
    assert.equal(roofs.pos.length/3,b.roofSurvey.t.length);
    assert.ok(trim.pos.every(Number.isFinite));
    const [x,z]=b.poly[0],[ex,ez]=b.poly[end],len=Math.hypot(ex-x,ez-z),dx=(ex-x)/len,dz=(ez-z)/len,stations=new Set();
    for(let k=0;k<trim.pos.length;k+=3){
      const u=trim.pos[k]-x,v=trim.pos[k+2]-z;
      if(-u*dz+v*dx>3.1)stations.add(Math.round((u*dx+v*dz)*100));
    }
    assert.equal(stations.size,count*4,'four separate cap edges per courtyard bay');
  }
  assert.equal(addWestonTerrace(geo.buildings[35],geo.buildings,()=>50,{}),false);
});
