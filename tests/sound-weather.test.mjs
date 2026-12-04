import test from 'node:test';
import assert from 'node:assert/strict';
import {createGusts,windFrame,nextDrop,dropsPerSecond,dropLevels,dropPans,maxDrops} from '../dist/sound-weather.js';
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

test('gusts swell and fall over several seconds, at no fixed interval, with lulls between',()=>{
  for(const strength of [.3,.8]){
    const gust=createGusts(seeded(4)),values=[];
    for(let t=0;t<600;t+=.1)values.push(gust(t,strength));
    assert.ok(values.every(v=>v>=0&&v<=1));
    // A gust is a rise above .5 from a lull below .3.
    const starts=[];
    let low=true;
    values.forEach((v,i)=>{if(low&&v>.5){starts.push(i*.1);low=false;}else if(v<.3)low=true;});
    const apart=starts.slice(1).map((t,i)=>t-starts[i]),mean=apart.reduce((a,b)=>a+b,0)/apart.length;
    const spread=Math.sqrt(apart.reduce((a,b)=>a+(b-mean)**2,0)/apart.length);
    assert.ok(mean>4&&mean<12,`a gust every ${mean.toFixed(1)} s at strength ${strength}`);
    assert.ok(spread/mean>.25,'irregular: the gaps between gusts vary by '+(spread/mean).toFixed(2)+' of their mean');
    assert.ok(Math.min(...apart)>2&&Math.max(...apart)>2.5*Math.min(...apart));
    assert.ok(values.filter(v=>v<.25).length/values.length>.2,'a fifth of the time or more is lull');
    assert.ok(values.filter(v=>v>.6).length/values.length>.08,'and gusts reach well up');
    // No step is a jump: a tenth of a second never moves it by more than a sixth.
    assert.ok(values.every((v,i)=>i===0||Math.abs(v-values[i-1])<.16));
  }
  const again=createGusts(seeded(4)),other=createGusts(seeded(5)),first=createGusts(seeded(4));
  const run=g=>Array.from({length:200},(_,i)=>g(i*.2,.5));
  assert.deepEqual(run(again),run(first),'the same seed gives the same gusts');
  assert.notDeepEqual(run(other),run(createGusts(seeded(4))));
  // A hard wind leaves shorter lulls than a light one.
  const lull=strength=>{const g=createGusts(seeded(9));let n=0;for(let t=0;t<900;t+=.1)if(g(t,strength)<.2)n++;return n;};
  assert.ok(lull(1)<lull(.1));
});

