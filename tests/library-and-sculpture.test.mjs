import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {Batch,contains} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {addClappLibrary,addCampusSculptures,clappApproachHeight,gradeClappApproach} from '../dist/library-and-sculpture.js';
import {campusSculptures,museumMap} from '../dist/sculpture-sites.js';

const raw=(x,z)=>sampleGrid(geo.dem,x,z);
const building=geo.buildings.find(b=>b.name==='Clapp Library');
const [a,c]=building.poly.slice(9,11);
const len=Math.hypot(c[0]-a[0],c[1]-a[1]);
const ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;
const point=(u,y,v)=>new T.Vector3((a[0]+c[0])/2+u*ux-v*uz,y,(a[1]+c[1])/2+u*uz+v*ux);
function at(u,v){const p=point(u,0,v);return clappApproachHeight(raw,p.x,p.z);}
function model(){
  const scene=new T.Scene(),trim=new Batch(),roofs=new Batch();
  assert.equal(addClappLibrary(scene,building,raw,{trim,roofs}),true);
  return {scene,trim:trim.mesh(scene),roofs};
}

test('Clapp keeps the LiDAR roof and resolves columns, two bronze figures and continuous parapet masonry',()=>{
  const {trim,roofs}=model();
  assert.equal(roofs.pos.length,building.roofSurvey.t.length*3);
  assert.ok(trim.geometry.attributes.position.count/3<16000);
  const level=at(0,1.6);
  function depth(u,h){
    const ray=new T.Raycaster(point(u,h,3),new T.Vector3(uz,0,-ux));
    return 3-ray.intersectObject(trim)[0]?.distance;
  }
  for(const u of [-6.87,-5.82,-2.03,2.03,5.82,6.87])assert.ok(depth(u,level+3.5)>.70);
  for(const u of [-4.19,4.19])assert.ok(depth(u,level+2.5)>.65);
  assert.ok(depth(4.19+.50,level+.79+1.92)>.44,'Athena extends her arm');
  assert.ok(depth(-4.19+.50,level+.79+1.92)<.30,'Hestia’s arms stay close');
  assert.ok(depth(13.6,50.62)>-.04,'side bay is solid up to the cornice');
});

test('both library end wings carry concrete blades while the long side walls stay nearly flush',()=>{
  const {trim}=model();
  function depthAt(edge,fraction,y){
    const a=building.poly[edge],b=building.poly[(edge+1)%building.poly.length];
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    const origin=new T.Vector3(a[0]+fraction*dx+3*nx,y,a[1]+fraction*dz+3*nz);
    const hit=new T.Raycaster(origin,new T.Vector3(-nx,0,-nz)).intersectObject(trim)[0];
    assert.ok(hit,'drawn wall on edge '+edge);
    return 3-hit.distance;
  }
  for(const i of [0,6])assert.ok(depthAt(i,.5,45.88)>1.6,'continuous concrete blade on edge '+i);
  for(const i of [1,5,7,11])assert.ok(depthAt(i,.5,45.88)<.18,'limestone return on edge '+i);
});

test('seven entrance treads and the side ramp share collision heights with the visible construction',()=>{
  const {trim}=model(),level=at(0,1.91);
  const down=new T.Vector3(0,-1,0);
  for(let i=0;i<7;i++){
    const v=2.36+(i+.5)*.48,height=at(1.4,v);
    assert.ok(Math.abs(height-(level-(i+1)*.142))<.01);
    const intersect=new T.Raycaster(point(1.4,level+1.3,v),down).intersectObject(trim)[0];
    assert.ok(intersect&&Math.abs(intersect.point.y-height)<.02);
  }
  for(const u of [-15.8,-12,-8.1]){
    const v=1.46,intersect=new T.Raycaster(point(u,level+1,v),down).intersectObject(trim)[0];
    assert.ok(intersect&&Math.abs(intersect.point.y-at(u,v))<.021);
  }
  assert.ok(at(-15.8,1.46)<at(-12,1.46));
  assert.ok(at(-12,1.46)<at(-8.1,1.46));
  assert.ok(at(0,8)<at(0,5.49),'graded paving connects the lower tread to the path');
  assert.ok(Number.isFinite(at(0,9.5)),'the lower forecourt continues beyond the old apron');
  assert.equal(at(0,12),null);
  // Trace both legs of the 2025 front ramp, the turn and its graded forecourt.
  const stations=[[-16.65,8.76],[-16.65,6],[-16.65,3.2],[-16.65,1.48],[-15.86,1.48],[-12,1.48],[-7.5,1.48]];
  let previous=-Infinity;
  for(const [u,v] of stations){
    const height=at(u,v),hit=new T.Raycaster(point(u,level+.32,v),down).intersectObject(trim)[0];
    assert.ok(height>=previous-.003&&hit&&Math.abs(hit.point.y-height)<.025,'visible ramp and walking surface at '+[u,v]);previous=height;
  }
  assert.ok(Math.abs(at(-16.65,8.819)-at(-16.65,8.821))<.012,'forecourt meets accessible approach');
  assert.ok(Number.isFinite(at(9.18,11.64)),'north side meets the mapped front walk');
  assert.equal(at(-11.5,4.5),null,'planting stays between the ramp and stairs');
  assert.equal(clappApproachHeight(raw,22,13),null);
});

