import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import path from 'node:path';

// Phones on the Canvas map must walk before downloading any 3D code. tools/build.mjs refuses a
// build where the Canvas walk's bundles reach Three.js, but that only runs at build time: on
// 7 December a paved-yards file borrowed a polygon test from landscape-kit.js (which imports
// Three.js), every test passed, and the build failed at push time. This follows the same static
// imports the build does, so the break shows in npm test instead.
const root=path.resolve(import.meta.dirname,'..');
const entries=['dist/app.js','dist/walk-map.js','dist/hoop-map.js','dist/minimap.js'];
const three='dist/vendor/three.module.min.js';
const staticImport=/^\s*import\s+(?:[^'"()]*?\s+from\s+)?['"](\.{1,2}\/[^'"]+)['"]/gm;

function chainToThree(){
  const from=new Map(entries.map(e=>[e,null])),queue=[...entries];
  while(queue.length){
    const file=queue.shift();
    if(file===three){
      const chain=[];
      for(let at=file;at;at=from.get(at))chain.unshift(at);
      return chain;
    }
    let text;
    try{text=readFileSync(path.join(root,file),'utf8');}catch{continue;}
    for(const [,spec] of text.matchAll(staticImport)){
      const next=path.posix.normalize(path.posix.join(path.posix.dirname(file),spec.split('?')[0]));
      if(next==='map-data.js'||next==='dist/map-data.js'&&spec.includes('?'))continue;
      if(!from.has(next)){from.set(next,file);queue.push(next);}
    }
  }
  return null;
}

test('the Canvas walk reaches no Three.js through static imports',()=>{
  assert.equal(chainToThree(),null);
});

test('the check sees a chain when one exists',()=>{
  // landscape-kit.js imports Three.js directly; if this ever stops holding, the check above
  // would pass vacuously, so look for the import itself.
  assert.match(readFileSync(path.join(root,'dist/landscape-kit.js'),'utf8'),/from '\.\/vendor\/three\.module\.min\.js'/);
});
