import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundEngine} from '../dist/sound-engine.js';
import {createSoundscape,maxVoices,bedLevel,callLevel} from '../dist/soundscape.js';
import {seeded} from '../dist/sound-voices.js';
import {stepsPerSecond} from '../dist/sound-plan.js';
import {trainTimes} from '../dist/train-times.js';

// A stand-in audio context that records every source started and what it played through.
function fakeContext(){
  const param=value=>({value,set:[],setTargetAtTime(v){this.set.push(v);this.value=v;}});
  const node=(kind,more={})=>Object.assign({kind,to:[],connect(next){this.to.push(next);return next;},disconnect(){this.off=true;}},more);
  const context={currentTime:0,sampleRate:8000,state:'running',destination:node('out'),sources:[],filters:[],
    resume(){return Promise.resolve();},suspend(){},
    createGain(){return node('gain',{gain:param(1)});},
    createBiquadFilter(){const f=node('filter',{frequency:{value:0}});this.filters.push(f);return f;},
    createStereoPanner(){return node('pan',{pan:{value:0}});},
    createBuffer(channels,length,rate){const data=Array.from({length:channels},()=>new Float32Array(length));return {numberOfChannels:channels,length,sampleRate:rate,duration:length/rate,getChannelData:c=>data[c]};},
    createBufferSource(){const s=node('source',{loop:false,playbackRate:{value:1},start(when=0){this.at=when;},stop(when){this.stopped=when??true;}});this.sources.push(s);return s;}};
  return context;
}
// The chain a source plays through, as far as the engine's master gain.
function chain(source,master){
  const found={};
  for(let n=source.to[0];n&&n!==master;n=n.to[0])found[n.kind]=n;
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
  // Everything started so far except the wind, which the engine owns.
  const played=()=>context.sources.slice(1);
  return {context,engine,scape,world,run,stand,played};
}
// A footfall's surface shows in the length of its buffer at 32 kHz.
const stepLength={4480:'path',6400:'grass',10240:'boards',8320:'snow',12800:'indoors'};

test('nothing sounds until the visitor turns sound on',()=>{
  const s=scene({place:{...lawn,shore:2,water:2,lake:2}});
  s.scape.setTime('day',{weather:{kind:'rain'},hour:10});
  s.stand({speed:3.8});
  s.run(5);
  assert.equal(s.context.sources.length,0);
  assert.equal(s.scape.voice('goose',10,10),false);
  s.engine.setEnabled(true);
  s.run(1);
  assert.ok(s.played().length>1,'rain, water and footsteps begin');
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
  assert.equal(gain.gain.set.at(-1),bedLevel.rain);
  assert.equal(s.scape.plan.beds.rain,1);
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
  s.scape.setIndoors(true);s.stand({speed:3.8});s.run(1);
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
