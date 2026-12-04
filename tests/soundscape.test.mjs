import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundEngine,shelters} from '../dist/sound-engine.js';
import {createSoundscape,maxVoices,bedLevel,callLevel} from '../dist/soundscape.js';
import {seeded} from '../dist/sound-voices.js';
import {stepsPerSecond} from '../dist/sound-plan.js';
import {windLevel,leafLevel,rainLevel,maxDrops,dropLevels,dropPans,dropsPerSecond} from '../dist/sound-weather.js';
import {trainTimes} from '../dist/train-times.js';

// A stand-in audio context that records every source started and what it played through.
function fakeContext(){
  const param=value=>({value,set:[],ramps:[],setTargetAtTime(v){this.set.push(v);this.value=v;},setValueAtTime(){},cancelScheduledValues(){},
    linearRampToValueAtTime(v,when){this.ramps.push([v,when]);this.value=v;}});
  const node=(kind,more={})=>Object.assign({kind,to:[],connect(next){this.to.push(next);return next;},disconnect(){this.off=true;}},more);
  const context={currentTime:0,sampleRate:8000,state:'running',destination:node('out'),sources:[],filters:[],
    resume(){return Promise.resolve();},suspend(){},
    createGain(){return node('gain',{gain:param(1)});},
    createBiquadFilter(){const f=node('filter',{type:'',frequency:param(0),Q:param(1)});this.filters.push(f);return f;},
    createStereoPanner(){return node('pan',{pan:{value:0}});},
    createBuffer(channels,length,rate){const data=Array.from({length:channels},()=>new Float32Array(length));return {numberOfChannels:channels,length,sampleRate:rate,duration:length/rate,getChannelData:c=>data[c]};},
    createBufferSource(){const s=node('source',{loop:false,playbackRate:{value:1},start(when=0){this.at=when;},stop(when){this.stopped=when??true;}});this.sources.push(s);return s;}};
  return context;
}
// The chain a source plays through, as far as the engine: its own gain, a far-off filter and
// a pan, then either the master gain or the gain that leads the open air through the shelter filter.
function chain(source,master){
  const found={sheltered:false};
  for(let n=source.to[0];n&&n!==master;n=n.to[0]){
    if(n.kind==='gain'&&found.gain){found.sheltered=true;break;}
    found[n.kind]=n;
  }
  return found;
}
const lawn={shore:400,water:400,lake:400,road:600,woods:.2,loud:null};
function scene({place=lawn,surface='path',seed=7,start=Date.UTC(2026,11,9,8)}={}){
  const context=fakeContext(),engine=createSoundEngine({makeContext:()=>context,store:null,page:null});
  const world={place,surface,now:start};
  const scape=createSoundscape({engine,random:seeded(seed),clock:()=>world.now,season:{name:'spring',early:false},
    places:{at(x,z,out){return Object.assign(out,world.place);},surface:()=>world.surface}});
  // Runs the soundscape for some seconds at sixty frames a second.
  const run=(seconds,step=1/60)=>{for(let t=0;t<seconds;t+=step){context.currentTime+=step;world.now+=step*1000;scape.update(step);}};
  const stand=(more={})=>scape.hear({x:0,z:0,yaw:0,speed:0,move:'ground',active:true,...more});
  // Everything started so far except the weather: the wind, its leaves and the rain's drops.
  const played=()=>context.sources.filter(source=>!isWeather(source));
  return {context,engine,scape,world,run,stand,played};
}
// The weather's voices show in the length of their buffers: the wind's air is eleven seconds at
// 16 kHz and its leaves ten at 32 kHz; a drop on the ground is 2880 samples, on a leaf 3840 and on water 3200.
const isAir=source=>source.loop&&source.buffer.length===176000,isLeaves=source=>source.loop&&source.buffer.length===320000;
const dropKind={2880:'drop',3840:'drip',3200:'plink'},isDrop=source=>!source.loop&&source.buffer.length in dropKind;
const isWeather=source=>isAir(source)||isLeaves(source)||isDrop(source);
// The deep bed is eight seconds at 16 kHz and the rain's wash ten.
const isDeep=source=>source.loop&&source.buffer.length===128000,isRain=source=>source.loop&&source.buffer.length===160000;
// A footfall's surface shows in the length of its buffer at 32 kHz.
const stepLength={4480:'path',6400:'grass',10240:'boards',8320:'snow',12800:'indoors'};

