import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {Batch,contains,edgeDistance} from '../dist/landscape-kit.js';
import {addTowerCourt} from '../dist/tower-court.js';
import {makeTowerPassages,towerBasin,towerPassageLines,towerPlan} from '../dist/tower-court-passages.js';

import {nearestPortal,walkInRoom} from '../dist/room-directory.js';
import {crossesThreshold} from '../dist/walk-in.js';

const height=(x,z)=>sampleGrid(geo.dem,x,z);
const tower=geo.buildings.find(b=>b.name==='Tower Court / Claflin Hall / Severance Hall');
const {canPass}=makeTowerPassages(height);

test('the College Road drive and Claflin footpath pass through the surveyed footprint',()=>{
  for(const line of towerPassageLines){
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[tx,tz]=line[i],steps=Math.ceil(Math.hypot(tx-x,tz-z)/.125);
      for(let j=0;j<=steps;j++){
        const t=j/steps,px=x+(tx-x)*t,pz=z+(tz-z)*t;
        assert.ok(contains(tower.poly,px,pz)||edgeDistance(tower.poly,px,pz)<.02);
        assert.ok(canPass(px,pz,height(px,pz)));
        assert.ok(canPass(px,pz));
        assert.equal(canPass(px,pz,height(px,pz)+4.0),false);
      }
    }
  }
  assert.equal(canPass(...towerBasin),false);
  assert.equal(canPass(-299.7,77),false);
});

test('the modeled drive and foot passage admit a continuous eye-level ray in both directions',()=>{
  const previous=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  try{
    const scene=new T.Scene();
    const parts=Object.fromEntries(['bricks','stone','trim','roofs'].map(key=>[key,new Batch()]));
    addTowerCourt(scene,tower,height,parts);
    for(const batch of Object.values(parts))batch.mesh(scene);
    scene.updateMatrixWorld(true);
    const trace=(a,b,y)=>{
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      const ray=new T.Raycaster(new T.Vector3(a[0],y,a[1]),new T.Vector3(dx/len,0,dz/len),0,len);
      return ray.intersectObjects(scene.children,false).length;
    };
    const lines=[[[-274,36.82],[-265.7,36.82],1.6,5.15],[[-297.71,73.56],[-296.29,83.14],1.6,3.90]];
    for(const [a,b,eye,above]of lines){
      const y=height(...a);
      assert.equal(trace(a,b,y+eye),0);
      assert.equal(trace(b,a,y+eye),0);
      assert.ok(trace(a,b,y+above)>0);
    }
  }finally{globalThis.document=previous;}
});


test('the rear door opens the Great Hall only after the visitor steps out of the vehicle lane',()=>{
  const here=(u,v)=>{const [x,z]=towerPlan(u,v);return {x,z,move:'ground'};};
  const door=nearestPortal(...towerPlan(0,-1.27));
  assert.equal(door.building.id,'tower-court');
  assert.equal(walkInRoom(door.building.id),'tower-court-great-hall');
  // Even diagonal movement in the whole paved lane cannot cross the threshold.
  for(let u=-2.65;u<2.65;u+=.13)for(let z=-6.42;z<=-1.74;z+=.12){
    assert.equal(crossesThreshold(door,here(u-.14,z-.15),here(u,z)),false);
    assert.equal(crossesThreshold(door,here(u+.17,z-.15),here(u,z)),false);
  }
  assert.equal(crossesThreshold(door,here(0,-1.74),here(0,-1.56)),true);
  assert.equal(crossesThreshold(door,here(0,-1.56),here(0,-1.74)),false);
  assert.equal(canPass(...towerPlan(0,-1.46)),true);
  assert.equal(canPass(...towerPlan(0,-1.24)),false);
});

