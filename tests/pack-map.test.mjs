import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {geo} from '../dist/map-data.js';
import {packMap} from '../tools/pack-map.mjs';

const load=async packed=>(await import('data:text/javascript;base64,'+Buffer.from(packed).toString('base64'))).geo;
const shipped=source=>load(packMap(source));
const released=packMap(readFileSync(new URL('../dist/map-data.js',import.meta.url),'utf8'));
test('all released map values and array orders survive the production encoding',async()=>{
  assert.deepStrictEqual(await load(released),geo);
});
test('the 2 m height grid ships as one character a node',()=>{
  // 835,456 centimetre heights: each is written as its difference from the plane through three
  // neighbours, and the few that fall outside one character go to a side list. The map is itself
  // a string in the shipped file, so no character of the text may need escaping there.
  const nodes=geo.dem.cols*geo.dem.rows,text=released.match(/\\"text\\":\\"([^"\\]*)\\"/)[1];
  assert.equal(text.length,nodes);
  const escapes=text.split('!').length-1;
  assert.ok(escapes<nodes*.02,escapes+' nodes fall outside the one-character range');
  assert.ok(released.length<2.1e6,released.length+' bytes shipped');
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
