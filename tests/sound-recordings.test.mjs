import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {createSoundEngine} from '../dist/sound-engine.js';
import {createSoundscape,withoutPadding} from '../dist/soundscape.js';
import {recordings,recordingCredits} from '../dist/sound-recordings.js';
import {voices,seeded} from '../dist/sound-voices.js';

// A stand-in audio context that can decode: each "file" decodes to a buffer as long as its bytes.
function decodingContext(){
  const param=value=>({value,setTargetAtTime(v){this.value=v;},setValueAtTime(){},cancelScheduledValues(){},linearRampToValueAtTime(v){this.value=v;}});
  const node=(kind,more={})=>Object.assign({kind,to:[],connect(next){this.to.push(next);return next;},disconnect(){}},more);
  const buffer=(channels,length,rate)=>{const data=Array.from({length:channels},()=>new Float32Array(length));return {numberOfChannels:channels,length,sampleRate:rate,duration:length/rate,getChannelData:c=>data[c]};};
  return {currentTime:0,sampleRate:44100,state:'running',destination:node('out'),sources:[],
    resume(){return Promise.resolve();},suspend(){},
    createGain(){return node('gain',{gain:param(1)});},
    createBiquadFilter(){return node('filter',{type:'',frequency:param(0),Q:param(1)});},
    createStereoPanner(){return node('pan',{pan:{value:0}});},
    createBuffer:buffer,
    decodeAudioData(bytes){const b=buffer(1,bytes.byteLength,44100);b.getChannelData(0).fill(.5);b.decoded=true;return Promise.resolve(b);},
    createBufferSource(){const s=node('source',{loop:false,playbackRate:{value:1},start(){},stop(){}});this.sources.push(s);return s;}};
}
function scene(load,list={robin:[{file:'assets/sounds/robin-a.mp3'},{file:'assets/sounds/robin-b.mp3'}]}){
  const context=decodingContext(),engine=createSoundEngine({makeContext:()=>context,store:null,page:null});
  engine.setBirdActivity(1);
  const scape=createSoundscape({engine,random:seeded(5),clock:()=>Date.UTC(2026,4,9,8),season:{name:'spring',early:false},
    places:{at(x,z,out){return Object.assign(out,{shore:400,water:400,lake:400,road:600,woods:.2,loud:null});}},recordings:list,load});
  scape.hear({x:0,z:0,yaw:0,move:'ground',active:true});
  engine.wake();
  return {context,scape};
}
const settle=()=>new Promise(resolve=>setTimeout(resolve,0));

test('a recorded voice is quiet until its pieces are decoded, then plays only them',async()=>{
  const asked=[],s=scene(file=>{asked.push(file);return Promise.resolve(new ArrayBuffer(file.endsWith('a.mp3')?3000:4000));});
  assert.equal(s.scape.voice('robin',5,5),false,'nothing is played while the pieces load');
  assert.deepEqual(asked,['assets/sounds/robin-a.mp3','assets/sounds/robin-b.mp3']);
  await settle();
  for(let i=0;i<6;i++){s.context.currentTime+=5;assert.equal(s.scape.voice('robin',5,5),true);}
  assert.ok(s.context.sources.every(source=>source.buffer.decoded),'every robin heard is a recording');
  assert.equal(new Set(s.context.sources.map(source=>source.buffer.length)).size,2,'and both pieces are used');
  assert.equal(asked.length,2,'each piece is fetched once');
  // A voice without recordings is still worked out in code.
  assert.equal(s.scape.voice('chickadee',5,5),true);
  assert.equal(s.context.sources.at(-1).buffer.decoded,undefined);
  s.scape.dispose();
});

test('a voice whose recordings cannot be fetched is worked out in code instead',async()=>{
  const s=scene(()=>Promise.reject(new Error('offline')));
  assert.equal(s.scape.voice('robin',5,5),false);
  await settle();
  assert.equal(s.scape.voice('robin',5,5),true);
  assert.equal(s.context.sources.at(-1).buffer.sampleRate,voices.robin.rate,'the synthesised robin');
  s.scape.dispose();
});

test("the encoder's silent padding is cut from a loop's ends, and nothing else",()=>{
  const context=decodingContext(),b=context.createBuffer(1,10000,44100),data=b.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=i<1105||i>=9000?0:Math.sin(i)*.2+.3;
  const trimmed=withoutPadding(context,b);
  assert.equal(trimmed.length,9000-1105);
  assert.ok(Math.abs(trimmed.getChannelData(0)[0])>1e-4);
  const whole=context.createBuffer(1,1000,44100);whole.getChannelData(0).fill(.3);
  assert.equal(withoutPadding(context,whole),whole,'a clip with no padding is left as it is');
});

// The recordings that ship: every listed piece exists, nothing ships unlisted, each source has a
// licence the site can carry and a credit, and the whole set stays small enough to fetch on a phone.
const allowed=/^(Public domain|CC0 1\.0|CC BY (3\.0|4\.0)|CC BY-SA (3\.0|4\.0))$/;
test('every recording ships with an open licence and a credit, and the set stays small',()=>{
  const dir=new URL('../dist/assets/sounds/',import.meta.url);
  const shipped=readdirSync(dir).filter(f=>!f.startsWith('.')).sort();
  const listed=Object.values(recordings).flat().map(p=>p.file.replace('assets/sounds/','')).sort();
  assert.deepEqual(shipped,listed,'the folder holds exactly the listed pieces');
  const sources=new Map(recordingCredits.map(c=>[c.id,c]));
  for(const [kind,pieces] of Object.entries(recordings)){
    assert.ok(voices[kind],`${kind} is a voice the soundscape knows`);
    // The red-tailed hawk is the exception: one clean, openly licensed scream was all there was,
    // and a hawk is heard rarely enough, each time at a slightly different speed, for one to do.
    assert.ok(voices[kind].loop||kind==='hawk'?pieces.length>=1:pieces.length>=2,`${kind} has enough pieces not to repeat itself`);
    for(const piece of pieces){
      const c=sources.get(piece.source);
      assert.ok(c,`${piece.file} names its source`);
      assert.match(c.licence,allowed,`${c.id}: ${c.licence}`);
      assert.ok(c.credit&&/^https:\/\//.test(c.page),`${c.id} has a credit and a page`);
      assert.ok(voices[kind].loop?piece.seconds>=8:piece.seconds<=12,`${piece.file} is ${piece.seconds} s`);
    }
  }
  const bytes=shipped.reduce((sum,f)=>sum+statSync(new URL(f,dir)).size,0);
  assert.ok(bytes<3.5e6,`${(bytes/1e6).toFixed(2)} MB of recordings`);
  const notices=readFileSync(new URL('../NOTICES.md',import.meta.url),'utf8');
  for(const c of recordingCredits)assert.ok(notices.includes(c.page),`NOTICES.md credits ${c.id}`);
  const page=readFileSync(new URL('../dist/field-guide/sounds/index.html',import.meta.url),'utf8');
  for(const c of recordingCredits)assert.ok(page.includes(c.page.replace(/&/g,'&amp;')),`the sound credits page credits ${c.id}`);
  assert.match(readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'),/href="\.\/field-guide\/sounds\/"/,'the Menu links to the credits');
});