test('nothing sounds until a gesture has started the audio, and then everything does without being asked',()=>{
  const s=scene({place:{...lawn,shore:2,water:2,lake:2}});
  s.scape.setTime('day',{weather:{kind:'rain'},hour:10});
  s.stand({speed:3.8});
  s.run(5);
  assert.equal(s.engine.enabled,true,'sound is on by default');
  assert.equal(s.context.sources.length,0,'but a browser plays nothing before a click, tap or key press');
  assert.equal(s.scape.voice('goose',10,10),false);
  s.engine.wake();
  s.run(1);
  assert.ok(s.played().length>1,'rain, water and footsteps begin');
  assert.ok(s.context.sources.some(isAir)&&s.context.sources.some(isDrop),'and so do the wind and the drops');
  assert.equal(s.scape.voice('goose',10,10),true,'an animal on the map is heard too');
  s.scape.dispose();
});

test('with sound turned off nothing plays, whatever the gestures',()=>{
  const context=fakeContext(),store={getItem:key=>key==='wellesley.sound'?'0':null,setItem(){}};
  const engine=createSoundEngine({makeContext:()=>context,store,page:null});
  const scape=createSoundscape({engine,random:seeded(3),clock:()=>Date.UTC(2026,11,9,8),season:{name:'spring',early:false},places:{at(x,z,out){return Object.assign(out,lawn);},surface:()=>'path'}});
  scape.setTime('day',{weather:{kind:'rain'},hour:10});
  scape.hear({x:0,z:0,yaw:0,speed:3.8,move:'ground',active:true});
  engine.wake();
  for(let t=0;t<2;t+=1/60){context.currentTime+=1/60;scape.update(1/60);}
  assert.equal(context.sources.length,0);
  assert.equal(scape.voice('goose',10,10),false);
  scape.dispose();
});

test('sounds asked for while the browser holds the audio back do not pile up to burst out later',async()=>{
  const s=scene({place:{...lawn,shore:2,water:2,lake:2}});
  let allow=null;
  s.context.state='suspended';
  s.context.resume=()=>new Promise(done=>{allow=()=>{s.context.state='running';done();};});
  s.scape.setTime('day',{weather:{kind:'rain'},hour:10});
  s.stand({speed:3.8});
  s.engine.wake();
  // The context's clock stands still while it is held.
  for(let i=0;i<300;i++)s.scape.update(1/60);
  for(let i=0;i<20;i++)assert.equal(s.scape.voice('goose',i,0),false);
  assert.equal(s.context.sources.length,0);
  allow();await null;await null;
  s.run(1);
  assert.ok(s.played().length>1&&s.played().length<8,'it starts as it would have: '+s.played().length+' sources');
  s.scape.dispose();
});

test('beds fade in where the plan calls for them and stop when it no longer does',()=>{
  const s=scene();
  s.engine.setEnabled(true);
  s.scape.setTime('night',{weather:{kind:'rain'},hour:23});
  s.stand();
  s.run(.5);
  const rain=s.played().find(source=>source.loop);
  assert.ok(rain,'the rain bed is a loop');
  const {gain}=chain(rain,s.engine.input);
  assert.ok(isRain(rain));
  assert.equal(gain.gain.set.at(-1),bedLevel.rain*s.scape.plan.beds.rain);
  assert.equal(s.scape.plan.rain,1);
  assert.ok(s.scape.plan.beds.rain>.4&&s.scape.plan.beds.rain<.7,'the wash under a steady rain is well short of a downpour’s');
  const loops=s.played().filter(source=>source.loop).length;
  s.run(3);
  assert.equal(s.played().filter(source=>source.loop).length,loops,'a bed already playing is not started again');
  s.scape.setTime('night',{weather:null,hour:23});
  s.run(1);
  assert.equal(gain.gain.set.at(-1),0,'it fades when the rain stops');
  assert.ok(!rain.stopped);
  s.run(5);
  assert.ok(rain.stopped,'and is stopped once it has faded');
  s.scape.dispose();
});

test('the walker hears lapping at the shore and not a few steps inland',()=>{
  const s=scene({place:{...lawn,shore:2,water:2,lake:2}});
  s.engine.setEnabled(true);s.scape.setTime('day',{hour:13});s.stand();
  s.run(.5);
  // The lapping bed is nine seconds at 32 kHz.
  const lapping=source=>source.loop&&source.buffer.length===288000;
  assert.ok(s.scape.plan.beds.water===1&&s.played().some(lapping));
  const t=scene({place:{...lawn,shore:30,water:30,lake:30}});
  t.engine.setEnabled(true);t.scape.setTime('day',{hour:13});t.stand();
  t.run(.5);
  assert.equal(t.scape.plan.beds.water,0);
  assert.ok(!t.played().some(lapping));
  s.scape.dispose();t.scape.dispose();
});

