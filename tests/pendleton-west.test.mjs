import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch,contains} from '../dist/landscape-kit.js';
import {createParkour} from '../dist/parkour.js';
import {sampleGrid} from '../dist/swimming.js';
import {pendletonBlocks,pendletonBeds,pendletonHeight,pendletonFacadeClearance,pendletonGuard,pendletonBridgePassage} from '../dist/pendleton-site.js';
import {addPendletonWest} from '../dist/pendleton-west.js';
import {exteriorLookouts} from '../dist/exterior-lookouts.js';
import {entrancePortals} from '../dist/room-directory.js';

const raw=(x,z)=>sampleGrid(geo.dem,x,z);
const height=(x,z)=>pendletonHeight(x,z,raw)??raw(x,z);

test('measured roof tiers and three courses of see-through glazing stand outside the 1934 hall',()=>{
  const scene=new T.Scene(),trim=new Batch(),roofs=new Batch(),bricks=new Batch();
  addPendletonWest(scene,raw,{trim,roofs,bricks});
  const pane=scene.getObjectByName('Pendleton West east curtain wall'),cast=scene.getObjectByName('Pendleton West cast concrete');
  const roof=roofs.mesh(scene);
  assert.ok(cast&&pane.material.transparent&&!pane.material.depthWrite);
  for(const [x,z,altitude] of [[-85,-95,60.39],[-76,-95,56.65],[-78,-82.6,52.92]]){
    assert.equal(contains(geo.buildings[48].poly,x,z),false);
    const ray=new T.Raycaster(new T.Vector3(x,80,z),new T.Vector3(0,-1,0));
    assert.ok(Math.abs(ray.intersectObject(roof)[0].point.y-altitude)<.01);
  }
  for(const y of [46.72,50.76,54.82])for(const z of [-100.08,-97.37,-95.93]){
    const ray=new T.Raycaster(new T.Vector3(-70,y,z),new T.Vector3(-1,0,0));
    assert.ok(Math.abs(ray.intersectObject(pane)[0].point.x+73.10)<.02);
  }
  assert.ok((trim.pos.length+roofs.pos.length+bricks.pos.length)/9<3500);
});

test('the gallery station and registered rehearsal entrance share a clear paved aisle',()=>{
  const [x,z,tx]=exteriorLookouts['pendleton-west'];
  assert.ok(tx<x&&height(x,z)===44.47);
  const portal=entrancePortals.find(p=>p.building.id==='pendleton-west'&&Math.abs(p.door[0]+72.95)<.02);
  assert.ok(portal);const [ax,az]=portal.arrival;
  for(let i=0;i<=40;i++){
    const t=i/40,xx=(1-t)*x+t*ax,zz=(1-t)*z+t*az;
    assert.equal(height(xx,zz),44.47);
    assert.equal(pendletonGuard(xx,zz)||pendletonFacadeClearance(xx,zz),false);
    assert.ok(!pendletonBeds.some(([l,n,r,s])=>xx>l-.3&&xx<r+.3&&zz>n-.3&&zz<s+.3));
  }
  assert.equal(pendletonFacadeClearance(-72.70,az),false);
  assert.equal(pendletonFacadeClearance(-72.76,az),true);
  assert.ok(pendletonGuard(-68,-103.74));
  assert.equal(pendletonGuard(-54.78,-103.74),false);
  let last=height(-54.75,-102.35);
  for(let xx=-54.85;xx>=-67;xx-=.10){
    const current=height(xx,-102.35);assert.ok(Math.abs(current-last)<.17);last=current;
  }
  assert.equal(last,44.47);
});

test('the solid rehearsal hall, roof and Jewett bridge leave the Arts Passage walkable',()=>{
  const p=createParkour({geo:{bounds:geo.bounds,buildings:pendletonBlocks},scene:new T.Scene(),canWalk:()=>true,
    groundHeight:height,passageAt:pendletonBridgePassage});
  assert.equal(p.canOccupy(-85,-95,44),false);
  assert.equal(p.canOccupy(-76,-94,44),false);
  assert.equal(p.support(-85,-95,64),60.39);
  assert.equal(p.support(-76,-95,60),56.65);
  const walk=geo.paths[258].points;
  let belowLink=false;
  for(let i=1;i<walk.length;i++){
    const [a,b]=walk.slice(i-1,i+1);
    for(let j=0;j<=20;j++){
      const t=j/20,x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]);
      assert.ok(p.canOccupy(x,z,height(x,z)),'continuous public Arts Passage');
      if(contains(pendletonBlocks[3].poly,x,z)){
        belowLink=true;assert.ok(height(x,z)+1.65<pendletonBlocks[3].soffit);
      }
    }
  }
  assert.ok(belowLink);
});
