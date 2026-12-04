// Renders wind or rain alone, through the real sound engine and dist/sound-weather.js, into
// memory, so that it can be measured in `npm test` and saved for a person to hear. The plan
// decides the strengths exactly as it does on a walk; only the birds, the road and the water
// are left out, so that what is measured is the weather.
import {createOfflineContext} from './offline-audio.mjs';
import {createSoundEngine} from '../dist/sound-engine.js';
import {createWind,createRain} from '../dist/sound-weather.js';
import {soundPlan,windStrength,rainStrength} from '../dist/sound-plan.js';
import {bedLevel,variants} from '../dist/soundscape.js';
import {voices,renderVoice,seeded} from '../dist/sound-voices.js';

const open={shore:400,water:400,lake:400,road:6000,woods:0,loud:null};
// The plan for a sample from tools/sound-analysis.mjs: its weather, where the walker stands and the season.
export const weatherPlan=({weather=null,place={},season='summer',indoors=false})=>
  soundPlan({place:{...open,...place},weather:weather?.kind??null,wind:windStrength(weather),rainfall:rainStrength(weather),season,indoors});

// Returns {channels, rate, plan, drops, mostDrops}. volume is where the slider sits; left out,
// it is the default. `only` renders one part of the rain by itself: its 'drops' or its 'wash'.
// The weather is stepped thirty times a second, as a page's frames would step it.
export function renderWeather(sample,{seconds=20,seed=2026,rate=48000,volume,only=null}={}){
  const context=createOfflineContext(seconds,rate),engine=createSoundEngine({makeContext:()=>context,store:null,page:null});
  if(volume!==undefined)engine.setVolume(volume);
  engine.wake();
  if(sample.indoors)engine.setShelter('indoors');
  const plan=weatherPlan(sample),random=seeded(seed),voice=seeded(seed+1),made=new Map(),thrown=[];
  // As many renderings of each voice as a walk keeps, chosen among as a walk chooses. They are
  // made from a stream of their own, so that the gusts and the drops fall the same way whatever is rendered.
  const buffer=kind=>{
    if(!made.has(kind))made.set(kind,Array.from({length:variants(kind)},()=>{
      const samples=renderVoice(kind,voice),held=context.createBuffer(samples.length,samples[0].length,voices[kind].rate);
      samples.forEach((channel,c)=>held.getChannelData(c).set(channel));
      return held;
    }));
    const list=made.get(kind);
    return list[Math.floor(voice()*list.length)];
  };
  const wind=plan.wind>.01?createWind({context,out:engine.outdoors,buffer,random}):null;
  const rain=plan.rain>0&&only!=='wash'?createRain({context,out:engine.outdoors,buffer,random,onDrop:(kind,when)=>thrown.push([kind,when])}):null;
  if(plan.beds.rain>0&&only!=='drops'){
    const wash=context.createBufferSource(),level=context.createGain();
    wash.buffer=buffer('rain');wash.loop=true;level.gain.value=plan.beds.rain*bedLevel.rain;
    wash.connect(level).connect(engine.outdoors);wash.start();
  }
  let most=0;
  for(let frame=0;frame<seconds*30;frame++){
    const now=context.currentTime;
    wind?.steer(now,plan.wind,plan.leaves);
    rain?.steer(now,plan.rainfall,plan.rain,plan.drops);
    if(rain)most=Math.max(most,rain.live(now));
    context.advance(1/30);
  }
  return {channels:context.channels(),rate,plan,drops:thrown,mostDrops:most};
}
