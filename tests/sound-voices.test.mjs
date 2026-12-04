import test from 'node:test';
import assert from 'node:assert/strict';
import {voices,voiceKinds,renderVoice,seeded} from '../dist/sound-voices.js';
import {judge,notes,strongest,centre,sounding,peak} from '../tools/sound-analysis.mjs';

const render=(kind,seed=11)=>renderVoice(kind,seeded(seed));
const first=(kind,seed)=>render(kind,seed)[0];

test('every voice measures as the sound it stands for, from several seeds',()=>{
  for(const kind of voiceKinds)for(const seed of [3,17,101]){
    const {rate,facts,loop}=voices[kind],{measured,wrong}=judge(kind,render(kind,seed),rate,facts,loop);
    assert.deepEqual(wrong,[],`${kind} (seed ${seed}) measured ${JSON.stringify(measured)}`);
  }
});

test('no voice clips, is silent or holds a sample that is not a number',()=>{
  for(const kind of voiceKinds)for(const channel of render(kind)){
    const top=peak(channel);
    assert.ok(top>.5&&top<1,`${kind} peaks at ${top}`);
    assert.ok(channel.every(Number.isFinite),kind);
  }
});

test('a voice rendered twice from one seed is identical, and differs from another seed',()=>{
  for(const kind of ['robin','goose','rain','step-snow']){
    assert.deepEqual(first(kind,5),first(kind,5),kind);
    const other=first(kind,6),same=first(kind,5);
    assert.ok(other.length!==same.length||other.some((v,i)=>v!==same[i]),kind+' varies from call to call');
  }
});

test('the robin carols three to five phrases with a breath between them',()=>{
  for(const seed of [1,2,3,4,5,6]){
    const song=first('robin',seed),phrases=notes(song,32000,{gap:.15});
    assert.ok(phrases.length>=3&&phrases.length<=5,'phrases: '+phrases.length);
    for(const p of phrases){
      assert.ok(p.end-p.start>.12&&p.end-p.start<.5,'a phrase is a few slurred whistles');
      const f=strongest(song,32000,p.start,p.end);
      assert.ok(f>1700&&f<4200,'whistled between 1.7 and 4.2 kHz: '+f);
    }
  }
});

test('the chickadee whistles fee-bee: two notes, the second about a whole tone lower',()=>{
  const call=first('chickadee'),[fee,bee]=notes(call,32000);
  const high=strongest(call,32000,fee.start+.1,fee.end-.05),low=strongest(call,32000,bee.start+.05,bee.end-.05);
  assert.ok(high>3600&&high<4200,'fee near 4 kHz: '+high);
  assert.ok(low>3150&&low<3550,'bee near 3.4 kHz: '+low);
  assert.ok(high/low>1.1&&high/low<1.22);
  assert.ok(bee.start-fee.end>.05&&bee.start-fee.end<.2,'a short gap between them');
});

test('the cardinal slurs slow whistles down and then quick ones up',()=>{
  const song=first('cardinal'),found=notes(song,32000);
  const lengths=found.map(n=>n.end-n.start);
  assert.ok(lengths[0]>.25&&lengths.at(-1)<.16,'slow notes first, quick notes after');
  const gaps=found.slice(1).map((n,i)=>n.start-found[i].start);
  assert.ok(gaps[0]>.38&&gaps.at(-1)<.22,'the song speeds up');
});

test('the dove coos low and the owl hoots lower, five hoots in a stutter',()=>{
  const coo=first('dove'),hoot=first('owl');
  assert.ok(strongest(coo,16000)>410&&strongest(coo,16000)<700);
  assert.ok(strongest(hoot,16000)<strongest(coo,16000));
  const hoots=notes(hoot,16000);
  assert.equal(hoots.length,5);
  const gaps=hoots.slice(1).map((n,i)=>n.start-hoots[i].start);
  assert.ok(gaps[1]<gaps[0]/2&&gaps[1]<gaps[2]/2,'the second and third hoots come close together: '+gaps.map(g=>g.toFixed(2)));
});

