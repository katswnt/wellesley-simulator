import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {contains} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {sportGrounds} from '../dist/sport-grounds.js';
import {addSportGrounds,courtFrame,courtLifts,fenceHeight,soccer,softball} from '../dist/sport-courts.js';
import {walkLift,roadLift} from '../dist/path-surface.js';

const [west,north,east,south]=geo.bounds;
const onMap=([x,z])=>x>=west&&x<=east&&z>=north&&z<=south;
const keys=item=>Object.keys(item).sort().join(',');
const all=[...sportGrounds.courts,...sportGrounds.fences,...sportGrounds.pitches,...sportGrounds.tracks];

test('every court, fence, marked pitch and track lies inside the map, outside buildings and water',()=>{
  assert.equal(all.length,10+2+2+1);
  for(const feature of all) {
    assert.ok(feature.poly.length>=3&&feature.poly.every(onMap),feature.osm+' is on the map');
    for(const solid of [...geo.buildings,...geo.water]) {
      assert.ok(!feature.poly.some(p=>contains(solid.poly,...p)),feature.osm+' keeps off '+(solid.name||'a mapped outline'));
      assert.ok(!solid.poly.some(p=>contains(feature.poly,...p)),feature.osm+' holds no part of '+(solid.name||'a mapped outline'));
    }
  }
});

test('each tennis court is the size of a doubles court and stands in a fenced yard',()=>{
  for(const court of sportGrounds.courts) {
    const {length,width,centre}=courtFrame(court.poly);
    assert.ok(Math.abs(length-23.77)<.6&&Math.abs(width-10.97)<.25,court.osm+' measures '+length.toFixed(2)+' by '+width.toFixed(2));
    assert.equal(sportGrounds.fences.filter(yard=>contains(yard.poly,...centre)).length,1);
  }
  assert.ok(fenceHeight>2&&fenceHeight<4);
});

test('a pitch is marked only where its sport is tagged',()=>{
  assert.deepEqual(sportGrounds.pitches.map(p=>p.sport),['baseball','soccer']);
  const marked=new Set([...sportGrounds.courts,...sportGrounds.pitches].map(p=>p.poly[0].join()));
  const infield=sportGrounds.tracks[0].infield.poly[0].join();
  // The two pitches with no sport tag stay as the map paints them.
  const plain=geo.greens.filter(g=>g.kind==='pitch'&&!marked.has(g.poly[0].join())&&g.poly[0].join()!==infield);
  assert.equal(plain.length,2);
  const [pitch]=sportGrounds.pitches.filter(p=>p.sport==='soccer'),{length,width}=courtFrame(pitch.poly);
  assert.ok(length>=90&&length<=120&&width>=45&&width<=90,'the soccer outline is within the Laws of the Game');
  assert.ok(width/2>soccer.goalWidth/2+soccer.penalty);
});

test('the diamond has home plate where its foul lines meet, square to each other',()=>{
  const [field]=sportGrounds.pitches.filter(p=>p.home);
  const rays=field.foul.map(([x,z])=>[x-field.home[0],z-field.home[1]]);
  const lengths=rays.map(r=>Math.hypot(...r)),turn=Math.acos((rays[0][0]*rays[1][0]+rays[0][1]*rays[1][1])/(lengths[0]*lengths[1]))*180/Math.PI;
  assert.ok(Math.abs(turn-90)<4,'the foul lines meet at '+turn.toFixed(1)+' degrees');
  // Seventy metres is a softball fence. The bases drawn are softball's.
  assert.ok(lengths.every(l=>l>60&&l<76)&&softball.base<lengths[0]/3);
  for(const end of field.foul)assert.ok(field.poly.some(p=>p[0]===end[0]&&p[1]===end[1]),'each foul line ends on the mapped outline');
});

test('the track runs round the pitch mapped inside it',()=>{
  const [track]=sportGrounds.tracks;
  assert.equal(track.sport,'running');
  assert.ok(track.infield.poly.every(p=>contains(track.poly,...p)));
});

test('the grounds are two meshes of finite points that stay on the map and under the walks',()=>{
  const scene=new T.Scene(),height=(x,z)=>sampleGrid(geo.dem,x,z);
  const {surfaces,nets}=addSportGrounds(scene,height);
  assert.deepEqual(scene.children,[surfaces,nets]);
  assert.ok(nets.material.transparent&&!nets.material.depthWrite);
  for(const mesh of scene.children) {
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      assert.ok(Number.isFinite(x+y+z)&&onMap([x,z]));
      assert.ok(y>height(x,z)-.03&&y<height(x,z)+fenceHeight+.1);
    }
  }
  for(const lift of Object.values(courtLifts))assert.ok(lift>0&&lift<Math.min(walkLift,roadLift));
});

test('the generated grounds hold only the fields intended',()=>{
  assert.equal(keys(sportGrounds),'courts,fences,pitches,tracks');
  for(const item of [...sportGrounds.courts,...sportGrounds.fences])assert.equal(keys(item),'osm,poly');
  for(const pitch of sportGrounds.pitches)assert.equal(keys(pitch),pitch.home?'foul,home,osm,poly,sport':'osm,poly,sport');
  for(const track of sportGrounds.tracks){assert.equal(keys(track),'infield,osm,poly,sport');assert.equal(keys(track.infield),'osm,poly');}
  for(const item of all)assert.match(item.osm,/^way\/\d+$/);
});
