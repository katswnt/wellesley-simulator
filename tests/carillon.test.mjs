import test from 'node:test';
import assert from 'node:assert/strict';
import {americaTheBeautiful,beatSeconds,bells,bellForKey,bellIndex,buildKeyMap,carry,createCarillon,hourStrike,isQuietHour,keyLabel,keyMap,
  schedule,STRIKE_GRACE,STRIKE_SPACING,tunes,tuneSeconds} from '../dist/carillon.js';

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

test('the 32 bells run from the bourdon G to E, without the two missing bass semitones',()=>{
  assert.equal(bells.length,32);
  assert.equal(bells[0].note,'G3');
  assert.equal(bells.at(-1).note,'E6');
  assert.ok(Math.abs(bells[0].hertz-196)<.1,'the low G of a violin');
  assert.deepEqual(bells.slice(0,4).map(b=>b.note),['G3','A3','B3','C4']);
  for(let i=1;i<bells.length;i++)assert.ok(bells[i].hertz>bells[i-1].hertz);
  // Every bell has its own accessible name, which says which bell and which note.
  assert.equal(new Set(bells.map(b=>b.name)).size,32);
  assert.equal(bells[0].name,'Bell 1, G 3, the bourdon');
  assert.equal(bells[4].name,'Bell 5, C sharp 4');
  assert.equal(bellIndex('Gs3'),-1);
  assert.equal(bellIndex('Db5'),bellIndex('Cs5'),'a flat finds its sharp');
});

test('the key map gives every bell one key, naturals on a letter row and sharps on the row above',()=>{
  assert.equal(keyMap.length,32);
  assert.ok(keyMap.every(Boolean),'no bell is left without a key');
  assert.equal(new Set(keyMap).size,32,'no key rings two bells');
  const rows={bottom:'KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash',home:'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote',
    top:'KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight',digits:'Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal'};
  const rowOf=code=>Object.keys(rows).find(r=>rows[r].split(' ').includes(code));
  bells.forEach((bell,i)=>{
    const row=rowOf(keyMap[i]);
    if(i<15)assert.equal(row,bell.natural?'bottom':'home',bell.note);
    else assert.equal(row,bell.natural?'top':'digits',bell.note);
  });
  // The lower bells start at Z; the upper start an octave of C at Q, with C sharp on 2.
  assert.equal(keyMap[0],'KeyZ');
  assert.equal(keyMap[bellIndex('C5')],'KeyQ');
  assert.equal(keyMap[bellIndex('Cs5')],'Digit2');
  assert.equal(keyMap[bellIndex('Cs4')],'KeyG','C sharp sits between C (V) and D (B)');
  assert.equal(keyMap.at(-1),'KeyP');
  for(let i=0;i<32;i++)assert.equal(bellForKey(keyMap[i]),i);
  assert.equal(bellForKey('KeyA'),-1,'the sharp the bass lacks has no bell');
  assert.equal(bellForKey('Space'),-1);
  assert.deepEqual(['Comma','Slash','Digit2','KeyQ','Semicolon'].map(keyLabel),[',','/','2','Q',';']);
  // A shorter run of bells, starting on a sharp, still maps without gaps.
  const few=[{natural:false},{natural:true},{natural:false},{natural:true}];
  assert.deepEqual(buildKeyMap(few),['KeyA','KeyZ','KeyS','KeyX']);
});

test('every tune is public domain, credited, and rung only on bells the tower has',()=>{
  assert.equal(tunes[0].id,'america-the-beautiful','Wellesley’s own tune comes first');
  assert.ok(tunes.length>=5);
  assert.equal(new Set(tunes.map(t=>t.id)).size,tunes.length);
  for(const tune of tunes) {
    assert.ok(tune.title&&tune.credit.length>20,tune.id);
    for(const {note} of tune.notes)assert.ok(bellIndex(note)>=0,tune.id+' rings '+note);
    const strikes=schedule(tune);
    for(let i=1;i<strikes.length;i++)assert.ok(strikes[i].at>strikes[i-1].at,tune.id);
    assert.ok(tuneSeconds(tune)>15&&tuneSeconds(tune)<60,tune.id+' lasts '+tuneSeconds(tune));
  }
});

test('Queen’s Change rings rounds, then the odd bells and the even, then rounds',()=>{
  const notes=tunes.find(t=>t.id==='queens-change').notes.map(n=>n.note);
  const rounds=['C6','B5','A5','G5','F5','E5','D5','C5'],queens=['C6','A5','F5','D5','B5','G5','E5','C5'];
  assert.deepEqual(notes.slice(0,8),rounds);
  assert.deepEqual(notes.slice(16,24),queens);
  assert.deepEqual(notes.slice(-8),rounds);
});