test('Clapp’s lawn clears the sightline to the lowest tread from the front lookout',()=>{
  const grid={...geo.dem,heights:Float32Array.from(geo.dem.heights)};
  const ground=(x,z)=>sampleGrid(grid,x,z);
  gradeClappApproach(grid,ground);
  const eye=point(0,0,25.14);
  eye.y=ground(eye.x,eye.z)+1.58;
  for(const u of [-5.5,0,5.5]){
    const foot=point(u,0,5.7);
    foot.y=clappApproachHeight(ground,foot.x,foot.z);
    for(let t=.03;t<.98;t+=.025){
      const ray=eye.clone().lerp(foot,t);
      assert.ok(ground(ray.x,ray.z)<ray.y,'lawn hides the lowest tread at '+[u,t]);
    }
  }
  for(const [u,v] of [[0,1.6],[-16.7,8.8],[20,16],[0,29]]){
    const p=point(u,0,v);
    assert.ok(Math.abs(ground(p.x,p.z)-raw(p.x,p.z))<.005,'keep the survey at '+[u,v]);
  }
});

test('the four west concrete blades project beyond the round-window reveals above Longfellow Fountain',()=>{
  const {trim}=model(),[n,s]=building.poly,u=(s[0]-n[0])/Math.hypot(s[0]-n[0],s[1]-n[1]),v=(s[1]-n[1])/Math.hypot(s[0]-n[0],s[1]-n[1]);
  const x=14.4,offset=3.0;
  function projection(y){
    const orig=new T.Vector3(n[0]+x*u-offset*v,y,n[1]+x*v+offset*u);
    return offset-new T.Raycaster(orig,new T.Vector3(v,0,-u)).intersectObject(trim)[0].distance;
  }
  for(const h of [39.80,42.84,45.91,48.83])assert.ok(projection(h)>1.72,'LiDAR-backed projecting blade at '+h);
  for(const h of [38.4,41.2,44.15,47.1])assert.ok(projection(h)<.35,'deep glazed reveal at '+h);
});

test('the diagram’s nine credited original studies and their camera arrivals occupy dry, open sites',()=>{
  const scene=new T.Scene();
  assert.equal(addCampusSculptures(scene,raw),campusSculptures);
  assert.equal(campusSculptures.map(r=>r.letter).join(''),'ABCDEFGHI');
  assert.equal(new Set(campusSculptures.map(r=>r.id)).size,9);
  for(const r of campusSculptures){
    assert.ok(r.artist&&r.year&&r.material&&r.location);
    assert.equal(r.source,museumMap);
    assert.match(r.representation,/schematic/i);assert.match(r.placement,/site$/i);assert.ok(r.siteSource.startsWith('https://'));
    for(const [x,z] of [[r.x,r.z],r.arrival]){
      assert.ok(!geo.buildings.some(b=>contains(b.poly,x,z)),r.name+' inside a building');
      assert.ok(!geo.water.some(w=>contains(w.poly,x,z)),r.name+' inside a pond');
    }
  }
  const garden=campusSculptures.find(r=>r.id==='wild-spot');
  assert.ok(Math.abs(garden.x-274.37)<.02&&Math.abs(garden.z+285.68)<.02);
  assert.match(garden.siteSource,/FeatureServer/);
  assert.equal(scene.children.length,1,'material studies reuse a single material batch');
  const mesh=scene.children[0],vertices=mesh.geometry.attributes.position;
  assert.ok(vertices.count/3<2500);
  for(const r of campusSculptures){
    let verticesNearSite=0;
    for(let i=0;i<vertices.count;i++){
      if(Math.hypot(vertices.getX(i)-r.x,vertices.getZ(i)-r.z)<=3.7&&vertices.getY(i)>raw(r.x,r.z)+.25)verticesNearSite++;
    }
    assert.ok(verticesNearSite>=12,r.name+' has no geometry above grade');
  }
});

