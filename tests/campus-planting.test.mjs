import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {makeGrounds,plantingDoorways} from '../dist/campus-grounds.js';
import {campusCollision} from '../dist/world.js';
import {onSportGround} from '../dist/sport-ground-site.js';
import {roomBuildings} from '../dist/room-buildings.js';
import {exteriorViews} from '../dist/exterior-views.js';
import {modeledEntrances} from '../dist/modeled-entrances.js';
import {middleEntrance,upperEntrance} from '../dist/pendleton-front-site.js';
import {pendletonQuadDoor} from '../dist/pendleton-site.js';
import {contains,foot} from '../dist/landscape-kit.js';
import {bedSeason,bedKinds,dayOf} from '../dist/season.js';
import {bedSources,entranceStyles,ivyWalls,placeBeds,woodlandBeds} from '../dist/campus-beds.js';
import {doorClearance,plantSlope,tileKind,walkClearance} from '../dist/campus-planting.js';
import {drawPlantAtlas,plantTiles} from '../dist/campus-planting-atlas.js';
import {academicExteriorReview} from '../tools/academic-exterior-review.mjs';
import {campusExteriorReviewA} from '../tools/campus-exterior-review-a.mjs';
import * as reviewB from '../tools/campus-exterior-review-b.mjs';
import {residenceExteriorReview} from '../tools/residence-exterior-review.mjs';
import {facultyExteriorReview} from '../tools/faculty-exterior-review.mjs';

// The campus as the game builds it: the walking heights, the solid walls and the paved floors.
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};
const terrain=buildTerrain(new T.Scene(),geo),land=terrain.groundHeight;
const {hAt,rooted,paving}=campusCollision(land);
const planted=(x,z,margin)=>rooted(x,z,margin)||onSportGround(x,z);
const scene=new T.Scene();
const grounds=makeGrounds(scene,geo,hAt,planted,terrain.waterAt,terrain.bridgeHeight,paving,land);
const beds=grounds.campusBeds;
const at=progress=>(progress-.5)/365;

test('the campus beds follow the year',()=>{
  const april=bedSeason(at(dayOf(4,20))),july=bedSeason(at(dayOf(7,15))),october=bedSeason(at(dayOf(10,10))),january=bedSeason(at(dayOf(1,20)));
  assert.equal(april.bulbs.grow,1);assert.ok(april.bulbs.bloom>.9,'daffodils and tulips flower in April');
  assert.equal(july.bulbs.grow,0,'bulb leaves have died back by July');
  assert.equal(april.annuals.grow,0);assert.equal(july.annuals.bloom,1,'summer annuals in flower in July');
  assert.equal(january.annuals.grow,0);assert.equal(july.mums.grow,0);assert.equal(october.mums.bloom,1,'chrysanthemums in October');
  assert.ok(july.perennials.bloom>.9&&january.perennials.straw===1&&january.perennials.grow<.5,'perennials flower in summer, stand cut and dry in winter');
  assert.ok(october.ivy.turn>.6&&july.ivy.turn===0,'Boston ivy turns in October');
  assert.equal(january.ivy.bare,1);assert.equal(july.ivy.bare,0);
  for(const day of [april,july,october,january]){
    assert.deepEqual(day.evergreen,{grow:1,bloom:1,straw:0,bare:0,turn:0},'boxwood and groundcover keep their look');
    assert.equal(day.azalea.bare,0,'rhododendron is evergreen');
  }
  assert.ok(bedSeason(at(dayOf(5,22))).azalea.bloom===1&&january.azalea.bloom===0,'rhododendron flowers in late May');
  assert.deepEqual(Object.keys(april),bedKinds);
  assert.equal(tileKind.length,16);
});

test('every planted spot has a recorded source',()=>{
  const reviews=[academicExteriorReview,campusExteriorReviewA,residenceExteriorReview,facultyExteriorReview,...Object.values(reviewB).filter(Array.isArray)].flat();
  for(const id of Object.keys(entranceStyles)){
    const review=reviews.find(r=>r.id===id);
    assert.ok(review,`${id} has an exterior review`);
    assert.match(review.flora,/shrub|planting|plantings|hedg|bed|groundcover|flower/i,`${id}: its photograph shows planting at the front`);
    assert.ok(roomBuildings.some(b=>b.id===id),`${id} has a door`);
  }
  for(const bed of placeBeds)assert.ok(bedSources[bed.source],bed.place);
  const woods=woodlandBeds(geo.trees,geo.paths,geo.buildings);
  assert.ok(woods.length>30,`${woods.length} woodland beds`);
  for(const bed of woods)assert.ok(bedSources[bed.source]&&bed.mix==='woodland',bed.place);
  for(const wall of ivyWalls)assert.ok(bedSources[wall.source],wall.place);
});

test('planting reaches the doors, courtyards, quads, and a wall, in few draw calls',()=>{
  const places=new Set(beds.plants.map(p=>p.place));
  assert.deepEqual(Object.keys(entranceStyles).filter(id=>!places.has(id)),[],'every listed door has planting');
  for(const place of ['Academic Quad','Tower Court courtyard','Harris Courtyard','Woodland edge'])assert.ok(places.has(place),place);
  assert.ok(beds.ivy.length>80,'ivy covers the Founders base');
  assert.ok(beds.plants.length>1800);
  // One mesh, one draw call, for each 160 m square that has planting, culled with distance.
  // The shade planting along wooded walks (11 December 2026) took the squares from 23 to 42.
  assert.ok(beds.meshes.length<=44,`${beds.meshes.length} meshes`);
  const triangles=beds.meshes.reduce((sum,m)=>sum+m.geometry.attributes.position.count/3,0);
  assert.ok(triangles<17000,`${triangles} triangles`);
  for(const mesh of beds.meshes)assert.equal(mesh.material,beds.meshes[0].material,'one material for every bed');
  beds(52,10,130);
  assert.ok(beds.meshes.filter(m=>m.visible).length<=4,'only nearby squares are drawn');
  beds(-900,-900,130);
  assert.equal(beds.meshes.filter(m=>m.visible).length,0);
  for(const mesh of beds.meshes)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
});

