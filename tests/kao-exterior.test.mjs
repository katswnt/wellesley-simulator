import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch,contains,foot} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {createCampusHouseExteriors} from '../dist/campus-house-exteriors.js';
import {addCottageRoof,cottageWall} from '../dist/kao-center-exterior.js';
import {currentBuildingFootprint,kaoCampusOutline,kaoCottageSide,kaoLobby,kaoLocal,kaoPoint,kaoUpperEntrance,kaoVergeShrubs,kaoVergeTrees} from '../dist/kao-site.js';

const original=geo.buildings[77],survey=original.roofSurvey;
const sample=i=>survey.v.slice(3*i,3*i+3).map(x=>x/10);
const current=()=>{
  const parts=Object.fromEntries(['trim','bricks','roofs'].map(k=>[k,new Batch()]));
  assert.ok(createCampusHouseExteriors(geo,(x,z)=>sampleGrid(geo.dem,x,z),parts)(original));return parts;
};

test('the 2025 flat-roofed Kao wing replaces the entire obsolete roof up to the surviving cottage',()=>{
  const roof=new Batch();addCottageRoof(roof,survey,'#666673');
  const key=points=>points.flat().map(a=>a.toFixed(4)).join(',');
  const intact=new Set();let newTriangles=0;
  for(let i=0;i<roof.pos.length;i+=9){
    const p=roof.pos.slice(i,i+9);intact.add(key(p));
    for(let j=0;j<9;j+=3)assert.ok(kaoLocal(p[j],p[j+2])[1]>=23.999999);
  }
  let originals=0;
  for(let i=0;i<survey.t.length;i+=3){
    const p=survey.t.slice(i,i+3).map(sample);
    if(p.every(([x,,z])=>kaoCottageSide(x,z))){assert.ok(intact.has(key(p)));originals++;}
  }
  assert.ok(originals>80);
  const parts=current();
  assert.deepEqual(parts.roofs.pos.slice(0,roof.pos.length),roof.pos);
  for(let i=roof.pos.length;i<parts.roofs.pos.length;i+=9){
    const p=parts.roofs.pos.slice(i,i+9);assert.equal(p[1],p[4]);assert.equal(p[1],p[7]);
    assert.ok(p[1]>48.5&&p[1]<50);newTriangles++;
  }
  assert.ok(newTriangles>8);
  for(const batch of Object.values(parts)){assert.ok(batch.pos.length/9<6000);assert.ok(batch.pos.every(Number.isFinite));}
  const a=kaoPoint(12,10),b=kaoPoint(12,30);const kept=cottageWall([a[0],45,a[1]],[b[0],55,b[1]]);
  assert.ok(Math.abs(kaoLocal(kept[0][0],kept[0][2])[1]-24)<1e-6);assert.ok(Math.abs(kept[0][1]-52)<.00001);
});

test('both terrace approaches meet the 2025 envelope while the surveyed Simpson Cottage boundary stays put',()=>{
  const record=currentBuildingFootprint(original);assert.equal(record.name,'Kao Center / Simpson Cottage');assert.equal(record.poly,kaoCampusOutline);
  assert.equal(currentBuildingFootprint(geo.buildings[69]),geo.buildings[69]);assert.equal(original.name,'Stone Center/Simpson Infirmary');
  const uvPoint=(p)=>kaoLocal(...p).map(n=>+n.toFixed(2));
  assert.deepEqual(uvPoint(kaoLobby.door),[.68,10.35]);assert.deepEqual(uvPoint(kaoUpperEntrance.door),[5.72,19.35]);
  for(const {door,arrival} of [kaoLobby,kaoUpperEntrance]){
    for(const t of [0,.25,.5,.75,.9,.999,1.01]){
      const p=arrival.map((v,i)=>v+(door[i]-v)*t);
      assert.equal(contains(record.poly,...p),t>1,`door normal at ${t}`);
    }
  }
  assert.ok(!contains(record.poly,...kaoPoint(-4,5)));assert.ok(contains(record.poly,...kaoPoint(3,16)));
  assert.ok(!contains(original.poly,...kaoPoint(3,16))); // part of the 2025 west projection
  for(let u=5;u<32;u+=.91)for(let v=24.5;v<48;v+=.89){
    const p=kaoPoint(u,v);assert.equal(contains(record.poly,...p),contains(original.poly,...p));
  }
});

test('the photographed north wall has staggered panes and ends in the wider glazed bay',()=>{
  const {trim,bricks}=current(),scene=new T.Scene();
  const meshes=[trim.mesh(scene),bricks.mesh(scene)];
  const glazing=['#8ba6a7','#89a5a1','#8a9f9c'].map(color=>new T.Color(color).toArray());
  const pixel=(t,y)=>{
    const [x,z]=kaoPoint(34.45-t,-1.2),[a,b]=kaoPoint(34.45-t,0);
    const ray=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(a-x,0,b-z).normalize(),0,1.6);
    const hit=ray.intersectObjects(meshes)[0];
    assert.ok(hit,'continuous facade at station '+t);
    const found=new T.Color().fromBufferAttribute(hit.object.geometry.attributes.color,hit.face.a);
    return glazing.some(color=>found.toArray().every((v,i)=>Math.abs(v-color[i])<.005));
  };
  for(const t of [6,8.6,12.55,15.1,19.3,22.7,27.1,31.2,32.8])assert.ok(pixel(t,47.42),'upper glazing at '+t);
  for(const t of [2,7.3,10.5,16.2,24.55,29.5])assert.equal(pixel(t,47.42),false);
  for(const t of [7.4,11.5,16.2,20.7,22.1,29.1,31,32.5])assert.ok(pixel(t,43.72),'lower glazing at '+t);
  for(const t of [3,9,13.7,17.8,25.1,27.7])assert.equal(pixel(t,43.72),false);
});

test('Kao’s four young trees and low shrubs occupy the grass between the facade and the road',()=>{
  const drive=geo.paths.find(p=>p.kind==='service'&&p.points.some(([x,z])=>x===318.8&&z===-5.8));
  assert.ok(drive);
  assert.equal(kaoVergeTrees.length,4);
  for(const [x,z,,radius] of [...kaoVergeTrees,...kaoVergeShrubs]){
    const [u,v]=kaoLocal(x,z);
    assert.ok(u>1&&u<34&&v< -2);
    assert.ok(!contains(kaoCampusOutline,x,z));
    for(let i=1;i<drive.points.length;i++){
      const [a,b]=foot(x,z,drive.points[i-1],drive.points[i]);
      assert.ok(Math.hypot(x-a,z-b)>drive.width/2+Math.min(.5,radius),'verge crowns clear the service road');
    }
  }
});
