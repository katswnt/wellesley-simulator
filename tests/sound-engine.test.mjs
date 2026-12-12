import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundEngine,readSoundSettings,gainFor,defaultVolume,shelters,soundscape,mixChannels} from '../dist/sound-engine.js';
const evenMix=Object.fromEntries(mixChannels.map(name=>[name,.5]));
import {createCarillon} from '../dist/carillon.js';

// A stand-in audio context that records what was built and where it was connected.
function fakeContext(){
  const param=value=>({value,set:[],held:[],setValueAtTime(v){this.held.push(v);},cancelScheduledValues(){this.held.length=0;},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){this.set.push(v);this.value=v;}});
  const node=kind=>({kind,to:[],connect(next){this.to.push(next);return next;},disconnect(){this.off=true;}});
  const context={currentTime:0,sampleRate:8000,state:'running',destination:node('out'),made:[],calls:[],
    resume(){this.calls.push('resume');this.state='running';return Promise.resolve();},
    suspend(){this.calls.push('suspend');this.state='suspended';return Promise.resolve();},
    createGain(){const g=Object.assign(node('gain'),{gain:param(1)});this.made.push(g);return g;},
    createBiquadFilter(){const f=Object.assign(node('filter'),{type:'',frequency:param(350),Q:param(1)});this.filter=f;return f;},
    createOscillator(){return Object.assign(node('tone'),{frequency:{value:0},start(){},stop(){}});},
    createBuffer(channels,length,rate){const data=Array.from({length:channels},()=>new Float32Array(length));return {length,sampleRate:rate,duration:length/rate,getChannelData:c=>data[c]};},
    createBufferSource(){const s=Object.assign(node('source'),{loop:false,start(){this.started=true;},stop(){}});this.made.push(s);return s;}};
  return context;
}
function fakeStore(initial={}){
  const kept=new Map(Object.entries(initial));
  return {getItem:k=>kept.has(k)?kept.get(k):null,setItem(k,v){kept.set(k,String(v));},kept};
}
function fakePage(){
  const heard={};
  return {hidden:false,addEventListener(type,fn){heard[type]=fn;},removeEventListener(){},show(hidden){this.hidden=hidden;heard.visibilitychange();}};
}

test('sound is on by default, and no audio context is made until a gesture wakes it, and then only one',()=>{
  let made=0;
  const context=fakeContext(),engine=createSoundEngine({makeContext:()=>{made++;return context;},store:fakeStore(),page:fakePage()});
  assert.equal(made,0,'a page may not start audio by itself');
  assert.equal(engine.enabled,true,'a first visit has sound on');
  assert.equal(engine.running,false,'but nothing can play until a click, tap or key press');
  assert.equal(engine.context,null);
  engine.wake();
  assert.equal(made,1);
  assert.equal(engine.running,true);
  engine.wake();engine.unlock();engine.setEnabled(false);engine.setEnabled(true);
  assert.equal(made,1);
  assert.deepEqual(context.calls,[],'a context that is running is not asked to resume');
});

test('a first visit plays at the middle of the slider, through one master gain',()=>{
  const context=fakeContext(),engine=createSoundEngine({makeContext:()=>context,store:fakeStore(),page:fakePage()});
  assert.deepEqual([engine.volume,engine.muted,engine.enabled],[.5,false,true]);
  assert.equal(defaultVolume,.5);
  engine.wake();
  const [master,outdoors]=context.made;
  assert.deepEqual(master.to,[context.destination],'only the master gain reaches the speakers');
  assert.equal(engine.input,master);
  assert.equal(master.gain.value,1,'the middle of the slider leaves every sound at the level it was balanced at');
  assert.equal(context.made.filter(n=>n.kind==='source').length,0,'the engine plays nothing of its own: the campus sounds belong to the soundscape');
  assert.equal(engine.outdoors,outdoors);
  assert.deepEqual(outdoors.to,[context.filter]);assert.deepEqual(context.filter.to,[master]);
  assert.equal(outdoors.gain.value,1);
  assert.equal(context.filter.type,'lowpass');
  assert.equal(context.filter.frequency.value,context.sampleRate/2,'in the open the filter sits at the top of its range, where it passes everything');
});

test('the slider is heard evenly: each halving is ten decibels, and the top adds as much',()=>{
  const db=volume=>20*Math.log10(gainFor(volume));
  assert.equal(gainFor(.5),1);assert.equal(gainFor(0),0);
  assert.ok(Math.abs(db(1)-10.03)<.01&&Math.abs(db(.25)+10.03)<.01&&Math.abs(db(.125)+20.07)<.01);
  assert.ok(gainFor(1)<3.2,'full volume cannot push a single voice past full scale');
  assert.equal(gainFor(7),gainFor(1));assert.equal(gainFor(-1),0);
});

