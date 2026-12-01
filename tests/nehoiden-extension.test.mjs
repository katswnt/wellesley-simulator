import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {contains} from '../dist/landscape-kit.js';
import {buildings,entrancePortals,matchingRooms,nearestPortal,roomsIn,walkInRoom} from '../dist/room-directory.js';
import {collegeBuildingIndex} from '../tools/college-building-index.mjs';
import {footprintReview} from '../tools/survey-footprint-index.mjs';

const sourceId='216934_892684';
const step=p=>p.join(',');
test('Nehoiden House and its public drive meet the expanded terrain and the existing road network',()=>{
  const house=geo.buildings.find(b=>b.structureId===sourceId);
  assert.equal(house?.name,'Nehoiden House');
  assert.ok(house.height>6&&house.height<7);
  const [west,north,east,south]=geo.bounds;
  assert.equal(west+geo.dem.step*(geo.dem.cols-1),east);
  assert.equal(north+geo.dem.step*(geo.dem.rows-1),south);
  assert.equal(geo.dem.heights.length,geo.dem.rows*geo.dem.cols);
  assert.ok(geo.dem.heights.every(Number.isFinite));
  assert.ok(house.poly.every(([x,z])=>x>830&&x<east-4&&z<south-4));
  assert.ok(!contains(house.poly,887.04,979.67));
  const graph=new Map(),seam=new Set();
  function link(a,b){
    const id=step(a);
    if(!graph.has(id))graph.set(id,new Set());
    graph.get(id).add(step(b));
  }
  for(const road of geo.paths){
    for(let i=1;i<road.points.length;i++){
      const a=road.points[i-1],b=road.points[i];link(a,b);link(b,a);
      if(a[0]===830&&b[0]<830)seam.add(step(a));
      if(b[0]===830&&a[0]<830)seam.add(step(b));
    }
  }
  const start='886.5,982.1',visited=new Set([start]),queue=[start];
  for(let i=0;i<queue.length;i++)for(const next of graph.get(queue[i])??[]){
    if(!visited.has(next)){visited.add(next);queue.push(next);}
  }
  assert.ok(seam.size>=27);
  for(const endpoint of seam){
    assert.ok([...graph.get(endpoint)].some(p=>Number(p.split(',')[0])>830),'continuation at '+endpoint);
  }
  assert.ok(visited.has('830,1025.2'),'the drive joins the west side of the old edge');
  assert.ok(queue.some(p=>{const [x,z]=p.split(',').map(Number);return Math.abs(x)<70&&Math.abs(z)<70;}),'reachable from central campus');
});

test('the unchanged atlas covers the expanded playable bounds',()=>{
  const [left,top,right,bottom]=geo.atlasBounds;
  assert.deepEqual(geo.atlasBounds,[-1377.5,-510,1187.5,1200]);
  assert.ok(left<=geo.bounds[0]&&right>=geo.bounds[2]&&top<=geo.bounds[1]&&bottom>=geo.bounds[3]);
  assert.equal((right-left)/(bottom-top),1.5);
});

test('Nehoiden House has its own sourced exhibit and walkable entrance beside the drive',()=>{
  const id='nehoiden-house',roomId=id+'-model-room';
  const house=buildings.find(b=>b.id===id),golfHouse=buildings.find(b=>b.id==='nehoiden-golf-house');
  assert.equal(geo.buildings[house.footprint].structureId,sourceId);
  assert.deepEqual(footprintReview.get(house.footprint)[1],[[44,sourceId]]);
  assert.deepEqual(collegeBuildingIndex.find(r=>r.code==='NEH').footprints,[house.footprint]);
  assert.notEqual(house.footprint,golfHouse.footprint);
  assert.equal(walkInRoom(id),roomId);
  const [room]=roomsIn(id);
  assert.equal(room.id,roomId);
  assert.equal(room.kind,'architectural-study');
  assert.equal(room.accuracy,'interpretive');
  assert.equal(room.source,'https://www.wellesley.edu/about-us/offices-departments/investment-office');
  assert.deepEqual(matchingRooms('investment office').map(r=>r.building.id),[id]);
  assert.deepEqual(matchingRooms('nehoiden').map(r=>r.building.id),[golfHouse.id,id]);
  const port=nearestPortal(...house.arrival);
  assert.equal(port.building.id,id);
  assert.equal(nearestPortal(...house.door).building.id,id);
  assert.ok(Math.abs(Math.hypot(house.door[0]-house.arrival[0],house.door[1]-house.arrival[1])-3.2)<.01);
  assert.ok(Math.hypot(house.arrival[0]-886.5,house.arrival[1]-982.1)<3);
  for(const other of entrancePortals.filter(p=>p.building.id!==id)){
    assert.ok(Math.hypot(other.door[0]-house.door[0],other.door[1]-house.door[1])>14);
  }
});
