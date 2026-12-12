// One audio context for everything the simulator plays. The carillon and the campus soundscape
// (rain, water, birds, the train's horn) all feed one master gain, so one volume and one mute
// govern them, and the page falls silent while it is hidden. The birds, frogs, insects, water,
// rain and traffic are recordings (sound-recordings.js); the bells and the horn are worked out
// in code. The rain is the recording alone, with no drops made in code over it (owner, 11 December 2026).
//
// Sound is on, at the middle of the volume slider, unless the visitor has chosen otherwise: a
// stored choice to turn it off, to mute it or to move the slider is kept from visit to visit.

const keys={volume:'wellesley.volume',muted:'wellesley.muted',on:'wellesley.sound',birdActivity:'wellesley.birdActivity',mix:'wellesley.mix'};
// The Sound window's sliders, one for each kind of sound. Each works like the volume slider:
// at its middle a sound plays at the level it was balanced at. The radio's goes with the
// radio's own volume (wzly-radio.js); the others are gains in the audio graph.
export const mixChannels=['birds','wildlife','water','roads','carillon','radio'];
export const defaultMix=.5;
// The share of bird calls heard, from 0 (none) to 1 (every one the season brings).
export const defaultBirdActivity=.30;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// Where the slider sits for someone who has never moved it.
export const defaultVolume=.5;
// What a wall or a lake does to the sounds of the open air: everything above `hertz` is lost
// and the rest is turned down. The water's own rumble is not sheltered.
export const shelters={indoors:{hertz:1100,gain:.6},underwater:{hertz:420,gain:.7}};
// The middle of the slider leaves every sound at the level it was balanced at. Each halving of
// the slider from there takes off 10 decibels, which the ear hears as half as loud, and the top
// adds as much.
export const gainFor=volume=>(2*clamp(volume,0,1))**(5/3);

function pageStore(){try{return globalThis.localStorage??null}catch{return null}}
export function readSoundSettings(store=pageStore()){
  const fraction=(key,fallback)=>{
    const saved=store?.getItem(key),n=saved==null||String(saved).trim()===''?NaN:Number(saved);
    return Number.isFinite(n)?clamp(n,0,1):fallback;
  };
  let volume=defaultVolume,muted=false,on=true,birdActivity=defaultBirdActivity;
  const mix=Object.fromEntries(mixChannels.map(name=>[name,defaultMix]));
  try{
    volume=fraction(keys.volume,volume);
    muted=store?.getItem(keys.muted)==='1';
    on=store?.getItem(keys.on)!=='0';
    birdActivity=fraction(keys.birdActivity,birdActivity);
    const saved=JSON.parse(store?.getItem(keys.mix)??'{}');
    for(const name of mixChannels){const n=Number(saved?.[name]);if(saved?.[name]!=null&&Number.isFinite(n))mix[name]=clamp(n,0,1);}
  }catch{}
  return {volume,muted,on,birdActivity,mix};
}

