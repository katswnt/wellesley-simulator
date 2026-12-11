// Weather for the ear: the rain. Rain is noise, and noise played evenly is a hiss whatever it is
// called, so the rain is not a loop at a fixed level here. It is separate drops, each a short
// voice of its own with its own pitch, level and side, thrown at random times. The arithmetic
// (what each drop is) is kept apart from the audio nodes, so it can be tested without a browser.

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// How loud the rain's drops play into the open air.
export const rainLevel=.035;
// No more than this many drops are waiting or sounding at once. Each is one node playing a shared buffer.
export const maxDrops=48;
// Every drop plays through one of these levels and one of these places from left to right, so
// a drop needs no gain or pan of its own. Most drops are far off and faint.
export const dropLevels=[.14,.28,.55,1],dropPans=[-.85,-.42,0,.42,.85];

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