test('birds call from places around the walker on a spring morning, and none at night',()=>{
  const s=scene();
  s.engine.setEnabled(true);s.scape.setTime('dusk',{hour:5.5});s.stand();
  s.run(60);
  const calls=s.played().filter(source=>!source.loop);
  assert.ok(calls.length>=8,'a dawn chorus: '+calls.length+' calls in a minute');
  const sides=calls.map(source=>chain(source,s.engine.input).pan.pan.value);
  assert.ok(sides.some(p=>p<-.1)&&sides.some(p=>p>.1),'from the left and from the right');
  for(const source of calls)assert.ok(chain(source,s.engine.input).gain.gain.value<=.14,'each is fainter for its distance');
  const n=scene();
  n.engine.setEnabled(true);n.scape.setTime('night',{hour:1});n.stand();
  n.run(20);
  assert.ok(n.played().filter(source=>!source.loop).every(source=>source.buffer.sampleRate===16000),'only the owl, whose voice is kept at 16 kHz');
  s.scape.dispose();n.scape.dispose();
});

test('a voice asked for at a place is fainter with distance and comes from its side',()=>{
  const s=scene();
  s.engine.setEnabled(true);
  // Facing south (+z): east (+x) is then on the walker's left.
  s.stand({yaw:0});
  assert.equal(s.scape.voice('goose',0,0),true);
  assert.equal(s.scape.voice('goose',100,0),true);
  assert.equal(s.scape.voice('goose',-100,0),true);
  assert.equal(s.scape.voice('goose',0,100),true);
  const [here,east,west,ahead]=s.played().map(source=>chain(source,s.engine.input));
  assert.equal(here.gain.gain.value,callLevel.goose);
  assert.ok(Math.abs(east.gain.gain.value-callLevel.goose*25/125)<1e-9);
  assert.equal(here.pan.pan.value,0);
  assert.ok(east.pan.pan.value<-.7&&west.pan.pan.value>.7,'east is left and west is right when facing south');
  assert.ok(Math.abs(ahead.pan.pan.value)<1e-9,'straight ahead is in the middle');
  s.stand({yaw:Math.PI});
  s.scape.voice('goose',100,0);
  assert.ok(chain(s.played().at(-1),s.engine.input).pan.pan.value>.7,'turn round and it changes sides');
  assert.equal(s.scape.voice('rain',0,0),false,'a bed is not a voice to be placed');
  assert.equal(s.scape.voice('dragon',0,0),false);
  s.scape.dispose();
});

test('no more than twelve voices sound at once',()=>{
  const s=scene({place:{...lawn,shore:1,water:1,lake:1,road:5,woods:1}});
  s.engine.setEnabled(true);s.scape.setTime('dusk',{weather:{kind:'rain'},hour:19.5});s.stand();
  s.run(.5);
  let granted=0;
  for(let i=0;i<40;i++)if(s.scape.voice('goose',i,0))granted++;
  assert.equal(maxVoices,12);
  assert.equal(s.scape.sounding,12);
  assert.ok(granted>0&&granted<12,'the beds already playing count toward the twelve');
  assert.equal(s.played().length,12);
  s.run(6);
  assert.ok(s.scape.sounding<12,'voices that have finished make room');
  assert.equal(s.scape.voice('goose',0,0),true);
  s.scape.dispose();
});

test('footsteps fall at the walker’s pace on the surface underfoot',()=>{
  const steps=(speed,seconds,options)=>{
    const s=scene(options);
    s.engine.setEnabled(true);s.scape.setTime('night',{hour:3});
    s.scape.setSeason('winter',false);
    s.stand({speed});s.run(seconds);s.scape.dispose();
    return s.played().filter(source=>source.buffer.length in stepLength).map(source=>stepLength[source.buffer.length]);
  };
  const walking=steps(3.8,10),running=steps(7.2,10);
  assert.ok(Math.abs(walking.length-10*stepsPerSecond(3.8))<=1,'about 3.5 steps a second at a walk: '+walking.length);
  assert.ok(Math.abs(running.length-10*stepsPerSecond(7.2))<=1,'about 4.5 a second at a run: '+running.length);
  assert.ok(walking.every(kind=>kind==='path'));
  assert.equal(steps(0,5).length,0,'none while standing still');
  for(const surface of ['grass','boards'])assert.ok(steps(3.8,2,{surface}).every(kind=>kind===surface),surface);
});

