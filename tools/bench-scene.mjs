// Node-only scene construction and submission benchmark; run node tools/bench-scene.mjs.
// Calculates the triangles in the camera frustum from actual render meshes.
// GPU time, shaders, avatar animation and framebuffer costs require a live WebGL device.
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import * as T from '../dist/vendor/three.module.min.js';
import { geo } from '../dist/map-data.js';
import { buildTerrain } from '../dist/terrain.js';
import { buildCampus } from '../dist/campus-buildings.js';
import { makeGrounds } from '../dist/campus-grounds.js';
import {createCampusBatchCulling} from '../dist/campus-batch-culling.js';
import { Grid, contains, edgeDistance, extent } from '../dist/landscape-kit.js';
import {addWildlife} from '../dist/wildlife.js';
import {addCommuterTrain} from '../dist/commuter-train.js';
import {addLakeRowing} from '../dist/lake-rowing.js';

// Texture paint commands leave mesh topology unchanged.
const paint = new Proxy({}, {get: () => () => paint});
globalThis.document = {createElement: () => ({getContext: () => paint})};
const scene = new T.Scene();
const started = performance.now();
const terrain = buildTerrain(scene, geo);
const landed = performance.now();
buildCampus(scene, geo, terrain.groundHeight);
const built = performance.now();
const grid = new Grid(36);
for (const building of geo.buildings) {
  const [w,n,e,s] = extent(building.poly);
  grid.add(building, [w-5,n-5,e+5,s+5]);
}
function solid(x,z,margin = .35) {
  return grid.at(x,z).some(b => (contains(b.poly,x,z) || edgeDistance(b.poly,x,z)<margin) &&
    !(b.holes||[]).some(p => contains(p,x,z)));
}
const grounds = makeGrounds(scene,geo,terrain.groundHeight,solid,terrain.waterAt);
const cullBatches=createCampusBatchCulling(scene);
// Wildlife on a summer afternoon, when the most kinds are out, at the highest graphics level.
const before=new Set(scene.children);
const wildlife=addWildlife(scene,{geo,ground:terrain.groundHeight,water:terrain.waterSample,blocked:solid,paths:grounds.paths,season:'summer',reducedMotion:true});
wildlife.setTime('day');
const wild=new Set(scene.children.filter(o=>!before.has(o)));
// The railway at the most it ever draws: a weekday morning when two trains meet at the station.
const wildDone=performance.now(),beforeRailway=new Set(scene.children);
const railway=addCommuterTrain(scene,{ground:terrain.groundHeight,deck:terrain.bridgeHeight,bounds:geo.bounds,clock:()=>Date.parse('2026-12-09T06:50:40-05:00'),reducedMotion:false});
railway.update(0,0);
const rail=new Set(scene.children.filter(o=>!beforeRailway.has(o)));
// The rowing on Lake Waban at the most it ever draws: the eight and both fours, crews aboard, out on a fall afternoon.
const beforeRowing=new Set(scene.children);
const rowing=addLakeRowing(scene,{surface:terrain.waterHeights.get(geo.water.find(b=>b.name==='Lake Waban')),clock:()=>Date.parse('2026-10-14T15:45:00-04:00'),reducedMotion:false});
rowing.setTime('day',{hour:15.75,yearProgress:286/365});rowing.update();
const rowed=new Set(scene.children.filter(o=>!beforeRowing.has(o)));
const finished = performance.now();
console.log('Construction (CPU, ms)', {
  terrain: Math.round(landed-started), buildings: Math.round(built-landed),
  plantingAndPaths: Math.round(wildDone-built), railway: Math.round(finished-wildDone), total: Math.round(finished-started)
});
let meshes=0;
scene.traverse(o=>{
  if (!o.isMesh) return;
  meshes++;
  assert.ok(!o.geometry.attributes.position.array.some(v=>!Number.isFinite(v)),'invalid vertex');
});
for (const {arrival} of geo.landmarks) {
  assert.ok(!solid(...arrival) && !terrain.waterAt(...arrival), 'landmark arrival obstruction');
}
console.log('Constructed', {meshes, trees:grounds.treeCount, buildings:geo.buildings.length});
scene.updateMatrixWorld(true);
const mobile=process.argv.includes('--mobile');
const camera = new T.PerspectiveCamera(60,mobile?390/690:16/9,.18,3200);
const frustum = new T.Frustum();
const stats = [];
for (const l of geo.landmarks.filter(p=>['galen-stone-tower','lake-waban','davis-museum','science-center','tower-court'].includes(p.id))) {
  const [x,z] = l.arrival;
  grounds.updateTrees(x,z);
  camera.position.set(x,terrain.groundHeight(x,z)+2.3,z);
  camera.lookAt(l.x,camera.position.y+(l.id==='galen-stone-tower'?14:1.5),l.z);
  // The ground is drawn in tiles whose detail follows the camera.
  terrain.update(0,camera);scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);cullBatches(camera);
  frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  wildlife.update(0,0,camera,{x,z},'high');
  let calls=0,triangles=0,wildCalls=0,wildTriangles=0,railCalls=0,railTriangles=0,rowCalls=0,rowTriangles=0;
  scene.traverseVisible(mesh=>{
    if (!mesh.isMesh || (mesh.frustumCulled && !frustum.intersectsObject(mesh))) return;
    calls++;
    const count=mesh.geometry.index?.count??mesh.geometry.attributes.position.count;
    const drawn=Math.min(count,mesh.geometry.drawRange.count)/3*(mesh.count??1);
    triangles+=drawn;
    if(wild.has(mesh)){wildCalls++;wildTriangles+=drawn;}
    if(rail.has(mesh)){railCalls++;railTriangles+=drawn;}
    if(rowed.has(mesh)){rowCalls++;rowTriangles+=drawn;}
  });
  stats.push({view:l.id,calls,triangles,wildlifeCalls:wildCalls,wildlifeTriangles:wildTriangles,railwayCalls:railCalls,railwayTriangles:railTriangles,rowingCalls:rowCalls,rowingTriangles:rowTriangles});
}
console.table(stats);
if(process.argv.includes('--route')){
  const [startX,startZ]=geo.landmarks.find(p=>p.id==='galen-stone-tower').arrival;
  const samples=[];
  function path(frame){
    const angle=frame*Math.PI/90,x=startX+12*Math.sin(angle),z=startZ+8*Math.cos(angle);
    camera.position.set(x,terrain.groundHeight(x,z)+2.3,z);
    camera.rotation.set(.03,angle,0);
    const start=performance.now();
    grounds.updateTrees(x,z);cullBatches(camera);
    return performance.now()-start;
  }
  for(let i=0;i<180;i++)path(i);
  for(let i=0;i<180;i++)samples.push(path(i));
  samples.sort((a,b)=>a-b);
  const indices=new Set();
  scene.traverse(mesh=>{const g=mesh.geometry;if(g?.userData.campusBatch&&g.index)indices.add(g.index);});
  const bytes=[...indices].reduce((sum,i)=>sum+i.array.byteLength,0);
  console.log('Camera circling Galen (180 frames)',{cpuCullMedianMs:+samples[90].toFixed(3),cpuCullP95Ms:+samples[171].toFixed(3),staticIndexKiB:Math.round(bytes/1024)});
}
