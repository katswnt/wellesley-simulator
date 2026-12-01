import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {geo} from '../dist/map-data.js';
import {packMap} from '../tools/pack-map.mjs';

async function shipped(source){
  const packed=packMap(source);
  return (await import('data:text/javascript;base64,'+Buffer.from(packed).toString('base64'))).geo;
}
test('all released map values and array orders survive the production encoding',async()=>{
  const src=readFileSync(new URL('../dist/map-data.js',import.meta.url),'utf8');
  assert.deepStrictEqual(await shipped(src),geo);
});
test('signed zeros, extra tree fields and high precision outlines retain their values',async()=>{
  const data={
    buildings:[{poly:[[-0,17.1],[0,-0],[2,0]],holes:[[[1.1234567,0],[0,1],[-0,2]]],
      roofSurvey:{v:[-0,19,51,0,-0,48,11,21,0],t:[-0,1,2,2,1,0]}}],
    paths:[{points:[[-0,0],[0,-0],[1.01,2.1]]}],water:[],campus:[],trees:[
      [-0,0,28.3,10,7,18,3.3,.72,-0,.1],[-0,4,2],[],[0,0,28.3,10,7,18,3.3,.72,0,-0,'archived'],[4.12,0,2,3,4,5,6,.3,8,9]
    ],dem:{cols:3,rows:2,heights:[-0,1.2,0,3.8,-0,0]}
  };
  const json=JSON.stringify(data,(_,v)=>Object.is(v,-0)?JSON.rawJSON('-0'):v);
  assert.deepStrictEqual(await shipped('export const geo = '+json+';'),data);
});
