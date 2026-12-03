import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundEngine,readSoundSettings,gainFor,windLevel,soundscape} from '../dist/sound-engine.js';
import {createCarillon} from '../dist/carillon.js';

// A stand-in audio context that records what was built and where it was connected.
function fakeContext(){
  const param=value=>({value,set:[],setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){this.set.push(v);this.value=v;}});
  const node=kind=>({kind,to:[],connect(next){this.to.push(next);return next;},disconnect(){this.off=true;}});
  const context={currentTime:0,sampleRate:8000,state:'running',destination:node('out'),made:[],calls:[],
    resume(){this.calls.push('resume');this.state='running';return Promise.resolve();},
    suspend(){this.calls.push('suspend');this.state='suspended';return Promise.resolve();},
    createGain(){const g=Object.assign(node('gain'),{gain:param(1)});this.made.push(g);return g;},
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

test('no audio context is made until the visitor asks for sound, and then only one',()=>{
  let made=0;
  const context=fakeContext(),engine=createSoundEngine({makeContext:()=>{made++;return context;},store:fakeStore(),page:fakePage()});
  assert.equal(made,0);
  assert.equal(engine.enabled,false,'sound starts off');
  assert.equal(engine.context,null);
  engine.setEnabled(true);engine.unlock();engine.setEnabled(false);engine.setEnabled(true);
  assert.equal(made,1);
  assert.equal(engine.enabled,true);
});

test('the wind plays at its old level through one master gain',()=>{
  const context=fakeContext(),engine=createSoundEngine({makeContext:()=>context,store:fakeStore(),page:fakePage()});
  engine.setEnabled(true);
  const [master,source,wind]=context.made;
  assert.deepEqual(master.to,[context.destination],'only the master gain reaches the speakers');
  assert.equal(engine.input,master);
  assert.equal(master.gain.value,1,'full volume leaves the sound as it was');
  assert.ok(source.loop&&source.started);
  assert.deepEqual(wind.to,[master]);
  assert.equal(wind.gain.set.at(-1),windLevel);
  assert.equal(windLevel,.28);
  engine.setEnabled(false);
  assert.equal(wind.gain.set.at(-1),0);
  assert.equal(context.made.filter(n=>n.kind==='source').length,1,'turning sound on again reuses the wind');
});

test('the volume and the mute are remembered between visits',()=>{
  const store=fakeStore(),context=fakeContext();
  const engine=createSoundEngine({makeContext:()=>context,store,page:fakePage()});
  assert.deepEqual([engine.volume,engine.muted],[1,false],'a first visit is at full volume and not muted');
  engine.setEnabled(true);
  engine.setVolume(.5);
  assert.equal(context.made[0].gain.set.at(-1),gainFor(.5));
  assert.equal(gainFor(.5),.25,'half way on the slider is a quarter of the gain');
  engine.setMuted(true);
  assert.equal(context.made[0].gain.set.at(-1),0);
  engine.setVolume(.8);
  assert.equal(context.made[0].gain.set.at(-1),0,'moving the slider does not undo a mute');
  const again=createSoundEngine({makeContext:fakeContext,store,page:fakePage()});
  assert.deepEqual([again.volume,again.muted],[.8,true]);
  again.setEnabled(true);
  assert.equal(again.input.gain.value,0,'a remembered mute silences the first sound of the next visit');
  again.setMuted(false);
  assert.ok(Math.abs(again.input.gain.set.at(-1)-.64)<1e-9);
  assert.deepEqual(readSoundSettings(store),{volume:.8,muted:false});
});

test('a damaged or missing setting falls back to full volume, unmuted',()=>{
  assert.deepEqual(readSoundSettings(fakeStore({'wellesley.volume':'loud','wellesley.muted':'yes'})),{volume:1,muted:false});
  assert.deepEqual(readSoundSettings(fakeStore({'wellesley.volume':'7'})),{volume:1,muted:false});
  assert.deepEqual(readSoundSettings(null),{volume:1,muted:false});
  assert.deepEqual(readSoundSettings({getItem(){throw new Error('blocked');}}),{volume:1,muted:false});
  const engine=createSoundEngine({makeContext:fakeContext,store:{getItem:()=>null,setItem(){throw new Error('full');}},page:fakePage()});
  engine.setVolume(.3);
  assert.equal(engine.volume,.3,'a store that cannot be written still changes the volume');
});

test('a hidden page suspends the sound and a shown one resumes it',()=>{
  const context=fakeContext(),page=fakePage(),engine=createSoundEngine({makeContext:()=>context,store:fakeStore(),page});
  page.show(true);
  assert.deepEqual(context.calls,[],'nothing to suspend before sound exists');
  page.show(false);
  engine.setEnabled(true);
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
  const carillon=createCarillon({tower:{x:16.6,z:26},makeContext:engine.unlock,output:()=>engine.input});
  assert.ok(carillon.play());
  assert.equal(engine.enabled,false,'ringing the bells does not turn the campus sounds on');
  const [master,bells]=context.made;
  assert.equal(engine.context,context);
  assert.deepEqual(bells.to,[master]);
  assert.deepEqual(master.to,[context.destination]);
  engine.setMuted(true);
  assert.equal(master.gain.set.at(-1),0);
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
