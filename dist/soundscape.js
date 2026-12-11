// The living soundscape: it asks sound-plan.js what should be sounding where the walker
// stands, renders each voice the first time it is wanted, and plays it through the shared
// engine. Beds (lapping water, traffic, frogs, crickets, the far wash of rain) fade as the
// walker moves; calls (birds, owl, bullfrog, the train) come at random from places around
// them; and the rain, drop by drop, is made by sound-weather.js. A voice with recordings in
// sound-recordings.js plays those; the rest, and any whose recordings cannot be had, are worked
// out in code by sound-voices.js.
import {voices,renderVoice} from './sound-voices.js';
import {recordings as recorded} from './sound-recordings.js';
import {soundPlan,seasonOf,trainsBetween,rainStrength,beds as bedKinds,birdCalls,callers} from './sound-plan.js';
import {createRain} from './sound-weather.js';
import {trainStation} from './train-times.js';

const TAU=Math.PI*2,clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// Which of the Sound window's sliders each voice answers to. The birds have theirs, through engine.birdOutput.
const wildlifeVoices=['bullfrog','peeper','peepers','crickets'],roadVoices=['traffic','horn'];
export const channelOf=kind=>birdCalls.includes(kind)?'birds':wildlifeVoices.includes(kind)?'wildlife':roadVoices.includes(kind)?'roads':'water';
// How loud each voice plays into the master gain with the volume slider at its middle. The rain
// here is the recorded rain, about 6 dB over the drops; the drops' level is in sound-weather.js.
export const bedLevel={rain:.035,water:.07,traffic:.06,peepers:.05,crickets:.03,deep:.08};
// The birds sit about 4 dB under the frogs and the horn: they are company, not the main event (owner, 11 December 2026).
export const callLevel={robin:.06,chickadee:.055,cardinal:.06,dove:.06,goose:.1,hawk:.07,owl:.08,bullfrog:.14,peeper:.06,horn:.16};
// No more than this many voices sound at once, beds included. The rain's drops keep to a limit of their own.
export const maxVoices=12;
// Roughly how long each call lasts, so a bird does not sing over itself, and how far off it is.
const callSeconds={robin:3,chickadee:1,cardinal:2.2,dove:3.7,goose:1.8,hawk:2.4,owl:2.8,bullfrog:4};
const callMetres={robin:[12,70],chickadee:[8,50],cardinal:[12,70],dove:[10,60],goose:[20,120],hawk:[60,220],owl:[40,160],bullfrog:[6,40]};
// How many different renderings of a voice are kept. No two drops should sound alike.
export const variants=kind=>voices[kind].loop?1:kind==='horn'?1:kind==='drop'?8:kind==='drip'||kind==='plink'?5:3;

// engine is the shared sound engine. places is from buildSoundPlaces. random and clock can be
// replaced so a scene can be rendered the same way twice; clock gives the present in milliseconds.
// onSound, if given, is told each call as it is played: its kind and when, in the context's seconds.
// The encoder pads the start and end of a recording with a few milliseconds of silence. A loop
// would stutter on it each time round, so it is cut off.
export function withoutPadding(context,buffer,quiet=1e-4){
  const data=buffer.getChannelData(0),limit=Math.min(4096,data.length>>2);
  let a=0,b=data.length;
  while(a<limit&&Math.abs(data[a])<quiet)a++;
  while(b>data.length-limit&&Math.abs(data[b-1])<quiet)b--;
  if(a===0&&b===data.length)return buffer;
  const out=context.createBuffer(buffer.numberOfChannels,b-a,buffer.sampleRate);
  for(let c=0;c<buffer.numberOfChannels;c++)out.getChannelData(c).set(buffer.getChannelData(c).subarray(a,b));
  return out;
}
const fetchSound=file=>fetch(file).then(response=>response.ok?response.arrayBuffer():Promise.reject(new Error(response.status+' '+file)));

