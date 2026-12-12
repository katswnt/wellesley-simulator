// The lake's water (owner, 11 December 2026: "the lake sounds are weird"). The bed was one
// twelve-second mono piece of Lake Ontario's small surf, played round and round: it came back
// every twelve seconds, sat in the middle of the head, was a steady roar, and stopped dead ten
// metres from the bank and on the end of the rowing dock. Node cannot decode the shipped
// recordings, so pieces like them stand in: mono, twelve seconds, a steady wash of small surf
// with a slap now and then, cut so that the end does not run into the start.
// tools/lake-render.mjs and tools/dev/lake-check.mjs measure the real recordings the same way.
import test from 'node:test';
import assert from 'node:assert/strict';
import {renderLake,lakePlaces} from '../tools/lake-render.mjs';
import {lakeMeasures,lakeLimits,outside,envelope,earShareDb,selfMatch,channelMatch} from '../tools/sound-analysis.mjs';
import {soundPlan} from '../dist/sound-plan.js';
import {seeded} from '../dist/sound-voices.js';

const pieceRate=16000;
function surfPiece(seed){
  const random=seeded(seed),n=pieceRate*12,x=new Float32Array(n);
  let low=0,lower=0,swell=random()*6;
  for(let i=0;i<n;i++){
    const w=random()*2-1;low+=.25*(w-low);lower+=.02*(w-lower);
    const t=i/pieceRate,slap=t%2.6<.25?1.8-3*(t%2.6):1;
    x[i]=(low*.8+lower*3)*(.85+.15*Math.sin(t*1.3+swell))*slap;
  }
  let sum=0;for(const v of x)sum+=v*v;
  const scale=.079/Math.sqrt(sum/n);
  for(let i=0;i<n;i++)x[i]*=scale;
  return x;
}
const pieces=[1,2,3].map(surfPiece);
const render=(place,more={})=>renderLake({place:lakePlaces[place],pieces,pieceRate,rate:8000,seconds:70,...more});
const db=v=>20*Math.log10(v||1e-12);
const heard=channels=>lakeMeasures(channels,8000,{to:2}).heardDb;

test('the stand-in pieces are like the shipped ones: mono, a steady wash, twelve seconds',()=>{
  for(const piece of pieces){
    const m=lakeMeasures([piece,piece],pieceRate,{to:5});
    assert.ok(m.floor>.7,'a steady roar: floor '+m.floor.toFixed(2));
    assert.ok(Math.abs(m.rmsDb+22)<1,'as loud as the shipped pieces');
  }
});

test('at the bank the lake never comes round again within a minute, has no join to click, and fills both ears',async()=>{
  const {channels,rate}=await render('bank',{seconds:130});
  const m=lakeMeasures(channels,rate,{to:60});
  assert.deepEqual(outside(m,{repeat:lakeLimits.repeat,step:lakeLimits.step,width:lakeLimits.width}),[],JSON.stringify(m));
  // The two ears do not hear one sound, not even half a minute in.
  assert.ok(channelMatch(channels[0].subarray(rate*30,rate*60),channels[1].subarray(rate*30,rate*60))<lakeLimits.width[1]);
});

test('the lake laps: separate laps over a quiet wash, not the steady roar of surf',async()=>{
  const {channels,rate,sounds}=await render('bank');
  const m=lakeMeasures(channels,rate,{to:2});
  assert.deepEqual(outside(m,{floor:lakeLimits.floor}),[],'floor '+m.floor.toFixed(2));
  const laps=sounds.filter(([kind])=>kind==='lap').map(([,when])=>when);
  assert.ok(laps.length>=12&&laps.length<=40,laps.length+' laps in seventy seconds');
  // At irregular gaps, not a beat.
  const gaps=laps.slice(1).map((t,i)=>t-laps[i]),mean=gaps.reduce((a,b)=>a+b)/gaps.length;
  const spread=Math.sqrt(gaps.reduce((a,b)=>a+(b-mean)**2,0)/gaps.length);
  assert.ok(spread/mean>.4,'gaps vary: '+(spread/mean).toFixed(2));
  // The rumble of the open lake's swell and the hiss of breaking crests are taken out.
  assert.ok(m.below250<.5&&m.centre<1800,JSON.stringify({below250:m.below250,centre:m.centre}));
});