test('a moment of wind: silent in a calm, louder and higher at the top of a gust, moaning only when strong',()=>{
  assert.deepEqual([windFrame(0,1,1).body,windFrame(0,1,1).howl,windFrame(0,1,1).rustle],[0,0,0],'no wind, no sound, not even in the trees');
  for(const strength of [.2,.5,1]){
    const lull=windFrame(strength,0,1),half=windFrame(strength,.5,1),top=windFrame(strength,1,1);
    assert.ok(lull.body<half.body&&half.body<top.body&&top.body<=1);
    assert.ok(lull.body<top.body/3.5,'a lull is far quieter than a gust');
    assert.ok(lull.hertz<half.hertz&&half.hertz<top.hertz,'the tone rises as the gust builds');
    assert.ok(lull.hertz>=150&&top.hertz<=1050,'and stays low: '+top.hertz);
    assert.ok(lull.rustle<top.rustle/10,'leaves answer a gust and are all but still between');
    assert.equal(windFrame(strength,1,0).rustle,0,'no leaves, no rustle');
  }
  assert.ok(windFrame(1,1).body>3*windFrame(.3,1).body,'a gale is far louder than a breeze');
  assert.equal(windFrame(.3,1).howl,0);
  assert.ok(windFrame(1,1).howl>0&&windFrame(1,.3).howl<windFrame(1,1).howl/20,'the moan belongs to the tops of hard gusts');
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

test('twenty seconds of each wind and each rain measure as weather, not as a hiss',()=>{
  for(const sample of weatherSamples){
    const {measures}=sound(sample.name),wrong=sample.limits.flatMap(name=>outside(measures,weatherLimits[name]));
    assert.deepEqual(wrong,[],sample.name+' measured '+JSON.stringify(measures));
  }
});

test('the measures tell a hiss from weather: the old steady wind and the old rain both fail them',()=>{
  // The old wind: random steps pulled back toward zero, at one level. The old rain: a hiss from 1.2 to 8.5 kHz.
  const rate=48000,random=seeded(1),wind=new Float32Array(rate*20),rain=new Float32Array(rate*20);
  let was=0,a=0,b=0;
  for(let i=0;i<wind.length;i++){
    was=(was+random()*.05-.025)/1.022;wind[i]=was*.28;
    const w=random()*2-1;
    a+=.67*(w-a);b+=.15*(a-b);rain[i]=(a-b)*.04;
  }
  const oldWind=weatherMeasures(wind,rate),oldRain=weatherMeasures(rain,rate);
  const failed=(measures,limits)=>outside(measures,limits).map(line=>line.split(' ')[0]);
  assert.deepEqual(failed(oldWind,weatherLimits.wind),['flatness','above2k','above6k','depthDb','swellsPerSecond','heard.above2k']);
  assert.ok(oldWind.depthDb<2&&oldWind.swellsPerSecond===0,'it never moved');
  const rainFails=failed(oldRain,{...weatherLimits.rain,...weatherLimits.lightRain});
  for(const name of ['centre','above6k','crestDb','gaps'])assert.ok(rainFails.includes(name),'a hiss fails on '+name+': '+JSON.stringify(oldRain));
  assert.ok(oldRain.crestDb<15&&oldRain.gaps===0&&oldRain.depthDb<1);
  // A pure hiss is flat; nothing here is.
  const hiss=Float32Array.from({length:rate*5},()=>random()*2-1);
  assert.ok(weatherMeasures(hiss,rate).flatness>.9);
  for(const sample of weatherSamples)assert.ok(sound(sample.name).measures.flatness<.05,sample.name);
});

test('a calm is silent, and the wind is louder the harder it blows',()=>{
  const calm=renderWeather({weather:{wind:2}},{seconds:5});
  assert.equal(peak(calm.channels[0]),0,'not a quiet hiss: nothing');
  const level=name=>sound(name).measures.rmsDb;
  assert.ok(level('wind-light')<level('wind-breezy')&&level('wind-breezy')<level('wind-gusty')-5);
  assert.ok(level('wind-light')<-42,'a clear day’s breeze is faint: '+level('wind-light'));
});

test('the same seed renders the same weather, and both ears hear it differently',()=>{
  const first=renderWeather(weatherSamples.find(s=>s.name==='rain-steady'),{seconds:4,seed:5}),again=renderWeather(weatherSamples.find(s=>s.name==='rain-steady'),{seconds:4,seed:5});
  assert.deepEqual(first.channels[0],again.channels[0]);
  for(const name of ['wind-gusty','rain-heavy']){
    const [left,right]=sound(name).channels;
    let both=0,l=0,r=0;
    for(let i=0;i<left.length;i++){both+=left[i]*right[i];l+=left[i]*left[i];r+=right[i]*right[i];}
    assert.ok(Math.abs(both)/Math.sqrt(l*r)<.6,name+' is not the same on both sides');
    assert.ok(Math.abs(db(Math.sqrt(l/r)))<3,name+' leans to neither side');
  }
});

test('rain is made of drops: a few a second when light, running together when heavy, over a wash far quieter than they are',()=>{
  const light=sound('rain-light'),steady=sound('rain-steady'),heavy=sound('rain-heavy');
  assert.ok(light.drops.length/20<15&&heavy.drops.length/20>100);
  assert.ok(heavy.mostDrops<=maxDrops);
  assert.ok(light.measures.gaps>steady.measures.gaps&&steady.measures.gaps>heavy.measures.gaps);
  assert.ok(light.measures.crestDb>heavy.measures.crestDb+4,'single drops stand far above the average');
  assert.ok(light.measures.rmsDb<steady.measures.rmsDb-4&&steady.measures.rmsDb<heavy.measures.rmsDb-1,'and a harder rain is louder');
  for(const name of ['rain-light','rain-steady','rain-heavy']){
    const sample=weatherSamples.find(s=>s.name===name);
    const drops=renderWeather(sample,{seconds:10,only:'drops'}).channels[0],wash=renderWeather(sample,{seconds:10,only:'wash'}).channels[0];
    assert.ok(db(rms(wash))<db(rms(drops))-10,`${name}: the wash is ${(db(rms(drops))-db(rms(wash))).toFixed(1)} dB under the drops`);
    const dark=weatherMeasures(wash,48000);
    assert.ok(dark.centre<800&&dark.above2k<.06,'and it is dark: centred at '+dark.centre);
  }
});

test('rain sounds different on the lake and under trees in leaf',()=>{
  const open=sound('rain-steady').measures,lake=sound('rain-on-the-lake'),trees=sound('rain-under-trees');
  const kinds=made=>{const n={};for(const [kind] of made.drops)n[kind]=(n[kind]||0)+1;return n;};
  assert.ok(kinds(lake).plink>kinds(lake).drop&&!kinds(lake).drip);
  assert.ok(kinds(trees).drip>kinds(trees).drop&&!kinds(trees).plink);
  assert.ok(trees.measures.centre<open.centre-300,'drops on leaves are duller: '+trees.measures.centre+' against '+open.centre);
  // A drop on water rings at a pitch; a drop on the ground is a splat with none.
  const ringing=kind=>{let most=0;for(const seed of [1,2,3,4]){const made=renderVoice(kind,seeded(seed))[0];most+=notes(made,voices[kind].rate,{least:.008}).reduce((a,n)=>a+n.end-n.start,0);}return most/4;};
  assert.ok(ringing('plink')>ringing('drop'),'the ring of a bubble outlasts a splat');
});

test('at the default volume the weather is gentle and leaves room for birds, footsteps and the carillon',()=>{
  assert.equal(gainFor(.5),1);
  const gusty=sound('wind-gusty'),heavy=sound('rain-heavy'),steady=sound('rain-steady');
  assert.ok(gusty.measures.rmsDb<-32&&gusty.measures.peakDb<-14,'a strong wind: '+gusty.measures.rmsDb+' dB, peaks '+gusty.measures.peakDb);
  assert.ok(heavy.measures.rmsDb<-38&&heavy.measures.peakDb<-17,'a heavy rain: '+heavy.measures.rmsDb+' dB, peaks '+heavy.measures.peakDb);
  assert.ok(steady.measures.rmsDb<-42);
  // At the top of the slider nothing clips.
  const loudest=Math.max(gusty.measures.peakDb,heavy.measures.peakDb)+db(gainFor(1));
  assert.ok(loudest<-4,'full volume peaks at '+loudest+' dB');
  // A robin forty metres off, as the soundscape plays it, against the part of each sound in the robin's own range.
  const robin=renderVoice('robin',seeded(3))[0],sung=notes(robin,voices.robin.rate,{gap:.15});
  const song=db(rms(robin.subarray(Math.round(sung[0].start*32000),Math.round(sung[0].end*32000)))*callLevel.robin*25/(25+40));
  const inRange=made=>made.measures.rmsDb+10*Math.log10(share(made.channels[0],made.rate,1700,4200)||1e-12);
  assert.ok(song>inRange(heavy)+6,`a robin (${song.toFixed(1)} dB) stands clear of a heavy rain in its range (${inRange(heavy).toFixed(1)} dB)`);
  assert.ok(song>inRange(gusty)+30,'and the wind leaves a bird’s range empty: '+inRange(gusty));
  // A footfall on a path against the wind and the rain between its drops.
  const step=db(peak(renderVoice('step-path',seeded(3))[0])*callLevel['step-path']);
  assert.ok(step>gusty.measures.rmsDb+6&&step>heavy.measures.rmsDb+10,'a footfall ('+step.toFixed(1)+' dB) is not lost');
  // The carillon from 150 metres, its first four notes, against a strong wind.
  const context=createOfflineContext(4),engine=createSoundEngine({makeContext:()=>context,store:null,page:null});
  const carillon=createCarillon({tower:{x:0,z:0},makeContext:engine.unlock,output:()=>engine.outdoors});
  carillon.play();carillon.hear(150,0);
  for(let t=0;t<4;t+=.05){carillon.hear(150,0);context.advance(.05);}
  const bells=db(rms(context.channels()[0].subarray(48000)));
  assert.ok(carry(150)<.35);
  assert.ok(bells>gusty.measures.rmsDb+6,`the bells at 150 m (${bells.toFixed(1)} dB) carry over a strong wind (${gusty.measures.rmsDb.toFixed(1)} dB)`);
});
