import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {landscapeStops,landscapeVisit,nearLandscape,privateShore,tupeloTrail,arboretumWalks} from '../dist/landscape-sites.js';
import {addLandscapes,clippedCrown,gardenPavilion} from '../dist/landscape-grounds.js';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {campusWays,routingWays} from '../dist/campus-ways.js';
import {campusDestinations,searchDestinations} from '../dist/destinations.js';
import {pathLook} from '../dist/path-look.js';
import {sampleGrid} from '../dist/swimming.js';

test('the campus arboretum and the view of the private estate have separate stops',()=>{
  const places=campusDestinations(geo,{activities:true});
  for(const [query,id] of [['Tupelo Point','tupelo-point'],['hoop','tupelo-start'],
    ['Hunnewell Arboretum','hunnewell-arboretum'],['topiary','hunnewell-topiary']]){
    const d=searchDestinations(places,query)[0];
    assert.equal(d.id,id);
    if(id!=='tupelo-start')assert.deepEqual(d.target,landscapeVisit(id).arrival);
  }
  assert.equal(landscapeVisit('private-garden'),null);
  const estate=landscapeVisit('hunnewell-topiary');
  assert.ok(!privateShore(...estate.arrival)&&privateShore(...estate.target));
  for(const {arrival:[x,z],id} of landscapeStops){
    assert.equal(nearLandscape({x,z}).id,id==='hunnewell-topiary'?'tupelo-point':id);
    assert.equal(nearLandscape({x,z,swimming:true}),null);
  }
  for(const {target:[x,z]} of arboretumWalks)assert.equal(nearLandscape({x,z})?.id,'hunnewell-arboretum');
});

test('no directions along the closed shore or shortcut through the estate drive',()=>{
  const ways=campusWays(geo),routes=routingWays(ways);
  assert.ok(routes.includes(tupeloTrail));
  assert.ok(!routes.some(w=>w.name==='Lake Waban Loop Trail'));
  assert.equal(nearLandscape({x:37.1,z:611.7})?.id,'closed-shore');
  assert.equal(nearLandscape({x:-191.3,z:864.4})?.id,'closed-shore');
  assert.equal(pathLook(tupeloTrail).surface,'unpaved');
  assert.equal(pathLook(geo.paths[211]).surface,'grass');
  assert.ok(ways.some(w=>w.points.some(p=>privateShore(...p))));
  for(const {points} of routes)for(const [i,b] of points.entries()){
    if(!i)continue;
    const a=points[i-1];
    for(let t=0;t<=1;t+=.02)assert.ok(!privateShore(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));
  }
});

test('clipped silhouettes replace the seven detected peaks, leaving other trees in place',()=>{
  const scene=new T.Scene(),lake=geo.water.find(w=>w.name==='Lake Waban');
  const season=addLandscapes(scene,(x,z)=>sampleGrid(geo.dem,x,z),lake);
  assert.equal(geo.trees.filter(([x,z])=>clippedCrown(x,z)).length,7);
  assert.equal(geo.buildings.filter(b=>gardenPavilion(b,new Batch())).length,1);
  const garden=scene.getObjectByName('Hunnewell · Italian garden');
  assert.ok(garden.geometry.attributes.position.count>10000);
  assert.ok(garden.geometry.attributes.position.array.every(Number.isFinite));
  const pool=scene.getObjectByName('Ephemeral Pool · spring');
  for(const s of ['summer','spring','winter','autumn']){
    season(s);assert.equal(pool.visible,s==='spring');
    assert.ok(garden.visible);
  }
});
