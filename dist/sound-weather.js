// Weather for the ear. Wind and rain are noise, and noise played evenly is a hiss whatever it
// is called, so neither is a loop at a fixed level here. The wind is soft low noise that an
// irregular run of gusts raises and lowers, its tone climbing as each gust builds. The rain is
// separate drops, each a short voice of its own with its own pitch, level and side, thrown at
// random times. The arithmetic (when the gusts come, what each drop is) is kept apart from the
// audio nodes, so it can be tested without a browser.

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// How loud the wind's body and its leaves play into the open air, and the rain's drops.
export const windLevel=.2,leafLevel=.14,rainLevel=.07;
// No more than this many drops are waiting or sounding at once. Each is one node playing a shared buffer.
export const maxDrops=48;
// Every drop plays through one of these levels and one of these places from left to right, so
// a drop needs no gain or pan of its own. Most drops are far off and faint.
export const dropLevels=[.14,.28,.55,1],dropPans=[-.85,-.42,0,.42,.85];

// The gusts: a number from 0 (a lull) to 1 (the top of a hard gust) for each moment asked, in
// order. A gust swells for one to four seconds, falls away more slowly, and may leave a lull of
// up to six before the next; no two are the same length or height. The harder the wind, the
// shorter the lulls.
export function createGusts(random){
  const between=(min,max)=>min+(max-min)*random();
  let from=0,to=0,low=.1,high=.1,stage=2,quiverFrom=0,quiverTo=0,was=0,next=0;
  return (t,strength=.5)=>{
    while(t>=to){
      from=to;low=high;stage=(stage+1)%3;
      if(stage===0){to=from+between(1,4);high=between(.5,1);}
      else if(stage===1){to=from+between(1.8,6);high=between(0,.25);}
      else{to=from+(random()<.6?between(.3,6.5)*(1-.7*strength):.05);high=clamp(low+between(-.06,.1),0,.3);}
    }
    // A quiver rides on the swell, so that a gust is not a smooth hump.
    while(t>=quiverTo){quiverFrom=quiverTo;quiverTo+=between(.5,1.4);was=next;next=between(-1,1);}
    const u=(t-from)/(to-from),s=u*u*(3-2*u),q=(t-quiverFrom)/(quiverTo-quiverFrom),gust=low+(high-low)*s;
    return clamp(gust+.1*(.3+gust)*(was+(next-was)*q*q*(3-2*q)),0,1);
  };
}
// What a moment of wind sounds like. strength is the weather's wind from 0 (calm) to 1 (a gale),
// gust is from createGusts, and leaves is how much foliage is near, 0 to 1. Fills `out`: `body`,
// the level of the low rush, and `hertz`, the top of its range, which climbs with the gust;
// `howl` and `howlHertz`, a narrow moan heard only in the hard gusts of a strong wind (a
// breeze of 20 km/h has none); and
// `rustle`, the level of the leaves, which answer a gust more sharply than the air does.
export function windFrame(strength,gust,leaves=0,out={}){
  const blow=clamp(strength,0,1),floor=.05+.2*blow,push=floor+(1-floor)*gust**1.5;
  out.body=blow**1.3*push;
  out.hertz=200+(300+500*blow)*gust;
  out.howl=.5*clamp((blow-.35)/.65,0,1)**2*gust**3;
  out.howlHertz=380+520*gust*blow;
  out.rustle=clamp(leaves,0,1)*blow**.8*(.06+.94*gust*gust);
  return out;
}
// Drops a second that land near enough to be heard one by one: a few in a light rain, with
// silence between them, and enough in a heavy one to run together.
export const dropsPerSecond=fall=>fall>0?3+127*clamp(fall,0,1)**2.3:0;
// One drop: what it lands on and so which voice it is ('plink' on water, 'drip' on a leaf,
// 'drop' on the ground), which level and side it plays at, and how fast, which sets its pitch.
// water and leaves are the parts of the drops that land on each, 0 to 1.
export function nextDrop(random,{water=0,leaves=0}={},out={}){
  const on=random();
  out.kind=on<water?'plink':on<water+leaves?'drip':'drop';
  out.level=Math.floor(dropLevels.length*random()**2.2);
  out.pan=Math.floor(dropPans.length*random());
  out.speed=.8+.45*random();
  return out;
}

