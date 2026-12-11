import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundEngine,shelters} from '../dist/sound-engine.js';
import {createSoundscape,maxVoices,bedLevel,callLevel} from '../dist/soundscape.js';
import {voices,seeded} from '../dist/sound-voices.js';
import {trainTimes} from '../dist/train-times.js';

// A stand-in audio context that records every source started and what it played through.
function fakeContext(){
  const param=value=>({value,set:[],ramps:[],at:[],setTargetAtTime(v){this.set.push(v);this.value=v;},setValueAtTime(v,when){this.at.push([v,when]);},cancelScheduledValues(){},
    linearRampToValueAtTime(v,when){this.ramps.push([v,when]);this.value=v;}});
  const node=(kind,more={})=>Object.assign({kind,to:[],connect(next){this.to.push(next);return next;},disconnect(){this.off=true;}},more);
  const context={currentTime:0,sampleRate:8000,state:'running',destination:node('out'),sources:[],filters:[],
    resume(){return Promise.resolve();},suspend(){},
    createGain(){return node('gain',{gain:param(1)});},
    createBiquadFilter(){const f=node('filter',{type:'',frequency:param(0),Q:param(1)});this.filters.push(f);return f;},
    createStereoPanner(){return node('pan',{pan:{value:0}});},
    createBuffer(channels,length,rate){const data=Array.from({length:channels},()=>new Float32Array(length));return {numberOfChannels:channels,length,sampleRate:rate,duration:length/rate,getChannelData:c=>data[c]};},
    createBufferSource(){const s=node('source',{loop:false,playbackRate:{value:1},start(when=0,offset){this.at=when;this.offset=offset;},stop(when){this.stopped=when??true;}});this.sources.push(s);return s;}};
  return context;
}
// The chain a source plays through, as far as the engine: its own gain, a far-off filter and
// a pan, then either the master gain or the gain that leads the open air through the shelter filter.
// Follows a sound from its source towards the master gain: its own level (the first gain),
// filter and place, and whether it passes through the engine's shelter on the way.
const engines=[];
function chain(source,master){
  const found={sheltered:false},outdoors=engines.find(e=>e.input===master)?.outdoors;
  for(let n=source.to[0];n&&n!==master;n=n.to[0]){
    if(n===outdoors){found.sheltered=true;break;}
    found[n.kind]??=n;
  }
  return found;
}
const lawn={shore:400,water:400,lake:400,road:600,woods:.2,loud:null};
function scene({place=lawn,seed=7,birdActivity=1,start=Date.UTC(2026,11,9,8)}={}){
  const context=fakeContext(),engine=createSoundEngine({makeContext:()=>context,store:null,page:null});
  engines.push(engine);
  engine.setBirdActivity(birdActivity);
  const heard=[],world={place,now:start};
  const scape=createSoundscape({engine,onSound:kind=>heard.push(kind),random:seeded(seed),clock:()=>world.now,season:{name:'spring',early:false},
    places:{at(x,z,out){return Object.assign(out,world.place);}}});
  // Runs the soundscape for some seconds at sixty frames a second.
  const run=(seconds,step=1/60)=>{for(let t=0;t<seconds;t+=step){context.currentTime+=step;world.now+=step*1000;scape.update(step);}};
  const stand=(more={})=>scape.hear({x:0,z:0,yaw:0,move:'ground',active:true,...more});
  // Everything started so far.
  const played=()=>context.sources;
  return {context,engine,scape,world,run,stand,played,heard};
}
// The deep bed is eight seconds at 16 kHz, the rain's wash ten and the lapping water nine at 32 kHz.
// The water and the deep are laid as stretches of their pieces, not looped; the rain loops.
const isDeep=source=>source.buffer.length===128000,isRain=source=>source.loop&&source.buffer.length===160000,isWater=source=>source.buffer.length===288000;
// The gain that sets a bed's level: the first on the way out that is eased to its targets.
function levelOf(source){
  for(let n=source.to[0];n;n=n.to[0])if(n.kind==='gain'&&n.gain.set.length)return n;
  return null;
}

test('nothing sounds until a gesture has started the audio, and then everything does without being asked',()=>{
  const s=scene({place:{...lawn,shore:2,water:2,lake:2}});
  s.scape.setTime('day',{weather:{kind:'rain'},hour:10});
  s.stand();
  s.run(5);
  assert.equal(s.engine.enabled,true,'sound is on by default');
  assert.equal(s.context.sources.length,0,'but a browser plays nothing before a click, tap or key press');
  assert.equal(s.scape.voice('goose',10,10),false);
  s.engine.wake();
  s.run(1);
  assert.ok(s.played().length>1,'rain and water begin');
  assert.ok(s.played().some(isRain),'the recorded rain among them');
  assert.equal(s.scape.voice('goose',10,10),true,'an animal on the map is heard too');
  s.scape.dispose();
});