test('the hawk’s scream lasts two seconds or more and slides downward',()=>{
  const scream=first('hawk'),seconds=sounding(scream,32000);
  assert.ok(seconds>2&&seconds<2.8);
  const early=strongest(scream,32000,.2,.7),late=strongest(scream,32000,seconds-.6,seconds-.1);
  assert.ok(early>2800&&late<2500&&early/late>1.25,`${early} falling to ${late}`);
});

test('spring peepers peep near 2.9 kilohertz, singly and in chorus',()=>{
  const peep=first('peeper'),[left,right]=render('peepers');
  assert.ok(Math.abs(strongest(peep,32000)-2950)<300);
  assert.ok(sounding(peep,32000)<.2);
  for(const side of [left,right])assert.ok(Math.abs(strongest(side,32000)-2950)<350);
  assert.ok(left.some((v,i)=>v!==right[i]),'the chorus is spread left and right');
  assert.ok(notes(left,32000,{gap:.02,least:.03}).length>20,'many peeps in eight seconds');
});

test('crickets chirp far above the frogs, and the bullfrog far below',()=>{
  const [crickets]=render('crickets'),frog=first('bullfrog');
  assert.ok(strongest(crickets,32000)>4200&&strongest(crickets,32000)<5100);
  assert.ok(strongest(frog,16000)>170&&strongest(frog,16000)<350);
  assert.ok(centre(frog,16000)<900);
});

test('the train horn sounds its chord twice',()=>{
  const horn=first('horn'),blasts=notes(horn,16000,{gap:.25,floor:.25});
  assert.equal(blasts.length,2);
  for(const blast of blasts)assert.ok(blast.end-blast.start>2&&blast.end-blast.start<4.2,'a long blast');
  for(const tone of voices.horn.facts.chord){
    const heard=strongest(horn,16000,blasts[1].start+.4,blasts[1].end-.6,tone*.97,tone*1.03);
    assert.ok(Math.abs(heard/tone-1)<.012,`${tone} Hz is in the second blast too: ${heard}`);
  }
  assert.ok(centre(horn,16000)<1200,'dulled by distance');
});

test('the rumble under the lake is far lower than the lapping at its edge',()=>{
  const deep=first('deep'),[lapping]=render('water');
  assert.ok(centre(deep,16000)<420,'a low rumble: '+centre(deep,16000));
  assert.ok(centre(deep,16000)<centre(lapping,32000)/3);
  assert.equal(deep.length,8*16000);
});

test('each surface gives a different footstep',()=>{
  const step=kind=>first('step-'+kind);
  const middle=Object.fromEntries(['path','grass','boards','snow','indoors'].map(kind=>[kind,centre(step(kind),32000)]));
  assert.ok(middle.grass<middle.path,'grass is duller than a path');
  assert.ok(middle.snow>middle.path,'snow is brighter and crisper');
  assert.ok(middle.boards<middle.grass,'boards ring low');
  assert.ok(sounding(step('snow'),32000)>sounding(step('path'),32000),'a crunch outlasts a tap');
  assert.ok(sounding(step('indoors'),32000)>sounding(step('path'),32000),'a room answers');
  assert.ok(sounding(step('boards'),32000)>sounding(step('path'),32000),'a plank rings on');
  for(const kind of Object.keys(middle))assert.ok(step(kind).length/32000<=.4,'a footfall is over before the next');
});

test('the beds join up where they repeat',()=>{
  for(const kind of voiceKinds.filter(k=>voices[k].loop))for(const channel of render(kind)){
    let most=0;
    for(let i=1;i<channel.length;i++)most=Math.max(most,Math.abs(channel[i]-channel[i-1]));
    assert.ok(Math.abs(channel[0]-channel.at(-1))<=most,kind+' has no click at the join');
  }
  assert.deepEqual(voiceKinds.filter(k=>voices[k].loop).sort(),['air','crickets','deep','leaves','peepers','rain','traffic','water']);
});
