// Optional native rendering check for machines without a browser GPU.
// Install test-only modules outside the application:
//   npm install --prefix /tmp/wellesley-gpu node-gles-webgl2@0.5.2 @napi-rs/canvas@1.2.1
//   NODE_PATH=/tmp/wellesley-gpu/node_modules ANGLE_DEFAULT_PLATFORM=swiftshader node tools/render-test/bench-webgl.mjs
// Pass a directory argument to save PNGs; --paired profiles the High default spawn,
// with one warm-up and three GPU-finished frames of the actual game controller.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {performance} from 'node:perf_hooks';
import {createWorld} from '../../dist/world.js';
import {geo} from '../../dist/map-data.js';
import {places} from '../../dist/places.js';
import {createGame} from '../../dist/game.js';

const require = createRequire(import.meta.url);
const {createCanvas,ImageData,loadImage} = require('@napi-rs/canvas');
const {createWebGLRenderingContext} = require('node-gles-webgl2');
const mobile=process.argv.includes('--mobile');
const facadeViews=process.argv.includes('--exterior-lookouts');
const checkEntrances=process.argv.includes('--verify-entrances');
const width = facadeViews?600:mobile?390:720, height = facadeViews?360:mobile?690:405;
const paired = process.argv.includes('--paired');
const verifyViews = process.argv.includes('--verify-views');
const output = process.argv.slice(2).find(arg=>!arg.startsWith('--'));
if (output) mkdirSync(output,{recursive:true});

const native = createWebGLRenderingContext({width,height,majorVersion:3,minorVersion:0});
const deviceInfo = native.getExtension('WEBGL_debug_renderer_info');
console.log('Device', native.getParameter(deviceInfo.UNMASKED_RENDERER_WEBGL));
class WebGL2RenderingContext {}
globalThis.WebGL2RenderingContext = WebGL2RenderingContext;
globalThis.ImageData = ImageData;

// Supply decoded photographic textures through the same canvas upload path as
// painted windows. Wait for every local image before sampling the first frame.
const loadedImages=[];
const assetRoot=new URL('../../dist/',import.meta.url);
globalThis.Image=class LocalImage {
  constructor(){
    const canvas=createCanvas(1,1);
    Object.defineProperty(canvas,'src',{set(src){
      const url=new URL(src,assetRoot);
      if(url.protocol!=='file:'||!url.href.startsWith(assetRoot.href))throw Error('Unexpected image URL: '+url);
      const ready=loadImage(fileURLToPath(url)).then(image=>{
        canvas.width=image.width;canvas.height=image.height;
        canvas.getContext('2d').drawImage(image,0,0);
        canvas.onload?.();
      });
      loadedImages.push(ready);
    }});
    return canvas;
  }
};

// Native GLES handles typed-array uploads. Adapt the two DOM canvas overloads
// so painted facades and the player's decal reach it as their actual pixels.
function rgba(canvas) {
  const data = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
  return new Uint8Array(data.data.buffer,data.data.byteOffset,data.data.byteLength);
}
const gl = new Proxy(native,{
  set(context,key,value) {
    context[key] = value;
    return true;
  },
  get(context,key) {
    if (key === 'constructor') return WebGL2RenderingContext;
    if (key === 'texSubImage2D') return (...args) => {
      const image = args.at(-1);
      if (args.length !== 7 || !image?.getContext) return context.texSubImage2D(...args);
      const [target,level,x,y,format,type] = args;
      return context.texSubImage2D(target,level,x,y,image.width,image.height,format,type,rgba(image));
    };
    if (key === 'texImage2D') return (...args) => {
      const image = args.at(-1);
      if (args.length !== 6 || !image?.getContext) return context.texImage2D(...args);
      const [target,level,internal,format,type] = args;
      return context.texImage2D(target,level,internal,image.width,image.height,0,format,type,rgba(image));
    };
    const member = context[key];
    return typeof member === 'function' ? member.bind(context) : member;
  }
});
const canvas = {
  tagName:'CANVAS', width,height,clientWidth:width,clientHeight:height,style:{},
  setAttribute(){}, addEventListener(){}, removeEventListener(){},
  getContext(type) {return type === 'webgl2' ? gl : null;}
};
class Element extends EventTarget {
  constructor(){super(); this.style={};}
  append(){} remove(){} setAttribute(){}
}
globalThis.window = Object.assign(new Element(),{devicePixelRatio:1,matchMedia:()=>new Element()});
globalThis.self = {requestAnimationFrame(){},cancelAnimationFrame(){}};
globalThis.document = Object.assign(new Element(),{
  body:new Element(), createElement:name=>name==='canvas'?createCanvas(32,32):new Element(),
  createElementNS:()=>createCanvas(32,32)
});
globalThis.ResizeObserver = class {observe(){} disconnect(){}};

