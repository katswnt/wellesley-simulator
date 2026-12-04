// The living soundscape: it asks sound-plan.js what should be sounding where the walker
// stands, renders each voice the first time it is wanted, and plays it through the shared
// engine. Beds (lapping water, traffic, frogs, crickets, the far wash of rain) fade as the
// walker moves; calls (birds, owl, bullfrog, the train) come at random from places around
// them; and the weather (the wind in its gusts, the rain drop by drop) is made by sound-weather.js.
import {voices,renderVoice} from './sound-voices.js';
import {soundPlan,footing,stepsPerSecond,seasonOf,trainsBetween,windStrength,rainStrength,beds as bedKinds,callers} from './sound-plan.js';
import {createWind,createRain} from './sound-weather.js';
import {trainStation} from './train-times.js';

const TAU=Math.PI*2,clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// How loud each voice plays into the master gain with the volume slider at its middle. The rain
// here is only the far wash under the drops; the wind's and the drops' levels are in sound-weather.js.
export const bedLevel={rain:.007,water:.07,traffic:.06,peepers:.05,crickets:.03,deep:.08};
export const callLevel={robin:.1,chickadee:.09,cardinal:.1,dove:.1,goose:.14,hawk:.1,owl:.12,bullfrog:.14,peeper:.06,horn:.16,
  'step-path':.05,'step-grass':.035,'step-boards':.06,'step-snow':.05,'step-indoors':.05};
// No more than this many voices sound at once, beds included. The wind is one more, always the
// same few nodes, and the rain's drops keep to a limit of their own.
export const maxVoices=12;
// Roughly how long each call lasts, so a bird does not sing over itself, and how far off it is.
const callSeconds={robin:3,chickadee:1,cardinal:2.2,dove:3.7,goose:1.8,hawk:2.4,owl:2.8,bullfrog:4};
const callMetres={robin:[12,70],chickadee:[8,50],cardinal:[12,70],dove:[10,60],goose:[20,120],hawk:[60,220],owl:[40,160],bullfrog:[6,40]};
// How many different renderings of a voice are kept. No two drops should sound alike.
export const variants=kind=>voices[kind].loop?1:kind.startsWith('step-')?4:kind==='horn'?1:kind==='drop'?8:kind==='drip'||kind==='plink'?5:3;