test('every plant stands on the ground and clear of walls, water, walks, paving, steps and doorways',()=>{
  const doors=plantingDoorways;
  // The walks as the game draws them, some narrower than mapped.
  const walkEdge=(x,z)=>Math.min(...grounds.paths.map(s=>{const q=foot(x,z,s.a,s.b);return Math.hypot(x-q[0],z-q[1])-s.width/2;}));
  const problems=[];
  for(const p of beds.plants){
    const {x,z,y,r}=p,where=`${p.place} plant at ${x.toFixed(2)}, ${z.toFixed(2)}`;
    // Ground under the middle and round the edge of its spread, at the survey's own heights.
    const under=[[0,0],...Array.from({length:8},(_,k)=>[Math.cos(k*Math.PI/4)*r,Math.sin(k*Math.PI/4)*r])].map(([dx,dz])=>land(x+dx,z+dz));
    if(y>Math.min(...under)+.005)problems.push(`${where} floats ${(y-Math.min(...under)).toFixed(2)} m`);
    if(y<Math.max(...under)-plantSlope-.05)problems.push(`${where} is sunk ${(Math.max(...under)-y).toFixed(2)} m`);
    if(Math.abs(hAt(x,z)-land(x,z))>.04)problems.push(`${where} is on a step or landing`);
    if(geo.buildings.some(b=>contains(b.poly,x,z)&&!(b.holes||[]).some(h=>contains(h,x,z))))problems.push(`${where} is inside a building`);
    if(terrain.waterAt(x,z))problems.push(`${where} is in water`);
    if(paving(x,z)||grounds.surface.groundAt(x,z)!==null)problems.push(`${where} is on paving`);
    if(walkEdge(x,z)<r+walkClearance-.01)problems.push(`${where} is ${walkEdge(x,z).toFixed(2)} m from a walk`);
    for(const [door,arrival] of doors){
      if(Math.abs(x-door[0])>8||Math.abs(z-door[1])>8)continue;
      const dx=arrival[0]-door[0],dz=arrival[1]-door[1],l=Math.hypot(dx,dz)||1;
      const q=foot(x,z,door,[door[0]+dx/l*doorClearance.depth,door[1]+dz/l*doorClearance.depth]);
      if(Math.hypot(x-q[0],z-q[1])<doorClearance.half)problems.push(`${where} is in a doorway`);
    }
  }
  // Each column of ivy starts at the foot of the wall: its lowest leaves neither float nor sink.
  const firstRow=beds.ivy.filter(leaf=>leaf.lift===0);
  for(const leaf of firstRow)if(Math.abs(leaf.bottom-leaf.ground)>.12)problems.push(`${leaf.place} ivy starts ${(leaf.bottom-leaf.ground).toFixed(2)} m from the ground`);
  assert.ok(firstRow.length>10,'the ivy rises from the ground');
  assert.deepEqual(problems.slice(0,40),[],`${problems.length} problems`);
});

test('the season reaches the shader and the atlas draws every tile',()=>{
  beds.setSeason(at(dayOf(4,20)));
  const bulbs=bedKinds.indexOf('bulbs'),ivy=bedKinds.indexOf('ivy');
  assert.equal(beds.season.grow.value[bulbs],1);
  beds.setSeason(at(dayOf(10,12)));
  assert.equal(beds.season.grow.value[bulbs],0);assert.ok(beds.season.turn.value[ivy]>.6);
  let clips=0;
  const context=new Proxy({},{get:(_,key)=>key==='clip'?()=>{clips++;}:()=>{},set:()=>true});
  drawPlantAtlas(context,256);
  assert.equal(clips,16);
});

test('the planting knows every door the game draws, and leaves each doorway and its approach open',()=>{
  // Pendleton's three Quad doors were modelled on the wall, not listed with the buildings, and the
  // Academic Quad's rhododendron band was laid across the middle portal's and the raised green door's
  // approaches. Every modelled door, every building door and every exterior view's door is known.
  const known=new Set(plantingDoorways.map(([door])=>door.join(',')));
  for(const {door} of [...roomBuildings,...modeledEntrances])assert.ok(known.has(door.join(',')),'the planting misses the door at '+door);
  for(const view of Object.values(exteriorViews).filter(v=>v.buildingId))assert.ok(known.has(view.target.join(',')),'the planting misses '+view.buildingId);
  for(const {door} of [pendletonQuadDoor,middleEntrance,upperEntrance])assert.ok(known.has(door.join(',')));
  // Nothing stands within the doorway's width out along its approach, measured from the door itself.
  const blocked=[];
  for(const [door,arrival] of plantingDoorways){
    const dx=arrival[0]-door[0],dz=arrival[1]-door[1],l=Math.hypot(dx,dz)||1,end=[door[0]+dx/l*doorClearance.depth,door[1]+dz/l*doorClearance.depth];
    for(const p of beds.plants){
      if(Math.abs(p.x-door[0])>8||Math.abs(p.z-door[1])>8)continue;
      const q=foot(p.x,p.z,door,end);
      if(Math.hypot(p.x-q[0],p.z-q[1])<doorClearance.half)blocked.push(`${p.place} plant at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} before the door at ${door.map(v=>v.toFixed(2))}`);
    }
  }
  assert.deepEqual(blocked,[]);
});

