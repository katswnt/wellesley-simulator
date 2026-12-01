import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import { geo } from '../dist/map-data.js';
import { contains } from '../dist/landscape-kit.js';
import { buildScienceHill } from '../dist/science-exteriors.js';

const main=geo.buildings.find(b=>b.structureId==='216324_893677');
const pavilion=geo.buildings.find(b=>b.structureId==='global-flora-camellia-pavilion');
const visitor=geo.buildings.find(b=>b.structureId==='global-flora-visitor-center');
const paint=new Proxy({},{get:()=>()=>paint});

test('the curved house, Durant pavilion and visitor building draw once across three collidable footprints',()=>{
  const document=globalThis.document,scene=new T.Scene();
  try{
    globalThis.document={createElement:()=>({getContext:()=>paint})};
    const buildings=[visitor,main,pavilion];
    assert.deepEqual(buildScienceHill(scene,{buildings},()=>44.3),new Set(buildings));
    assert.equal(scene.children.length,4);
    assert.ok(contains(pavilion.poly,291.9,-40.75));
    assert.ok(contains(visitor.poly,312.8,-54.5));
    assert.ok(!buildings.some(b=>contains(b.poly,312.86,-60.51)));
    assert.ok(!buildings.some(b=>contains(b.poly,294,-55)));
    assert.equal(buildScienceHill(new T.Scene(),{buildings:[visitor,pavilion]},()=>44.3).size,0);
    scene.updateMatrixWorld(true);
    const skin=scene.children.find(m=>m.userData.walkableRoof);
    const roofAt=(x,z)=>new T.Raycaster(new T.Vector3(x,80,z),new T.Vector3(0,-1,0)).intersectObject(skin)[0]?.point.y;
    const visitorRoof=roofAt(313,-49),linkRoof=roofAt(298,-36.4),openLeaf=roofAt(292.4,-40.75);
    assert.ok(visitorRoof>47.3&&visitorRoof<49.3,'pitched dark Visitor Center roof');
    assert.ok(Math.abs(linkRoof-47.60)<.07,'flat cedar link');
    assert.ok(openLeaf>50.35&&openLeaf<51.58,'an open leaf above the glazed rotunda');
    // The courtyard view sees two folded leaves over an inclined, continuous
    // rim. An offset ray passes through the open cutout and misses both leaves.
    const rimFront=roofAt(291.9,-42.70),rimBack=roofAt(291.9,-38.80);
    assert.ok(rimFront>49.4&&rimFront<49.7&&rimBack>50.8&&rimBack-rimFront>1.3);
    assert.equal(roofAt(290.87,-41.87),undefined,'open aperture at the northwest side of the leaves');
    const pane=scene.children.find(m=>m.name.includes('vertical glazing'));
    const frame=scene.children.find(m=>m.name.includes('cedar envelopes'));
    const fromCourt=y=>new T.Raycaster(new T.Vector3(292.42,y,-47),new T.Vector3(0,0,1),0,5);
    assert.ok(fromCourt(45.29).intersectObject(frame).length,'opaque raised plinth faces the courtyard');
    assert.equal(fromCourt(45.29).intersectObject(pane).length,0);
    assert.ok(fromCourt(46.40).intersectObject(pane).length,'glazing starts above the louvred sill');
    assert.equal(fromCourt(46.40).intersectObject(frame).length,0,'a pane gives a clear view into the pavilion');
    assert.equal(roofAt(294,-55),undefined,'open gravel courtyard');
    const gate=(u,v)=>[309.85+.9716*u+.2366*v,-57.75+.2366*u-.9716*v];
    const crown=roofAt(...gate(2,2.62)),edge=roofAt(...gate(.45,2.62));
    assert.ok(crown>47.48&&crown<47.59&&crown-edge>.27,'continuous boarded canopy arches across the entrance');
    assert.equal(roofAt(...gate(2,3.84)),undefined,'roof ends at the front piers below the College entry marker');
    const leaves=scene.children.find(m=>m.name.includes('tropical canopy')).geometry.attributes.position;
    const coveredHeights=new Set();let elbow=0,right=0;
    for(let i=0;i<leaves.count;i++){
      const dx=leaves.getX(i)-309.85,dz=leaves.getZ(i)+57.75,h=leaves.getY(i);
      const u=.9716*dx+.2366*dz,v=.2366*dx-.9716*dz;
      if(v<.11||v>3.92||h<44.5||h>47.65)continue;
      if(u>3.1&&u<4.78)coveredHeights.add(Math.floor(h-44.4));
      else if(u>1.75&&u<3.1&&h>46.9)elbow++;
      else if(u>.1&&u<.92)right++;
    }
    assert.ok([0,1,2].every(h=>coveredHeights.has(h))&&elbow>4,'foliage spans the east return and reaches its timber beam');
    assert.equal(right,0,'visitor-right brick piers stay visible');
    for(let v=.20;v<=3.9;v+=.15){
      assert.ok(!buildings.some(b=>contains(b.poly,...gate(2,v))),'the approach stays clear to the portal threshold');
    }
  }finally{globalThis.document=document;}
});