// The wind as audio nodes, playing into `out`. buffer(kind) returns the rendered voice of that
// name. steer is called a few times a second with the context's time, the wind's strength and
// the leaves nearby, and lays down the next stretch of gusts; rest fades the wind and ends it.
export function createWind({context,out,buffer,random,now=context.currentTime}){
  const gusts=createGusts(random),frame={},step=.2,ahead=.7;
  const send=context.createGain(),air=context.createBufferSource(),body=context.createBiquadFilter(),bodyLevel=context.createGain(),
    howl=context.createBiquadFilter(),howlLevel=context.createGain();
  let rustle=null,rustleLevel=null,until=-1,clock=random()*40,ended=false;
  air.buffer=buffer('air');air.loop=true;
  // A low-pass filter with a little lift at its corner: as the corner climbs, the rush brightens.
  body.type='lowpass';body.Q.value=3;howl.type='bandpass';howl.Q.value=5;
  windFrame(0,0,0,frame);
  body.frequency.value=frame.hertz;howl.frequency.value=frame.howlHertz;bodyLevel.gain.value=0;howlLevel.gain.value=0;
  air.connect(body).connect(bodyLevel).connect(send);air.connect(howl).connect(howlLevel).connect(send);send.connect(out);
  send.gain.value=0;send.gain.setTargetAtTime(1,now,.3);
  air.onended=()=>send.disconnect();
  air.start(now,random()*air.buffer.duration);
  const params=()=>[[body.frequency,frame.hertz],[bodyLevel.gain,frame.body*windLevel],[howl.frequency,frame.howlHertz],[howlLevel.gain,frame.howl*windLevel],
    ...(rustleLevel?[[rustleLevel.gain,frame.rustle*leafLevel]]:[])];
  function steer(now,strength,leaves=0){
    if(ended)return;
    if(leaves>0&&!rustle){
      rustle=context.createBufferSource();rustleLevel=context.createGain();
      rustle.buffer=buffer('leaves');rustle.loop=true;rustleLevel.gain.value=0;
      rustle.connect(rustleLevel).connect(send);rustle.start(now,random()*rustle.buffer.duration);
      rustleLevel.gain.setValueAtTime(0,now);
    }
    // On the first call and after a stall each value is pinned where it was left, so the ramps start from now.
    if(until<now){until=now;for(const [param,value] of params())param.setValueAtTime(value,now);}
    while(until<now+ahead){
      until+=step;clock+=step;
      windFrame(strength,gusts(clock,strength),leaves,frame);
      for(const [param,value] of params())param.linearRampToValueAtTime(value,until);
    }
  }
  function rest(now){
    if(ended)return;
    ended=true;
    send.gain.setTargetAtTime(0,now,.25);
    air.stop(now+1.5);rustle?.stop(now+1.5);
  }
  return {steer,rest};
}

// The rain's drops as audio nodes, playing into `out`. steer is called a few times a second
// with the context's time, how hard it rains (0 to 1), how much of it is heard (less through a
// roof) and what the drops land on, and throws the next third of a second's drops; rest ends
// them. onDrop, if given, is told each drop's voice and time.
export function createRain({context,out,buffer,random,onDrop=null}){
  const send=context.createGain(),bank=[],ends=new Float64Array(maxDrops),drop={},ahead=.3;
  send.gain.value=0;send.connect(out);
  for(const pan of dropPans){
    let side=send;
    if(context.createStereoPanner){side=context.createStereoPanner();side.pan.value=pan;side.connect(send);}
    for(const level of dropLevels){const gain=context.createGain();gain.gain.value=level;gain.connect(side);bank.push(gain);}
  }
  let due=-1,heardNow=-1,last=null,lastEnd=0,ended=false;
  function steer(now,fall,heard=1,on={}){
    if(ended)return;
    if(heard!==heardNow){heardNow=heard;send.gain.setTargetAtTime(heard*rainLevel,now,.4);}
    const rate=dropsPerSecond(fall);
    if(!(rate>0)){due=-1;return;}
    if(due<now)due=now+.02-Math.log(1-random())/rate;
    for(;due<now+ahead;due-=Math.log(1-random())/rate){
      let slot=-1;
      for(let i=0;i<maxDrops&&slot<0;i++)if(ends[i]<=now)slot=i;
      // More drops than there is room for: this one is not heard, and the rain goes on.
      if(slot<0)continue;
      nextDrop(random,on,drop);
      const source=context.createBufferSource();
      source.buffer=buffer(drop.kind);source.playbackRate.value=drop.speed;
      source.connect(bank[drop.pan*dropLevels.length+drop.level]);
      source.start(due);
      ends[slot]=due+source.buffer.duration/drop.speed;
      if(ends[slot]>lastEnd){lastEnd=ends[slot];last=source;}
      onDrop?.(drop.kind,due);
    }
  }
  function rest(now){
    if(ended)return;
    ended=true;
    send.gain.setTargetAtTime(0,now,.15);
    // The drops already thrown land, faded, and then the nodes are let go.
    if(last&&lastEnd>now)last.onended=()=>send.disconnect();else send.disconnect();
  }
  return {steer,rest,
    // Drops waiting or sounding at a moment.
    live(now){let n=0;for(const end of ends)if(end>now)n++;return n;}};
}