test('footsteps crunch in snow, stop on a bicycle or in the water, and mark a landing',()=>{
  const s=scene({surface:'grass'});
  s.engine.setEnabled(true);s.scape.setTime('day',{weather:{kind:'snow'},hour:13});s.scape.setSeason('winter',false);
  const kinds=()=>s.played().filter(source=>source.buffer.length in stepLength).map(source=>stepLength[source.buffer.length]);
  s.stand({speed:3.8});s.run(2);
  assert.ok(kinds().length>4&&kinds().every(kind=>kind==='snow'));
  const before=kinds().length;
  s.stand({speed:6,move:'ride'});s.run(2);
  s.stand({speed:1.2,move:'swim'});s.run(2);
  s.stand({speed:3.8,active:false});s.run(2);
  assert.equal(kinds().length,before,'no footfalls while riding, swimming or paused');
  s.stand({speed:0,move:'air'});s.stand({speed:0,move:'ground'});
  assert.equal(kinds().length,before+1,'one footfall on landing from a jump');
  s.scape.setIndoors(true);
  for(let i=0;i<60;i++){s.scape.walkIndoors(3.8);s.run(1/60);}
  assert.equal(kinds().at(-1),'indoors');
  s.scape.dispose();
});

test('the train horn sounds when the timetable has a train at the station',()=>{
  // Wednesday 9 December 2026 in Eastern Standard Time, half a minute before the first inbound train.
  const first=trainTimes.weekday.inbound[0],start=Date.UTC(2026,11,9,5)+(first-.5)*60000;
  const s=scene({start});
  s.engine.setEnabled(true);s.scape.setTime('night',{hour:first/60});s.scape.setSeason('summer',false);s.stand();
  const horns=()=>s.played().filter(source=>source.buffer.length===121600);
  s.run(20);
  assert.equal(horns().length,0,'not before its time');
  s.run(20);
  assert.equal(horns().length,1,'once, within seconds of the minute');
  const heard=chain(horns()[0],s.engine.input);
  assert.ok(heard.filter&&heard.filter.frequency.value<1500,'dulled by a kilometre of air');
  assert.ok(heard.gain.gain.value<callLevel.horn*.4,'and quiet');
  assert.ok(heard.pan.pan.value<0,'from the north-east, which is on the left when facing south');
  s.run(120);
  assert.equal(horns().length,1,'and not again until the next train');
  const corner=scene({start});
  corner.engine.setEnabled(true);corner.scape.setTime('night',{hour:first/60});corner.scape.setSeason('summer',false);
  corner.scape.hear({x:800,z:-400,yaw:0,speed:0,move:'ground',active:true});
  corner.run(40);
  const near=chain(corner.played().find(source=>source.buffer.length===121600),corner.engine.input);
  assert.ok(near.gain.gain.value>heard.gain.gain.value*2,'louder toward the north-east corner');
  s.scape.dispose();corner.scape.dispose();
});

test('the season can be given from outside, and decides who sings',()=>{
  const night=season=>{
    const s=scene({place:{...lawn,shore:20,water:20,lake:20}});
    s.engine.setEnabled(true);s.scape.setTime('dusk',{hour:19.5});s.scape.setSeason(season,true);s.stand();
    s.run(.5);s.scape.dispose();
    return s.scape.plan.beds;
  };
  assert.ok(night('spring').peepers>0&&night('spring').crickets===0);
  assert.ok(night('summer').crickets>0&&night('summer').peepers===0);
  assert.ok(night('winter').crickets===0&&night('winter').peepers===0);
});

test('turning sound off or leaving the walk fades every bed',()=>{
  const s=scene();
  s.engine.setEnabled(true);s.scape.setTime('day',{weather:{kind:'rain'},hour:13});s.stand();
  s.run(.5);
  const rain=s.played().find(source=>source.loop);
  s.engine.setEnabled(false);
  s.run(.1);
  assert.ok(rain.stopped,'the rain is stopped');
  assert.equal(chain(rain,s.engine.input).gain.gain.set.at(-1),0);
  assert.equal(s.scape.sounding,0);
  s.engine.setEnabled(true);s.run(.5);
  const again=s.played().filter(source=>source.loop).at(-1);
  assert.notEqual(again,rain,'it starts afresh when sound comes back');
  s.scape.rest();
  assert.ok(again.stopped);
  s.scape.dispose();
});