test('a browser that holds the audio back is tried again at the next gesture, and nothing plays meanwhile',async()=>{
  const context=fakeContext();
  let allow=null;
  context.state='suspended';
  context.resume=function(){this.calls.push('resume');return new Promise(done=>{allow=()=>{this.state='running';done();};});};
  const engine=createSoundEngine({makeContext:()=>context,store:fakeStore(),page:fakePage()});
  engine.wake();
  assert.equal(engine.running,false,'the browser has not let the context run');
  assert.equal(engine.enabled,true,'and the visitor’s choice still reads as on');
  engine.wake();
  assert.deepEqual(context.calls,['resume','resume'],'each gesture asks again');
  allow();await null;await null;
  assert.equal(engine.running,true);
  const refused=createSoundEngine({makeContext:()=>{throw new Error('no audio here');},store:fakeStore(),page:fakePage()});
  assert.doesNotThrow(()=>refused.wake());
  assert.doesNotThrow(()=>refused.setEnabled(true));
  assert.equal(refused.running,false);assert.equal(refused.enabled,true,'the control is not dead: it shows the choice');
  const hidden=fakePage();hidden.hidden=true;
  const later=fakeContext(),behind=createSoundEngine({makeContext:()=>later,store:fakeStore(),page:hidden});
  later.state='suspended';behind.wake();
  assert.deepEqual(later.calls,[],'a hidden page starts nothing');
});

test('the volume, the mute and turning sound off are remembered between visits',()=>{
  const store=fakeStore(),context=fakeContext();
  const engine=createSoundEngine({makeContext:()=>context,store,page:fakePage()});
  engine.wake();
  assert.deepEqual([...store.kept],[],'starting by default stores nothing: only a choice is kept');
  engine.setVolume(.25);
  assert.equal(context.made[0].gain.set.at(-1),gainFor(.25));
  engine.setMuted(true);
  assert.equal(context.made[0].gain.set.at(-1),0);
  engine.setVolume(.8);
  assert.equal(context.made[0].gain.set.at(-1),0,'moving the slider does not undo a mute');
  const again=createSoundEngine({makeContext:fakeContext,store,page:fakePage()});
  assert.deepEqual([again.volume,again.muted,again.enabled],[.8,true,true]);
  again.wake();
  assert.equal(again.input.gain.value,0,'a remembered mute silences the first sound of the next visit');
  again.setMuted(false);
  assert.ok(Math.abs(again.input.gain.set.at(-1)-gainFor(.8))<1e-9);
  assert.deepEqual(readSoundSettings(store),{volume:.8,muted:false,on:true,birdActivity:.30,mix:evenMix});
  again.setEnabled(false);
  assert.equal(again.running,false);
  assert.deepEqual(readSoundSettings(store),{volume:.8,muted:false,on:false,birdActivity:.30,mix:evenMix});
  let made=0;
  const third=createSoundEngine({makeContext:()=>{made++;return fakeContext();},store,page:fakePage()});
  assert.equal(third.enabled,false,'sound turned off stays off on the next visit');
  third.wake();
  assert.equal(made,0,'and the gesture that enters the campus starts nothing');
  third.setEnabled(true);
  assert.equal(third.running,true);assert.equal(made,1);
  assert.equal(readSoundSettings(store).on,true);
});

test('a damaged or missing setting falls back to the default: on, at the middle, unmuted',()=>{
  const fresh={volume:.5,muted:false,on:true,birdActivity:.30,mix:evenMix};
  assert.deepEqual(readSoundSettings(fakeStore({'wellesley.volume':'loud','wellesley.muted':'yes','wellesley.sound':'maybe'})),fresh);
  assert.deepEqual(readSoundSettings(fakeStore({'wellesley.volume':'7'})),{...fresh,volume:1});
  assert.deepEqual(readSoundSettings(fakeStore({'wellesley.volume':'0'})),{...fresh,volume:0},'a slider left at nothing is a choice');
  assert.deepEqual(readSoundSettings(null),fresh);
  assert.deepEqual(readSoundSettings({getItem(){throw new Error('blocked');}}),fresh);
  const engine=createSoundEngine({makeContext:fakeContext,store:{getItem:()=>null,setItem(){throw new Error('full');}},page:fakePage()});
  engine.setVolume(.3);
  assert.equal(engine.volume,.3,'a store that cannot be written still changes the volume');
});

