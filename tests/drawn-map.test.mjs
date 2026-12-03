import assert from 'node:assert/strict';
import test from 'node:test';
import {readdir,readFile} from 'node:fs/promises';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {atlasMarkers} from '../dist/atlas-markers.js';
import {atlasFrame,paintAtlas,traceContours} from '../dist/drawn-map.js';
import {buildTerrain,groundPaintKinds,paintGround} from '../dist/terrain.js';
import {Batch} from '../dist/landscape-kit.js';
import {addTowerCourt} from '../dist/tower-court.js';
import {sampleGrid} from '../dist/swimming.js';

// A canvas that records what was drawn and in which transform.
function recordingCanvas() {
  const log={fills:[],strokes:0,images:[],labels:[],transform:null,canvases:[]};
  const make=()=>{
    const canvas={width:0,height:0};
    const ctx=new Proxy({
      setTransform(a,b,c,d,e,f){if(canvas===log.sheet)log.transform=[a,d,e,f];},
      fill(){log.fills.push(this.fillStyle);},
      fillRect(){log.fills.push(this.fillStyle);},
      stroke(){log.strokes++;},
      drawImage(image,...at){log.images.push({image,at});},
      fillText(label){log.labels.push(label);},
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h})
    },{get:(target,key)=>key in target?target[key]:(()=>({addColorStop(){}}))});
    canvas.getContext=()=>ctx;canvas.ownerDocument={createElement:()=>{const extra=make();log.canvases.push(extra);return extra;}};
    return canvas;
  };
  log.sheet=make();
  return log;
}

test('contours cross each survey cell at the interpolated level',()=>{
  const moves=[],lines=[];
  traceContours({moveTo:(x,z)=>moves.push([x,z]),lineTo:(x,z)=>lines.push([x,z])},{x:100,z:200,cols:2,rows:2,step:10,heights:[2,8,2,8]});
  assert.deepEqual(moves,[[105,200]]);assert.deepEqual(lines,[[105,210]]);
  const path={n:0,moveTo(){this.n++;},lineTo(){this.n++;}};
  traceContours(path,geo.dem);assert.ok(path.n>2000,'the campus survey yields five-metre contours');
});

test('the atlas sheet is drawn from the map database and registers every pin',()=>{
  const log=recordingCanvas();
  assert.equal(paintAtlas(log.sheet,geo,3000),true);
  const {left,top,width,height}=atlasFrame(geo);
  assert.deepEqual([left,top,left+width,top+height],geo.atlasBounds);
  assert.equal(log.sheet.width,3000);assert.equal(log.sheet.height,2000);
  const [kx,kz,dx,dz]=log.transform;
  for(const [id,[u,v]] of Object.entries(atlasMarkers)){
    const mark=geo.landmarks.find(l=>l.id===id);
    assert.ok(Math.abs(mark.x*kx+dx-u*log.sheet.width)<.02&&Math.abs(mark.z*kz+dz-v*log.sheet.height)<.02,id);
  }
  // Every mapped polygon is filled, and the only image is the sheet's own relief.
  assert.ok(log.fills.length>=geo.buildings.length+geo.water.length+geo.woods.length+geo.greens.length);
  assert.ok(log.strokes>=geo.paths.length*2);
  assert.deepEqual(log.images.map(d=>d.image),log.canvases);
  assert.deepEqual(log.images[0].at,[geo.dem.x,geo.dem.z,(geo.dem.cols-1)*geo.dem.step,(geo.dem.rows-1)*geo.dem.step]);
  assert.ok(log.labels.includes('Lake Waban'));
});

