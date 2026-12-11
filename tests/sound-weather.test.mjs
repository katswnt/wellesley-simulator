import test from 'node:test';
import assert from 'node:assert/strict';
import {nextDrop,dropsPerSecond,dropLevels,dropPans,maxDrops} from '../dist/sound-weather.js';
import {createSoundEngine,gainFor} from '../dist/sound-engine.js';
import {createCarillon,carry} from '../dist/carillon.js';
import {callLevel} from '../dist/soundscape.js';
import {voices,renderVoice,seeded} from '../dist/sound-voices.js';
import {createOfflineContext} from '../tools/offline-audio.mjs';
import {renderWeather} from '../tools/weather-render.mjs';
import {weatherMeasures,weatherSamples,weatherLimits,outside,rms,peak,share,notes} from '../tools/sound-analysis.mjs';

const db=value=>20*Math.log10(value||1e-12);
// Each sample is rendered once, twenty seconds of it, and shared by the tests below.
const rendered=new Map();
function sound(name,options){
  const key=name+JSON.stringify(options??{});
  if(!rendered.has(key)){
    const made=renderWeather(weatherSamples.find(sample=>sample.name===name),options);
    rendered.set(key,{...made,measures:weatherMeasures(made.channels[0],made.rate)});
  }
  return rendered.get(key);
}

test('the offline context plays buffers, gains, pans, filters and ramps as a browser does',()=>{
  const rate=48000,context=createOfflineContext(2,rate);
  const tone=hertz=>{
    const buffer=context.createBuffer(1,rate/2,rate/2),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.sin(2*Math.PI*hertz*i/(rate/2));
    const source=context.createBufferSource();source.buffer=buffer;return source;
  };
  // A one-second tone, kept at half the context's rate, through a gain ramped from 0 to 1 and panned hard left.
  const source=tone(440),gain=context.createGain(),left=context.createStereoPanner();
  let ended=0;
  source.onended=()=>ended++;
  gain.gain.setValueAtTime(0,0);gain.gain.linearRampToValueAtTime(1,1);left.pan.value=-1;
  source.connect(gain).connect(left).connect(context.destination);source.start(0);
  // A low tone and a high one through a low-pass filter at 500 Hz, starting after the first has ended.
  const low=tone(100),high=tone(8000),filter=context.createBiquadFilter(),lowOut=context.createGain(),highOut=context.createGain();
  filter.type='lowpass';filter.frequency.value=500;filter.Q.value=0;
  low.connect(filter);high.connect(filter);filter.connect(context.destination);low.start(1.2);low.stop(1.5);high.start(1.6);
  context.advance(2);
  const [l,r]=context.channels(),piece=(c,from,to)=>c.subarray(Math.round(from*rate),Math.round(to*rate));
  assert.ok(Math.abs(peak(piece(l,.49,.51))-.5)<.02,'half way up the ramp the tone is at half height');
  assert.ok(peak(piece(l,.95,1))>.94&&peak(piece(l,1.01,1.19))===0,'the buffer lasts its second, whatever its own rate, and then is silent');
  assert.equal(peak(piece(r,0,1)),0,'panned hard left, nothing reaches the right');
  assert.equal(ended,1,'and its end is announced');
  assert.ok(Math.abs(db(peak(piece(l,1.3,1.5))))<1,'the filter passes 100 Hz');
  assert.ok(peak(piece(l,1.51,1.59))<1e-3,'a stopped source stops');
  assert.ok(db(peak(piece(l,1.7,2)))<-40,'and takes 8 kHz out: '+db(peak(piece(l,1.7,2))));
  assert.deepEqual(piece(l,1.3,1.5),piece(r,1.3,1.5),'a mono sound is heard the same on both sides');
  // A target is approached by 63 hundredths in one time constant; a loop goes round.
  const second=createOfflineContext(1,rate),loop=second.createBufferSource(),eased=second.createGain();
  loop.buffer=second.createBuffer(1,480,rate);loop.buffer.getChannelData(0).fill(1);loop.loop=true;
  eased.gain.value=0;eased.gain.setTargetAtTime(1,0,.1);loop.connect(eased).connect(second.destination);loop.start();
  second.advance(1);
  assert.ok(Math.abs(second.channels()[0][4800]-(1-Math.exp(-1)))<.01);
  assert.ok(second.channels()[0][47000]>.99);
});

