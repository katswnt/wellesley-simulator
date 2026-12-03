// One audio context for everything the simulator plays. The wind, the carillon and the campus
// soundscape all feed one master gain, so one volume and one mute govern them, and the page
// falls silent while it is hidden. Nothing here is a recording: every sound is worked out in code.

const keys={volume:'wellesley.volume',muted:'wellesley.muted'};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// The wind's level into the master gain, as it was before there was a master gain.
export const windLevel=.28;
// A slider is heard evenly when the gain follows its square. Full volume leaves the sound untouched.
export const gainFor=volume=>clamp(volume,0,1)**2;

function pageStore(){try{return globalThis.localStorage??null}catch{return null}}
export function readSoundSettings(store=pageStore()){
  let volume=1,muted=false;
  try{
    const saved=store?.getItem(keys.volume),number=saved==null||saved===''?NaN:Number(saved);
    if(Number.isFinite(number))volume=clamp(number,0,1);
    muted=store?.getItem(keys.muted)==='1';
  }catch{}
  return {volume,muted};
}

// Five seconds of wind: random steps, each pulled back toward zero, played round and round.
function windBuffer(context){
  const buffer=context.createBuffer(1,context.sampleRate*5,context.sampleRate),samples=buffer.getChannelData(0);
  let previous=0;
  for(let i=0;i<samples.length;i++){previous=(previous+Math.random()*.05-.025)/1.022;samples[i]=previous}
  return buffer;
}

// makeContext is called once, on the first click or key press that asks for sound, because a
// browser only starts audio from one. store keeps the volume and the mute between visits.
export function createSoundEngine({makeContext=()=>new AudioContext(),store=pageStore(),page=globalThis.document}={}){
  let context=null,master=null,wind=null,enabled=false,heldForHiddenPage=false;
  let {volume,muted}=readSoundSettings(store);
  const level=()=>muted?0:gainFor(volume);
  const remember=(key,value)=>{try{store?.setItem(key,value)}catch{}};
  function unlock(){
    if(context)return context;
    context=makeContext();
    master=context.createGain();master.gain.value=level();master.connect(context.destination);
    return context;
  }
  function setEnabled(on){
    unlock();
    if(!wind){
      const source=context.createBufferSource();source.buffer=windBuffer(context);source.loop=true;
      wind=context.createGain();wind.gain.value=0;source.connect(wind);wind.connect(master);source.start();
    }
    enabled=Boolean(on);
    wind.gain.setTargetAtTime(enabled?windLevel:0,context.currentTime,.02);
    return enabled&&!page?.hidden?context.resume?.():undefined;
  }
  function setVolume(value){
    volume=clamp(Number(value)||0,0,1);remember(keys.volume,String(volume));
    master?.gain.setTargetAtTime(level(),context.currentTime,.02);
  }
  function setMuted(value){
    muted=Boolean(value);remember(keys.muted,muted?'1':'0');
    master?.gain.setTargetAtTime(level(),context.currentTime,.02);
  }
  // A hidden tab keeps no sound running, and picks up where it left off when it is shown again.
  function pageChanged(){
    if(!context)return;
    if(page.hidden){if(context.state==='running'){heldForHiddenPage=true;context.suspend?.();}}
    else if(heldForHiddenPage){heldForHiddenPage=false;context.resume?.();}
  }
  page?.addEventListener?.('visibilitychange',pageChanged);
  return {unlock,setEnabled,setVolume,setMuted,
    get context(){return context},
    // Where every sound connects.
    get input(){return master},
    get enabled(){return enabled},get volume(){return volume},get muted(){return muted},
    dispose(){page?.removeEventListener?.('visibilitychange',pageChanged)}};
}

// A handle any module may import without loading the synthesiser. Once the visitor has turned
// sound on, soundscape.voice('goose',x,z) sounds that voice from that place on the map and
// answers true; until then, and for a voice that is not known, it answers false.
let live=null;
export const soundscape={
  voice:(kind,x,z,options)=>live?.voice(kind,x,z,options)??false,
  attach(running){live=running}
};