test('sounds of the open air go through the shelter filter and footsteps do not',()=>{
  const s=scene();
  s.engine.setEnabled(true);s.scape.setTime('day',{weather:{kind:'rain'},hour:10});
  s.stand({speed:3.8});s.run(2);
  s.scape.voice('goose',10,0);
  const steps=s.played().filter(source=>source.buffer.length in stepLength),rest=s.played().filter(source=>!(source.buffer.length in stepLength));
  assert.ok(steps.length>3&&rest.length>1);
  for(const source of steps)assert.equal(chain(source,s.engine.input).sheltered,false,'a footfall is close by');
  for(const source of rest)assert.equal(chain(source,s.engine.input).sheltered,true,'rain, traffic and a goose are out in the air');
  assert.equal(s.engine.shelter,null,'and in the open the filter is out of the way');
  s.scape.dispose();
});

test('indoors the open air is muffled, nothing calls and the rain is faint',()=>{
  const s=scene({place:{...lawn,shore:2,water:2,lake:2,woods:1}});
  s.engine.setEnabled(true);s.scape.setTime('dusk',{weather:{kind:'rain'},hour:5.5});
  s.stand({speed:3.8});s.run(1);
  const rain=chain(s.played().find(isRain),s.engine.input).gain,outside=s.scape.plan.beds.rain;
  assert.equal(rain.gain.set.at(-1),bedLevel.rain*outside);
  s.scape.setIndoors(true);
  assert.equal(s.engine.shelter,'indoors','muffled at once, not at the next footstep');
  const before=s.played().length;
  s.run(60);
  assert.equal(s.scape.plan.rain,.3);
  assert.ok(Math.abs(rain.gain.set.at(-1)-.3*outside*bedLevel.rain)<1e-9,'the rain on the roof is fainter');
  for(const kind of ['water','peepers','crickets'])assert.equal(s.scape.plan.beds[kind],0,kind+' does not come through the wall');
  assert.equal(s.scape.plan.leaves,0,'nor do the leaves');
  assert.equal(s.played().length,before,'in a minute at dawn no bird calls, and standing still makes no footfall');
  assert.ok(s.played().some(isRain)&&!s.played().find(isRain).stopped,'the rain bed keeps playing while the building’s loop steps the soundscape');
  s.scape.setIndoors(false);
  assert.equal(s.engine.shelter,null);
  s.stand();s.run(30);
  assert.ok(s.played().length>before,'outside again, the birds are back');
  s.scape.dispose();
});

test('indoor footsteps follow the visitor’s reported pace and stop when the reports stop',()=>{
  const s=scene({surface:'grass'});
  s.engine.setEnabled(true);s.scape.setTime('night',{weather:{kind:'snow'},hour:3});s.scape.setSeason('winter',false);
  // The visitor was running when they reached the door; that pace must not carry on inside.
  s.stand({speed:7.2});
  s.scape.setIndoors(true);
  const steps=()=>s.played().filter(source=>source.buffer.length in stepLength).map(source=>stepLength[source.buffer.length]);
  s.run(3);
  assert.equal(steps().length,0,'no footfalls until the building says the visitor is walking');
  // The building reports the pace on each of its frames, sixty a second, for five seconds.
  for(let i=0;i<300;i++){s.scape.walkIndoors(2.1);s.run(1/60);}
  const walked=steps().length;
  assert.ok(Math.abs(walked-5*stepsPerSecond(2.1))<=1,'about 1.9 steps a second at an indoor walk: '+walked);
  assert.ok(steps().every(kind=>kind==='indoors'),'on a hard floor, whatever the weather outside');
  for(const source of s.played().filter(source=>source.buffer.length in stepLength))assert.equal(chain(source,s.engine.input).sheltered,false);
  s.run(3);
  assert.ok(steps().length-walked<=1,'the reports stopped (a pause, or a wall), so the footfalls stop');
  for(let i=0;i<120;i++){s.scape.walkIndoors(0);s.run(1/60);}
  assert.ok(steps().length-walked<=1,'turning on the spot makes no footfall');
  for(let i=0;i<120;i++){s.scape.walkIndoors(3.8);s.run(1/60);}
  assert.ok(steps().length-walked>=6,'running indoors is quicker');
  s.scape.setIndoors(false);
  const outside=steps().length;
  s.scape.walkIndoors(3.8);s.run(2);
  assert.equal(steps().length,outside,'a report after leaving is ignored');
  s.scape.dispose();
});

