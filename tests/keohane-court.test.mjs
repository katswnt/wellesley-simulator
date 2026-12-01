import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch,contains} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {addSurveyWalls,addSurveyRoof} from '../dist/survey-roof.js';
import {beginKeohaneCourt} from '../dist/keohane-court.js';
import {keohaneBridges,keohanePoint,keohanePassage,keohaneStair,keohaneStairHeight,keohaneTreadHeight} from '../dist/keohane-walk.js';

const building=geo.buildings.find(b=>b.name==='Keohane Sports Center');
const ground=(x,z)=>sampleGrid(geo.dem,x,z);
const point=(s,h=0,v=0)=>new THREE.Vector3(...keohanePoint(s,h,v));

test('Keohane’s two distinct overhead links remain open only to a grounded person along the exterior court',()=>{
  const west=geo.paths.find(p=>p.points[0][0]===-477.2&&p.points.at(-1)[0]===-440.2);
  assert.equal(west.kind,'footway');
  let runs=0,active=false;
  for(let s=-1;s<43;s+=.12){
    const {x,z}=point(s),concrete=contains(building.poly,x,z)&&!building.holes.some(r=>contains(r,x,z));
    if(concrete){assert.ok(keohanePassage(x,z,ground(x,z)),String(s));if(!active)runs++;}
    active=concrete;
  }
  assert.equal(runs,2);
  for(const bridge of keohaneBridges){
    const s=(bridge.outer+bridge.inner)/2,{x,z}=point(s);
    assert.ok(!keohanePassage(x,z,bridge.ceiling-.2));
    const side=point(s,0,2.5);assert.ok(!keohanePassage(side.x,side.z,ground(side.x,side.z)));
  }
  const court=point(20);assert.ok(!keohanePassage(court.x,court.z));
});

test('Keohane’s measured walls have true line-of-sight openings, roof overhead and intact jambs',()=>{
  const scene=new THREE.Scene(),surfaces=Object.fromEntries(['modernWall','trim','plainWindows','doors'].map(k=>[k,new Batch()]));
  const finish=beginKeohaneCourt(building,ground,surfaces),roofs=new Batch();
  const prefix=[-5,0,0,0,-5,0,0,0,-5];surfaces.doors.pos.push(...prefix);
  surfaces.doors.col.push(...Array(9).fill(1));surfaces.doors.uv.push(...Array(6).fill(0));
  addSurveyWalls(surfaces.modernWall,surfaces.trim,building.roofSurvey,42,'#826956','#bbb6ac');
  addSurveyRoof(roofs,building.roofSurvey,'#888888');
  finish();const meshes=[...Object.values(surfaces),roofs].map(b=>{
    assert.equal(b.uv.length,b.pos.length*2/3);assert.equal(b.col.length,b.pos.length);
    return b.mesh(scene);
  }).filter(Boolean);
  assert.deepEqual(surfaces.doors.pos.slice(0,9),prefix);
  function through(a,b){
    const d=b.clone().sub(a),len=d.length();
    return new THREE.Raycaster(a,d.normalize(),0,len).intersectObjects(meshes);
  }
  for(const bridge of keohaneBridges){
    const lo=Math.min(bridge.outer,bridge.inner)-.7,hi=Math.max(bridge.outer,bridge.inner)+.7;
    const y=bridge.ceiling-1.22;
    assert.deepEqual(through(point(lo,y),point(hi,y)),[]);
    assert.deepEqual(through(point(hi,y,.6),point(lo,y,.6)),[]);
    assert.ok(through(point(lo,y,2.2),point(hi,y,2.2)).length);
    assert.ok(through(point(lo,bridge.ceiling+.8),point(hi,bridge.ceiling+.8)).length);
    const up=through(point((lo+hi)/2,y),point((lo+hi)/2,69));
    assert.ok(Math.abs(up[0].point.y-bridge.ceiling)<.02);
    assert.ok(up.at(-1).point.y>bridge.ceiling+1.7);
  }
  const {start,end,count}=keohaneStair,depth=(end-start)/count;
  for(let i=0;i<count;i++){
    const s=start+(i+.5)*depth,{x,z}=point(s),height=keohaneTreadHeight(ground,i,0);
    assert.ok(Math.abs(keohaneStairHeight(ground,x,z)-height)<1e-7);
    const tread=through(point(s,height+.2),point(s,height-.02));
    assert.ok(Math.abs(tread[0].point.y-height)<.005,JSON.stringify([i,height,tread.map(v=>v.point.y)]));
  }
});