const start = performance.now();
const world = createWorld(canvas);
await Promise.all(loadedImages);
console.log('World construction and image decode, ms', Math.round(performance.now()-start), 'photographic textures',loadedImages.length);
const game = checkEntrances ? null : createGame(world);
if (paired || verifyViews) world.setQuality('high');
const shaderErrors = [];
world.renderer.debug.onShaderError = (gl,program,vertex,fragment) => {
  shaderErrors.push([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment)]);
};
function capture(name,elapsed) {
  const draw = t => {
    game.update(1/60,t);
    world.update(1/60,t);
    world.render();
    native.finish();
  };
  draw(elapsed);
  const samples = [];
  for (let i=0; i<(facadeViews?0:verifyViews?1:paired?3:5); i++) {
    const start = performance.now();
    draw(elapsed+(i+1)/60);
    samples.push(Math.round((performance.now()-start)*10)/10);
  }
  const pixels = new Uint8Array(width*height*4);
  native.readPixels(0,0,width,height,native.RGBA,native.UNSIGNED_BYTE,pixels);
  assert.equal(native.getError(),native.NO_ERROR,'WebGL error in '+name);
  assert.deepEqual(shaderErrors,[],'Shader errors in '+name+': '+JSON.stringify(shaderErrors));
  const shades = new Set();
  for (let p=0; p<pixels.length; p+=8) shades.add(pixels[p]*65536+pixels[p+1]*256+pixels[p+2]);
  assert.ok(shades.size>90,'Insufficient pixel variation in '+name);
  if (output) {
    const preview = createCanvas(width,height),ctx = preview.getContext('2d');
    const image = ctx.createImageData(width,height);
    for (let y=0; y<height; y++) {
      const row = y*width*4;
      image.data.set(pixels.subarray(row,row+width*4),(height-1-y)*width*4);
    }
    ctx.putImageData(image,0,0);
    writeFileSync(join(output,name+'.png'),preview.toBuffer('image/png'));
  }
  const {calls,triangles} = world.renderer.info.render;
  console.log(JSON.stringify({name,width:native.drawingBufferWidth,height:native.drawingBufferHeight,calls,triangles,fov:world.camera.fov,quality:world.quality,at:new Date().toISOString(),programs:world.renderer.info.programs.length,
    colors:shades.size,frameMs:samples,medianMs:[...samples].sort((a,b)=>a-b)[Math.floor(samples.length/2)]}));
}
try {
  if(checkEntrances){
    const {verifyEntrances}=await import('./verify-entrances.mjs');
    verifyEntrances(world);
  }else if(facadeViews){
    const {exteriorLookouts}=await import('../../dist/exterior-lookouts.js');
    world.setTime('day');
    game.setCamera('first-person',{persist:false});
    for(const [id,[x,z,tx,tz,pitch]] of Object.entries(exteriorLookouts)){
      world.setHistoricalWhitinHouse(id==='whitin-house');
      game.start({x,z,yaw:Math.atan2(tx-x,tz-z),pitch});
      game.update(1/60,25);
      world.update(1/60,25);
      await Promise.all(loadedImages);
      capture(id,25);
    }
  }else{
    if (!paired) capture('title',0);
    const views=paired ? [['galen-stone-tower','day']] :
      [['galen-stone-tower','day'],['lake-waban','dusk'],['whitin-observatory','night']];
    for (const [id,time] of views) {
      const place = geo.landmarks.find(p=>p.id===id);
      const [x,z] = place.arrival;
      const yaw=Math.atan2(place.x-x,place.z-z);
      game.start({x:place.x,z:place.z,yaw,pitch:places.find(p=>p.id===id)?.pitch??.18});
      world.setTime(time);
      capture(id,30);
    }
  }
} finally {
  game?.dispose();
  world.dispose();
  native.destroy();
}
