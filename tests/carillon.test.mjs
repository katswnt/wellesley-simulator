import test from 'node:test';
import assert from 'node:assert/strict';
import {americaTheBeautiful,beatSeconds,carry,createCarillon,schedule,tuneSeconds} from '../dist/carillon.js';

test('the tune is four sixteen-beat lines, each ending on a held note',()=>{
  const beats=americaTheBeautiful.map(n=>n.beats);
  assert.equal(americaTheBeautiful.length,56);
  for(let i=0;i<4;i++) {
    const line=beats.slice(i*14,i*14+14);
    assert.equal(line.reduce((a,b)=>a+b,0),i===3?17:16);
    assert.ok(line.at(-1)>=3);
  }
  // It opens on the fifth of the scale and comes home to the key note.
  assert.equal(americaTheBeautiful[0].note,'G4');
  assert.equal(americaTheBeautiful.at(-1).note,'C5');
  const strikes=schedule(americaTheBeautiful);
  assert.ok(strikes.every(s=>Number.isFinite(s.hertz)&&s.hertz>250&&s.hertz<700));
  assert.ok(Math.abs(strikes[0].hertz-392)<.1,'G above middle C');
  for(let i=1;i<strikes.length;i++)assert.ok(strikes[i].at>strikes[i-1].at);
  assert.ok(Math.abs(strikes.at(-1).at-61*beatSeconds)<1e-9);
});

test('the bells carry across campus and fade with distance',()=>{
  assert.equal(carry(0),1);
  assert.ok(carry(70)===.5&&carry(300)<carry(100)&&carry(2000)>=.05);
});

test('ringing schedules every bell once, follows the listener and can be stopped',()=>{
  const made=[],gains=[];
  const param=()=>({value:1,set:[],setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){this.set.push(v);}});
  const context={currentTime:0,destination:{},resume(){},
    createGain(){const g={gain:param(),connect(next){return next;},disconnect(){this.off=true;}};gains.push(g);return g;},
    createOscillator(){const o={frequency:{value:0},connect(next){return next;},start(t){this.at=t;},stop(){}};made.push(o);return o;}};
  let asked=0;
  const carillon=createCarillon({tower:{x:16.6,z:26},makeContext:()=>{asked++;return context;}});
  assert.equal(carillon.playing,false);
  assert.ok(carillon.play());
  assert.equal(asked,1);
  assert.equal(made.length,56*8,'eight partials for each of 56 notes');
  assert.ok(carillon.playing);
  const master=gains[0];
  carillon.hear(16.6,26);carillon.hear(316.6,26);
  assert.ok(master.gain.set[0]===1&&master.gain.set[1]<.2);
  carillon.setMuted(true);
  assert.equal(master.gain.set.at(-1),0);
  carillon.hear(86.6,26);
  assert.equal(master.gain.set.at(-1),0,'walking cannot restore muted audio');
  carillon.setMuted(false);
  assert.equal(master.gain.set.at(-1),.5,'unmute uses the current distance');
  assert.equal(made.length,56*8,'unmute leaves the scheduled tune running');
  assert.ok(carillon.playing);
  context.currentTime=tuneSeconds(americaTheBeautiful)+1;
  assert.equal(carillon.playing,false,'the tune ends by itself');
  carillon.setMuted(true);
  const nextMaster=gains.length;
  context.currentTime=0;carillon.play();assert.equal(asked,1,'one audio context is reused');
  assert.equal(gains[nextMaster].gain.value,0,'a new ring starts silent while muted');
  carillon.stop();
  assert.equal(carillon.playing,false);
  assert.ok(gains.some(g=>g.off));
});
