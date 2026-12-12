import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {pendletonChemistryArch} from '../dist/pendleton-site.js';
import {dowerPorch,dowerPorchPoint} from '../dist/dower-porch-site.js';
import {cornerEntrances,cornerPoint,quadCornerPorches} from '../dist/quad-corner-porches.js';
import {currentBuildingFootprint,kaoLobby,kaoUpperEntrance} from '../dist/kao-site.js';
import {Batch,contains,edgeDistance} from '../dist/landscape-kit.js';
import {pomeroyWingWalk,shaferQuadWalk} from '../dist/quad-plan.js';
import {addCampusStairs,campusStairHeight,shaferQuadStair} from '../dist/campus-stairs.js';
import {shaferThreshold} from '../dist/shafer-quad-door.js';
import {addHazardQuad} from '../dist/quad-exteriors.js';
import {sampleGrid} from '../dist/swimming.js';
import {createParkour} from '../dist/parkour.js';
import {wangApproachPassage,jewettPassage,wangApproachHeight} from '../dist/campus-passages.js';
import {modeledEntrances,davisEntrancePassage} from '../dist/modeled-entrances.js';
import {greenQuadPoint,greenQuadGuardTop,greenQuadThreshold} from '../dist/green-quad-entry.js';
import {nearestPortal,roomEntrance,walkInRoom,roomsIn} from '../dist/room-directory.js';
import {roomBuildingById} from '../dist/room-buildings.js';
import {crossesThreshold,thresholdDepth} from '../dist/walk-in.js';
import {parkour as campusWalker,rules as campusRules,terrain as campusTerrain,walk as campusWalk} from './support/campus-walker.mjs';

function along(p,depth){
  const dx=p.arrival[0]-p.door[0],dz=p.arrival[1]-p.door[1],l=Math.hypot(dx,dz);
  return {x:p.door[0]+dx*depth/l,z:p.door[1]+dz*depth/l,move:'ground'};
}
const raw=(x,z)=>sampleGrid(geo.dem,x,z);
const walkingGeo={...geo,buildings:geo.buildings.map(currentBuildingFootprint)};
const grounded=(x,z)=>wangApproachHeight(x,z)??raw(x,z);
const passage=(x,z,y)=>davisEntrancePassage(x,z,y)||jewettPassage(x,z,y)||wangApproachPassage(x,z,y);
function traversable(x,z,y){
  if(passage(x,z,y))return true;
  return !walkingGeo.buildings.some(b=>(contains(b.poly,x,z)||edgeDistance(b.poly,x,z)<.35)&&!(b.holes??[]).some(h=>contains(h,x,z)));
}
const walker=createParkour({geo:walkingGeo,groundHeight:grounded,canTraverse:traversable,passageAt:passage});

test('the two Kao terraces enter their respective public rooms and keep the cottage separate',()=>{
  const id='health-services';
  for(const [approach,roomId] of [[kaoLobby,'health-services-kao-reception'],[kaoUpperEntrance,'health-services-kao-upper-seating']]){
    const portal=nearestPortal(...approach.arrival);
    assert.equal(portal.building.id,id);
    assert.equal(walkInRoom(id,portal),roomId);
    assert.ok(roomsIn(id).some(room=>room.id===roomId));
  }
  const upper=roomEntrance(id,'health-services-kao-upper-seating');
  assert.deepEqual(upper.door,kaoUpperEntrance.door);
  assert.ok(roomsIn(id).find(room=>room.id===upper.roomId).views[upper.view]);
  const cottage=nearestPortal(...roomBuildingById.get('stone-center').arrival);
  assert.equal(walkInRoom(cottage.building.id,cottage),'simpson-cottage-common-area');
});

test('modeled doors resolve to their own visible threshold from the walkable approach',()=>{
  const counts={};
  for(const {buildingId} of modeledEntrances)counts[buildingId]=(counts[buildingId]??0)+1;
  assert.deepEqual(counts,{'green-hall':2,'science-center':3,'campus-center':1,'health-services':1,'whitin-observatory':1,'beebe-hall':1,'pendleton-west':2,'pendleton-east':3,'weaver-house':1,'founders-hall':1,'dower-orchard':1,'pomeroy-hall':1,'lake-house':1,'keohane-sports-center':1});
  for(const p of modeledEntrances){
    const d=Math.hypot(p.arrival[0]-p.door[0],p.arrival[1]-p.door[1]);
    for(let depth=d;depth>=.65;depth-=.14){
      const {x,z}=along(p,depth),nearest=nearestPortal(x,z);
      assert.equal(nearest?.building.id,p.buildingId,JSON.stringify(p.door)+' resolves to wrong building');
      assert.deepEqual(nearest.door,p.door,'another door intercepted '+p.door+' at depth '+depth);
      const onWeaverSteps=p.buildingId==='weaver-house'||p.buildingId==='dower-orchard';
      assert.ok(onWeaverSteps?campusWalker.canOccupy(x,z,campusRules.hAt(x,z)):walker.canOccupy(x,z,grounded(x,z)),JSON.stringify(p.door)+' has a blocked approach at '+depth);
    }
    const threshold=thresholdDepth(p);
    assert.equal(crossesThreshold(p,along(p,threshold+.1),along(p,threshold-.1)),true);
    assert.equal(crossesThreshold(p,along(p,threshold-.1),along(p,threshold+.1)),false);
  }
});

