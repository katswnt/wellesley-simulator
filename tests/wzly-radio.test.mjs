import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRadio,wzlyStream,tuningSeconds} from '../dist/wzly-radio.js';
import {gainFor} from '../dist/sound-engine.js';

const here=new URL('.',import.meta.url).pathname;
function fakeAudio(log,{fails=false}={}){
  const listeners={};
  return {
    volume:1,preload:'auto',src:'',paused:true,
    addEventListener(type,fn){(listeners[type]??=[]).push(fn);},
    emit(type){for(const fn of listeners[type]??[])fn();},
    play(){log.push('play '+this.src);this.paused=false;return fails?Promise.reject(new Error('blocked')):Promise.resolve();},
    pause(){log.push('pause');this.paused=true;},
    removeAttribute(name){if(name==='src')this.src='';},
    load(){log.push('load '+this.src);},
  };
}
function fakePage(){
  const listeners=[];
  return {hidden:false,addEventListener(type,fn){if(type==='visibilitychange')listeners.push(fn);},change(hidden){this.hidden=hidden;listeners.forEach(fn=>fn());}};
}
function setup(options={}){
  const log=[],made=[],timers=[],states=[],page=fakePage(),engine={volume:.5,muted:false};
  const radio=createRadio({engine,page,onChange:s=>states.push(s),
    makeAudio:()=>{const a=fakeAudio(log,options);made.push(a);return a;},
    setTimer:(fn,ms)=>{timers.push({fn,ms});return timers.length;},clearTimer:()=>{}});
  return {radio,log,made,timers,states,page,engine};
}

test('the radio asks for nothing until it is switched on, then plays the station stream',()=>{
  const {radio,log,made,states}=setup();
  assert.equal(made.length,0,'no audio element before the switch');
  assert.equal(radio.state,'off');
  radio.setOn(true);
  assert.equal(made.length,1);
  assert.equal(made[0].src,wzlyStream);
  assert.equal(made[0].preload,'none');
  assert.deepEqual(log,['play '+wzlyStream]);
  made[0].emit('playing');
  assert.deepEqual(states,['tuning','playing']);
});

test('switching off stops the stream and lets go of it',()=>{
  const {radio,made,states}=setup();
  radio.setOn(true);made[0].emit('playing');
  radio.setOn(false);
  assert.ok(made[0].paused);
  assert.equal(made[0].src,'','the element drops the stream, so no data keeps arriving');
  assert.equal(radio.state,'off');
  assert.deepEqual(states,['tuning','playing','off']);
});

test('a stream that fails or never starts says so, and stops trying',async()=>{
  const failing=setup({fails:true});
  failing.radio.setOn(true);
  await new Promise(r=>setTimeout(r,0));
  assert.equal(failing.radio.state,'silent');
  assert.equal(failing.made[0].src,'');

  const quiet=setup();
  quiet.radio.setOn(true);
  assert.equal(quiet.timers[0].ms,tuningSeconds*1000);
  quiet.timers[0].fn();
  assert.equal(quiet.radio.state,'silent');
  assert.equal(quiet.made[0].src,'');

  const broken=setup();
  broken.radio.setOn(true);broken.made[0].emit('error');
  assert.equal(broken.radio.state,'silent');
});

test('the radio follows the volume, its own slider and Mute all',()=>{
  const {radio,made,engine}=setup();
  radio.setOn(true);
  assert.equal(made[0].volume,.5*gainFor(.5));
  engine.mix={radio:.25};radio.refresh();
  assert.ok(Math.abs(made[0].volume-.5*gainFor(.5)*gainFor(.25))<1e-12,'the Radio slider turns it down');
  engine.mix={radio:0};radio.refresh();assert.equal(made[0].volume,0);
  engine.mix={radio:.5};
  engine.volume=1;radio.refresh();
  assert.equal(made[0].volume,1,'never above full');
  engine.muted=true;radio.refresh();
  assert.equal(made[0].volume,0);
});

test('a hidden page stops the radio and a shown page tunes in again live',()=>{
  const {radio,made,page}=setup();
  radio.setOn(true);made[0].emit('playing');
  page.change(true);
  assert.equal(made[0].src,'');
  page.change(false);
  assert.equal(made.length,2,'a fresh connection, so it plays the broadcast as it is now');
  assert.equal(made[1].src,wzlyStream);
  // A late event from the old element changes nothing.
  made[0].emit('error');
  assert.equal(radio.state,'tuning');
  radio.setOn(false);page.change(true);page.change(false);
  assert.equal(made.length,2,'switched off, showing the page again starts nothing');
});

test('the Menu offers the radio, off, and the policy lets in only the station’s stream host for media',async()=>{
  const [html,policy,app]=await Promise.all(['../dist/index.html','../vercel.json','../dist/app.js'].map(p=>readFile(here+p,'utf8')));
  assert.match(html,/<button id="radioMenu" type="button" aria-pressed="false" aria-describedby="radioNote">WZLY radio <span id="radioStatus" aria-live="polite">Off<\/span><\/button>/);
  assert.doesNotMatch(app,/localStorage[^;\n]*radio/i,'the choice is not remembered, so no visit starts streaming by itself');
  const header=JSON.parse(policy).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
  const meta=html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)[1];
  for(const csp of [header,meta])assert.deepEqual(csp.match(/media-src ([^;]*)/)[1].split(' '),['\'self\'','https://*.radiomast.io']);
  assert.ok(new URL(wzlyStream).hostname.endsWith('.radiomast.io'));
});
