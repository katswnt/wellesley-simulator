import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {soundMap} from '../dist/sound-map.js';
import {buildSoundPlaces,loudnessAt} from '../dist/sound-places.js';
import {buildWaterQuery} from '../dist/swimming.js';
import {geo} from '../dist/map-data.js';

const water=buildWaterQuery(geo);
const places=buildSoundPlaces(geo,{shoreAt:water.shoreAt,deckAt:water.deckAt});

test('the loud-and-quiet map ships only coarse squares and levels, never a reading or a remark',async()=>{
  assert.equal(soundMap.cell,100);
  assert.ok(soundMap.quietDb<soundMap.loudDb);
  assert.ok(soundMap.squares.length>=30&&soundMap.squares.length<200);
  const seen=new Set();
  for(const square of soundMap.squares){
    assert.equal(square.length,3,'a square is a column, a row and a level');
    const [col,row,level]=square;
    assert.ok(Number.isInteger(col)&&Number.isInteger(row));
    assert.ok(level>=0&&level<=1&&Math.abs(level*20-Math.round(level*20))<1e-9,'levels are rounded to twentieths');
    assert.ok(col*100>=geo.bounds[0]-100&&col*100<=geo.bounds[2]&&row*100>=geo.bounds[1]-100&&row*100<=geo.bounds[3],'the square is on the map');
    assert.ok(!seen.has(col+','+row));seen.add(col+','+row);
  }
  const source=await readFile(new URL('../dist/sound-map.js',import.meta.url),'utf8');
  const code=source.split('\n').filter(line=>!line.startsWith('//')).join('');
  assert.match(code,/^export const soundMap=\{cell:100,quietDb:\d+,loudDb:\d+,squares:\[[-\d.,\[\]]+\]\};$/,'nothing but numbers follows the header');
  assert.match(source,/services1\.arcgis\.com\/rYdMz5wrhDgWXPFk\/arcgis\/rest\/services\/Form\/FeatureServer\/0/,'the survey is cited');
  assert.match(source,/median/);
});

test('loudness is blended between the surveyed squares around a point',()=>{
  const map={cell:100,squares:[[0,0,.2],[1,0,.8]]};
  assert.equal(loudnessAt(50,50,map),.2);
  assert.equal(loudnessAt(150,50,map),.8);
  assert.ok(Math.abs(loudnessAt(100,50,map)-.5)<1e-9);
  assert.equal(loudnessAt(50,0,map),.2,'a missing neighbour is not counted as silence');
  assert.equal(loudnessAt(600,600,map),null,'nobody surveyed out here');
  assert.equal(loudnessAt(50,190,map),null,'a square is not stretched far beyond its edge');
});

test('the survey found Central Street louder than the lakeshore',()=>{
  const street=loudnessAt(-150,-350),lake=loudnessAt(-209,180);
  assert.ok(street>.7,'the north edge is loud: '+street);
  assert.ok(lake<.4,'the lake path is quiet: '+lake);
  assert.equal(places.loudness(-150,-350),street);
  assert.equal(loudnessAt(900,1100),null);
});

test('a place knows its distance to the shore, the lake and the main roads',()=>{
  const dock=places.at(-415,60),tower=places.at(16.6,26),north=places.at(0,-330),east=places.at(700,150);
  assert.ok(dock.shore<3&&dock.lake<10,'Butler dock stands in Lake Waban');
  assert.ok(tower.shore>100&&tower.road>300,'the tower is in the middle of campus');
  assert.ok(north.road<40,'Central Street runs along the north edge');
  assert.ok(east.road<tower.road,'Washington Street runs along the east');
  assert.ok(places.at(-209,180).lake<30);
  const again={};
  assert.equal(places.at(16.6,26,again),again,'the caller’s object is filled, not a new one made');
  assert.deepEqual(again,tower);
});

test('mapped woodland is fully wooded and an open lawn is not',()=>{
  assert.equal(places.at(-800,900).woods,1);
  assert.ok(places.at(-132,65).woods<.2,'Severance Green is open');
  assert.ok(places.at(215,-89).woods<.2,'the Science Center has few trees around it');
  for(const [x,z] of [[0,0],[300,300],[-500,-200],[900,1100]]){const w=places.at(x,z).woods;assert.ok(w>=0&&w<=1);}
});

test('the ground underfoot is boards on a dock, path on a walk and grass on a lawn',()=>{
  assert.equal(places.surface(-415,60),'boards');
  assert.equal(places.surface(-132,65),'grass');
  const road=geo.paths.find(p=>p.name==='Washington Street'),[rx,rz]=road.points[10];
  assert.equal(places.surface(rx,rz),'path');
  const walk=geo.paths.find(p=>p.kind==='footway'&&!p.bridge),[a,b]=walk.points;
  assert.equal(places.surface((a[0]+b[0])/2,(a[1]+b[1])/2),'path');
  assert.equal(places.surface(16.6,26),'path','a building’s own floor or roof is hard');
});

test('a road bridge is paved and a footbridge is planked',()=>{
  const footbridge=geo.paths.find(p=>p.bridge&&p.kind==='footway'),middle=footbridge.points[Math.floor(footbridge.points.length/2)];
  assert.ok(water.deckAt(...middle)!==null);
  assert.equal(places.surface(...middle),'boards');
  const without=buildSoundPlaces(geo);
  assert.notEqual(without.surface(...middle),'boards','without the water query no deck is known');
  assert.ok(without.at(-415,60).shore<12,'and the shore is read from the grid');
});