test('Green Hall’s west steps rise on both sides of the central rail and the visit targets a leaf',()=>{
  for(const side of [-.88,.88]){
    const route=[2.30,1.61,1.13,.52].map(d=>greenQuadPoint(d,side));
    assert.ok(campusWalk(route).open);
    assert.ok(campusWalk([...route].reverse()).open);
    for(const [i,point] of route.slice(1).entries()){
      assert.ok(Math.abs(campusRules.hAt(...point)-(greenQuadThreshold-(2-i)*.11))<.001);
    }
  }
  const mid=greenQuadPoint(1.12,0),rail=greenQuadGuardTop(...mid);
  assert.ok(!campusRules.canTraverse(...mid,campusRules.hAt(...mid)));
  assert.ok(campusRules.canTraverse(...mid,rail+.02));
  const target=nearestPortal(...greenQuadPoint(.55,.88));
  assert.equal(target.building.id,'green-hall');
  assert.deepEqual(target.door,greenQuadPoint(0,.88));
});

test('the upper stair reaches the Founders second-floor door and preserves the main entrance',()=>{
  const door=modeledEntrances.find(p=>p.buildingId==='founders-hall');
  const [x,z]=door.arrival;
  const height=campusRules.hAt(x,z);
  assert.ok(Math.abs(height-door.floor)<.1,'the walker meets the door threshold at floor level');
  assert.ok(campusWalker.canOccupy(x,z,height));
  assert.deepEqual(nearestPortal(x,z).door,door.door);
  const main=roomBuildingById.get('founders-hall');
  assert.deepEqual(nearestPortal(...main.arrival).door,main.door);
});

test('Dower’s porch stair reaches the visible door and retains its other entrance',()=>{
  const p=modeledEntrances.find(p=>p.buildingId==='dower-orchard');
  const route=[p.arrival,dowerPorchPoint(dowerPorch.center,1.5)];
  assert.ok(campusWalk(route).open);
  assert.ok(campusWalk([...route].reverse()).open);
  assert.deepEqual(nearestPortal(...route[1]).door,p.door);
  assert.ok(crossesThreshold(p,along(p,1.52),along(p,1.32)));
  const original=roomBuildingById.get('dower-orchard');
  assert.deepEqual(nearestPortal(...original.arrival).door,original.door);
});

test('Weaver keeps its mapped accessibility pin separate from the photographed front steps',()=>{
  const mapped=roomBuildingById.get('weaver-house');
  const steps=modeledEntrances.find(p=>p.buildingId==='weaver-house');
  assert.deepEqual(mapped.door,[265.38,281.48]);
  assert.deepEqual(mapped.arrival,[265.42,278.28]);
  assert.equal(mapped.mapRamp,'Wheelchair access 1');
  assert.equal(steps.approachLabel,'Walk in by the front steps');
  assert.equal(steps.mapRamp,undefined);
  assert.deepEqual(nearestPortal(...steps.arrival).door,steps.door);
  assert.deepEqual(nearestPortal(...mapped.arrival).door,mapped.door);
  assert.deepEqual(nearestPortal(263.6,280.3).door,steps.door);
  const landing=[263.56,282.60];
  assert.ok(campusWalk([steps.arrival,landing]).open);
  assert.ok(campusWalk([landing,steps.arrival]).open);
});

test('Shafer’s main Quad walk reaches the green arch and leaves the separate ramp marker alone',()=>{
  const hall=roomBuildingById.get('shafer-hall');
  const mesh=Object.fromEntries(['trim','bricks','doors','roofs','plainWindows'].map(k=>[k,new Batch()]));
  addHazardQuad(geo.buildings[hall.footprint],raw,mesh);
  const zs=mesh.doors.pos.filter((_,i)=>i%3===2);
  assert.ok(zs.length);
  assert.ok(Math.abs((Math.min(...zs)+Math.max(...zs))/2-hall.door[1])<.01);
  const portal=nearestPortal(...hall.arrival);
  assert.equal(portal.building.id,hall.id);
  assert.ok(crossesThreshold(portal,along(portal,1.6),along(portal,1.2)));
  const route=[...shaferQuadWalk.points.slice(0,-1),hall.arrival,[hall.door[0]-.8,hall.door[1]]];
  assert.ok(campusWalk(route).open);
  assert.ok(campusWalk([...route].reverse()).open);
  assert.equal(nearestPortal(-147.61,-231.17),null);
});

