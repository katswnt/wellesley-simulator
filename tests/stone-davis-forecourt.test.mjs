import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {parkingAt} from '../dist/parking.js';
import {stopRibbonAtYard,stoneDavisForecourtArea} from '../dist/service-courts.js';
import {contains} from '../dist/campus-passages.js';
import {stoneDavisEntryPoint,stoneDavisForecourtLevel,stoneDavisBedLevel,stoneDavisForecourtPart,stoneDavisSteps,stoneDavisThreshold} from '../dist/stone-davis-site.js';

// Stone-Davis's north forecourt (July 2017 panorama 42.2914762,-71.3030235, headings 135-225):
// asphalt between two fieldstone walls, a concrete apron with setts either side at the flight's
// foot, planted beds rising behind them to low stone walls.
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};
const ground=buildTerrain(new T.Scene(),geo).groundHeight;
const {canTraverse,hAt}=campusCollision(ground);
const at=(u,d)=>stoneDavisEntryPoint(u,d);

test('the pocket is asphalt to the kerb, level with the survey’s plane, and the walker stands on it',()=>{
  for(const [x,z] of [[200,200],[205,202],[212,203],[197,204]]){
    assert.ok(parkingAt(x,z),`asphalt at ${x}, ${z}`);
    assert.ok(Math.abs(ground(x,z)-stoneDavisForecourtLevel(x,z))<.12,`level at ${x}, ${z}: ${ground(x,z).toFixed(2)}`);
    assert.ok(canTraverse(x,z,hAt(x,z)),`walkable at ${x}, ${z}`);
  }
});

test('the setts, the apron and the beds are where the panorama has them, and each can be stood on',()=>{
  for(const [u,d,part] of [[-6,9.5,'setts'],[6,9.5,'setts'],[0,9,'apron'],[0,5,'apron'],[-6,5.5,'bed'],[7,4,'bed']]){
    const [x,z]=at(u,d);
    assert.equal(stoneDavisForecourtPart(x,z),part,`${u}, ${d}`);
    assert.ok(canTraverse(x,z,hAt(x,z)),`walkable on the ${part} at ${u}, ${d}`);
  }
  // The apron falls from the lowest tread to the forecourt at the setts' back, then runs level.
  const {front,rise,steps,setts}=stoneDavisSteps,foot=stoneDavisThreshold-rise*steps;
  assert.ok(Math.abs(hAt(...at(0,front+.05))-foot)<.05,'apron meets the lowest tread');
  assert.ok(Math.abs(hAt(...at(0,10))-(stoneDavisForecourtLevel(...at(0,10))+.1))<.03,'apron level by the kerb');
  const [bx,bz]=at(-6,6);
  assert.ok(Math.abs(hAt(bx,bz)-stoneDavisBedLevel(bx,bz))<.1,'bed height');
  assert.ok(setts>front);
});

test('the fieldstone walls stop a walker in the pocket, and the low walls one on the beds',()=>{
  for(const z of [202.5,205,207]){
    assert.equal(canTraverse(195.0,z,hAt(195.5,z)),false,`west wall at z ${z}`);
    assert.ok(canTraverse(196,z,hAt(196,z)),`in front of the west wall at z ${z}`);
  }
  for(const z of [205.5,208])assert.equal(canTraverse(216.95,z,hAt(216.4,z)),false,`east wall at z ${z}`);
  for(const u of [-7,7]){const [x,z]=at(u,3),[fx,fz]=at(u,3.6);assert.equal(canTraverse(x,z,hAt(fx,fz)),false,`low wall at u ${u}`);}
});

test('the footway OpenStreetMap draws to the flight stops at the forecourt’s edge',()=>{
  const way=geo.paths.find(p=>p.kind==='footway'&&p.points.some(([x,z])=>Math.hypot(x-207.5,z-211.4)<.2));
  const kept=stopRibbonAtYard(way).points;
  assert.ok(kept.length<way.points.length);
  assert.ok(kept.every(([x,z])=>z<199),'no point of the ribbon lies in the forecourt');
  assert.ok(contains(stoneDavisForecourtArea,...way.points[0])||contains(stoneDavisForecourtArea,...way.points.at(-1)));
});
