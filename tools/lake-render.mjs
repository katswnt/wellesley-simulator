// Renders the lake's water through the real soundscape into memory, so that it can be measured
// in `npm test` and saved for a person to hear (owner, 11 December 2026: "the lake sounds are
// weird"). The soundscape chooses and places every sound as it does on a walk; the birds, the
// road and the frogs are left out unless asked for.
//
//   node tools/lake-render.mjs <folder outside the repository> [prefix]
//
// renders the shipped recordings (decoded with ffmpeg) at the bank, ten, twenty and thirty metres
// back, at the end of the rowing dock and with the head under the surface off the bank, writes <prefix>-<place>.wav for each, a scene with a robin for the level
// against the birds, and prints the measures of tools/sound-analysis.mjs. Node cannot decode the
// recordings itself, so the tests pass stand-in pieces as `pieces`.
import {createOfflineContext} from './offline-audio.mjs';
import {createSoundEngine} from '../dist/sound-engine.js';
import {createSoundscape} from '../dist/soundscape.js';
import {seeded} from '../dist/sound-voices.js';

// Where the lake is heard, as sound-places.js reports them on the Lake Waban shore below Tower
// Court (the bank at x -213, z 198, and stepping straight back from it) and at the end of the
// south rowing dock by the Boathouse (x -425, z 95.5). toShore is the way to the water.
const away={road:6000,woods:.05,loud:null,lake:8};
export const lakePlaces={
  bank:{...away,water:8.4,shore:.3,over:0,toShore:[-.71,.71]},
  back5:{...away,water:11.4,shore:4.9,over:0,toShore:[-.71,.71]},
  back10:{...away,water:14.5,shore:9.4,over:0,toShore:[-.71,.71]},
  back20:{...away,water:21.4,shore:18.6,over:0,toShore:[-.71,.71]},
  back30:{...away,water:29.1,shore:28,over:0,toShore:[-.71,.71]},
  back40:{...away,water:37.7,shore:37.4,over:0,toShore:[-.71,.71]},
  dock:{...away,water:0,lake:0,shore:15.1,over:1,toShore:null},
  lawn:{shore:400,water:400,lake:400,road:6000,woods:.2,loud:null,over:0,toShore:null}
};

// Returns {channels, rate, plan, sounds}. place is one of lakePlaces or like them; pieces, if
// given, are the recorded pieces of the water as mono Float32Arrays at pieceRate, which the
// soundscape is handed as decoded recordings. birds lets the songbirds sing, at noon in spring;
// mix is where the Water and rain slider sits; under puts the walker's head under the surface.
export async function renderLake({place=lakePlaces.bank,seconds=40,seed=2026,rate=16000,pieces=null,pieceRate=44100,birds=false,volume,mix,move='ground',under=false}={}){
  const context=createOfflineContext(seconds,rate),engine=createSoundEngine({makeContext:()=>context,store:null,page:null});
  if(volume!==undefined)engine.setVolume(volume);
  engine.setBirdActivity(birds?1:0);
  engine.wake();
  if(mix!==undefined)engine.setMix('water',mix);
  const decoded=new Map();
  if(pieces)context.decodeAudioData=bytes=>{
    const samples=pieces[bytes.index],buffer=context.createBuffer(1,samples.length,pieceRate);
    buffer.getChannelData(0).set(samples);decoded.set(bytes.index,buffer);
    return Promise.resolve(buffer);
  };
  const recordings=pieces?{water:pieces.map((_,i)=>({file:'piece-'+i}))}:{};
  const sounds=[];
  const scape=createSoundscape({engine,random:seeded(seed),clock:()=>Date.UTC(2027,4,12,16)+context.currentTime*1000,season:{name:birds?'spring':'winter',early:false},
    onSound:(kind,when)=>sounds.push([kind,when]),recordings,load:file=>Promise.resolve({index:Number(file.split('-')[1])}),
    places:{at(x,z,out){return Object.assign(out,place);}}});
  scape.setTime(birds?'day':'night',{hour:birds?12.5:22});
  scape.hear({x:0,z:0,yaw:0,move:under?'swim':move,underwater:under,active:true});
  // The pieces are decoded the first time the water is wanted; nothing sounds before that.
  scape.update(1);
  await new Promise(resolve=>setTimeout(resolve,0));
  const step=1/30;
  for(let t=0;t<seconds-1e-9;t+=step){scape.update(step);context.advance(step);}
  const plan=JSON.parse(JSON.stringify(scape.plan));
  scape.dispose();
  return {channels:context.channels(),rate,plan,sounds};
}

if(import.meta.url===`file://${process.argv[1]}`){
  const [{execFileSync},{mkdir,writeFile},{join,resolve,sep}]=await Promise.all([import('node:child_process'),import('node:fs/promises'),import('node:path')]);
  const {lakeMeasures,wav,envelope,earShareDb}=await import('./sound-analysis.mjs');
  const {recordings}=await import('../dist/sound-recordings.js');
  const out=process.argv[2],prefix=process.argv[3]??'lake';
  if(!out)throw new Error('Name a folder outside the repository for the WAV files');
  const root=resolve(import.meta.dirname,'..');
  if(resolve(out).startsWith(root+sep))throw new Error('The WAV files must not be written inside the repository');
  await mkdir(out,{recursive:true});
  const decode=file=>{const bytes=execFileSync('ffmpeg',['-v','error','-i',join(root,'dist',file),'-ac','1','-ar','44100','-f','f32le','-'],{maxBuffer:1<<28});return new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4).slice();};
  const pieces=recordings.water.map(({file})=>decode(file));
  const round=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='number'?Math.round(v*1000)/1000:v]));
  const db=v=>20*Math.log10(v||1e-12);
  const levels={};
  for(const name of ['bank','back10','back20','back30','dock','under']){
    const {channels,rate,plan}=await renderLake({place:lakePlaces[name==='under'?'bank':name],under:name==='under',seconds:150,rate:24000,pieces});
    await writeFile(join(out,`${prefix}-${name}.wav`),wav(channels.map(c=>c.subarray(0,rate*60)),rate));
    const m=lakeMeasures(channels,rate,{to:60});levels[name]=m.heardDb;
    console.log(JSON.stringify({place:name,water:Math.round(plan.beds.water*1000)/1000,deep:plan.beds.deep,...round(m)}));
  }
  // The songbirds on a spring noon with nobody near the water: the loudness of a call while it sounds.
  const birds=await renderLake({place:lakePlaces.lawn,seconds:90,rate:24000,birds:true});
  const loud=envelope(birds.channels[0],birds.rate,.4).filter(v=>v>1e-4).sort();
  const bird=db(loud[Math.floor(loud.length*.5)])+earShareDb(birds.channels[0],birds.rate);
  console.log(JSON.stringify({birdsMedianCallDb:Math.round(bird*10)/10,waterAtBankDb:Math.round(levels.bank*10)/10,underBirdsDb:Math.round((bird-levels.bank)*10)/10}));
  // The bank with the birds, for a person to hear the balance.
  const both=await renderLake({place:lakePlaces.bank,seconds:60,rate:24000,pieces,birds:true});
  await writeFile(join(out,`${prefix}-bank-with-birds.wav`),wav(both.channels,both.rate));
}