test('Shafer’s three treads and landing reach the recessed leaf plane',()=>{
  const hall=roomBuildingById.get('shafer-hall'),[x,z]=hall.door;
  const stair=shaferQuadStair;
  const [,landing,foot]=stair.rows;
  assert.equal(foot[2],3);
  const at=d=>campusStairHeight(raw,stair.x-d,z);
  assert.equal(at(.3),shaferThreshold);
  const treads=Array.from({length:foot[2]},(_,i)=>at(landing[0]+(foot[0]-landing[0])*(i+.5)/foot[2]));
  assert.ok(treads.every((y,i)=>y<(treads[i-1]??shaferThreshold)&&y>(foot[1]+.025)));
  const stairMesh=new Batch();
  addCampusStairs(stairMesh,raw);
  for(const height of treads)assert.ok(stairMesh.pos.some((y,i)=>i%3===1&&Math.abs(y-height)<1e-5
    &&Math.abs(stairMesh.pos[i-1]-x)<2.5&&Math.abs(stairMesh.pos[i+1]-z)<1.5));
  const hallMesh=Object.fromEntries(['trim','bricks','doors','roofs','plainWindows'].map(k=>[k,new Batch()]));
  addHazardQuad(geo.buildings[hall.footprint],raw,hallMesh);
  assert.ok(hallMesh.doors.pos.filter((_,i)=>i%3===0).every(leaf=>Math.abs(leaf-x)<.01));
});

test('Pomeroy’s plan-based side door and Cazenove’s covered entry keep separate walk-in targets',()=>{
  for(const id of ['pomeroy-hall','cazenove-hall']){
    const hall=roomBuildingById.get(id),portal=nearestPortal(...hall.arrival);
    assert.equal(portal.building.id,id);
    assert.ok(crossesThreshold(portal,along(portal,1.6),along(portal,1.2)));
    const [x,z]=hall.door,doorway=id==='pomeroy-hall'?[x-.58,z]:cornerPoint(quadCornerPorches[0].station,-4.4);
    const route=id==='pomeroy-hall'?[...pomeroyWingWalk.points.slice(0,-1),doorway]:[hall.arrival,doorway];
    assert.ok(campusWalk(route).open);
    assert.ok(campusWalk([...route].reverse()).open);
    const mesh=Object.fromEntries(['trim','bricks','doors','roofs','plainWindows'].map(k=>[k,new Batch()]));
    addHazardQuad(geo.buildings[hall.footprint],raw,mesh);
    const vertices=mesh.doors.pos;
    assert.ok(vertices.some((x,i)=>i%3===0&&Math.abs(x-hall.door[0])<(id==='cazenove-hall'?.62:.11)&&Math.abs(vertices[i+2]-z)<.54));
  }
});

test('both south-facing Quad corner porches reach their recessed leaves',()=>{
  for(const p of cornerEntrances){
    const station=quadCornerPorches.find(q=>q.buildingId===p.buildingId).station;
    const route=[cornerPoint(station,1.5),cornerPoint(station,-1.5),cornerPoint(station,-4.4)];
    for(const points of [route,[...route].reverse()]){
      const result=campusWalk(points);assert.ok(result.open,JSON.stringify(result));assert.ok(result.rise<.18);
    }
    const portal=nearestPortal(...cornerPoint(station,-3.8));
    assert.equal(portal.building.id,p.buildingId);
    assert.deepEqual(portal.door,p.door);
    assert.ok(crossesThreshold(portal,along(portal,1.6),along(portal,1.2)));
  }
});

test('the visible green Beebe arch and the mapped ramp both admit walkers to the hallway',()=>{
  const id='beebe-hall',building=roomBuildingById.get(id);
  assert.deepEqual(roomEntrance(id,'beebe-hall-bedroom-and-hall').door,[-212.485,-211.7]);
  const mesh=Object.fromEntries(['trim','bricks','doors','roofs','plainWindows'].map(k=>[k,new Batch()]));
  addHazardQuad(geo.buildings.find(b=>b.name===building.name),raw,mesh);
  const vertices=mesh.doors.pos;
  const east=vertices.filter((_,i)=>i%3===0),south=vertices.filter((_,i)=>i%3===2);
  const arch=modeledEntrances.find(p=>p.buildingId===id);
  assert.ok(east.length&&east.every(x=>Math.abs(x-arch.door[0])<.01),'threshold registered at the leaf plane');
  assert.ok(Math.abs((Math.max(...south)+Math.min(...south))/2-arch.door[1])<.01,'threshold centered on the two leaves');
  assert.ok(Math.hypot(building.door[0]-arch.door[0],building.door[1]-arch.door[1])>18);
  for(const entrance of [building,arch]){
    const portal=nearestPortal(...entrance.arrival);
    assert.deepEqual(portal.door,entrance.door);
    assert.equal(walkInRoom(id,portal),'beebe-hall-bedroom-and-hall');
    assert.equal(portal.view,'hallway');
    assert.ok(crossesThreshold(portal,along(portal,1.5),along(portal,1.3)));
  }
});