// engine is the shared sound engine. places is from buildSoundPlaces. random and clock can be
// replaced so a scene can be rendered the same way twice; clock gives the present in milliseconds.
// onSound, if given, is told each call as it is played: its kind and when, in the context's seconds.
export function createSoundscape({engine,places,random=Math.random,clock=()=>Date.now(),season=null,onSound=null}){
  const listener={x:0,z:0,yaw:0,speed:0,move:'ground',known:false,under:false};
  const sky={phase:'day',hour:undefined,weather:null,ground:null,wind:windStrength(null),rainfall:0};
  const place={},plan={beds:{},calls:{}},made=new Map(),running=new Map(),due={},ends=new Float64Array(maxVoices);
  let year=season??seasonOf(new Date(clock())),fixedSeason=Boolean(season),indoors=false;
  let stride=.6,leftFoot=false,sinceTick=1,trainsCheckedAt=clock(),seasonCheckedAt=clock(),lastUpdate=0,watch=0,indoorStepAt=0;
  let wind=null,rain=null;
  // A footfall and the water around a diver's head are close by. Everything else is a sound of
  // the open air, which the engine muffles for someone indoors or under water.
  const out=kind=>kind==='deep'||kind.startsWith('step-')?engine.input:engine.outdoors;
  const shelter=()=>engine.setShelter(listener.under?'underwater':indoors?'indoors':null);

  function bufferFor(context,kind){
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
    const buffer=bufferFor(context,kind),source=context.createBufferSource(),level=context.createGain();
    source.buffer=buffer;source.playbackRate.value=speed;level.gain.value=gain;
    let last=source.connect(level);
    if(dull){const far=context.createBiquadFilter();far.type='lowpass';far.frequency.value=dull;last=last.connect(far);}
    if(context.createStereoPanner){const side=context.createStereoPanner();side.pan.value=clamp(pan,-1,1);last=last.connect(side);}
    last.connect(out(kind));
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
        if(freeSlot(now)<0)return;
        const source=context.createBufferSource(),level=context.createGain();
        source.buffer=bufferFor(context,kind);source.loop=true;level.gain.value=0;
        source.connect(level).connect(out(kind));
        source.start(now,random()*source.buffer.duration);
        running.set(kind,playing={source,level,target:0,until:0});
      }
      if(Math.abs(playing.target-target)>.0005){playing.level.gain.setTargetAtTime(target,now,.6);playing.target=target;}
    }else if(playing){
      if(playing.target!==0){playing.level.gain.setTargetAtTime(0,now,.6);playing.target=0;playing.until=now+4;}
      else if(now>playing.until){playing.source.stop();playing.level.disconnect();running.delete(kind);}
    }
  }
  // The wind blows wherever its strength is above nothing, and each quarter second is given the
  // next stretch of its gusts. The drops fall while it rains. Both are sounds of the open air.
  function weather(context,now){
    const voice=kind=>bufferFor(context,kind);
    if(plan.wind>.01)(wind??=createWind({context,out:engine.outdoors,buffer:voice,random,now})).steer(now,plan.wind,plan.leaves);
    else if(wind){wind.rest(now);wind=null;}
    if(plan.rain>0)(rain??=createRain({context,out:engine.outdoors,buffer:voice,random,onDrop:onSound})).steer(now,plan.rainfall,plan.rain,plan.drops);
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
      wind?.rest(context.currentTime);rain?.rest(context.currentTime);wind=rain=null;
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
    soundPlan({place,phase:sky.phase,hour:sky.hour,weather:sky.weather,wind:sky.wind,rainfall:sky.rainfall,season:year.name,early:year.early,indoors,afloat:listener.move==='swim'||listener.move==='wade',underwater:listener.under},plan);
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
  function step(context,landing=false){
    const kind='step-'+footing({surface:places.surface(listener.x,listener.z),weather:sky.ground,indoors});
    leftFoot=!leftFoot;
    play(kind,{gain:callLevel[kind]*(landing?1.5:listener.speed>5?1.25:1)*(.85+.3*random()),pan:leftFoot?-.12:.12,when:context.currentTime+.01,speed:.94+.12*random()});
  }
  // Called every frame with the seconds since the last one. It only counts; sounds are
  // chosen four times a second and footfalls when a stride comes round.
  function update(dt){
    const context=engine.context;
    if(!ready()||!listener.known){if(running.size||wind||rain)rest();return;}
    lastUpdate=performance.now();
    // Indoors the pace is reported only while the visitor moves, so a report that is not renewed lapses.
    if(indoors&&listener.speed&&context.currentTime-indoorStepAt>.25)listener.speed=0;
    // If the frames stop coming (the walk was left, or a building entered), the beds fade.
    if(!watch){watch=setInterval(()=>{if(performance.now()-lastUpdate>700)rest();},500);watch.unref?.();}
    if(listener.move==='ground'&&listener.speed>.5){
      stride+=dt*stepsPerSecond(listener.speed);
      if(stride>=1){stride-=Math.floor(stride);step(context);}
    }else stride=.6;
    sinceTick+=dt;
    if(sinceTick>=.25){sinceTick=0;tick(context);}
  }
  // Called whenever the game reports where the walker is and how they are moving.
  function hear(state){
    const move=state.active===false?'still':state.move??(state.riding?'ride':'ground');
    if(listener.known&&listener.move==='air'&&move==='ground'&&ready())step(engine.context,true);
    listener.x=state.x;listener.z=state.z;listener.yaw=state.yaw??0;listener.speed=state.speed??0;listener.move=move;listener.known=true;
    const under=Boolean(state.underwater);
    if(under!==listener.under){listener.under=under;if(ready())shelter();}
  }
  // Inside a building the walker's place on the map stays at the door, the open air is muffled
  // and nothing calls. Footfalls come from walkIndoors.
  function setIndoors(value){
    if(indoors===Boolean(value))return;
    indoors=Boolean(value);listener.speed=0;listener.under=false;stride=.6;
    if(indoors&&listener.known)listener.move='ground';
    if(ready()){shelter();sinceTick=1;}
  }
  // Called by the building's own loop with the visitor's pace, in metres a second, on each frame they move.
  function walkIndoors(speed){
    if(!indoors)return;
    listener.speed=speed;listener.move='ground';indoorStepAt=engine.context?.currentTime??0;
  }
  return {update,hear,voice,rest,
    // weather is what the campus clock shows: its kind, a station's wind when there is one, and the words of the report.
    setTime(phase,{weather=null,hour}={}){sky.phase=phase;sky.hour=hour;sky.weather=weather?.kind??null;sky.ground=weather?.ground??sky.weather;sky.wind=windStrength(weather);sky.rainfall=rainStrength(weather);},
    // The season by name, and whether it is the season's first six weeks. Null goes back to today's date.
    setSeason(name,early=true){fixedSeason=name!=null;year=fixedSeason?{name,early}:seasonOf(new Date(clock()));},
    setIndoors,walkIndoors,
    get plan(){return plan},get sounding(){const now=engine.context?.currentTime??0;let n=running.size;for(const end of ends)if(end>now)n++;return n;},
    // Raindrops waiting or sounding now.
    get drops(){return rain?.live(engine.context.currentTime)??0;},
    dispose(){rest();}};
}
