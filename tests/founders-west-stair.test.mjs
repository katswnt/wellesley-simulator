import assert from 'node:assert/strict';
import test from 'node:test';
import {Batch} from '../dist/landscape-kit.js';
import {createPavementSurface} from '../dist/path-surface.js';
import {geo} from '../dist/map-data.js';
import {createFoundersWestStair,foundersWestPaving,foundersWestRibbon,foundersWestTreads} from '../dist/founders-west-stair.js';
import {addFoundersWestStair} from '../dist/founders-west-stair-mesh.js';
import {reversed,rules,terrain,walk} from './support/campus-walker.mjs';

const route=[[-46.9,67.9],[-49.1,67.3],[-50.9,66.67],[-52.5,66],[-54.9,63.9],
  [-63.7,67.5],[-65.5,68.9],[-69.1,73.9],[-61,78.7],[-51.4,84.4]];
const middle=points=>points[0].map((_,i)=>points.reduce((sum,p)=>sum+p[i],0)/points.length);

test('only the mapped lower Founders link receives the two photographed groups of treads',()=>{
  const spans=geo.paths.flatMap(({points})=>points.slice(1).map((b,i)=>[points[i],b])).filter(([a,b])=>foundersWestRibbon(a,b));
  assert.deepEqual(spans,[[[-69.1,73.9],[-65.5,68.9]],[[-65.5,68.9],[-63.7,67.5]],[[-63.7,67.5],[-54.9,63.9]]]);
  assert.equal(foundersWestTreads.length,10);
  for(const p of [[-46.88,67.33],[-50.9,66.67],[-69.1,73.9],[-51.4,84.4]])assert.equal(foundersWestPaving(...p),false);
});

test('Founders west stepping surfaces and side rail support match the normal walker',()=>{
  const stair=createFoundersWestStair(terrain),surface=createPavementSurface();
  addFoundersWestStair(new Batch(),new Batch(),surface,terrain);
  for(const face of stair.slab){
    const [x,,z]=middle(face),y=surface.groundAt(x,z);
    assert.notEqual(y,null);
    assert.ok(Math.abs(y-rules.hAt(x,z))<1e-6);
  }
  for(const points of [route,reversed(route)]){
    const result=walk(points);
    assert.equal(result.open,true,JSON.stringify(result));
    assert.ok(result.rise>=.14&&result.rise<.20);
  }
  for(const [i,a] of stair.rail.slice(0,-1).entries()){
    const b=stair.rail[i+1],x=(a.x+b.x)/2,z=(a.z+b.z)/2;
    assert.equal(rules.canTraverse(x,z,terrain(x,z)),false);
    assert.ok(Math.abs(rules.westRailTop(x,z)-(a.cap+b.cap)/2)<1e-6);
  }
});