test('the lake is loudest at the edge and on a dock, falls away over twenty-five metres, and is not heard beyond',async()=>{
  const level={};
  for(const place of ['bank','back10','back20','back30','back40','dock','lawn'])level[place]=heard((await render(place,{seconds:40})).channels);
  assert.ok(level.bank>level.back10+3&&level.back10>level.back20+5,JSON.stringify(level));
  assert.ok(level.bank-level.back20>=10&&level.bank-level.back20<=25,'twenty metres back is faint, not gone: '+(level.bank-level.back20).toFixed(1)+' dB');
  assert.ok(level.back30<-200&&level.back40<-200&&level.lawn<-200,'nothing thirty metres back or away from water');
  assert.ok(Math.abs(level.dock-level.bank)<4,'the end of a dock is as near the water as the bank: '+(level.dock-level.bank).toFixed(1)+' dB');
});

test('the lake is gentle: quieter than the songbirds, even its loudest laps',async()=>{
  const birds=await renderLake({place:lakePlaces.lawn,rate:8000,seconds:90,birds:true});
  const calls=envelope(birds.channels[0],8000,.4).filter(v=>v>1e-4).sort(),call=db(calls[calls.length>>1])+earShareDb(birds.channels[0],8000);
  const {channels}=await render('bank'),loud=envelope(channels[0],8000,.4).sort(),share=earShareDb(channels[0],8000);
  assert.ok(heard(channels)<call-6,`the lake ${heard(channels).toFixed(1)} dB against a bird's call ${call.toFixed(1)} dB`);
  assert.ok(db(loud[Math.floor(loud.length*.99)])+share<call,'its loudest moments stay under a call');
});

test('the lake follows the Water and rain slider',async()=>{
  const middle=heard((await render('bank',{seconds:30})).channels),low=heard((await render('bank',{seconds:30,mix:.25})).channels);
  assert.ok(Math.abs(middle-low-10)<1.5,`a quarter of the way along is about 10 dB down: ${(middle-low).toFixed(1)}`);
  assert.ok(heard((await render('bank',{seconds:20,mix:0})).channels)<-200,'and at zero it is silent');
});

test('under the surface the rumble does not come round again and fills both ears',async()=>{
  const {channels,rate,plan}=await render('bank',{under:true,seconds:60});
  assert.equal(plan.beds.deep,1);assert.equal(plan.beds.water,0);
  const mono=channels[0].map((v,i)=>(v+channels[1][i])/2);
  assert.ok(selfMatch(mono,rate,{to:28}).match<.3,'no repeat of the rumble');
  assert.ok(channelMatch(channels[0],channels[1])<.9,'not one sound in the middle of the head');
});

test('the plan: water strength falls from the edge over thirty metres, is full on a dock or afloat, and laps come with it',()=>{
  const at=(shore,more={})=>soundPlan({place:{shore,water:shore,lake:shore,road:600,woods:0,loud:null,over:0,...more},...(more.afloat?{afloat:true}:{})});
  assert.equal(at(.5).beds.water,1);
  assert.ok(at(10).beds.water>.4&&at(10).beds.water<.6);
  assert.ok(at(20).beds.water>.08&&at(20).beds.water<.16);
  assert.equal(at(30).beds.water,0);
  assert.equal(at(15,{over:1}).beds.water,1,'on the end of a dock');
  assert.ok(at(.5).laps>at(10).laps&&at(10).laps>at(20).laps&&at(20).laps>0);
  assert.equal(at(30).laps,0);
  assert.equal(soundPlan({place:{shore:.5,water:0,lake:0,road:600,woods:0,loud:null,over:1},underwater:true,afloat:true}).laps,0,'none under the surface');
});