test('Tower Court’s short links meet the lower eaves even where scan triangles reach the taller wings',()=>{
  const previous=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  try{
    for(const roofSurvey of [tower.roofSurvey,null]){
      const scene=new T.Scene(),parts=Object.fromEntries(['bricks','stone','trim','roofs'].map(k=>[k,new Batch()]));
      addTowerCourt(scene,{...tower,roofSurvey},height,parts);
      const roof=parts.roofs.mesh(scene),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
      const top=(u,v)=>{
        const [x,z]=towerPlan(u,v);
        ray.set(new T.Vector3(x,90,z),down);
        return ray.intersectObject(roof)[0]?.point.y;
      };
      // Samples clear the dormers on both sides of the tower and each tall wing.
      for(const [u,v] of [[-5.6,14.9],[18.1,15.5],[22.9,15.5]]){
        const eave=top(u,v),slope=top(u,v-2);
        assert.ok(eave>57.3&&eave<58,'slate joins the link wall');
        assert.ok(slope-eave>1.45&&slope-eave<1.6,'the link rises smoothly away from the court');
      }
      for(const [u,v,d] of [[23.98,22,2],[-6.56,27,-2]]){
        const eave=top(u,v);
        assert.ok(eave>59.95&&eave<60.5&&top(u+d,v)>eave+1.65,'slate joins the four-storey wing');
      }
    }
  }finally{globalThis.document=previous;}
});

test('the courtyard crown has open lights and stepped piers above a deeper screen',()=>{
  const previous=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  try{
    const scene=new T.Scene(),parts=Object.fromEntries(['bricks','stone','trim','roofs'].map(k=>[k,new Batch()]));
    addTowerCourt(scene,tower,height,parts);
    const trim=parts.trim.mesh(scene);scene.updateMatrixWorld(true);
    const at=(u,y,v)=>{const [x,z]=towerPlan(u,v);return new T.Vector3(x,y,z);};
    const ray=new T.Raycaster();
    function through(u,y){
      const a=at(u,y,18.1),b=at(u,y,17.48),delta=b.clone().sub(a);
      ray.set(a,delta.clone().normalize());ray.far=delta.length();
      return ray.intersectObject(trim).length;
    }
    for(const u of [2.77,7.10,11.79])assert.equal(through(u,71.0),0,'rectangular light remains open');
    for(const u of [1.94,6.44,10.96,15.46])assert.ok(through(u,71.0)>0,'screen pier is solid');
    function top(u,v){
      ray.set(at(u,85,v),new T.Vector3(0,-1,0));ray.far=25;
      return ray.intersectObject(trim)[0]?.point.y;
    }
    let screen=0;for(let y=72.0;y<72.7;y+=.01)if(through(6.44,y))screen=y;
    const pier=top(1.2,17.52);
    assert.ok(screen>72.4&&screen<72.6);
    assert.ok(pier>73.3&&pier<73.8);
    // Measure each actual inner pier face at the screen's depth, then probe
    // across that face for all three horizontal bands. A gap in either x or z
    // would miss one of these short rays.
    for(const [outside,inside,expected] of [[2.5,1.5,1.965],[14.9,15.9,15.435]]){
      const a=at(outside,71.68,17.52),b=at(inside,71.68,17.52),delta=b.clone().sub(a);
      ray.set(a,delta.clone().normalize());ray.far=delta.length();
      const hits=ray.intersectObject(trim);assert.ok(hits.length,'actual pier face at screen depth');
      const face=outside+(inside-outside)*hits[0].distance/delta.length();
      assert.ok(Math.abs(face-expected)<.02,'measured inner face');
      for(const u of [face-.015,face+.015])for(const y of [70.05,71.68,72.30]){
        const start=at(u,y,17.70),end=at(u,y,17.49),across=end.clone().sub(start);
        ray.set(start,across.clone().normalize());ray.far=across.length();
        assert.ok(ray.intersectObject(trim).length,`band meets pier at ${u}, ${y}`);
      }
    }
    const ratio=(pier-screen)/(screen-69.97);
    assert.ok(ratio>.4&&ratio<.6,'end cap rise is about half the screen depth');
  }finally{globalThis.document=previous;}
});