// The owner found the low walls by Clapp's entrance odd: the ramp stood on bare
// grey-green slabs with no coping, a lawn slot ran between it and the façade,
// and a generated lantern stood in the lower leg. On the graded game ground the
// cheeks must reach the lawn, stop at the ramp plus its kerb, wear the stair's
// stone, and the walking heights must follow the coping that is drawn.
test('Clapp’s ramp cheeks sit on the lawn under a coping in the stair’s stone',async()=>{
  const {buildTerrain}=await import('../dist/terrain.js');
  const {lanternSites}=await import('../dist/lantern-sites.js');
  const ground=buildTerrain(new T.Scene(),geo).groundHeight;
  const trim=new Batch();
  assert.equal(addClappLibrary(new T.Scene(),building,ground,{trim,roofs:new Batch()}),true);
  const mesh=trim.mesh(new T.Scene());
  const here=(u,v)=>{const p=point(u,0,v);return {p,ground:ground(p.x,p.z),walk:clappApproachHeight(ground,p.x,p.z)};};
  const colour=hit=>{const c=mesh.geometry.attributes.color;return new T.Color(c.getX(hit.face.a),c.getY(hit.face.a),c.getZ(hit.face.a)).getHexString();};
  // Low on the lower leg the coping itself meets the lawn.
  const level=here(0,1).walk,stone=['#c6c0b3','#d3ccbd'].map(c=>new T.Color(c).getHexString());
  // Each open side: outward normal in (u,v) and the ramp edge it bounds.
  const cheeks=[[[-17.58,.2],[-17.58,8.7],[-1,0]],[[-15.86,2.6],[-15.86,8.7],[1,0]],[[-15.7,2.34],[-7.4,2.34],[0,1]]];
  for(const [[u0,v0],[u1,v1],[nu,nv]] of cheeks){
    for(let t=0;t<=1.0001;t+=.05){
      const u=u0+(u1-u0)*t,v=v0+(v1-v0)*t,top=here(u+nu*.14,v+nv*.14),lawn=here(u+nu*.6,v+nv*.6);
      const down=new T.Raycaster(point(u+nu*.14,level+2,v+nv*.14),new T.Vector3(0,-1,0)).intersectObject(mesh)[0];
      assert.ok(down&&Math.abs(down.point.y-top.walk)<.015,'coping and footing agree at '+[u,v]);
      assert.ok(top.walk<=level+.105&&top.walk-top.ground<1.2,'no taller than the landing plus a kerb at '+[u,v]);
      const outside=point(u+nu*.6,lawn.ground+.03,v+nv*.6),inward=new T.Vector3(-nu*ux+nv*uz,0,-nu*uz-nv*ux);
      const face=new T.Raycaster(outside,inward,0,.6).intersectObject(mesh)[0];
      assert.ok(face&&face.distance>.42&&face.distance<.49,'the cheek reaches the lawn at '+[u,v]);
      assert.ok(stone.includes(colour(face)),'the cheek is the landing’s limestone at '+[u,v]);
    }
  }
  for(const u of [-17,-15,-12,-9,-7.6]){
    const ledge=here(u,.35),ramp=here(u,1.5);
    assert.ok(Math.abs(ledge.walk-ramp.walk-.10)<.005,'the façade ledge is a kerb above the ramp at '+u);
    const hit=new T.Raycaster(point(u,level+2,.35),new T.Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert.ok(hit&&Math.abs(hit.point.y-ledge.walk)<.015,'no lawn slot behind the ramp at '+u);
  }
  for(const [x,z] of lanternSites)
    for(const [dx,dz] of [[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]])
      assert.equal(clappApproachHeight(ground,x+dx,z+dz),null,'a lantern stands on the Clapp approach at '+[x,z]);
});
