// A small audio context that renders to memory, so the real sound code can be run and measured
// in `npm test` without a browser. It follows the Web Audio rules for the parts the simulator
// uses and nothing else: buffer sources, gains, two-pole filters, stereo pans, sine oscillators
// and scheduled values. tools/dev/sound-check.mjs renders the same graphs in Chromium, which is
// what a visitor hears; this is the copy a test can afford to run on every change.

const QUANTUM=128;

// A value that can be set, ramped or eased toward a target at a time, as an AudioParam can.
class Param{
  constructor(context,value){this.context=context;this.start=value;this.from=0;this.events=[];}
  get value(){return this.at(this.context.currentTime);}
  set value(v){this.start=v;this.from=this.context.currentTime;}
  add(kind,value,time,constant=0){
    const event={kind,value,time:Math.max(0,time),constant},list=this.events;
    let i=list.length;
    while(i>0&&list[i-1].time>event.time)i--;
    list.splice(i,0,event);
    return this;
  }
  setValueAtTime(value,time){return this.add('set',value,time);}
  linearRampToValueAtTime(value,time){return this.add('linear',value,time);}
  exponentialRampToValueAtTime(value,time){return this.add('exponential',value,time);}
  setTargetAtTime(value,time,constant){return this.add('target',value,time,constant);}
  cancelScheduledValues(time){this.events=this.events.filter(event=>event.time<time);return this;}
  // Folds events that are wholly in the past into the starting value, so a long render stays quick.
  settle(time){
    const list=this.events;
    while(list.length&&list[0].time<=time){
      const event=list[0],next=list[1];
      if(event.kind==='target'){
        if(!next||next.time>time)break;
        this.start=event.value+(this.start-event.value)*Math.exp(-(next.time-event.time)/event.constant);this.from=next.time;
      }else{this.start=event.value;this.from=event.time;}
      list.shift();
    }
  }
  at(time){
    let value=this.start,from=this.from;
    for(let i=0;i<this.events.length;i++){
      const event=this.events[i],next=this.events[i+1];
      if(event.time>time){
        const u=event.time>from?Math.max(0,time-from)/(event.time-from):1;
        if(event.kind==='linear')return value+(event.value-value)*u;
        if(event.kind==='exponential')return value>0&&event.value>0?value*(event.value/value)**u:value;
        return value;
      }
      if(event.kind==='target'){
        const until=next&&next.time<=time?next.time:time;
        value=event.value+(value-event.value)*Math.exp(-(until-event.time)/event.constant);
        if(until===time&&!(next&&next.time<=time))return value;
        from=until;
      }else{value=event.value;from=event.time;}
    }
    return value;
  }
}