test('a hidden page suspends the sound and a shown one resumes it',()=>{
  const context=fakeContext(),page=fakePage(),engine=createSoundEngine({makeContext:()=>context,store:fakeStore(),page});
  page.show(true);
  assert.deepEqual(context.calls,[],'nothing to suspend before sound exists');
  page.show(false);
  engine.wake();
  context.calls.length=0;
  page.show(true);
  assert.deepEqual(context.calls,['suspend']);
  page.show(false);
  assert.deepEqual(context.calls,['suspend','resume']);
  context.state='suspended';context.calls.length=0;
  page.show(true);page.show(false);
  assert.deepEqual(context.calls,[],'a context the page did not suspend is left alone');
});

test('the carillon rings through the engine, so the volume and the mute govern it',()=>{
  const context=fakeContext(),engine=createSoundEngine({makeContext:()=>context,store:fakeStore(),page:fakePage()});
  const carillon=createCarillon({tower:{x:16.6,z:26},makeContext:engine.unlock,output:()=>engine.outdoors});
  engine.setEnabled(false);
  assert.ok(carillon.play());
  assert.equal(engine.enabled,false,'ringing the bells does not turn the campus sounds back on');
  assert.equal(engine.running,false);
  const [master,outdoors,bells]=context.made;
  assert.equal(engine.context,context);
  assert.deepEqual(bells.to,[outdoors],'the bells are heard through a wall or the lake like any sound of the open air');
  assert.deepEqual(master.to,[context.destination]);
  engine.setMuted(true);
  assert.equal(master.gain.set.at(-1),0);
});

test('a wall or the lake muffles the open air, and coming out restores it exactly',()=>{
  const context=fakeContext(),engine=createSoundEngine({makeContext:()=>context,store:fakeStore(),page:fakePage()});
  engine.wake();
  const outdoors=engine.outdoors,veil=context.filter,open=context.sampleRate/2;
  assert.equal(engine.shelter,null);
  engine.setShelter('indoors');
  assert.equal(engine.shelter,'indoors');
  assert.deepEqual([veil.frequency.set.at(-1),outdoors.gain.set.at(-1)],[shelters.indoors.hertz,shelters.indoors.gain]);
  assert.deepEqual(veil.frequency.held,[],'nothing is left scheduled to open the filter again');
  const moves=veil.frequency.set.length;
  engine.setShelter('indoors');
  assert.equal(veil.frequency.set.length,moves,'asking again changes nothing');
  engine.setShelter('underwater');
  assert.deepEqual([veil.frequency.set.at(-1),outdoors.gain.set.at(-1)],[shelters.underwater.hertz,shelters.underwater.gain]);
  assert.ok(shelters.underwater.hertz<shelters.indoors.hertz,'water takes more of the brightness than a wall');
  engine.setShelter(null);
  assert.deepEqual([veil.frequency.set.at(-1),outdoors.gain.set.at(-1)],[open,1]);
  assert.deepEqual([veil.frequency.held,outdoors.gain.held],[[open],[1]],'the fade is finished off at exactly open');
  engine.setShelter('indoors');
  assert.deepEqual(veil.frequency.held,[],'going back in cancels that');
  engine.setShelter('a cave');
  assert.equal(engine.shelter,null,'an unknown shelter is the open air');
  const early=createSoundEngine({makeContext:fakeContext,store:fakeStore(),page:fakePage()});
  early.setShelter('underwater');early.unlock();
  assert.equal(early.outdoors.gain.value,shelters.underwater.gain,'a shelter asked for before sound exists is in place when it starts');
});

test('a module can ask for a voice before the soundscape exists',()=>{
  assert.equal(soundscape.voice('goose',0,0),false);
  const asked=[];
  soundscape.attach({voice:(...all)=>{asked.push(all);return true;}});
  assert.equal(soundscape.voice('goose',12,-40),true);
  assert.deepEqual(asked,[['goose',12,-40,undefined]]);
  soundscape.attach(null);
  assert.equal(soundscape.voice('goose',0,0),false);
});