test('under water the open air is muffled, a low rumble plays close by and nothing calls',()=>{
  const s=scene({place:{...lawn,shore:1,water:0,lake:0}});
  s.engine.setEnabled(true);s.scape.setTime('dusk',{hour:5.5});
  s.stand({move:'swim',speed:1});s.run(2);
  assert.equal(s.engine.shelter,null);
  assert.ok(!s.played().some(isDeep));
  const lapping=s.played().find(source=>source.loop&&source.buffer.length===288000);
  assert.ok(lapping,'lapping while swimming at the surface');
  s.stand({move:'swim',speed:1,underwater:true});
  assert.equal(s.engine.shelter,'underwater','muffled as the head goes under');
  s.run(1);
  const deep=s.played().find(isDeep),heard=chain(deep,s.engine.input);
  assert.ok(deep,'the rumble starts');
  assert.equal(heard.sheltered,false,'and is not itself muffled');
  assert.equal(heard.gain.gain.set.at(-1),bedLevel.deep);
  assert.equal(chain(lapping,s.engine.input).gain.gain.set.at(-1),0,'the lapping fades');
  const calls=()=>s.played().filter(source=>!source.loop).length,before=calls();
  s.run(60);
  assert.equal(calls(),before,'a minute under water at dawn and no bird is heard');
  assert.ok(s.scape.sounding<=maxVoices);
  assert.equal(s.scape.voice('goose',5,0),true,'an animal can still be asked to call');
  assert.equal(chain(s.played().at(-1),s.engine.input).sheltered,true,'and is heard through the water');
  s.stand({move:'swim',speed:1,underwater:false});
  assert.equal(s.engine.shelter,null,'surfacing opens the air again');
  s.run(6);
  assert.equal(heard.gain.gain.set.at(-1),0);
  assert.ok(deep.stopped,'the rumble stops');
  assert.ok(shelters.underwater.hertz<500);
  s.scape.dispose();
});

test('leaving the walk under water or indoors does not leave the air muffled',()=>{
  const s=scene();
  s.engine.setEnabled(true);s.scape.setTime('day',{weather:{kind:'rain'},hour:13});
  s.stand({move:'swim',underwater:true});s.run(1);
  assert.equal(s.engine.shelter,'underwater');
  s.scape.rest();
  assert.equal(s.engine.shelter,null,'the wind and the carillon are heard plainly from the atlas');
  s.stand({move:'swim',underwater:true});s.run(1);
  s.engine.setEnabled(false);s.run(.1);
  assert.equal(s.engine.shelter,null);
  s.scape.dispose();
});

// The wind's own nodes, found from its looping air: the filter that sets its tone, and its level.
function windOf(s){
  const air=s.context.sources.find(isAir);
  if(!air)return null;
  const body=air.to.find(n=>n.kind==='filter'&&n.type==='lowpass'),howl=air.to.find(n=>n.kind==='filter'&&n.type==='bandpass');
  return {air,body,level:body.to[0],howl,howlLevel:howl.to[0],send:body.to[0].to[0]};
}