test('a drop is chosen by where it lands, and most drops are faint',()=>{
  assert.equal(dropsPerSecond(0),0);
  assert.ok(dropsPerSecond(.3)>5&&dropsPerSecond(.3)<15,'a light rain: single drops');
  assert.ok(dropsPerSecond(.7)>40&&dropsPerSecond(.7)<80);
  assert.ok(dropsPerSecond(1)>=120,'a heavy rain: drops that run together');
  // The third of a second thrown ahead, and the drops still sounding, fit under the limit.
  assert.ok(dropsPerSecond(1)*(.3+.06)<maxDrops);
  const random=seeded(12),count=(on,n=4000)=>{
    const seen={kind:{},level:Array(dropLevels.length).fill(0),pan:Array(dropPans.length).fill(0),speeds:[]};
    for(let i=0;i<n;i++){const d=nextDrop(random,on);seen.kind[d.kind]=(seen.kind[d.kind]||0)+1;seen.level[d.level]++;seen.pan[d.pan]++;seen.speeds.push(d.speed);}
    return seen;
  };
  const ground=count({}),shore=count({water:.6}),trees=count({leaves:.7}),both=count({water:.3,leaves:.3});
  assert.deepEqual(Object.keys(ground.kind),['drop']);
  assert.ok(Math.abs(shore.kind.plink/4000-.6)<.04&&!shore.kind.drip);
  assert.ok(Math.abs(trees.kind.drip/4000-.7)<.04&&!trees.kind.plink);
  assert.ok(both.kind.plink>900&&both.kind.drip>900&&both.kind.drop>1300);
  assert.ok(ground.level[0]>ground.level[1]&&ground.level[1]>ground.level[3],'far more faint drops than loud ones');
  assert.ok(ground.level.every(n=>n>300));
  assert.ok(ground.pan.every(n=>n>650&&n<950),'from every side alike');
  assert.ok(Math.min(...ground.speeds)>=.8&&Math.max(...ground.speeds)<=1.25&&new Set(ground.speeds).size>3900,'each at its own pitch');
});

test('twenty seconds of each rain measure as weather, not as a hiss',()=>{
  for(const sample of weatherSamples){
    const {measures}=sound(sample.name),wrong=sample.limits.flatMap(name=>outside(measures,weatherLimits[name]));
    assert.deepEqual(wrong,[],sample.name+' measured '+JSON.stringify(measures));
  }
});

test('the measures tell a hiss from rain: the old hissing rain fails them',()=>{
  // The old rain: a hiss from 1.2 to 8.5 kHz.
  const rate=48000,random=seeded(1),rain=new Float32Array(rate*20);
  let a=0,b=0;
  for(let i=0;i<rain.length;i++){
    const w=random()*2-1;
    a+=.67*(w-a);b+=.15*(a-b);rain[i]=(a-b)*.04;
  }
  const oldRain=weatherMeasures(rain,rate);
  const failed=(measures,limits)=>outside(measures,limits).map(line=>line.split(' ')[0]);
  const rainFails=failed(oldRain,{...weatherLimits.rain,...weatherLimits.lightRain});
  for(const name of ['centre','above6k','crestDb'])assert.ok(rainFails.includes(name),'a hiss fails on '+name+': '+JSON.stringify(oldRain));
  assert.ok(oldRain.crestDb<15&&oldRain.gaps===0&&oldRain.depthDb<1);
  // A pure hiss is flat; nothing here is.
  const hiss=Float32Array.from({length:rate*5},()=>random()*2-1);
  assert.ok(weatherMeasures(hiss,rate).flatness>.9);
  for(const sample of weatherSamples)assert.ok(sound(sample.name).measures.flatness<.05,sample.name);
});

test('a dry day renders no weather at all: not a quiet hiss, nothing',()=>{
  for(const weather of [null,{kind:'snow'},{kind:null,wind:38}])assert.equal(peak(renderWeather({weather},{seconds:5}).channels[0]),0,JSON.stringify(weather));
});

test('the same seed renders the same weather, and both ears hear it differently',()=>{
  const first=renderWeather(weatherSamples.find(s=>s.name==='rain-steady'),{seconds:4,seed:5}),again=renderWeather(weatherSamples.find(s=>s.name==='rain-steady'),{seconds:4,seed:5});
  assert.deepEqual(first.channels[0],again.channels[0]);
  const [left,right]=sound('rain-heavy').channels;
  let both=0,l=0,r=0;
  for(let i=0;i<left.length;i++){both+=left[i]*right[i];l+=left[i]*left[i];r+=right[i]*right[i];}
  assert.ok(Math.abs(both)/Math.sqrt(l*r)<.6,'a heavy rain is not the same on both sides');
  assert.ok(Math.abs(db(Math.sqrt(l/r)))<3,'and leans to neither side');
});

