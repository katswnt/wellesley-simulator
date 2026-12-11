// The living soundscape: it asks sound-plan.js what should be sounding where the walker
// stands, renders each voice the first time it is wanted, and plays it through the shared
// engine. Beds (lapping water, traffic, frogs, crickets, the rain) fade as the walker moves;
// calls (birds, owl, bullfrog, the train) come at random from places around them. The lake's
// water is not looped: it is laid from shifting stretches of its recordings, with single laps
// from along the nearest shore (owner, 11 December 2026: "the lake sounds are weird"). The rain is
// the recorded rain alone, a bed like the others: the drops once made in code over it sounded
// like pebbles, and the owner chose the recording by itself on 11 December 2026. A voice with
// recordings in sound-recordings.js plays those; the rest, and any whose recordings cannot be
// had, are worked out in code by sound-voices.js.
import {voices,renderVoice} from './sound-voices.js';
import {recordings as recorded} from './sound-recordings.js';
import {soundPlan,seasonOf,trainsBetween,rainStrength,beds as bedKinds,birdCalls,callers} from './sound-plan.js';
import {trainStation} from './train-times.js';

const TAU=Math.PI*2,clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// Which of the Sound window's sliders each voice answers to. The birds have theirs, through engine.birdOutput.
const wildlifeVoices=['bullfrog','peeper','peepers','crickets'],roadVoices=['traffic','horn'];
export const channelOf=kind=>birdCalls.includes(kind)?'birds':wildlifeVoices.includes(kind)?'wildlife':roadVoices.includes(kind)?'roads':'water';
// How loud each voice plays into the master gain with the volume slider at its middle. The rain
// is the recording alone, set about 1 dB above where it sat under the drops, so a steady rain is
// as loud as the recording and drops were together.
export const bedLevel={rain:.039,water:.07,traffic:.06,peepers:.05,crickets:.03,deep:.08};
// The beds laid as strands of stretches rather than played round and round (see strands below):
// how long each stretch lasts and how long two cross, how fast it may be played (a little fast
// makes the wavelets smaller), how far to each side the two strands sit, the water's filters, and
// how much of the water's bed level the wash keeps, the single laps carrying the rest.
export const textures={
  water:{seconds:[3.5,7],fade:1.4,speed:[1,1.14],spread:.75,highpass:200,lowpass:2400,level:.55},
  deep:{seconds:[3,5.5],fade:1.2,speed:[.92,1.06],spread:.5}
};
// The single laps over the wash: how loud against the water's bed level, how near (in metres) a
// lap must be to be heard at full strength, how long each lasts and how fast it plays.
export const lakeLaps={level:6,reach:2.5,seconds:[.6,1.3],speed:[1.02,1.2]};
// The birds sit about 4 dB under the frogs and the horn: they are company, not the main event (owner, 11 December 2026).
export const callLevel={robin:.06,chickadee:.055,cardinal:.06,dove:.06,goose:.1,hawk:.07,owl:.08,bullfrog:.14,peeper:.06,horn:.16};
// No more than this many voices sound at once, beds included.
export const maxVoices=12;
// Roughly how long each call lasts, so a bird does not sing over itself, and how far off it is.
const callSeconds={robin:3,chickadee:1,cardinal:2.2,dove:3.7,goose:1.8,hawk:2.4,owl:2.8,bullfrog:4};
const callMetres={robin:[12,70],chickadee:[8,50],cardinal:[12,70],dove:[10,60],goose:[20,120],hawk:[60,220],owl:[40,160],bullfrog:[6,40]};
// How many different renderings of a voice are kept.
export const variants=kind=>voices[kind].loop||kind==='horn'?1:3;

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
  // The lake's water and the rumble under it are not one piece played round and round: that
  // repeated every twelve seconds, sat in the middle of the head and, cut from the surf of Lake
  // Ontario, sounded like a beach (owner, 11 December 2026: "the lake sounds are weird"). Two
  // strands, one to each side, each lay stretch after stretch of the recordings end to end, from
  // a random place in a random piece at a slightly different speed, every stretch fading in over
  // the last one's fading out, so nothing comes round again and there is no join to click.
  function strands(context,kind,level){
    const texture=textures[kind],sides=[-texture.spread,texture.spread].map(pan=>{
      const node=context.createStereoPanner?.()??context.createGain();
      if(node.pan)node.pan.value=pan;
      node.connect(level);
      return {node,next:context.currentTime,sources:new Set()};
    });
    return {sides,stop(when){for(const side of sides)for(const source of side.sources)source.stop(when);}};
  }
  // Fades a gain from silence to `peak` over `seconds` from `at`, or (down) back to silence, at
  // equal power in four straight steps, so two stretches crossing keep the loudness even.
  function fade(param,at,seconds,peak,down=false){
    for(let k=1;k<=4;k++)param.linearRampToValueAtTime(k===4?(down?0:peak):peak*(down?Math.cos:Math.sin)(k/4*Math.PI/2),at+seconds*k/4);
  }
  // Keeps each strand laid a second or more ahead of the present.
  function flow(context,kind,playing,now){
    const texture=textures[kind];
    for(const side of playing.strands.sides){
      while(side.next<now+1.2){
        const buffer=bufferFor(context,kind);
        if(!buffer)return;
        const speed=texture.speed[0]+(texture.speed[1]-texture.speed[0])*random();
        let seconds=texture.seconds[0]+(texture.seconds[1]-texture.seconds[0])*random();
        seconds=Math.min(seconds,buffer.duration*.9/speed);
        const at=Math.max(side.next,now),overlap=Math.min(texture.fade,seconds/2),peak=(.6+.4*random())*(pieceGain.get(buffer)??1);
        const source=context.createBufferSource(),gain=context.createGain();
        source.buffer=buffer;source.playbackRate.value=speed;
        gain.gain.value=0;gain.gain.setValueAtTime(0,at);
        fade(gain.gain,at,overlap,peak);
        gain.gain.setValueAtTime(peak,at+seconds-overlap);
        fade(gain.gain,at+seconds-overlap,overlap,peak,true);
        source.connect(gain).connect(side.node);
        side.sources.add(source);
        source.onended=()=>{gain.disconnect();side.sources.delete(source);};
        source.start(at,random()*(buffer.duration-seconds*speed));
        source.stop(at+seconds);
        side.next=at+seconds-overlap;
      }
    }
  }
  // The water's own filters, shared by the strands and the laps: the low rumble of the open lake's
  // swell and the hiss of its breaking crests are taken out, leaving small water.
  let lakeBus=null;
  function busFor(context,kind){
    const texture=textures[kind];
    if(!texture.highpass)return output(kind);
    if(!lakeBus){
      const low=context.createBiquadFilter(),high=context.createBiquadFilter();
      high.type='highpass';high.frequency.value=texture.highpass;high.Q.value=-3;
      low.type='lowpass';low.frequency.value=texture.lowpass;low.Q.value=-3;
      high.connect(low).connect(output(kind));
      lakeBus=high;
    }
    return lakeBus;
  }
  function bed(context,kind,target,now){
    let playing=running.get(kind);
    if(target>.0005){
      if(!playing){
        if(textures[kind]){
          // The pieces must be at hand before the strands begin.
          if(freeSlot(now)<0||!bufferFor(context,kind))return;
          const level=context.createGain();level.gain.value=0;level.connect(busFor(context,kind));
          running.set(kind,playing={level,strands:strands(context,kind,level),target:0,until:0,makeUp:textures[kind].level??1,stop:when=>playing.strands.stop(when)});
        }else{
          const buffer=freeSlot(now)<0?null:bufferFor(context,kind);
          if(!buffer)return;
          const source=context.createBufferSource(),level=context.createGain();
          source.buffer=buffer;source.loop=true;level.gain.value=0;
          source.connect(level).connect(output(kind));
          source.start(now,random()*source.buffer.duration);
          running.set(kind,playing={level,target:0,until:0,makeUp:pieceGain.get(buffer)??1,stop:when=>source.stop(when)});
        }
      }
      target*=playing.makeUp;
      if(Math.abs(playing.target-target)>.0005){playing.level.gain.setTargetAtTime(target,now,.6);playing.target=target;}
    }else if(playing){
      if(playing.target!==0){playing.level.gain.setTargetAtTime(0,now,.6);playing.target=0;playing.until=now+4;}
      else if(now>playing.until){playing.stop(now);playing.level.disconnect();running.delete(kind);return;}
    }
    if(playing?.strands)flow(context,kind,playing,now);
  }
  // Onsets in a piece of the water: the moments a lap strikes, found as the loudest
  // twentieth of a second within a fifth of a second either side, well above the piece's middle loudness.
  const onsetsOf=new WeakMap();
  function onsets(buffer){
    let found=onsetsOf.get(buffer);
    if(found)return found;
    const data=buffer.getChannelData(0),size=Math.max(1,Math.round(buffer.sampleRate*.02)),loud=new Float32Array(Math.floor(data.length/size));
    for(let w=0;w<loud.length;w++){let sum=0;for(let i=w*size;i<(w+1)*size;i++)sum+=data[i]*data[i];loud[w]=sum;}
    const middle=Float32Array.from(loud).sort()[loud.length>>1],reach=10;
    found=[];
    for(let w=reach;w<loud.length-reach*3;w++){
      if(!(loud[w]>middle*2.5))continue;
      let top=true;for(let k=w-reach;k<=w+reach&&top;k++)if(loud[k]>loud[w])top=false;
      if(top)found.push(w*size/buffer.sampleRate);
    }
    onsetsOf.set(buffer,found);
    return found;
  }
  // One lap against the bank, a dock or a swimmer: a moment of the recordings where a lap
  // strikes, shaped to a quick rise and a slower draining away, from a place along the nearest
  // shore. Laps come at irregular gaps; heard close by they stand out from the wash, and from
  // twenty metres back they have all but sunk into it.
  function lap(context,now){
    const buffer=bufferFor(context,'water'),slot=freeSlot(now);
    if(!buffer||slot<0)return;
    const times=onsets(buffer),speed=lakeLaps.speed[0]+(lakeLaps.speed[1]-lakeLaps.speed[0])*random();
    const rise=.03+.05*random(),seconds=Math.min(lakeLaps.seconds[0]+(lakeLaps.seconds[1]-lakeLaps.seconds[0])*random(),buffer.duration/speed*.5);
    const strike=times.length?times[Math.floor(random()*times.length)]:random()*buffer.duration;
    const offset=clamp(strike-rise*speed,0,buffer.duration-seconds*speed);
    let x,z;
    const toShore=place.toShore,metres=Math.max(.5,place.shore??0);
    if(toShore&&!place.over&&!(listener.move==='swim'||listener.move==='wade')){
      // Somewhere along the bank in front of the walker, spread wider the farther back they stand.
      const along=(random()*2-1)*(5+metres*.8);
      x=listener.x+toShore[0]*metres-toShore[1]*along;z=listener.z+toShore[1]*metres+toShore[0]*along;
    }else{
      // On a dock or in the water, laps strike all round: on the posts, the boats, the swimmer.
      const bearing=random()*TAU,r=1.5+4*random();
      x=listener.x+Math.sin(bearing)*r;z=listener.z+Math.cos(bearing)*r;
    }
    const heard=from(x,z,lakeLaps.reach),peak=bedLevel.water*lakeLaps.level*heard.gain*(.5+.5*random())*(pieceGain.get(buffer)??1);
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;source.playbackRate.value=speed;
    gain.gain.value=0;gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(peak,now+rise);
    gain.gain.linearRampToValueAtTime(peak*.4,now+rise+(seconds-rise)*.35);
    gain.gain.linearRampToValueAtTime(0,now+seconds);
    let last=source.connect(gain);
    if(context.createStereoPanner){const side=context.createStereoPanner();side.pan.value=clamp(heard.pan,-1,1);last=last.connect(side);}
    last.connect(busFor(context,'water'));
    ends[slot]=now+seconds;
    source.onended=()=>last.disconnect();
    source.start(now,offset);source.stop(now+seconds);
    onSound?.('lap',now);
  }
  // Fades every bed away. Used when sound is turned off and when the walk is left.
  function rest(){
    const context=engine.context;
    if(context){
      for(const [kind,playing] of running){
        playing.level.gain.setTargetAtTime(0,context.currentTime,.3);
        playing.stop(context.currentTime+2.5);
        running.delete(kind);
      }
    }
    for(const kind of callers)due[kind]=NaN;
    due.lap=NaN;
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
    // Laps come only while the water itself is heard, at gaps of their own.
    if(plan.laps>0&&running.has('water')){
      if(!(due.lap>=0)||due.lap-now>120/plan.laps+4)due.lap=now+wait(plan.laps);
      if(due.lap<=now+.3){lap(context,Math.max(due.lap,now+.05));due.lap=now+.4+wait(plan.laps);}
    }else due.lap=NaN;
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
    if(!ready()||!listener.known){if(running.size)rest();return;}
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
    dispose(){rest();}};
}