test('the hour is struck at the top of the real hour in Wellesley, winter and summer',()=>{
  const at=iso=>Date.parse(iso);
  // 3 PM Eastern Standard Time is 20:00 UTC.
  assert.deepEqual(hourStrike(at('2026-12-11T19:59:59Z'),at('2026-12-11T20:00:00.400Z')),{hour:15,count:3,at:at('2026-12-11T20:00:00Z')});
  // 3 PM Eastern Daylight Time is 19:00 UTC.
  assert.equal(hourStrike(at('2026-07-04T18:59:59Z'),at('2026-07-04T19:00:01Z')).count,3);
  // Noon strikes twelve; 1 PM strikes one.
  assert.equal(hourStrike(at('2026-12-11T16:59:59Z'),at('2026-12-11T17:00:01Z')).count,12);
  assert.equal(hourStrike(at('2026-12-11T17:59:59Z'),at('2026-12-11T18:00:01Z')).count,1);
  // Nothing between hours, and nothing struck twice.
  assert.equal(hourStrike(at('2026-12-11T20:10:00Z'),at('2026-12-11T20:10:01Z')),null);
  assert.equal(hourStrike(at('2026-12-11T20:00:01Z'),at('2026-12-11T20:00:02Z')),null);
  assert.equal(hourStrike(at('2026-12-11T20:00:02Z'),at('2026-12-11T20:00:01Z')),null);
  // A strike not caught within the grace (a hidden tab, a sleeping laptop) is let go.
  assert.equal(hourStrike(at('2026-12-11T19:40:00Z'),at('2026-12-11T20:20:00Z')),null);
  assert.ok(STRIKE_GRACE<=30000);
});

test('the tower is quiet through the night',()=>{
  const at=iso=>Date.parse(iso);
  // 10 PM, midnight and 7 AM Eastern are quiet; 8 AM and 9 PM are struck.
  assert.equal(hourStrike(at('2026-12-12T02:59:59Z'),at('2026-12-12T03:00:01Z')),null,'10 PM');
  assert.equal(hourStrike(at('2026-12-12T04:59:59Z'),at('2026-12-12T05:00:01Z')),null,'midnight');
  assert.equal(hourStrike(at('2026-12-12T11:59:59Z'),at('2026-12-12T12:00:01Z')),null,'7 AM');
  assert.equal(hourStrike(at('2026-12-12T12:59:59Z'),at('2026-12-12T13:00:01Z')).count,8,'8 AM');
  assert.equal(hourStrike(at('2026-12-12T01:59:59Z'),at('2026-12-12T02:00:01Z')).count,9,'9 PM');
  assert.deepEqual([...Array(24).keys()].filter(isQuietHour),[0,1,2,3,4,5,6,7,22,23]);
});

test('the bells carry across campus and fade with distance',()=>{
  assert.equal(carry(0),1);
  assert.ok(carry(70)===.5&&carry(300)<carry(100)&&carry(2000)>=.05);
});

function fakeAudio() {
  const made=[],gains=[];
  const param=()=>({value:1,set:[],setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){this.set.push(v);}});
  const context={currentTime:0,destination:{},resume(){},
    createGain(){const g={gain:param(),connect(next){return next;},disconnect(){this.off=true;}};gains.push(g);return g;},
    createOscillator(){const o={frequency:{value:0},connect(next){return next;},start(t){this.at=t;},stop(){}};made.push(o);return o;}};
  return {context,made,gains};
}

test('ringing schedules every bell once, follows the listener and can be stopped',()=>{
  const {context,made,gains}=fakeAudio();
  let asked=0;
  const carillon=createCarillon({tower:{x:16.6,z:26},makeContext:()=>{asked++;return context;}});
  assert.equal(carillon.playing,false);
  assert.ok(carillon.play());
  assert.equal(asked,1);
  assert.equal(made.length,56*8,'eight partials for each of 56 notes');
  assert.ok(carillon.playing);
  const master=gains[0];
  carillon.hear(16.6,26);carillon.hear(316.6,26);
  assert.ok(master.gain.set.at(-2)===1&&master.gain.set.at(-1)<.2);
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
  context.currentTime=0;carillon.play(tunes[1]);assert.equal(asked,1,'one audio context is reused');
  assert.equal(master.gain.set.at(-1),0,'a new ring stays silent while muted');
  assert.equal(gains.filter(g=>g.gain.set.length).length,1,'one gain, set by distance, carries every ring');
  carillon.stop();
  assert.equal(carillon.playing,false);
  assert.ok(gains.some(g=>g.off));
});

test('single bells and the hour ring through the same distance gain, and survive stopping a tune',()=>{
  const {context,made,gains}=fakeAudio();
  const carillon=createCarillon({tower:{x:0,z:0},makeContext:()=>context});
  assert.ok(carillon.ring(0));
  assert.equal(made.length,8);
  assert.ok(Math.abs(made[1].frequency.value-196)<.1,'the bourdon’s strike note');
  assert.equal(carillon.ring(32),false,'there is no 33rd bell');
  assert.equal(carillon.playing,false,'a single bell is not a tune');
  made.length=0;
  assert.ok(carillon.strikeHour(3));
  assert.equal(made.length,3*8);
  const starts=made.filter((_,i)=>i%8===0).map(o=>o.at);
  assert.ok(Math.abs(starts[1]-starts[0]-STRIKE_SPACING)<1e-9&&Math.abs(starts[2]-starts[1]-STRIKE_SPACING)<1e-9);
  assert.ok(made.every(o=>Math.abs(o.frequency.value/196-[.5,1,1.2,1.5,2,2.5,3,4.2][made.indexOf(o)%8])<.01),'struck on the bourdon');
  assert.equal(carillon.strikeHour(0),false);assert.equal(carillon.strikeHour(13),false);
  // At the console the bells are heard as in the cabin, wherever the explorer stood.
  carillon.hear(700,0);
  const master=gains[0];
  assert.ok(master.gain.set.at(-1)<.1);
  carillon.seat(true);assert.equal(master.gain.set.at(-1),1);
  carillon.hear(700,0);assert.equal(master.gain.set.at(-1),1);
  carillon.seat(false);assert.ok(master.gain.set.at(-1)<.1);
});