test('the wind comes in gusts, its tone climbing as each one builds, and is silent in a calm',()=>{
  const blow=wind=>{
    const s=scene();
    s.engine.wake();s.scape.setTime('day',{weather:wind===undefined?null:{wind},hour:13});s.scape.setSeason('winter',false);s.stand();
    s.run(60);
    return s;
  };
  const calm=blow(0);
  assert.ok(!calm.context.sources.some(isAir),'no air moves in a calm: not even a quiet hiss');
  const breeze=blow(20),gale=blow(45),clear=blow();
  assert.ok(windOf(clear),'a clear day from the Menu has a light breeze');
  for(const s of [breeze,gale]){
    const wind=windOf(s),levels=wind.level.gain.ramps.map(([v])=>v),tones=wind.body.frequency.ramps.map(([v])=>v);
    assert.ok(wind.air.loop&&wind.send.to[0]===s.engine.outdoors,'the wind is a sound of the open air');
    assert.ok(levels.length>250,'a minute of gusts is laid down a fifth of a second at a time: '+levels.length);
    assert.ok(Math.max(...levels)<=windLevel&&Math.min(...levels)>=0);
    // A hard wind never quite drops, so its gusts stand less far above its lulls than a breeze's do.
    assert.ok(Math.max(...levels)>3*Math.min(...levels),'it swells and falls: '+Math.min(...levels)+' to '+Math.max(...levels));
    // Wherever the level is in its upper third the tone is higher than wherever it is in its lower third.
    const top=Math.max(...levels),high=tones.filter((_,i)=>levels[i]>top*.66),low=tones.filter((_,i)=>levels[i]<top*.33),mean=list=>list.reduce((a,b)=>a+b,0)/list.length;
    assert.ok(mean(high)>mean(low)+100,'the tone rises with the gust');
    assert.ok(Math.max(...tones)<1100,'and never becomes a hiss: the top of its range stays under 1.1 kHz');
    const times=wind.level.gain.ramps.map(([,when])=>when);
    assert.ok(times.every((when,i)=>i===0||when>times[i-1]),'each ramp follows the last');
  }
  const loudest=s=>Math.max(...windOf(s).level.gain.ramps.map(([v])=>v));
  assert.ok(loudest(gale)>2*loudest(breeze),'a hard wind is louder than a breeze');
  const moan=s=>Math.max(...windOf(s).howlLevel.gain.ramps.map(([v])=>v));
  assert.ok(moan(gale)>.05*windLevel&&moan(breeze)===0,'and only a hard wind moans');
  assert.equal(calm.played().filter(source=>source.loop).length,breeze.played().filter(source=>source.loop).length,'the wind takes none of the twelve voices');
  for(const s of [calm,breeze,gale,clear])s.scape.dispose();
});

test('leaves rustle in the wind only near trees that are in leaf',()=>{
  const under=(woods,season)=>{
    const s=scene({place:{...lawn,woods}});
    s.engine.wake();s.scape.setTime('day',{weather:{wind:30},hour:13});s.scape.setSeason(season,false);s.stand();
    s.run(30);
    return s;
  };
  const summer=under(1,'summer'),winter=under(1,'winter'),lawnInSummer=under(0,'summer');
  assert.ok(!winter.context.sources.some(isLeaves),'bare branches make no rustle');
  assert.ok(!lawnInSummer.context.sources.some(isLeaves),'nor does an open lawn');
  const leaves=summer.context.sources.find(isLeaves),wind=windOf(summer);
  assert.ok(leaves?.loop,'trees in leaf rustle');
  const rustle=leaves.to[0].gain.ramps.map(([v])=>v);
  assert.equal(leaves.to[0].to[0],wind.send,'the leaves are part of the wind and stop with it');
  assert.ok(Math.max(...rustle)<=leafLevel&&Math.max(...rustle)>8*Math.min(...rustle),'they are loud in a gust and all but still between');
  for(const s of [summer,winter,lawnInSummer])s.scape.dispose();
});