test('Davis keeps the mapped ramp attribution and clears only the floor under the modeled overhang',()=>{
  const b=roomBuildingById.get('davis-museum');
  assert.equal(b.mapRamp,'Wheelchair access 7');
  const p={door:b.door,arrival:b.arrival};
  const atDoor=along(p,1.12);
  assert.equal(nearestPortal(atDoor.x,atDoor.z).building.id,b.id);
  assert.deepEqual(nearestPortal(atDoor.x,atDoor.z).door,p.door);
  for(const depth of [3.15,2.7,2.3,1.85,1.32,.63]){
    const q=along(p,depth);assert.equal(davisEntrancePassage(q.x,q.z,42.3),true);
    assert.ok(walker.canOccupy(q.x,q.z,grounded(q.x,q.z)));
    assert.equal(davisEntrancePassage(q.x,q.z,50),false);
  }
  for(const depth of [.20,-.09,-.8]){
    const q=along(p,depth);assert.equal(davisEntrancePassage(q.x,q.z,42.3),false);
    assert.equal(walker.canOccupy(q.x,q.z,grounded(q.x,q.z)),false);
  }
  assert.equal(davisEntrancePassage(-136,-38,43),false);
});

test('the Pendleton East footway ends on the low wing and admits the walker at its shared wall vertex',()=>{
  const walkway=geo.paths.find(p=>p.osmWay===543827737),p=modeledEntrances.find(e=>e.buildingId==='pendleton-east');
  assert.deepEqual(p.door,walkway.points.at(-1));
  const wing=geo.buildings[roomBuildingById.get(p.buildingId).footprint];
  assert.ok(wing.poly.some(([x,z])=>Math.hypot(x-p.door[0],z-p.door[1])<.02));
  for(let depth=.6;depth<=8;depth+=.2){
    const {x,z}=along(p,depth);
    assert.deepEqual(nearestPortal(x,z)?.door,p.door);
    assert.ok(walker.canOccupy(x,z,grounded(x,z)));
  }
  assert.equal(nearestPortal(...pendletonChemistryArch),null,'the infilled Chemistry arch is not a walk-in');
  const north=roomBuildingById.get(p.buildingId);
  assert.deepEqual(nearestPortal(...north.arrival).door,north.door);
});

test('Pendleton’s middle footway reaches the carved portal and the side stairs reach their elevated door',async()=>{
  const {middleBay,middleEntrance,eastRange,upperEntrance,frontSteps,upperDoorPosition}=await import('../dist/pendleton-front-site.js');
  const path=geo.paths.find(p=>p.osmWay===543827741);
  assert.deepEqual(path.points.at(-1),middleBay.point(0,0));
  assert.ok(campusWalk([path.points[0],middleEntrance.arrival,middleBay.point(0,1.4)]).open);
  const bottom=eastRange.point(frontSteps.start-.65,1.4),landing=eastRange.point(upperDoorPosition,1.4);
  const route=[bottom,landing,eastRange.point(upperDoorPosition,.75)];
  for(const points of [route,route.toReversed()]){
    const walk=campusWalk(points);assert.ok(walk.open);assert.ok(walk.rise<.19);
  }
  // The door keeps its place on the first floor of the range. The flight is counted down from it,
  // and its lowest treads lie under the surveyed bank, which carries the walker to them.
  const {upperDoorLevel,upperStepLevel}=await import('../dist/pendleton-front-site.js');
  assert.equal(campusRules.hAt(...landing),upperDoorLevel);
  assert.ok(Math.abs(upperDoorLevel-upperStepLevel(frontSteps.start)-15*.166)<1e-9);
  const foot=eastRange.point(frontSteps.start+.05,1.4);
  assert.ok(campusRules.hAt(...foot)>upperStepLevel(frontSteps.start+.05)+.5&&campusRules.hAt(...foot)===campusTerrain(...foot));
  assert.deepEqual(nearestPortal(...landing).door,upperEntrance.door);
  assert.deepEqual(nearestPortal(...middleEntrance.arrival).door,middleEntrance.door);
  assert.equal(campusWalker.canOccupy(...middleBay.point(2,1.2),campusRules.hAt(...middleEntrance.arrival)),false);
});