test('the ground is tinted by painted lawns, fields and woods instead of a photograph',()=>{
  const {fields,lawns}=groundPaintKinds(geo);
  assert.equal(fields.length,17);
  assert.deepEqual(lawns.map(f=>f.name).sort(),['Alexandra Botanical Garden','Alumnae Valley','H.H. Hunnewell Arboretum','Munger Meadow','Post Office Square','Severance Green']);
  assert.equal(paintGround(geo),null,'no canvas outside a browser');
  const scene=new T.Scene();buildTerrain(scene,geo);
  const land=scene.children.find(mesh=>mesh.name==='Wellesley campus terrain');
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
  land.material.onBeforeCompile(shader);
  assert.ok(shader.uniforms.groundPaint.value.isTexture);
  assert.deepEqual([...shader.uniforms.groundPaint.value.image.data],[128,128,128,255],'the neutral tone leaves the meadow unchanged');
  const [west,north,east,south]=geo.bounds;
  assert.deepEqual(shader.uniforms.paintBounds.value.toArray(),[west,north,east-west,south-north]);
  // The paint's tone multiplies the meadow, and also says which ground is mown (tests/seasons.test.mjs).
  assert.match(shader.fragmentShader,/vec3 paintTone=texture2D\(groundPaint,[^;]*;\s*(\/\/[^\n]*\s*)*diffuseColor\.rgb\*=paintTone\*/);
  assert.doesNotMatch(shader.fragmentShader,/aerial|surveyed/i);
  // In a browser the same call paints every polygon onto one canvas.
  const log=recordingCanvas(),previous=globalThis.document;
  globalThis.document={createElement:()=>log.sheet};
  try{
    const map=paintGround(geo,1024);
    assert.equal(map.image,log.sheet);assert.equal(map.flipY,false);assert.equal(map.colorSpace,T.NoColorSpace);
    assert.equal(log.sheet.width,1024);assert.equal(log.sheet.height,Math.round((south-north)*1024/(east-west)));
    assert.equal(log.fills[0],'rgba(128,128,128,1)');
    assert.ok(log.fills.length>2*(geo.woods.length+fields.length+lawns.length));
    assert.equal(log.images.length,0);
  }finally{globalThis.document=previous;}
});

test('Tower Court carries drawn stonework: carved spandrels and coursed limestone bays',()=>{
  const log=recordingCanvas(),previous=globalThis.document;
  globalThis.document={createElement:()=>{const canvas=log.sheet.ownerDocument.createElement();return canvas;}};
  try{
    const scene=new T.Scene(),tower=geo.buildings.find(b=>b.name==='Tower Court / Claflin Hall / Severance Hall');
    const parts=Object.fromEntries(['bricks','stone','trim','roofs'].map(key=>[key,new Batch()]));
    addTowerCourt(scene,tower,(x,z)=>sampleGrid(geo.dem,x,z),parts);
    const carved=scene.getObjectByName('Tower Court carved limestone spandrels');
    const coursed=scene.getObjectByName('Tower Court coursed limestone bays');
    // Two tower faces of three bays with four tiles each, and two gables of nine spandrels.
    assert.equal(carved.geometry.getAttribute('position').count,(2*3*4+2*9)*6);
    assert.equal(coursed.geometry.getAttribute('position').count,(2*3*2+2)*6);
    for(const mesh of [carved,coursed]){
      assert.ok(mesh.material.map.isCanvasTexture);
      assert.ok(log.canvases.includes(mesh.material.map.image),'the texture is a canvas painted here');
    }
    assert.equal(coursed.material.map.wrapS,T.RepeatWrapping);
    const uv=carved.geometry.getAttribute('uv');
    for(let i=0;i<uv.count;i++)assert.ok(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1);
    assert.equal(scene.getObjectByName('Tower Court photographed limestone bays'),undefined);
    assert.equal(log.images.length,0,'no image is drawn into the stonework');
  }finally{globalThis.document=previous;}
});

test('no imported photograph ships with the site',async()=>{
  const assets=await readdir(new URL('../dist/assets/',import.meta.url));
  assert.deepEqual(assets.filter(name=>/^(?:photo-|campus-aerial|tower-court-stonework|tower-court-west-spandrels)|\.(?:jpe?g|avif)$/.test(name)),[]);
  for(const file of ['index.html','field-guide/index.html','terrain.js','walk-map.js','tower-court.js','app.js']){
    const text=await readFile(new URL('../dist/'+file,import.meta.url),'utf8');
    assert.doesNotMatch(text,/campus-aerial|assets\/photo-|tower-court-stonework|tower-court-west-spandrels|guide-photo"><img[^>]+photo-/,file);
  }
  const guide=await readFile(new URL('../dist/field-guide/index.html',import.meta.url),'utf8');
  assert.match(guide,/commons\.wikimedia\.org\/wiki\/File:Tower_Court_complex_panorama/,'the reference link remains');
  assert.doesNotMatch(guide,/Daderot|Resized and converted to WebP|Detroit Publishing/);
});
