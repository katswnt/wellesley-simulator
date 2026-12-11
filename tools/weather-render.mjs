// Renders the rain alone, through the real sound engine, into memory, so that its level can be
// measured in `npm test` and saved for a person to hear. The rain is the recorded rain alone
// (owner, 11 December 2026), a looping bed at bedLevel.rain scaled by the plan. Node cannot
// decode the recording, so the wash worked out in code (voice 'rain' in dist/sound-voices.js),
// which the recording's pieces are levelled to, stands in for it. The plan decides the strength
// exactly as it does on a walk; the birds, the road and the water are left out.
import {createOfflineContext} from './offline-audio.mjs';
import {createSoundEngine} from '../dist/sound-engine.js';
import {soundPlan,rainStrength} from '../dist/sound-plan.js';
import {bedLevel} from '../dist/soundscape.js';
import {voices,renderVoice,seeded} from '../dist/sound-voices.js';

const open={shore:400,water:400,lake:400,road:6000,woods:0,loud:null};
// The plan for a sample from tools/sound-analysis.mjs: its weather, where the walker stands and the season.
export const weatherPlan=({weather=null,place={},season='summer',indoors=false})=>
  soundPlan({place:{...open,...place},weather:weather?.kind??null,rainfall:rainStrength(weather),season,indoors});

// Returns {channels, rate, plan}. volume is where the slider sits; left out, it is the default.
export function renderWeather(sample,{seconds=20,seed=2026,rate=48000,volume}={}){
  const context=createOfflineContext(seconds,rate),engine=createSoundEngine({makeContext:()=>context,store:null,page:null});
  if(volume!==undefined)engine.setVolume(volume);
  engine.wake();
  if(sample.indoors)engine.setShelter('indoors');
  const plan=weatherPlan(sample);
  if(plan.beds.rain>0){
    const samples=renderVoice('rain',seeded(seed)),held=context.createBuffer(samples.length,samples[0].length,voices.rain.rate);
    samples.forEach((channel,c)=>held.getChannelData(c).set(channel));
    const wash=context.createBufferSource(),level=context.createGain();
    wash.buffer=held;wash.loop=true;level.gain.value=plan.beds.rain*bedLevel.rain;
    wash.connect(level).connect(engine.outdoors);wash.start();
  }
  context.advance(seconds);
  return {channels:context.channels(),rate,plan};
}