test('with sound turned off nothing plays, whatever the gestures',()=>{
  const context=fakeContext(),store={getItem:key=>key==='wellesley.sound'?'0':null,setItem(){}};
  const engine=createSoundEngine({makeContext:()=>context,store,page:null});
  const scape=createSoundscape({engine,random:seeded(3),clock:()=>Date.UTC(2026,11,9,8),season:{name:'spring',early:false},places:{at(x,z,out){return Object.assign(out,lawn);}}});
  scape.setTime('day',{weather:{kind:'rain'},hour:10});
  scape.hear({x:0,z:0,yaw:0,move:'ground',active:true});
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
  s.stand();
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
  assert.ok(s.scape.plan.beds.rain>.6&&s.scape.plan.beds.rain<.9,'the wash under a steady rain is short of a downpour’s');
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

test('the walker hears lapping at the shore and not thirty metres inland',()=>{
  const s=scene({place:{...lawn,shore:1,water:1,lake:1}});
  s.engine.setEnabled(true);s.scape.setTime('day',{hour:13});s.stand();
  s.run(.5);
  assert.ok(s.scape.plan.beds.water===1&&s.played().some(isWater));
  const t=scene({place:{...lawn,shore:30,water:30,lake:30}});
  t.engine.setEnabled(true);t.scape.setTime('day',{hour:13});t.stand();
  t.run(.5);
  assert.equal(t.scape.plan.beds.water,0);
  assert.ok(!t.played().some(isWater));
  s.scape.dispose();t.scape.dispose();
});

test('the lake is never one piece played round: every stretch and lap fades in from silence and out before it stops',()=>{
  const s=scene({place:{...lawn,shore:1,water:1,lake:1}});
  s.engine.setEnabled(true);s.scape.setTime('night',{hour:23});s.stand();
  s.run(60);
  const water=s.played().filter(isWater);
  assert.ok(water.length>20,water.length+' stretches and laps in a minute');
  for(const source of water){
    assert.equal(source.loop,false,'no piece loops end to start');
    const fade=source.to[0].gain,ramps=fade.ramps;
    assert.ok(fade.at[0][0]===0&&fade.at[0][1]<ramps[0][1]&&ramps[0][0]>0,'it rises from silence');
    assert.ok(Math.abs(source.at-fade.at[0][1])<1e-9,'from the moment it starts');
    assert.equal(ramps.at(-1)[0],0,'and falls to silence');
    assert.ok(source.stopped>=ramps.at(-1)[1]-1e-9,'before it stops');
  }
  // Two strands, one to each side of the head.
  const sides=new Set(water.map(source=>source.to[0].to[0]).filter(n=>n.kind==='pan').map(n=>n.pan.value));
  assert.ok([...sides].some(p=>p<-.5)&&[...sides].some(p=>p>.5),'water to the left and to the right');
  // Stretches start from many places in the piece, not from one.
  const starts=new Set(water.map(source=>source.offset).filter(v=>v!==undefined).map(v=>Math.round(v*10)));
  assert.ok(starts.size>15,starts.size+' different starting places');
  s.scape.dispose();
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
  // The lake's two strands are one voice, and each of its laps another.
  assert.equal(s.played().filter(source=>!isWater(source)).length+s.heard.filter(kind=>kind==='lap').length+1,12);
  s.run(6);
  assert.ok(s.scape.sounding<12,'voices that have finished make room');
  assert.equal(s.scape.voice('goose',0,0),true);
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
  corner.scape.hear({x:800,z:-400,yaw:0,move:'ground',active:true});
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

test('sounds of the open air go through the shelter filter',()=>{
  const s=scene();
  s.engine.setEnabled(true);s.scape.setTime('day',{weather:{kind:'rain'},hour:10});
  s.stand();s.run(2);
  s.scape.voice('goose',10,0);
  assert.ok(s.played().length>1);
  for(const source of s.played())assert.equal(chain(source,s.engine.input).sheltered,true,'rain, traffic and a goose are out in the air');
  assert.equal(s.engine.shelter,null,'and in the open the filter is out of the way');
  s.scape.dispose();
});

// The walker's feet make no sound: walking, running and landing from a jump play nothing that
// standing still does not.
test('walking, running and landing from a jump make no sound of their own',()=>{
  assert.deepEqual(Object.keys(voices).filter(kind=>/^step|foot/.test(kind)),[],'no voice is made for feet');
  const heard=moving=>{
    const s=scene();
    s.engine.setEnabled(true);s.scape.setTime('night',{hour:3});s.scape.setSeason('winter',false);
    for(let second=0;second<8;second++){
      if(moving)s.stand({speed:second<4?3.8:7.2});else s.stand();
      s.run(1);
    }
    if(moving){s.stand({move:'air'});s.stand();}
    s.run(1);
    s.scape.dispose();
    return {kinds:s.heard,buffers:s.played().map(source=>source.buffer.length)};
  };
  assert.deepEqual(heard(true),heard(false));
});

test('indoors the open air is muffled, nothing calls and the rain is faint',()=>{
  const s=scene({place:{...lawn,shore:2,water:2,lake:2,woods:1}});
  s.engine.setEnabled(true);s.scape.setTime('dusk',{weather:{kind:'rain'},hour:5.5});
  s.stand();s.run(1);
  const rain=chain(s.played().find(isRain),s.engine.input).gain,outside=s.scape.plan.beds.rain;
  assert.equal(rain.gain.set.at(-1),bedLevel.rain*outside);
  s.scape.setIndoors(true);
  assert.equal(s.engine.shelter,'indoors','muffled at once');
  const before=s.played().length;
  s.run(60);
  assert.equal(s.scape.plan.rain,.5);
  assert.ok(Math.abs(rain.gain.set.at(-1)-.5*outside*bedLevel.rain)<1e-9,'the rain on the roof is fainter');
  for(const kind of ['water','peepers','crickets'])assert.equal(s.scape.plan.beds[kind],0,kind+' does not come through the wall');
  assert.equal(s.played().filter(source=>!isWater(source)).length,before-s.played().slice(0,before).filter(isWater).length,'in a minute at dawn no bird calls');
  assert.ok(s.played().some(isRain)&&!s.played().find(isRain).stopped,'the rain bed keeps playing while the building’s loop steps the soundscape');
  s.scape.setIndoors(false);
  assert.equal(s.engine.shelter,null);
  s.stand();s.run(30);
  assert.ok(s.played().length>before,'outside again, the birds are back');
  s.scape.dispose();
});

test('under water the open air is muffled, a low rumble plays close by and nothing calls',()=>{
  const s=scene({place:{...lawn,shore:1,water:0,lake:0}});
  s.engine.setEnabled(true);s.scape.setTime('dusk',{hour:5.5});
  s.stand({move:'swim'});s.run(2);
  assert.equal(s.engine.shelter,null);
  assert.ok(!s.played().some(isDeep));
  const lapping=s.played().find(isWater);
  assert.ok(lapping,'lapping while swimming at the surface');
  s.stand({move:'swim',underwater:true});
  assert.equal(s.engine.shelter,'underwater','muffled as the head goes under');
  s.run(1);
  const deep=s.played().find(isDeep),heard=chain(deep,s.engine.input),deepLevel=levelOf(deep);
  assert.ok(deep,'the rumble starts');
  assert.equal(heard.sheltered,false,'and is not itself muffled');
  assert.equal(deepLevel.gain.set.at(-1),bedLevel.deep);
  assert.equal(levelOf(lapping).gain.set.at(-1),0,'the lapping fades');
  const calls=()=>s.played().filter(source=>!source.loop&&!isWater(source)&&!isDeep(source)).length,before=calls();
  s.run(60);
  assert.equal(calls(),before,'a minute under water at dawn and no bird is heard');
  assert.ok(s.scape.sounding<=maxVoices);
  assert.equal(s.scape.voice('goose',5,0),true,'an animal can still be asked to call');
  assert.equal(chain(s.played().at(-1),s.engine.input).sheltered,true,'and is heard through the water');
  s.stand({move:'swim',underwater:false});
  assert.equal(s.engine.shelter,null,'surfacing opens the air again');
  s.run(6);
  assert.equal(deepLevel.gain.set.at(-1),0);
  assert.ok(s.played().filter(isDeep).every(source=>source.stopped!==undefined),'the rumble stops');
  assert.ok(shelters.underwater.hertz<500);
  s.scape.dispose();
});

test('leaving the walk under water or indoors does not leave the air muffled',()=>{
  const s=scene();
  s.engine.setEnabled(true);s.scape.setTime('day',{weather:{kind:'rain'},hour:13});
  s.stand({move:'swim',underwater:true});s.run(1);
  assert.equal(s.engine.shelter,'underwater');
  s.scape.rest();
  assert.equal(s.engine.shelter,null,'the carillon is heard plainly from the atlas');
  s.stand({move:'swim',underwater:true});s.run(1);
  s.engine.setEnabled(false);s.run(.1);
  assert.equal(s.engine.shelter,null);
  s.scape.dispose();
});

test('while it rains the only rain sound is the recorded bed: no drops are made or played',()=>{
  // The drops once made in code sounded like pebbles; the owner chose the recording alone on 11 December 2026.
  for(const kind of ['drop','drip','plink'])assert.ok(!(kind in voices),kind+' is not a voice');
  for(const [label,place,season] of [['Light Rain',lawn,'winter'],['Heavy Rain',lawn,'summer'],['Rain',{...lawn,shore:2,water:2,lake:2},'summer'],['Rain',{...lawn,woods:1},'summer']]){
    const s=scene({place});
    s.engine.wake();s.scape.setTime('night',{weather:{kind:'rain',label},hour:2});s.scape.setSeason(season,false);s.stand();
    s.run(20);
    const rain=s.played().filter(isRain),calls=s.played().filter(source=>!source.loop&&!isWater(source));
    assert.equal(rain.length,1,label+': one recorded rain, looping');
    assert.equal(chain(rain[0],s.engine.input).sheltered,true,'a sound of the open air, which a roof muffles');
    assert.ok(!('drops' in s.scape.plan),'the plan says nothing of where drops land');
    // Every sound played once rather than looped is a call the soundscape announced: a bird, a frog or the train.
    // The lake's stretches and laps are its own, not calls.
    const heard=s.heard.filter(kind=>kind!=='lap');
    assert.equal(calls.length,heard.length,label);
    assert.ok(heard.every(kind=>kind in callLevel),label+': '+heard.join(' '));
    s.scape.dispose();
  }
});

test('the recorded rain grows with how hard it rains',()=>{
  const level=label=>{
    const s=scene();
    s.engine.wake();s.scape.setTime('night',{weather:{kind:'rain',label},hour:2});s.stand();s.run(1);
    const gain=chain(s.played().find(isRain),s.engine.input).gain.gain.set.at(-1);
    s.scape.dispose();
    return gain;
  };
  const light=level('Light Rain'),steady=level('Rain'),heavy=level('Heavy Rain');
  assert.ok(light>0&&light<steady&&steady<heavy,[light,steady,heavy].join(' < '));
  assert.equal(heavy,bedLevel.rain,'a downpour plays the recording at its full level');
});

test('the rain stops when the weather clears, when sound is turned off and when the walk is left',()=>{
  const s=scene();
  s.engine.wake();s.scape.setTime('day',{weather:{kind:'rain'},hour:13});s.stand();
  s.run(2);
  const rains=()=>s.context.sources.filter(isRain),level=source=>chain(source,s.engine.input).gain.gain.set.at(-1);
  const first=rains()[0];
  assert.equal(rains().length,1);
  assert.ok(level(first)>0);
  s.scape.setTime('day',{weather:null,hour:13});
  s.run(1);
  assert.equal(level(first),0,'it fades when the weather clears');
  s.run(5);
  assert.ok(first.stopped,'and stops');
  s.scape.setTime('day',{weather:{kind:'rain'},hour:13});
  s.run(2);
  const second=rains().at(-1);
  assert.ok(second!==first&&level(second)>0,'it starts afresh when the weather turns');
  s.engine.setEnabled(false);s.run(.1);
  assert.equal(level(second),0,'turning sound off fades the rain');
  assert.ok(second.stopped,'and stops it');
  const off=rains().length;
  s.run(3);
  assert.equal(rains().length,off,'and no rain starts while sound is off');
  s.engine.setEnabled(true);s.run(2);
  const third=rains().at(-1);
  assert.ok(third!==second&&level(third)>0);
  s.scape.rest();
  assert.equal(level(third),0,'leaving the walk stops it too');
  assert.ok(third.stopped);
  s.scape.dispose();
});

test('the bird slider changes encounter frequency for ambient song and wildlife honks',()=>{
  function encounters(activity){
    const s=scene({birdActivity:activity,place:{...lawn,woods:1}});
    try{
      s.engine.setEnabled(true);s.scape.setTime('day',{hour:6});s.stand();
      s.run(120, .25);
      const birds=s.heard.filter(k=>['robin','chickadee','cardinal','dove','goose','hawk','owl'].includes(k)).length;
      let flock=0;
      for(let i=0;i<100;i++){
        s.context.currentTime+=10;
        if(s.scape.voice('goose',5,0))flock++;
      }
      assert.equal(s.scape.voice('bullfrog',5,0),true,'a frog remains audible at every bird setting');
      return {birds,flock};
    }finally{s.scape.dispose();}
  }
  const off=encounters(0),quiet=encounters(.30),full=encounters(1);
  assert.deepEqual(off,{birds:0,flock:0});
  assert.ok(quiet.birds>0&&quiet.birds<full.birds);
  assert.ok(quiet.flock>10&&quiet.flock<50);
  assert.equal(full.flock,100);
});