class Node{
  constructor(context){this.context=context;this.sources=new Set();this.sinks=new Set();this.block=-1;this.l=new Float32Array(QUANTUM);this.r=new Float32Array(QUANTUM);this.mono=true;}
  connect(next){next.sources.add(this);this.sinks.add(next);return next;}
  disconnect(){for(const next of this.sinks)next.sources.delete(this);this.sinks.clear();}
  pull(block){if(this.block!==block){this.block=block;this.process(block);}return this;}
  // Adds up whatever is connected. A node is mono while everything feeding it is.
  mix(block){
    this.l.fill(0);this.r.fill(0);this.mono=true;
    for(const source of this.sources){
      source.pull(block);
      if(!source.mono)this.mono=false;
      for(let i=0;i<QUANTUM;i++){this.l[i]+=source.l[i];this.r[i]+=source.r[i];}
    }
  }
  process(block){this.mix(block);}
}
class Gain extends Node{
  constructor(context){super(context);this.gain=new Param(context,1);}
  process(block){
    this.mix(block);
    const t=block*QUANTUM/this.context.sampleRate;
    this.gain.settle(t);
    const from=this.gain.at(t),step=(this.gain.at(t+QUANTUM/this.context.sampleRate)-from)/QUANTUM;
    for(let i=0;i<QUANTUM;i++){const g=from+step*i;this.l[i]*=g;this.r[i]*=g;}
  }
}
// The filter recipes of the Web Audio specification. A low-pass or high-pass Q is in decibels there.
class Biquad extends Node{
  constructor(context){super(context);this.type='lowpass';this.frequency=new Param(context,350);this.Q=new Param(context,1);this.state=new Float64Array(8);}
  process(block){
    this.mix(block);
    const rate=this.context.sampleRate,t=block*QUANTUM/rate;
    this.frequency.settle(t);this.Q.settle(t);
    const hertz=this.frequency.at(t),q=this.Q.at(t);
    // At the top of its range a low-pass filter lets everything through, as a browser's does.
    if(this.type==='lowpass'&&hertz>=rate/2)return;
    const w=2*Math.PI*Math.max(1,Math.min(hertz,rate/2-1))/rate,c=Math.cos(w),s=Math.sin(w);
    let b0,b1,b2,alpha;
    if(this.type==='bandpass'){alpha=s/(2*Math.max(q,1e-4));b0=alpha;b1=0;b2=-alpha;}
    else{
      alpha=s/(2*10**(q/20));
      if(this.type==='highpass'){b1=-(1+c);b0=b2=(1+c)/2;}else{b1=1-c;b0=b2=b1/2;}
    }
    const a0=1+alpha,a1=-2*c/a0,a2=(1-alpha)/a0,st=this.state;
    b0/=a0;b1/=a0;b2/=a0;
    for(let o=0;o<8;o+=4){
      const samples=o?this.r:this.l;
      let x1=st[o],x2=st[o+1],y1=st[o+2],y2=st[o+3];
      for(let i=0;i<QUANTUM;i++){
        const x=samples[i],y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;
        x2=x1;x1=x;y2=y1;y1=y;samples[i]=y;
      }
      st[o]=x1;st[o+1]=x2;st[o+2]=y1;st[o+3]=y2;
    }
  }
}
class Panner extends Node{
  constructor(context){super(context);this.pan=new Param(context,0);}
  process(block){
    this.mix(block);
    const pan=Math.max(-1,Math.min(1,this.pan.at(block*QUANTUM/this.context.sampleRate)));
    if(this.mono){
      const x=(pan+1)/2*Math.PI/2,left=Math.cos(x),right=Math.sin(x);
      for(let i=0;i<QUANTUM;i++){const v=this.l[i];this.l[i]=v*left;this.r[i]=v*right;}
    }else{
      const x=(pan<=0?pan+1:pan)*Math.PI/2,near=Math.cos(x),far=Math.sin(x);
      for(let i=0;i<QUANTUM;i++){
        const l=this.l[i],r=this.r[i];
        if(pan<=0){this.l[i]=l+r*near;this.r[i]=r*far;}else{this.l[i]=l*near;this.r[i]=r+l*far;}
      }
    }
    this.mono=false;
  }
}
class Source extends Node{
  constructor(context){super(context);this.begin=Infinity;this.end=Infinity;this.done=false;this.onended=null;}
  start(when=0,offset=0){this.begin=Math.max(when,this.context.currentTime);this.offset=offset;}
  stop(when=0){this.end=Math.max(when,this.context.currentTime);}
  finish(){if(this.done)return;this.done=true;this.context.finished.push(this);}
}
class BufferSource extends Source{
  constructor(context){super(context);this.buffer=null;this.loop=false;this.playbackRate=new Param(context,1);this.place=-1;}
  process(block){
    this.l.fill(0);this.r.fill(0);
    const buffer=this.buffer;
    if(this.done||!buffer)return;
    const rate=this.context.sampleRate,first=block*QUANTUM,from=Math.ceil(this.begin*rate-1e-7),until=this.end*rate;
    if(from>=first+QUANTUM)return;
    const stereo=buffer.numberOfChannels>1,a=buffer.getChannelData(0),b=stereo?buffer.getChannelData(1):a,n=buffer.length;
    const step=this.playbackRate.at(first/rate)*buffer.sampleRate/rate;
    this.mono=!stereo;
    if(this.place<0)this.place=(this.offset||0)*buffer.sampleRate;
    for(let i=Math.max(0,from-first);i<QUANTUM;i++){
      if(first+i>=until){this.finish();break;}
      if(this.place>=n){if(!this.loop){this.finish();break;}this.place%=n;}
      const cell=Math.floor(this.place),part=this.place-cell,next=cell+1<n?cell+1:this.loop?0:cell;
      this.l[i]=a[cell]+(a[next]-a[cell])*part;this.r[i]=b[cell]+(b[next]-b[cell])*part;
      this.place+=step;
    }
  }
}
class Oscillator extends Source{
  constructor(context){super(context);this.frequency=new Param(context,440);this.phase=0;}
  process(block){
    this.l.fill(0);this.r.fill(0);
    if(this.done)return;
    const rate=this.context.sampleRate,first=block*QUANTUM,from=Math.ceil(this.begin*rate-1e-7),until=this.end*rate;
    if(from>=first+QUANTUM)return;
    const turn=2*Math.PI*this.frequency.at(first/rate)/rate;
    for(let i=Math.max(0,from-first);i<QUANTUM;i++){
      if(first+i>=until){this.finish();break;}
      this.l[i]=this.r[i]=Math.sin(this.phase);this.phase+=turn;
    }
  }
}

// seconds is the most that will be rendered. advance(dt) renders the next dt seconds, so a
// caller can step the soundscape between pieces as a page's frames would.
export function createOfflineContext(seconds,rate=48000){
  const frames=Math.ceil(seconds*rate/QUANTUM)*QUANTUM,left=new Float32Array(frames),right=new Float32Array(frames);
  let block=0;
  const context={sampleRate:rate,state:'running',finished:[],
    get currentTime(){return block*QUANTUM/rate;},
    resume:()=>Promise.resolve(),suspend:()=>Promise.resolve(),addEventListener(){},removeEventListener(){},
    createGain:()=>new Gain(context),createBiquadFilter:()=>new Biquad(context),createStereoPanner:()=>new Panner(context),
    createBufferSource:()=>new BufferSource(context),createOscillator:()=>new Oscillator(context),
    createBuffer(channels,length,sampleRate){
      const data=Array.from({length:channels},()=>new Float32Array(length));
      return {numberOfChannels:channels,length,sampleRate,duration:length/sampleRate,getChannelData:c=>data[c]};
    },
    advance(dt){
      const until=Math.min(frames/QUANTUM,Math.round((context.currentTime+dt)*rate/QUANTUM));
      for(;block<until;block++){
        const out=context.destination.pull(block);
        left.set(out.l,block*QUANTUM);right.set(out.r,block*QUANTUM);
        // A source that has played out leaves the graph and tells whoever is waiting.
        for(const source of context.finished.splice(0)){source.disconnect();source.onended?.();}
      }
    },
    // What has been rendered so far, left and right.
    channels:()=>[left.subarray(0,block*QUANTUM),right.subarray(0,block*QUANTUM)]};
  context.destination=new Node(context);
  return context;
}