// recordings lists the recorded pieces of each voice and load fetches one; both can be replaced
// in a test. A context that cannot decode audio plays every voice as worked out in code.
export function createSoundscape({engine,places,random=Math.random,clock=()=>Date.now(),season=null,onSound=null,recordings=recorded,load=fetchSound}){
  const listener={x:0,z:0,yaw:0,move:'ground',known:false,under:false};
  const sky={phase:'day',hour:undefined,weather:null,rainfall:0};
  const place={},plan={beds:{},calls:{}},made=new Map(),running=new Map(),due={},ends=new Float64Array(maxVoices);
  let year=season??seasonOf(new Date(clock())),fixedSeason=Boolean(season),indoors=false;
  let sinceTick=1,trainsCheckedAt=clock(),seasonCheckedAt=clock(),lastUpdate=0,watch=0;
  let rain=null;
  // The water around a diver's head is close by. Everything else is a sound of the open air,
  // which the engine muffles for someone indoors or under water. Each plays through the Sound
  // window's channel for its kind.
  function output(kind){
    if(kind==='deep')return engine.channel('water',{near:true});
    return birdCalls.includes(kind)?engine.birdOutput:engine.channel(channelOf(kind));
  }
  const shelter=()=>engine.setShelter(listener.under?'underwater':indoors?'indoors':null);

  // A voice's recordings are fetched the first time it is wanted. Until they are decoded it
  // stays quiet; if they fail, it is worked out in code instead.
  const pieces=new Map(),pieceGain=new WeakMap();
  function recordedFor(context,kind){
    if(!recordings[kind]||!context.decodeAudioData)return null;
    let entry=pieces.get(kind);
    if(!entry){
      pieces.set(kind,entry={buffers:null,failed:false});
      Promise.all(recordings[kind].map(({file})=>load(file).then(bytes=>context.decodeAudioData(bytes))))
        .then(list=>{
          entry.buffers=voices[kind].loop?list.map(b=>withoutPadding(context,b)):list;
          // A piece held under full scale is made up to its voice's loudness as it plays.
          entry.buffers.forEach((b,i)=>pieceGain.set(b,recordings[kind][i].gain??1));
        },()=>{entry.failed=true;});
    }
    return entry.failed?null:entry;
  }
  function bufferFor(context,kind){
    const recording=recordedFor(context,kind);
    if(recording)return recording.buffers?recording.buffers[Math.floor(random()*recording.buffers.length)]:null;
    let list=made.get(kind);
    if(!list)made.set(kind,list=[]);
    if(list.length>=variants(kind))return list[Math.floor(random()*list.length)];
    const channels=renderVoice(kind,random),buffer=context.createBuffer(channels.length,channels[0].length,voices[kind].rate);
    channels.forEach((samples,c)=>buffer.getChannelData(c).set(samples));
    list.push(buffer);
    return buffer;
  }
  function freeSlot(now){
    if(running.size>=maxVoices)return -1;
    let busy=running.size,free=-1;
    for(let i=0;i<ends.length;i++){if(ends[i]>now)busy++;else free=i;}
    return busy<maxVoices?free:-1;
  }
  // Plays one call. pan runs from -1 (left) to 1; dull is a low-pass cutoff in hertz for a far-off sound.
  function play(kind,{gain=1,pan=0,when=0,speed=1,dull=0}={}){
    const context=engine.context,now=context.currentTime,slot=freeSlot(now);
    if(slot<0)return false;
    const buffer=bufferFor(context,kind);
    if(!buffer)return false;
    const source=context.createBufferSource(),level=context.createGain();
    source.buffer=buffer;source.playbackRate.value=speed;level.gain.value=gain*(pieceGain.get(buffer)??1);
    let last=source.connect(level);
    if(dull){const far=context.createBiquadFilter();far.type='lowpass';far.frequency.value=dull;last=last.connect(far);}
    if(context.createStereoPanner){const side=context.createStereoPanner();side.pan.value=clamp(pan,-1,1);last=last.connect(side);}
    last.connect(output(kind));
    const start=Math.max(when,now);
    ends[slot]=start+buffer.duration/speed;
    source.onended=()=>last.disconnect();
    source.start(start);
    onSound?.(kind,start);
    return true;
  }
  // How a sound at a place on the map reaches the walker: fainter with distance, and to one side.
  function from(x,z,reach=25){
    const dx=x-listener.x,dz=z-listener.z,metres=Math.hypot(dx,dz);
    return {metres,gain:reach/(reach+metres),pan:metres<1?0:.8*(dz*Math.sin(listener.yaw)-dx*Math.cos(listener.yaw))/metres};
  }
  const ready=()=>engine.running;
  function voice(kind,x,z,{gain=1,when=0}={}){
    if(!ready()||!voices[kind]||voices[kind].loop||!(kind in callLevel))return false;
    // Scheduled song and calls from wildlife both enter here. Thin the
    // encounters while preserving the level of each bird that is heard.
    if(birdCalls.includes(kind)){
      const activity=engine.birdActivity;
      if(engine.muted||activity===0||(activity<1&&random()>=activity))return false;
    }
    const heard=from(x,z);
    return play(kind,{gain:gain*callLevel[kind]*heard.gain,pan:heard.pan,when,speed:.98+.04*random()});
  }
  function hornFrom(station){
    const heard=from(station.x,station.z,500);
    // Distance takes the brightness out of a horn before it takes the loudness.
    play('horn',{gain:callLevel.horn*heard.gain,pan:heard.pan,dull:clamp(4000*300/(300+heard.metres),700,4000)});
  }
  function bed(context,kind,target,now){
    let playing=running.get(kind);
    if(target>.0005){
      if(!playing){
        const buffer=freeSlot(now)<0?null:bufferFor(context,kind);
        if(!buffer)return;
        const source=context.createBufferSource(),level=context.createGain();
        source.buffer=buffer;source.loop=true;level.gain.value=0;
        source.connect(level).connect(output(kind));
        source.start(now,random()*source.buffer.duration);
        running.set(kind,playing={source,level,target:0,until:0,makeUp:pieceGain.get(buffer)??1});
      }
      target*=playing.makeUp;
      if(Math.abs(playing.target-target)>.0005){playing.level.gain.setTargetAtTime(target,now,.6);playing.target=target;}
    }else if(playing){
      if(playing.target!==0){playing.level.gain.setTargetAtTime(0,now,.6);playing.target=0;playing.until=now+4;}
      else if(now>playing.until){playing.source.stop();playing.level.disconnect();running.delete(kind);}
    }
  }
  // The drops fall while it rains, a sound of the open air, and each quarter second throws the next of them.
  function weather(context,now){
    if(plan.rain>0)(rain??=createRain({context,out:engine.channel('water'),buffer:kind=>bufferFor(context,kind),random,onDrop:onSound})).steer(now,plan.rainfall,plan.rain,plan.drops);
    else if(rain){rain.rest(now);rain=null;}
  }
  // Fades every bed and the weather away. Used when sound is turned off and when the walk is left.
  function rest(){
    const context=engine.context;
    if(context){
      for(const [kind,playing] of running){
        playing.level.gain.setTargetAtTime(0,context.currentTime,.3);
        playing.source.stop(context.currentTime+2.5);
        running.delete(kind);
      }
      rain?.rest(context.currentTime);rain=null;
    }
    for(const kind of callers)due[kind]=NaN;
    clearInterval(watch);watch=0;
    engine.setShelter(null);
  }
  const wait=perMinute=>Math.min(4,-Math.log(1-random()))*60/perMinute;
  function tick(context){
    const now=context.currentTime,present=clock();
    if(!fixedSeason&&present-seasonCheckedAt>600000){year=seasonOf(new Date(present));seasonCheckedAt=present;}
    places.at(listener.x,listener.z,place);
    soundPlan({place,phase:sky.phase,hour:sky.hour,weather:sky.weather,rainfall:sky.rainfall,season:year.name,early:year.early,indoors,afloat:listener.move==='swim'||listener.move==='wade',underwater:listener.under},plan);
    shelter();
    for(const kind of bedKinds)bed(context,kind,plan.beds[kind]*bedLevel[kind],now);
    weather(context,now);
    for(const kind of callers){
      const perMinute=plan.calls[kind];
      if(!(perMinute>0)){due[kind]=NaN;continue;}
      // A caller newly in earshot starts a wait, and so does one whose wait was set somewhere much
      // quieter. Each waits by itself, so they do not all strike up as the walker surfaces or steps outside.
      if(!(due[kind]>=0)||due[kind]-now>180/perMinute+8)due[kind]=now+wait(perMinute);
      if(due[kind]>now+.3)continue;
      const [nearest,farthest]=callMetres[kind],bearing=random()*TAU,metres=nearest+(farthest-nearest)*random()**1.5;
      voice(kind,listener.x+Math.sin(bearing)*metres,listener.z+Math.cos(bearing)*metres,{when:Math.max(due[kind],now+.05)});
      due[kind]=now+callSeconds[kind]+wait(perMinute);
    }
    // Trains run to the real timetable, whatever light the visitor has chosen.
    if(present-trainsCheckedAt>=5000){
      if(present-trainsCheckedAt<120000&&!indoors&&trainsBetween(new Date(trainsCheckedAt),new Date(present)).length)hornFrom(trainStation);
      trainsCheckedAt=present;
    }
  }
  // Called every frame with the seconds since the last one. It only counts; sounds are
  // chosen four times a second.
  function update(dt){
    const context=engine.context;
    if(!ready()||!listener.known){if(running.size||rain)rest();return;}
    lastUpdate=performance.now();
    // If the frames stop coming (the walk was left, or a building entered), the beds fade.
    if(!watch){watch=setInterval(()=>{if(performance.now()-lastUpdate>700)rest();},500);watch.unref?.();}
    sinceTick+=dt;
    if(sinceTick>=.25){sinceTick=0;tick(context);}
  }
  // Called whenever the game reports where the walker is and how they are moving.
  function hear(state){
    const move=state.active===false?'still':state.move??(state.riding?'ride':'ground');
    listener.x=state.x;listener.z=state.z;listener.yaw=state.yaw??0;listener.move=move;listener.known=true;
    const under=Boolean(state.underwater);
    if(under!==listener.under){listener.under=under;if(ready())shelter();}
  }
  // Inside a building the walker's place on the map stays at the door, the open air is muffled
  // and nothing calls.
  function setIndoors(value){
    if(indoors===Boolean(value))return;
    indoors=Boolean(value);listener.under=false;
    if(indoors&&listener.known)listener.move='ground';
    if(ready()){shelter();sinceTick=1;}
  }
  return {update,hear,voice,rest,
    // weather is what the campus clock shows: its kind and the words of the report.
    setTime(phase,{weather=null,hour}={}){sky.phase=phase;sky.hour=hour;sky.weather=weather?.kind??null;sky.rainfall=rainStrength(weather);},
    // The season by name, and whether it is the season's first six weeks. Null goes back to today's date.
    setSeason(name,early=true){fixedSeason=name!=null;year=fixedSeason?{name,early}:seasonOf(new Date(clock()));},
    setIndoors,
    get plan(){return plan},get sounding(){const now=engine.context?.currentTime??0;let n=running.size;for(const end of ends)if(end>now)n++;return n;},
    // Raindrops waiting or sounding now.
    get drops(){return rain?.live(engine.context.currentTime)??0;},
    dispose(){rest();}};
}
