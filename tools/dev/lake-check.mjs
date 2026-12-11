// Renders the lake's water in headless Chromium with the shipped recordings, as a visitor's
// browser decodes and plays them, and measures it (owner, 11 December 2026: "the lake sounds are
// weird"). tools/lake-render.mjs does the same in Node for the tests, where the recordings
// cannot be decoded; this is the check that the browser hears what the tests measure.
//
//   PLAYWRIGHT_MODULE=/path/to/playwright/index.js node tools/dev/lake-check.mjs <folder outside the repository> [prefix] [commit]
//
// The real soundscape plays the water at the bank, twenty metres back and at the end of the
// rowing dock (the places in tools/lake-render.mjs) for a minute and a half each; each render is
// saved as <prefix>-<place>.wav and held to lakeLimits in tools/sound-analysis.mjs. Each shipped
// piece is also played round twice as the old bed played it, and the step where it joins is
// measured. Given a commit, the modules are served as they were at that commit, to measure the
// lake before a change.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join,extname,resolve,sep} from 'node:path';
import {lakeMeasures,lakeLimits,outside,wav,stepOverSound} from '../sound-analysis.mjs';
import {lakePlaces} from '../lake-render.mjs';

const [out,prefix='lake',commit]=process.argv.slice(2);
if(!out)throw new Error('Name a folder outside the repository for the WAV files');
const repo=resolve(import.meta.dirname,'../..'),root=join(repo,'dist');
if(resolve(out).startsWith(repo+sep))throw new Error('The WAV files must not be written inside the repository');
await mkdir(out,{recursive:true});
const playwright=await import(process.env.PLAYWRIGHT_MODULE||'playwright'),chromium=playwright.chromium??playwright.default.chromium;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const page=await browser.newPage();
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const types={'.js':'application/javascript','.mp3':'audio/mpeg'};
await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Lake check</title>'});
  const file=resolve(join(root,url.pathname)),type=types[extname(file)];
  if(!file.startsWith(root+sep)||!type)return route.abort();
  try{
    const body=commit&&type==='application/javascript'?execFileSync('git',['show',`${commit}:dist${url.pathname}`],{cwd:repo,maxBuffer:1<<26}):await readFile(file);
    return route.fulfill({contentType:type,body});
  }catch{return route.abort();}
});
await page.goto('https://campus.test/');
await page.evaluate(async()=>{
  const [{createSoundEngine},{createSoundscape,withoutPadding},{seeded},{recordings}]=await Promise.all(
    ['sound-engine','soundscape','sound-voices','sound-recordings'].map(name=>import('/'+name+'.js')));
  const rate=24000;
  const packed=buffer=>Array.from({length:buffer.numberOfChannels},(_,c)=>{
    const bytes=new Uint8Array(buffer.getChannelData(c).buffer);
    let text='';
    for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode.apply(null,bytes.subarray(i,i+32768));
    return btoa(text);
  });
  // Each shipped piece of the water, decoded as the page decodes it, played round twice.
  window.loopPieces=async()=>Promise.all(recordings.water.map(async({file})=>{
    const decoder=new OfflineAudioContext(1,1,44100),bytes=await (await fetch('/'+file)).arrayBuffer();
    const piece=withoutPadding(decoder,await decoder.decodeAudioData(bytes));
    const context=new OfflineAudioContext(1,piece.length*2,piece.sampleRate),source=context.createBufferSource();
    source.buffer=piece;source.loop=true;source.connect(context.destination);source.start();
    return {file,join:piece.length,channels:packed(await context.startRendering()),rate:piece.sampleRate};
  }));
  // The water through the real soundscape, stepped thirty times a second while the context renders.
  window.renderLake=async({place,seconds,seed})=>{
    const context=new OfflineAudioContext(2,seconds*rate,rate),engine=createSoundEngine({makeContext:()=>context,store:null,page:null});
    context.resume=()=>Promise.resolve();
    await engine.wake();
    delete context.resume;
    engine.setBirdActivity(0);
    const scape=createSoundscape({engine,random:seeded(seed),clock:()=>Date.UTC(2027,0,12,3)+context.currentTime*1000,season:{name:'winter',early:false},
      places:{at(x,z,out){return Object.assign(out,place);}}});
    scape.setTime('night',{hour:22});
    scape.hear({x:0,z:0,yaw:0,move:'ground',active:true});
    // The pieces are fetched and decoded the first time the water is wanted.
    scape.update(1);
    for(let k=0;k<100&&!scape.sounding;k++){await new Promise(r=>setTimeout(r,50));scape.update(.25);}
    const step=1/30;
    for(let k=1;k<seconds*30;k++)context.suspend(k*step).then(()=>{scape.update(step);context.resume();});
    const rendered=await context.startRendering();
    scape.dispose();
    return packed(rendered);
  };
});
const unpack=text=>{const bytes=Buffer.from(text,'base64');return new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4).slice();};
const round=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='number'?Math.round(v*1000)/1000:v]));

let failed=0;
for(const {file,join:at,channels,rate} of await page.evaluate(()=>window.loopPieces())){
  const samples=unpack(channels[0]);
  // The step across the join against the steps around it.
  let most=0;for(let i=Math.max(1,at-rate);i<Math.min(samples.length,at+rate);i++)if(Math.abs(i-at)>2)most=Math.max(most,Math.abs(samples[i]-samples[i-1]));
  console.log(JSON.stringify({piece:file,joinStep:Math.round(Math.abs(samples[at]-samples[at-1])*1e4)/1e4,largestStepNearby:Math.round(most*1e4)/1e4,stepOverSound:Math.round(stepOverSound(samples)*1000)/1000}));
}
for(const name of ['bank','back20','dock']){
  const channels=(await page.evaluate(([place,seconds,seed])=>window.renderLake({place,seconds,seed}),[lakePlaces[name],90,2026])).map(unpack);
  const measures=lakeMeasures(channels,24000,{to:44}),wrong=name==='back20'||measures.rmsDb<-200?[]:outside(measures,lakeLimits);
  await writeFile(join(out,`${prefix}-chromium-${name}.wav`),wav(channels,24000));
  failed+=wrong.length;
  console.log(JSON.stringify({place:name,ok:!wrong.length,...round(measures),...(wrong.length?{wrong}:{})}));
}
await browser.close();
if(errors.length){console.log('Page errors: '+errors.join(' | '));failed++;}
console.log(failed?`FAILED: ${failed} problem(s).`:'The lake measured as described.');
process.exit(failed?1:0);
