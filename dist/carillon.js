// The carillon in Galen Stone Tower. Bells are synthesised in the browser, so no
// recording ships. The bells, the tunes and the striking of the hour are described in
// DATA-SOURCES.md under "The carillon".

// ── The bells ──────────────────────────────────────────────────────────────────────
// Note names are a letter, an optional s (sharp) or b (flat) and an octave: C4 is middle C.
const letters={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
export function semitone(name) {
  const m=/^([A-G])([sb]?)(\d)$/.exec(name);
  if(!m)throw new Error('Not a note: '+name);
  return letters[m[1]]+(m[2]==='s'?1:m[2]==='b'?-1:0)+12*(Number(m[3])-4);
}
export const hertzOf=name=>261.6256*2**(semitone(name)/12);
const sharps=['C','Cs','D','Ds','E','F','Fs','G','Gs','A','As','B'];
const shown=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const spoken=['C','C sharp','D','D sharp','E','F','F sharp','G','G sharp','A','A sharp','B'];
const octaveOf=s=>Math.floor(s/12)+4,degreeOf=s=>((s%12)+12)%12;

// The 32 bells sound from the bourdon, G below middle C, up to the E two octaves and a sixth
// above it. The run is chromatic but for two semitones the bass has never had, G sharp and A sharp.
export const LOWEST='G3',HIGHEST='E6',MISSING=['Gs3','As3'];
const missing=new Set(MISSING.map(semitone));
const run=[];
for(let s=semitone(LOWEST);s<=semitone(HIGHEST);s++)if(!missing.has(s))run.push(s);
export const BELL_COUNT=run.length;
export const bells=run.map((s,i)=>{
  const degree=degreeOf(s),octave=octaveOf(s);
  return {number:i+1,note:sharps[degree]+octave,label:shown[degree]+octave,natural:!sharps[degree].endsWith('s'),
    hertz:261.6256*2**(s/12),
    name:'Bell '+(i+1)+', '+spoken[degree]+' '+octave+(i===0?', the bourdon':i===run.length-1?', the smallest':'')};
});
export const bellIndex=note=>bells.findIndex(b=>b.note===sharps[degreeOf(semitone(note))]+octaveOf(semitone(note)));

// ── The key map ────────────────────────────────────────────────────────────────────
// A computer keyboard laid out like the console's two rows of batons: the naturals run along
// a row of letters and each sharp sits on the row above, between its two naturals, as on a
// piano. The lower bells take the bottom two rows, the upper bells the top two. Keys are
// matched by their place on the keyboard (KeyboardEvent.code), whatever letters they carry.
const sections=[
  {naturals:['KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Comma','Period','Slash'],
    sharps:['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','Semicolon','Quote']},
  {naturals:['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP','BracketLeft','BracketRight'],
    sharps:['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal']}
];
const keyLabels={Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:'\'',BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'='};
export const keyLabel=code=>keyLabels[code]??code.replace(/^Key|^Digit/,'');
// One key for each bell, in bell order.
export function buildKeyMap(list=bells) {
  const codes=[];let section=0,natural=-1;
  for(const bell of list) {
    if(bell.natural) {
      natural++;
      if(natural>=sections[section].naturals.length&&section+1<sections.length){section++;natural=0;}
      codes.push(sections[section].naturals[natural]??null);
    }else codes.push(sections[section].sharps[natural+1]??null);
  }
  return codes;
}
export const keyMap=buildKeyMap();
export const bellForKey=code=>keyMap.indexOf(code);

// ── The tunes ──────────────────────────────────────────────────────────────────────
// Each tune is a list of [note, beats]. Only tunes whose melody and words are both in the public
// domain are here, Wellesley's first. Every note is one of the 32 bells (the tests check).
const line=(...pairs)=>pairs.map(([note,beats])=>({note,beats}));
// "America the Beautiful": words by Katharine Lee Bates, Wellesley class of 1880 and later a
// professor here, sung to Samuel A. Ward's 1882 melody "Materna".
export const americaTheBeautiful=[
  // O beautiful for spacious skies, for amber waves of grain,
  ...line(['G4',1],['G4',1.5],['E4',.5],['E4',1],['G4',1],['G4',1.5],['D4',.5],['D4',1],['E4',1],['F4',1],['G4',1],['A4',1],['B4',1],['G4',3]),
  // For purple mountain majesties above the fruited plain!
  ...line(['G4',1],['G4',1.5],['E4',.5],['E4',1],['G4',1],['G4',1.5],['D4',.5],['D4',1],['D5',1],['Cs5',1],['D5',1],['E5',1],['A4',1],['D5',3]),
  // America! America! God shed His grace on thee,
  ...line(['G4',1],['E5',1.5],['E5',.5],['D5',1],['C5',1],['C5',1.5],['B4',.5],['B4',1],['C5',1],['D5',1],['B4',1],['A4',1],['G4',1],['C5',3]),
  // And crown thy good with brotherhood from sea to shining sea!
  ...line(['C5',1],['C5',1.5],['A4',.5],['A4',1],['C5',1],['C5',1.5],['G4',.5],['G4',1],['G4',1],['A4',1],['C5',1],['G4',1],['D5',1],['C5',4])
];
// "Old Hundredth": Louis Bourgeois's melody from the Genevan Psalter of 1551, sung in English to
// William Kethe's "All people that on earth do dwell" (1561).
const oldHundredth=[
  ...line(['G4',2],['G4',1],['Fs4',1],['E4',1],['D4',1],['G4',1],['A4',1],['B4',2]),
  ...line(['B4',2],['B4',1],['B4',1],['A4',1],['G4',1],['C5',1],['B4',1],['A4',2]),
  ...line(['G4',2],['A4',1],['B4',1],['A4',1],['G4',1],['E4',1],['Fs4',1],['G4',2]),
  ...line(['D5',2],['B4',1],['G4',1],['A4',1],['C5',1],['B4',1],['A4',1],['G4',3])
];
// "New Britain", the tune of "Amazing Grace" (words by John Newton, 1779; tune first printed in
// 1829), in three time.
const amazingGrace=[
  ...line(['D4',1],['G4',2],['B4',.5],['G4',.5],['B4',2],['A4',1],['G4',2],['E4',1],['D4',2]),
  ...line(['D4',1],['G4',2],['B4',.5],['G4',.5],['B4',2],['A4',1],['D5',2]),
  ...line(['B4',1],['D5',2],['B4',.5],['G4',.5],['B4',2],['A4',1],['G4',2],['E4',1],['D4',2]),
  ...line(['D4',1],['G4',2],['B4',.5],['G4',.5],['B4',2],['A4',1],['G4',3])
];
// The "Ode to Joy" from Beethoven's Ninth Symphony (1824), to Friedrich Schiller's words (1785).
const odeToJoy=[
  ...line(['E5',1],['E5',1],['F5',1],['G5',1],['G5',1],['F5',1],['E5',1],['D5',1],['C5',1],['C5',1],['D5',1],['E5',1],['E5',1.5],['D5',.5],['D5',2]),
  ...line(['E5',1],['E5',1],['F5',1],['G5',1],['G5',1],['F5',1],['E5',1],['D5',1],['C5',1],['C5',1],['D5',1],['E5',1],['D5',1.5],['C5',.5],['C5',2]),
  ...line(['D5',1],['D5',1],['E5',1],['C5',1],['D5',1],['E5',.5],['F5',.5],['E5',1],['C5',1],['D5',1],['E5',.5],['F5',.5],['E5',1],['D5',1],['C5',1],['D5',1],['G4',2]),
  ...line(['E5',1],['E5',1],['F5',1],['G5',1],['G5',1],['F5',1],['E5',1],['D5',1],['C5',1],['C5',1],['D5',1],['E5',1],['D5',1.5],['C5',.5],['C5',2])
];
// Queen's Change, with which every concert by the Guild of Carillonneurs ends. Change ringing
// numbers the bells of a scale from the highest: rounds ring them in order, 1 to 8, and Queens
// rings the odd ones and then the even ones, 1 3 5 7 2 4 6 8. As rung here: rounds twice,
// Queens three times, and rounds to finish, on the octave from C6 down to C5.
const scale=['C6','B5','A5','G5','F5','E5','D5','C5'];
const row=(order,last=1)=>order.map((n,i)=>({note:scale[n-1],beats:i===7?last:1}));
const rounds=[1,2,3,4,5,6,7,8],queens=[1,3,5,7,2,4,6,8];
const queensChange=[...row(rounds,2),...row(rounds,2),...row(queens,2),...row(queens,2),...row(queens,2),...row(rounds,2),...row(rounds,4)];
export const tunes=[
  {id:'america-the-beautiful',title:'America the Beautiful',notes:americaTheBeautiful,beat:.62,
    credit:'Words by Katharine Lee Bates, class of 1880; melody “Materna” by Samuel A. Ward, 1882.'},
  {id:'old-hundredth',title:'Old Hundredth',notes:oldHundredth,beat:.7,
    credit:'Melody by Louis Bourgeois, Genevan Psalter, 1551; words by William Kethe, 1561.'},
  {id:'amazing-grace',title:'Amazing Grace',notes:amazingGrace,beat:.55,
    credit:'Words by John Newton, 1779; the tune “New Britain”, first printed in 1829.'},
  {id:'ode-to-joy',title:'Ode to Joy',notes:odeToJoy,beat:.5,
    credit:'Melody by Ludwig van Beethoven, 1824; words by Friedrich Schiller, 1785.'},
  {id:'queens-change',title:'Queen’s Change',notes:queensChange,beat:.32,
    credit:'The change that ends every concert by Wellesley’s Guild of Carillonneurs: rounds, then Queens, then rounds again.'}
];
export const beatSeconds=.62;
const notesOf=tune=>Array.isArray(tune)?tune:tune.notes;
const beatOf=(tune,beat)=>beat??(Array.isArray(tune)?beatSeconds:tune.beat??beatSeconds);
// When each note of a tune is struck, in seconds from its start.
export function schedule(tune,beat) {
  beat=beatOf(tune,beat);
  let at=0;
  return notesOf(tune).map(({note,beats})=>{const strike={note,at,hertz:hertzOf(note)};at+=beats*beat;return strike;});
}
export const tuneSeconds=(tune,beat)=>notesOf(tune).reduce((sum,n)=>sum+n.beats,0)*beatOf(tune,beat)+4;

// ── The hour ───────────────────────────────────────────────────────────────────────
// The real tower has no clock and strikes no hours: its bells are rung only by hand. The
// simulator strikes the hour on the bourdon, one stroke for each hour on a twelve-hour clock, a
// few seconds apart, so the bells mark time across campus. The carillonneurs keep the College's
// quiet hours, so from QUIET_FROM to QUIET_UNTIL the simulated tower keeps silent too.
export const STRIKE_SPACING=2.6,QUIET_FROM=22,QUIET_UNTIL=8;
// A strike more than this late (a hidden tab, a sleeping laptop) is let go rather than rung late.
export const STRIKE_GRACE=15000;
const easternHour=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',hourCycle:'h23'});
export const wellesleyHour=ms=>Number(easternHour.format(new Date(ms)))%24;
export const isQuietHour=hour=>QUIET_FROM>QUIET_UNTIL?(hour>=QUIET_FROM||hour<QUIET_UNTIL):(hour>=QUIET_FROM&&hour<QUIET_UNTIL);
// The hour to strike if the clock passed the top of an hour after `previous` and by `now`
// (both milliseconds since 1970), or null. Eastern time is a whole number of hours from UTC,
// winter and summer, so the top of an hour in Wellesley is the top of a UTC hour.
export function hourStrike(previous,now) {
  if(!(now>previous))return null;
  const top=Math.floor(now/3600000)*3600000;
  if(top<=previous||now-top>STRIKE_GRACE)return null;
  const hour=wellesleyHour(top);
  if(isQuietHour(hour))return null;
  return {hour,count:hour%12||12,at:top};
}

// ── The sound ──────────────────────────────────────────────────────────────────────
// A bell is a handful of partials that are not whole multiples of each other. The minor third
// above the strike note is what makes it sound like a bell and not a chime. A big bell hums
// for longer than a small one.
const partials=[[.5,.45,5.2],[1,1,3.6],[1.2,.55,2.6],[1.5,.3,1.9],[2,.6,1.7],[2.5,.18,1.1],[3,.12,.8],[4.2,.07,.5]];
function strike(context,out,hertz,when,force=1) {
  const size=Math.min(2.2,Math.max(.6,(392/hertz)**.55));
  for(const [ratio,level,ring] of partials) {
    const tone=context.createOscillator(),gain=context.createGain(),lasts=ring*size;
    tone.frequency.value=hertz*ratio;
    gain.gain.setValueAtTime(0,when);
    gain.gain.linearRampToValueAtTime(level*.16*force,when+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,when+lasts);
    tone.connect(gain).connect(out);tone.start(when);tone.stop(when+lasts+.05);
  }
}

// How loud the bells are `metres` from the tower: full at its foot, still audible across campus.
export const carry=metres=>Math.max(.05,70/(70+Math.max(0,metres)));

// tower is {x,z}. makeContext returns an AudioContext, and is called on the first ring
// because a browser only starts sound from a click or key press. output returns the node the
// bells play into, the shared engine's open-air bus; without it they play straight out.
export function createCarillon({tower,makeContext,output}) {
  let context=null,master=null,tune=null,until=0,muted=false,seated=false,distance=0,level=carry(0);
  // One gain, set by distance, carries everything the tower rings.
  function ready() {
    context??=makeContext();
    if(!context)return false;
    context.resume?.();
    if(!master){master=context.createGain();master.gain.value=muted?0:level;master.connect(output?.()??context.destination);}
    return true;
  }
  function setLevel() {
    level=carry(seated?0:distance);
    if(master&&!muted)master.gain.setTargetAtTime(level,context.currentTime,.25);
  }
  // Stops a tune; single bells and the hour ring on and die away by themselves.
  function stop() {
    if(tune){try{tune.disconnect();}catch{}}
    tune=null;until=0;
  }
  function play(chosen=tunes[0]) {
    if(!ready())return false;
    stop();
    tune=context.createGain();tune.connect(master);
    const start=context.currentTime+.15;
    for(const {hertz,at} of schedule(chosen))strike(context,tune,hertz,start+at);
    until=start+tuneSeconds(chosen);
    return true;
  }
  // One bell, struck now, by its place in `bells` (0 is the bourdon).
  function ring(index,force=1) {
    const bell=bells[index];
    if(!bell||!ready())return false;
    strike(context,master,bell.hertz,context.currentTime+.01,force);
    return true;
  }
  function strikeHour(count) {
    if(!(count>=1&&count<=12)||!ready())return false;
    const start=context.currentTime+.1;
    for(let i=0;i<count;i++)strike(context,master,bells[0].hertz,start+i*STRIKE_SPACING,1.1);
    return true;
  }
  // Called each frame with the listener's place on the map.
  function hear(x,z) {
    distance=Math.hypot(x-tower.x,z-tower.z);
    if(!master||!context)return;
    if(tune&&context.currentTime>until)stop();
    setLevel();
  }
  // At the console the bells are heard as the player in the cabin hears them.
  function seat(value){seated=Boolean(value);setLevel();}
  function setMuted(value) {
    muted=value;
    if(master)master.gain.setTargetAtTime(muted?0:level,context.currentTime,.02);
  }
  return {play,stop,ring,strikeHour,hear,seat,setMuted,
    get playing(){return Boolean(context&&tune&&context.currentTime<until);}};
}
