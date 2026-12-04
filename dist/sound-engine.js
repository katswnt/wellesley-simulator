// One audio context for everything the simulator plays. The wind, the carillon and the campus
// soundscape all feed one master gain, so one volume and one mute govern them, and the page
// falls silent while it is hidden. Nothing here is a recording: every sound is worked out in code.

const keys={volume:'wellesley.volume',muted:'wellesley.muted',birdActivity:'wellesley.birdActivity'};
export const defaultBirdActivity=.30;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// The wind's level into the master gain, as it was before there was a master gain.
export const windLevel=.28;
// What a wall or a lake does to the sounds of the open air: everything above `hertz` is lost
// and the rest is turned down. Footsteps and the water's own rumble are not sheltered.
export const shelters={indoors:{hertz:1100,gain:.6},underwater:{hertz:420,gain:.7}};
// A slider is heard evenly when the gain follows its square. Full volume leaves the sound untouched.
export const gainFor=volume=>clamp(volume,0,1)**2;

function pageStore(){try{return globalThis.localStorage??null}catch{return null}}
export function readSoundSettings(store=pageStore()){
  const fraction=(key,fallback)=>{
    const saved=store?.getItem(key),n=saved==null||String(saved).trim()===''?NaN:Number(saved);
    return Number.isFinite(n)?clamp(n,0,1):fallback;
  };
  let volume=1,muted=false,birdActivity=defaultBirdActivity;
  try{
    volume=fraction(keys.volume,volume);
    muted=store?.getItem(keys.muted)==='1';
    birdActivity=fraction(keys.birdActivity,birdActivity);
  }catch{}
  return {volume,muted,birdActivity};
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
  let context=null,master=null,outdoors=null,birdBus=null,veil=null,wind=null,enabled=false,heldForHiddenPage=false,shelter=null;
  let {volume,muted,birdActivity}=readSoundSettings(store);
  const level=()=>muted?0:gainFor(volume);
  const remember=(key,value)=>{try{store?.setItem(key,value)}catch{}};
  function unlock(){
    if(context)return context;
    context=makeContext();
    master=context.createGain();master.gain.value=level();master.connect(context.destination);
    // Sounds of the open air pass through one gain and one low-pass filter on their way to the
    // master gain. In the open the filter sits at the top of its range, where it changes nothing.
    outdoors=context.createGain();veil=context.createBiquadFilter();
    veil.type='lowpass';veil.Q.value=0;
    veil.frequency.value=shelters[shelter]?.hertz??context.sampleRate/2;outdoors.gain.value=shelters[shelter]?.gain??1;
    outdoors.connect(veil);veil.connect(master);
    return context;
  }
  // Muffles the open air for someone 'indoors' or 'underwater'; null opens it again.
  function setShelter(kind){
    kind=shelters[kind]?kind:null;
    if(kind===shelter)return;
    shelter=kind;
    if(!context)return;
    const now=context.currentTime,to=shelters[kind]??{hertz:context.sampleRate/2,gain:1};
    for(const [param,value] of [[veil.frequency,to.hertz],[outdoors.gain,to.gain]]){
      param.cancelScheduledValues(now);
      param.setTargetAtTime(value,now,.12);
      // A fade only ever approaches its end; in the open the filter must arrive, to be exactly out of the way.
      if(!kind)param.setValueAtTime(value,now+1);
    }
  }
  function setEnabled(on){
    unlock();
    if(!wind){
      const source=context.createBufferSource();source.buffer=windBuffer(context);source.loop=true;
      wind=context.createGain();wind.gain.value=0;source.connect(wind);wind.connect(outdoors);source.start();
    }
    enabled=Boolean(on);
    if(birdBus)birdBus.gain.value=enabled&&birdActivity>0?1:0;
    wind.gain.setTargetAtTime(enabled?windLevel:0,context.currentTime,.02);
    return enabled&&!page?.hidden?context.resume?.():undefined;
  }
  function setVolume(value){
    volume=clamp(Number(value)||0,0,1);remember(keys.volume,String(volume));
    master?.gain.setTargetAtTime(level(),context.currentTime,.02);
  }
  function setBirdActivity(value){
    const amount=Number(value);
    if(!Number.isFinite(amount))return;
    birdActivity=clamp(amount,0,1);
    remember(keys.birdActivity,String(birdActivity));
    // Zero also silences a phrase already playing or scheduled ahead.
    if(birdBus)birdBus.gain.value=enabled&&birdActivity>0?1:0;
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
  return {unlock,setEnabled,setVolume,setBirdActivity,setMuted,setShelter,
    get birdActivity(){return birdActivity;},
    get birdOutput(){
      if(context&&!birdBus){
        birdBus=context.createGain();birdBus.gain.value=enabled&&birdActivity>0?1:0;birdBus.connect(outdoors);
      }
      return birdBus;
    },
    get context(){return context},
    // Where a sound close to the listener connects, and where a sound of the open air does.
    get input(){return master},get outdoors(){return outdoors},get shelter(){return shelter},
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