test('rain falls as separate drops, each with its own pitch, level and side',()=>{
  const fall=(label,seconds=20,place=lawn,season='winter')=>{
    const s=scene({place});
    s.engine.wake();s.scape.setTime('night',{weather:{kind:'rain',label,wind:0},hour:2});s.scape.setSeason(season,false);s.stand();
    let most=0;
    for(let t=0;t<seconds;t+=.25){s.run(.25);most=Math.max(most,s.scape.drops);}
    return Object.assign(s,{most,fallen:s.context.sources.filter(isDrop)});
  };
  const light=fall('Light Rain'),heavy=fall('Heavy Rain');
  assert.ok(!light.context.sources.some(isAir),'a reported calm: the rain is heard alone');
  assert.ok(Math.abs(light.fallen.length/20-dropsPerSecond(.3))<3,'a light rain is a few drops a second: '+light.fallen.length/20);
  assert.ok(light.fallen.length/20<15&&heavy.fallen.length/20>100,'and a heavy one is a hundred and more: '+heavy.fallen.length/20);
  assert.ok(heavy.most<=maxDrops&&heavy.most>maxDrops/2,'no more than '+maxDrops+' drops wait or sound at once: '+heavy.most);
  const drops=heavy.fallen;
  assert.ok(new Set(drops.map(d=>d.playbackRate.value)).size>drops.length*.9,'no two at the same pitch');
  assert.ok(drops.every(d=>d.playbackRate.value>=.8&&d.playbackRate.value<=1.25));
  assert.ok(new Set(drops.map(d=>d.buffer)).size>=6,'from several renderings of a drop');
  // Each drop is one node, played through a shared level and a shared place from left to right.
  const levels=drops.map(d=>d.to[0].gain.value),pans=drops.map(d=>d.to[0].to[0].pan.value);
  assert.deepEqual([...new Set(levels)].sort((a,b)=>a-b),dropLevels);
  assert.deepEqual([...new Set(pans)].sort((a,b)=>a-b),dropPans);
  assert.ok(levels.filter(v=>v===dropLevels[0]).length>levels.filter(v=>v===dropLevels.at(-1)).length*2,'most drops are far off and faint');
  const send=drops[0].to[0].to[0].to[0];
  assert.equal(send.gain.set.at(-1),rainLevel);
  assert.equal(send.to[0],heavy.engine.outdoors,'the drops are out in the air, and a roof muffles them');
  const times=drops.map(d=>d.at),gaps=times.slice(1).map((t,i)=>t-times[i]);
  assert.ok(times.every((t,i)=>i===0||t>=times[i-1]),'in order');
  assert.ok(Math.max(...gaps)>8*gaps.reduce((a,b)=>a+b,0)/gaps.length,'and at random, not on a beat');
  assert.ok(drops.every(d=>dropKind[d.buffer.length]==='drop'),'on an open lawn in winter every drop lands on the ground');
  const shore=fall('Rain',10,{...lawn,shore:2,water:2,lake:2}),trees=fall('Rain',10,{...lawn,woods:1},'summer');
  const part=(s,kind)=>s.fallen.filter(d=>dropKind[d.buffer.length]===kind).length/s.fallen.length;
  assert.ok(part(shore,'plink')>.55&&part(shore,'drip')===0,'at the lake’s edge most drops plink on the water');
  assert.ok(part(trees,'drip')>.5&&part(trees,'plink')===0,'under trees in leaf most drops pat on leaves');
  for(const s of [light,heavy,shore,trees])s.scape.dispose();
});

test('the wind and the rain stop when the weather clears, when sound is turned off and when the walk is left',()=>{
  const s=scene();
  s.engine.wake();s.scape.setTime('day',{weather:{kind:'rain'},hour:13});s.stand();
  s.run(2);
  const wind=windOf(s),drops=()=>s.context.sources.filter(isDrop).length;
  const send=s.context.sources.find(isDrop).to[0].to[0].to[0];
  assert.ok(wind&&drops()>20);
  s.scape.setTime('day',{weather:{wind:0},hour:13});
  s.run(1);
  const fallen=drops();
  assert.equal(wind.send.gain.set.at(-1),0,'the wind fades');assert.ok(wind.air.stopped,'and its air is stopped');
  assert.equal(send.gain.set.at(-1),0,'the drops fade');
  s.run(3);
  assert.equal(drops(),fallen,'and no more fall');
  assert.equal(s.scape.drops,0);
  s.scape.setTime('day',{weather:{kind:'rain'},hour:13});
  s.run(2);
  const again=s.context.sources.filter(isAir).at(-1);
  assert.notEqual(again,wind.air,'they start afresh when the weather turns');
  s.engine.setEnabled(false);s.run(.1);
  assert.ok(again.stopped,'turning sound off stops the wind');
  const off=drops();
  s.run(3);
  assert.equal(drops(),off,'and the rain');
  s.engine.setEnabled(true);s.run(2);
  const third=s.context.sources.filter(isAir).at(-1);
  assert.ok(third!==again&&!third.stopped);
  s.scape.rest();
  assert.ok(third.stopped,'leaving the walk stops it too');
  s.scape.dispose();
});

test('indoors the wind is fainter, and the drops on the roof are a third as loud',()=>{
  const s=scene();
  s.engine.wake();s.scape.setTime('day',{weather:{kind:'rain',wind:30},hour:13});s.stand();
  s.run(20);
  const wind=windOf(s),outside=Math.max(...wind.level.gain.ramps.map(([v])=>v)),ramps=wind.level.gain.ramps.length;
  const send=s.context.sources.find(isDrop).to[0].to[0].to[0];
  s.scape.setIndoors(true);
  s.run(20);
  assert.ok(Math.max(...wind.level.gain.ramps.slice(ramps+10).map(([v])=>v))<outside*.5);
  assert.ok(Math.abs(send.gain.set.at(-1)-.3*rainLevel)<1e-9);
  assert.equal(s.engine.shelter,'indoors');
  s.scape.dispose();
});
