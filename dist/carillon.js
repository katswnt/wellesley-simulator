// The carillon in Galen Stone Tower. Bells are synthesised in the browser, so no
// recording ships. The tune is "America the Beautiful": the words are by Katharine
// Lee Bates, Wellesley class of 1880 and later a professor here, sung to Samuel A.
// Ward's 1882 melody "Materna". Both are in the public domain.

// Semitones above middle C.
const pitch={G4:7,A4:9,B4:11,C5:12,Cs5:13,D5:14,E5:16,D4:2,E4:4,F4:5};
// Each line of the verse as [note, beats]; every line starts on its pick-up beat.
const line=(...pairs)=>pairs.map(([note,beats])=>({note,beats}));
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
export const beatSeconds=.62;
// When each note of a tune is struck, in seconds from its start.
export function schedule(tune,beat=beatSeconds) {
  let at=0;
  return tune.map(({note,beats})=>{const strike={note,at,hertz:261.6256*2**(pitch[note]/12)};at+=beats*beat;return strike;});
}
export const tuneSeconds=(tune,beat=beatSeconds)=>tune.reduce((sum,n)=>sum+n.beats,0)*beat+4;

// A bell is a handful of partials that are not whole multiples of each other. The
// minor third above the strike note is what makes it sound like a bell and not a chime.
const partials=[[.5,.45,5.2],[1,1,3.6],[1.2,.55,2.6],[1.5,.3,1.9],[2,.6,1.7],[2.5,.18,1.1],[3,.12,.8],[4.2,.07,.5]];
function strike(context,out,hertz,when) {
  for(const [ratio,level,ring] of partials) {
    const tone=context.createOscillator(),gain=context.createGain();
    tone.frequency.value=hertz*ratio;
    gain.gain.setValueAtTime(0,when);
    gain.gain.linearRampToValueAtTime(level*.16,when+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,when+ring);
    tone.connect(gain).connect(out);tone.start(when);tone.stop(when+ring+.05);
  }
}

// How loud the bells are `metres` from the tower: full at its foot, still audible across campus.
export const carry=metres=>Math.max(.05,70/(70+Math.max(0,metres)));

// tower is {x,z}. makeContext returns an AudioContext, and is called on the first ring
// because a browser only starts sound from a click or key press. output returns the node the
// bells play into, the shared engine's master gain; without it they play straight out.
export function createCarillon({tower,makeContext,output}) {
  let context=null,master=null,until=0,ringing=[],muted=false,level=carry(0);
  function stop() {
    if(!context)return;
    for(const node of ringing){try{node.disconnect();}catch{}}
    ringing=[];master=null;until=0;
  }
  function play(tune=americaTheBeautiful) {
    context??=makeContext();
    if(!context)return false;
    context.resume?.();
    stop();
    master=context.createGain();master.gain.value=muted?0:level;master.connect(output?.()??context.destination);
    const bus=context.createGain();bus.connect(master);ringing=[bus,master];
    const start=context.currentTime+.15;
    for(const {hertz,at} of schedule(tune))strike(context,bus,hertz,start+at);
    until=start+tuneSeconds(tune);
    return true;
  }
  // Called each frame with the listener's place on the map.
  function hear(x,z) {
    if(!master||!context)return;
    if(context.currentTime>until){stop();return;}
    level=carry(Math.hypot(x-tower.x,z-tower.z));
    if(!muted)master.gain.setTargetAtTime(level,context.currentTime,.25);
  }
  function setMuted(value) {
    muted=value;
    if(master)master.gain.setTargetAtTime(muted?0:level,context.currentTime,.02);
  }
  return {play,stop,hear,setMuted,get playing(){return Boolean(context&&until&&context.currentTime<until);}};
}