test('bird activity is remembered independently of volume and mute',()=>{
  const store=fakeStore(),make=()=>createSoundEngine({makeContext:fakeContext,store,page:fakePage()});
  const engine=make();
  assert.equal(engine.birdActivity,.30);
  engine.setBirdActivity(0);
  assert.equal(engine.context,null,'the slider works before audio is unlocked');
  const again=make();assert.equal(again.birdActivity,0);
  again.setEnabled(true);
  assert.equal(again.birdOutput.gain.value,0);assert.deepEqual(again.birdOutput.to,[again.channel('birds')]);assert.deepEqual(again.channel('birds').to,[again.outdoors]);
  again.setMuted(true);again.setBirdActivity(.5);
  assert.equal(again.birdOutput.gain.value,1,'admitted calls keep their own level');
  assert.equal(again.input.gain.set.at(-1),0,'the master still mutes the bus');
  again.setEnabled(false);assert.equal(again.birdOutput.gain.value,0);
  assert.equal(make().birdActivity,.5);
  assert.equal(readSoundSettings(fakeStore({'wellesley.birdActivity':'bird'})).birdActivity,.3);
});

test('the audio can be opened while the campus loads, and stays silent until a gesture wakes it',async()=>{
  // Opening it on the first key press stopped the page for about 0.2 s (frame-rate check, 4 December 2026).
  let made=0;
  const context=fakeContext(),engine=createSoundEngine({makeContext:()=>{made++;return context;},store:fakeStore(),page:fakePage()});
  engine.prepare();
  assert.equal(made,1,'opened ahead of the gesture');
  assert.deepEqual(context.calls,['suspend'],'a browser that let it run at once is asked to pause it');
  assert.equal(engine.running,false,'nothing is played before a click, tap or key press');
  engine.prepare();assert.equal(made,1,'and only once');
  engine.wake();
  assert.equal(engine.running,false,'not counted as running while the pause may still be under way');
  await new Promise(r=>setTimeout(r));
  assert.deepEqual(context.calls,['suspend','resume'],'the gesture resumes it');
  assert.equal(engine.running,true);
  assert.equal(made,1,'the gesture does not open a second one');
});

test('a browser that holds the early audio suspended is simply resumed by the gesture; sound turned off opens nothing',async()=>{
  const held=fakeContext();held.state='suspended';
  const engine=createSoundEngine({makeContext:()=>held,store:fakeStore(),page:fakePage()});
  engine.prepare();
  assert.deepEqual(held.calls,[]);assert.equal(engine.running,false);
  held.state='running';assert.equal(engine.running,false,'a context that starts by itself does not count until a gesture');
  held.state='suspended';
  await engine.wake();
  assert.equal(engine.running,true);
  let made=0;
  const off=createSoundEngine({makeContext:()=>{made++;return fakeContext();},store:fakeStore({'wellesley.sound':'0'}),page:fakePage()});
  off.prepare();assert.equal(made,0,'a visitor who turned sound off gets no audio device opened');
  const refused=createSoundEngine({makeContext:()=>{throw new Error('no audio here');},store:fakeStore(),page:fakePage()});
  refused.prepare();assert.equal(refused.context,null,'and where there is no audio nothing breaks');
});

test('each slider in the Sound window turns its own kind of sound up or down, and is remembered',()=>{
  const store=fakeStore({}),context=fakeContext();
  const engine=createSoundEngine({makeContext:()=>context,store,page:fakePage()});
  engine.wake();
  const birds=engine.channel('birds'),deep=engine.channel('water',{near:true}),water=engine.channel('water');
  assert.deepEqual(birds.to,[engine.outdoors],'a sound of the open air is still muffled by a wall or the lake');
  assert.deepEqual(deep.to,[engine.input],'the water round a diver is not');
  assert.equal(birds.gain.value,1,'at the middle a sound is as it was balanced');
  assert.equal(engine.channel('nonsense'),null);
  engine.setMix('water',.25);
  assert.ok(Math.abs(water.gain.set.at(-1)-gainFor(.25))<1e-9);
  assert.ok(Math.abs(deep.gain.set.at(-1)-gainFor(.25))<1e-9,'near and far water move together');
  assert.equal(birds.gain.set.length,0,'and nothing else moves');
  engine.setMix('roads',0);engine.setMix('carillon',3);engine.setMix('flutes',1);
  assert.deepEqual(readSoundSettings(store).mix,{...evenMix,water:.25,roads:0,carillon:1});
  assert.deepEqual(createSoundEngine({makeContext:fakeContext,store,page:fakePage()}).mix,{...evenMix,water:.25,roads:0,carillon:1});
  assert.deepEqual(readSoundSettings(fakeStore({'wellesley.mix':'{broken'})).mix,evenMix,'a damaged setting falls back to the middle');
  assert.deepEqual(readSoundSettings(fakeStore({'wellesley.mix':'{"birds":"loud","water":0}'})).mix,{...evenMix,water:0});
});