// makeContext is called once, on the first click, tap or key press after sound is wanted,
// because a browser only starts audio from one. store keeps the choices between visits.
export function createSoundEngine({makeContext=()=>new (globalThis.AudioContext??globalThis.webkitAudioContext)(),store=pageStore(),page=globalThis.document}={}){
  let context=null,master=null,outdoors=null,birdBus=null,veil=null,awake=false,woken=false,pausing=null,heldForHiddenPage=false,shelter=null;
  let {volume,muted,on:enabled,birdActivity,mix}=readSoundSettings(store);
  // The gains of the Sound window's channels, made when first asked for. A channel heard close
  // by (the water round a diver's head) skips the shelter's muffling and has a gain of its own.
  const channels=new Map();
  const birdGain=()=>enabled&&birdActivity>0?1:0;
  const level=()=>muted?0:gainFor(volume);
  const remember=(key,value)=>{try{store?.setItem(key,value)}catch{}};
  function unlock(){
    if(context)return context;
    context=makeContext();
    context.addEventListener?.('statechange',()=>{if(context.state==='running'&&woken)awake=true;});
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
  // Starts the audio if the visitor wants sound and it is not yet running. It must be called
  // from a click, tap or key press. Where there is no audio, or the browser will not start it
  // yet, nothing is said and nothing breaks: the next call tries again. Until the browser has
  // let the context run nothing is played into it, or every sound asked for meanwhile would
  // burst out together when it did.
  function wake(){
    if(!enabled)return;
    woken=true;
    try{unlock();}catch{context=null;return;}
    if(page?.hidden)return;
    // A pause asked for by prepare() may still be under way; resuming is queued behind it.
    if(context.state==='running'&&!pausing){awake=true;return;}
    try{return context.resume?.()?.then?.(()=>{awake=true;},()=>{});}catch{}
  }
  // Opening the audio device stops the page for a fifth of a second in Chrome on a Mac. Done on the first
  // key press, that is the first stride; done here, while the campus loads, it goes unseen. The audio is
  // held silent until wake(): a browser that lets it run at once is asked to pause it, and nothing is
  // played into it before then.
  function prepare(){
    if(!enabled||context)return;
    try{unlock();}catch{context=null;return;}
    if(!woken&&context.state==='running')try{
      pausing=Promise.resolve(context.suspend?.()).catch(()=>{}).finally(()=>{pausing=null;});
    }catch{}
  }
  // The visitor's own choice, which is kept. Turning sound on is a click, so it also starts the audio.
  function setEnabled(value){
    enabled=Boolean(value);remember(keys.on,enabled?'1':'0');
    if(birdBus)birdBus.gain.value=birdGain();
    return wake();
  }
  function setBirdActivity(value){
    const amount=Number(value);
    if(!Number.isFinite(amount))return;
    birdActivity=clamp(amount,0,1);
    remember(keys.birdActivity,String(birdActivity));
    // Zero also silences a phrase already playing or scheduled ahead.
    if(birdBus)birdBus.gain.value=birdGain();
  }
  function setVolume(value){
    volume=clamp(Number(value)||0,0,1);remember(keys.volume,String(volume));
    master?.gain.setTargetAtTime(level(),context.currentTime,.02);
  }
  // One of the Sound window's sliders, from 0 to 1. The middle leaves that sound as it was balanced.
  function setMix(name,value){
    if(!mixChannels.includes(name))return;
    mix[name]=clamp(Number(value)||0,0,1);
    remember(keys.mix,JSON.stringify(mix));
    for(const [key,node] of channels)if(key.split(':')[0]===name)node.gain.setTargetAtTime(gainFor(mix[name]),context.currentTime,.02);
  }
  function channel(name,{near=false}={}){
    if(!context||!mixChannels.includes(name))return null;
    const key=near?name+':near':name;
    if(!channels.has(key)){
      const node=context.createGain();node.gain.value=gainFor(mix[name]);node.connect(near?master:outdoors);
      channels.set(key,node);
    }
    return channels.get(key);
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
  return {unlock,prepare,wake,setEnabled,setVolume,setBirdActivity,setMuted,setShelter,setMix,channel,
    get birdActivity(){return birdActivity;},
    // The Sound window's levels, a copy: setMix changes them.
    get mix(){return {...mix};},
    // Bird calls pass through a gain of their own, so the bird slider at zero stops them at once,
    // and then through the birds' channel.
    get birdOutput(){
      if(context&&!birdBus){
        birdBus=context.createGain();birdBus.gain.value=birdGain();birdBus.connect(channel('birds'));
      }
      return birdBus;
    },
    get context(){return context},
    // Where a sound close to the listener connects, and where a sound of the open air does.
    get input(){return master},get outdoors(){return outdoors},get shelter(){return shelter},
    // enabled is what the visitor wants; running is whether the campus sounds can be played now.
    get enabled(){return enabled},get running(){return Boolean(context&&enabled&&awake)},get volume(){return volume},get muted(){return muted},
    dispose(){page?.removeEventListener?.('visibilitychange',pageChanged)}};
}

// A handle any module may import without loading the synthesiser. Once the campus sounds are
// playing, soundscape.voice('goose',x,z) sounds that voice from that place on the map and
// answers true; before that, with sound turned off, and for a voice that is not known, it answers false.
let live=null;
export const soundscape={
  voice:(kind,x,z,options)=>live?.voice(kind,x,z,options)??false,
  attach(running){live=running}
};
