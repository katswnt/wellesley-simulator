import assert from 'node:assert/strict';
import test from 'node:test';
import {conservatoryWalk} from '../dist/conservatory.js';
import {gardenRooms} from '../dist/garden-rooms.js';

const polar=(angle,radius)=>[radius*Math.sin(angle),radius*Math.cos(angle)-35];
const model=conservatoryWalk(gardenRooms);
function trace(points){
  const sectors=new Set();let previous;
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[endX,endZ]=points[i];
    for(let n=0;n<=100;n++){
      const px=x+(endX-x)*n/100,pz=z+(endZ-z)*n/100;
      assert.ok(model.contains(px,pz),'visitor route is continuous');
      const h=model.heightAt(px,pz);
      if(previous!==undefined)assert.ok(Math.abs(h-previous)<.065,'no abrupt change between deck heights');
      previous=h;sectors.add(model.roomAt(px,pz).id);
    }
  }
  return {sectors:[...sectors],end:previous};
}

test('both public paths join the wet and dry biomes at the elevations shown on the College map',()=>{
  const upper=[.665,.53,.41,.30,.19,.10,0,-.10,-.21,-.32,-.43,-.54,-.588].map(a=>polar(a,32.5));
  upper.push(polar(-.589,37));
  const lower=[[.665,32.5],[.39,34.9],[.22,36.65],[.56,38.7],[.59,39.7],[.18,41.5],[.055,41.5],[-.07,41.5],[-.13,41.25],[-.15,39.45],[-.27,39.3],[-.36,39.1],[-.43,38.8],[-.48,37],[-.47,34.7]].map(([a,r])=>polar(a,r));
  for(const [line,end] of [[upper,2.1],[lower,.12]])assert.deepEqual(trace(line),{end,sectors:['global-flora-dry','global-flora-wet']});
  assert.equal(model.contains(...polar(-.23,36.3)),false,'planted fern bed stays outside the route');
});

test('the visitor link reaches the Camellia Pavilion and the exit on foot',()=>{
  const entry=polar(.665,32.5),exit=[22.4,-17.8],junction=entry.map((v,i)=>v+(exit[i]-v)*.45);
  const ring=Array.from({length:25},(_,i)=>[17.15+2.20*Math.cos(.60+i*Math.PI/12),-16.78+2.20*Math.sin(.60+i*Math.PI/12)]);
  assert.deepEqual(trace([entry,junction,...ring]).sectors,['global-flora-dry','global-flora-camellia']);
  assert.equal(trace([junction,exit]).end,2.1);assert.ok(model.isExit(...exit));
  assert.equal(model.contains(17.15,-16.78),false,'tree bed is protected');
  for(const room of gardenRooms){const {x,z}=model.spawn(room.id);assert.ok(model.contains(x,z));assert.equal(model.roomAt(x,z),room);}
});