test('rain is a wash with drops over it: a few a second when light, running together when heavy',()=>{
  const light=sound('rain-light'),steady=sound('rain-steady'),heavy=sound('rain-heavy');
  assert.ok(light.drops.length/20<15&&heavy.drops.length/20>100);
  assert.ok(heavy.mostDrops<=maxDrops);
  assert.ok(light.measures.crestDb>heavy.measures.crestDb+3,'single drops stand out most in a light rain');
  assert.ok(light.measures.rmsDb<steady.measures.rmsDb-4&&steady.measures.rmsDb<heavy.measures.rmsDb-1,'and a harder rain is louder');
  let gapsBefore=1;
  for(const name of ['rain-light','rain-steady','rain-heavy']){
    const sample=weatherSamples.find(s=>s.name===name);
    const drops=renderWeather(sample,{seconds:10,only:'drops'}).channels[0],wash=renderWeather(sample,{seconds:10,only:'wash'}).channels[0];
    // The wash is the body of the rain. Without it the drops alone were a shower of clicks, like
    // pebbles (owner, 11 December 2026); far over them, it would be a hiss.
    const over=db(rms(wash))-db(rms(drops));
    assert.ok(over>3&&over<14,`${name}: the wash is ${over.toFixed(1)} dB over the drops`);
    const dark=weatherMeasures(wash,48000),alone=weatherMeasures(drops,48000);
    assert.ok(dark.centre<800&&dark.above2k<.06,'and it is dark: centred at '+dark.centre);
    assert.ok(alone.gaps<gapsBefore,'the drops come closer together as it rains harder');gapsBefore=alone.gaps;
    if(name==='rain-light')assert.ok(alone.gaps>.5,'in a light rain they fall one by one');
  }
});

test('a raindrop lands softly: it swells in over milliseconds, not in a click',()=>{
  for(let seed=1;seed<=8;seed++){
    // The energy of its first millisecond against its loudest millisecond.
    const drop=renderVoice('drop',seeded(seed))[0],ms=Math.round(voices.drop.rate*.001);
    const level=at=>rms(drop.subarray(at,at+ms));
    let most=0;for(let at=0;at+ms<=drop.length;at+=ms>>2)most=Math.max(most,level(at));
    assert.ok(level(0)<.5*most,`drop ${seed}: its first millisecond is ${(level(0)/most).toFixed(2)} of its loudest`);
  }
});

test('rain sounds different on the lake and under trees in leaf',()=>{
  const open=sound('rain-steady').measures,lake=sound('rain-on-the-lake'),trees=sound('rain-under-trees');
  const kinds=made=>{const n={};for(const [kind] of made.drops)n[kind]=(n[kind]||0)+1;return n;};
  assert.ok(kinds(lake).plink>kinds(lake).drop&&!kinds(lake).drip);
  assert.ok(kinds(trees).drip>kinds(trees).drop&&!kinds(trees).plink);
  const dropCentre=name=>weatherMeasures(renderWeather(weatherSamples.find(s=>s.name===name),{seconds:10,only:'drops'}).channels[0],48000).centre;
  assert.ok(dropCentre('rain-under-trees')<dropCentre('rain-steady')-300,'drops on leaves are duller');
  // A drop on water rings at a pitch; a drop on the ground is a splat with none.
  const ringing=kind=>{let most=0;for(const seed of [1,2,3,4]){const made=renderVoice(kind,seeded(seed))[0];most+=notes(made,voices[kind].rate,{least:.008}).reduce((a,n)=>a+n.end-n.start,0);}return most/4;};
  assert.ok(ringing('plink')>ringing('drop'),'the ring of a bubble outlasts a splat');
});

test('at the default volume the rain is gentle and leaves room for birds and the carillon',()=>{
  assert.equal(gainFor(.5),1);
  const heavy=sound('rain-heavy'),steady=sound('rain-steady');
  assert.ok(heavy.measures.rmsDb<-38&&heavy.measures.peakDb<-17,'a heavy rain: '+heavy.measures.rmsDb+' dB, peaks '+heavy.measures.peakDb);
  assert.ok(steady.measures.rmsDb<-42);
  // At the top of the slider nothing clips.
  const loudest=heavy.measures.peakDb+db(gainFor(1));
  assert.ok(loudest<-4,'full volume peaks at '+loudest+' dB');
  // A robin forty metres off, as the soundscape plays it, against the part of each sound in the robin's own range.
  const robin=renderVoice('robin',seeded(3))[0],sung=notes(robin,voices.robin.rate,{gap:.15});
  const song=db(rms(robin.subarray(Math.round(sung[0].start*32000),Math.round(sung[0].end*32000)))*callLevel.robin*25/(25+40));
  const inRange=made=>made.measures.rmsDb+10*Math.log10(share(made.channels[0],made.rate,1700,4200)||1e-12);
  assert.ok(song>inRange(heavy)+6,`a robin (${song.toFixed(1)} dB) stands clear of a heavy rain in its range (${inRange(heavy).toFixed(1)} dB)`);
  // The carillon from 150 metres, its first four notes, against a heavy rain.
  const context=createOfflineContext(4),engine=createSoundEngine({makeContext:()=>context,store:null,page:null});
  const carillon=createCarillon({tower:{x:0,z:0},makeContext:engine.unlock,output:()=>engine.outdoors});
  carillon.play();carillon.hear(150,0);
  for(let t=0;t<4;t+=.05){carillon.hear(150,0);context.advance(.05);}
  const bells=db(rms(context.channels()[0].subarray(48000)));
  assert.ok(carry(150)<.35);
  assert.ok(bells>heavy.measures.rmsDb+6,`the bells at 150 m (${bells.toFixed(1)} dB) carry over a heavy rain (${heavy.measures.rmsDb.toFixed(1)} dB)`);
});
