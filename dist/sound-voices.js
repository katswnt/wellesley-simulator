// Every voice of the campus soundscape, worked out sample by sample. No recording ships: a
// voice is a short list of facts about the real sound (how high, how long, what rhythm) turned
// into arithmetic. Each make(random) returns the samples of one call, or a left and right pair
// for a bed that plays round and round. The facts beside each voice are what the tests measure.

const TAU=Math.PI*2;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const between=(random,min,max)=>min+(max-min)*random();
const whole=(random,min,max)=>min+Math.floor(random()*(max-min+1));
const glide=(from,to)=>u=>from*(to/from)**u;

// A repeatable stream of numbers from 0 to 1, so a voice can be rendered the same way twice.
export function seeded(seed){
  let a=seed>>>0;
  return ()=>{
    a=a+0x6D2B79F5|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}

// A smooth rise over `attack` seconds and fall over `release`.
function swell(t,seconds,attack,release){
  if(t<0||t>seconds)return 0;
  const s=Math.min(1,t/attack,(seconds-t)/release);
  return s*s*(3-2*s);
}
// Adds a whistled note. pitch is hertz, or a function of the note's progress from 0 to 1.
function whistle(out,rate,at,seconds,pitch,{amp=1,attack=.012,release=.03,overtones=[],loudness=null}={}){
  const start=Math.round(at*rate),count=Math.round(seconds*rate),varies=typeof pitch==='function';
  let phase=0;
  for(let i=0;i<count&&start+i<out.length;i++){
    const u=i/count;
    phase+=TAU*(varies?pitch(u):pitch)/rate;
    let s=Math.sin(phase);
    for(let k=0;k<overtones.length;k++)s+=overtones[k]*Math.sin(phase*(k+2));
    out[start+i]+=amp*swell(i/rate,seconds,attack,release)*(loudness?loudness(u):1)*s;
  }
}
// Adds a voiced note: a stack of harmonics whose strengths follow `colour`, a function of hertz.
function voiced(out,rate,at,seconds,pitch,colour,{amp=1,attack=.02,release=.08,harmonics=12,loudness=null}={}){
  const start=Math.round(at*rate),count=Math.round(seconds*rate),strength=new Float32Array(harmonics+1);
  let phase=0,top=0;
  for(let i=0;i<count&&start+i<out.length;i++){
    const u=i/count,hertz=pitch(u);
    // The pitch moves slowly, so the harmonics are weighed afresh only every millisecond or so.
    if(i%32===0)for(top=0;top<harmonics&&hertz*(top+1)<rate*.45;top++)strength[top+1]=colour(hertz*(top+1));
    phase+=TAU*hertz/rate;
    let s=0;
    for(let h=1;h<=top;h++)s+=strength[h]*Math.sin(phase*h+h*h*.7);
    out[start+i]+=amp*swell(i/rate,seconds,attack,release)*(loudness?loudness(u,i/rate):1)*s;
  }
}
// A two-pole filter run over the samples in place: 'low', 'high' or 'band'.
function filter(x,rate,kind,hertz,q=.707){
  const w=TAU*hertz/rate,c=Math.cos(w),alpha=Math.sin(w)/(2*q);
  let b0,b1,b2;
  if(kind==='low'){b1=1-c;b0=b2=b1/2;}
  else if(kind==='high'){b1=-(1+c);b0=b2=(1+c)/2;}
  else{b0=alpha;b1=0;b2=-alpha;}
  const a0=1+alpha,a1=-2*c,a2=1-alpha;
  let x1=0,x2=0,y1=0,y2=0;
  for(let i=0;i<x.length;i++){
    const v=x[i],y=(b0*v+b1*x1+b2*x2-a1*y1-a2*y2)/a0;
    x2=x1;x1=v;y2=y1;y1=y;x[i]=y;
  }
  return x;
}
function hiss(rate,seconds,random){
  const x=new Float32Array(Math.round(rate*seconds));
  for(let i=0;i<x.length;i++)x[i]=random()*2-1;
  return x;
}
// Noise as strong in every octave, where a hiss is as strong in every hertz: it is what moving
// air and far-off water are made of. A hiss weighed down by three slow filters comes close.
function pink(rate,seconds,random){
  const x=new Float32Array(Math.round(rate*seconds));
  let a=0,b=0,c=0;
  for(let i=0;i<x.length;i++){
    const w=random()*2-1;
    a=.99765*a+w*.099046;b=.963*b+w*.2965164;c=.57*c+w*1.0526913;
    x[i]=a+b+c+w*.1848;
  }
  return x;
}
// Noise whose end runs into its beginning, so it can play round and round without a click.
function endlessHiss(rate,seconds,random,colour,noise=hiss){
  const n=Math.round(rate*seconds),fade=Math.round(rate*.25),x=noise(rate,seconds+.25,random);
  colour?.(x);
  const out=x.slice(0,n);
  for(let i=0;i<fade;i++){const w=i/fade;out[i]=x[i]*Math.sqrt(w)+x[n+i]*Math.sqrt(1-w);}
  return out;
}
// Adds `piece` into `out` at a time; `around` carries what runs off the end back to the start.
function lay(out,piece,rate,at,gain=1,around=false){
  const n=out.length;
  let j=Math.round(at*rate);
  if(around)j=(j%n+n)%n;
  for(let i=0;i<piece.length;i++,j++){
    if(j>=n){if(!around)break;j-=n;}
    out[j]+=piece[i]*gain;
  }
}
// Scales every channel together so the loudest sample sits just under full scale.
function level(channels,peak=.9){
  let top=0;
  for(const c of channels)for(let i=0;i<c.length;i++)top=Math.max(top,Math.abs(c[i]));
  if(top>0)for(const c of channels)for(let i=0;i<c.length;i++)c[i]*=peak/top;
  return channels;
}
const one=out=>level([out])[0];
// Left and right gains for a place across the stereo field, 0 to 1.
const across=p=>[Math.cos(p*Math.PI/2),Math.sin(p*Math.PI/2)];

// One footfall. Each surface is a different mixture of thud, scuff and ring.
function footfall(rate,random,surface){
  const out=new Float32Array(Math.round(rate*{path:.14,grass:.2,boards:.32,snow:.26,indoors:.4}[surface]));
  // A thud sinks in pitch as it dies; a ring (sink 0) holds its note.
  const thud=(hertz,amp,fade,sink=.8)=>{for(let i=0;i<out.length;i++){const t=i/rate;out[i]+=amp*Math.exp(-t/fade)*Math.sin(TAU*hertz*t*(1-sink*t));}};
  const scuff=(kind,hertz,q,amp,fade,rise=0)=>{
    const x=filter(hiss(rate,out.length/rate,random),rate,kind,hertz,q);
    for(let i=0;i<out.length;i++){const t=i/rate;out[i]+=amp*(rise?Math.min(1,t/rise):1)*Math.exp(-t/fade)*x[i];}
  };
  if(surface==='path'){
    // A shoe on asphalt or stone: a dull heel and a short gritty scrape.
    thud(between(random,95,125),.7,.018);scuff('band',between(random,1500,2100),.8,1.6,.02);
  }else if(surface==='grass'){
    // Turf gives: a soft swish, hardly any heel.
    scuff('low',between(random,1200,1600),.6,1,.045,.02);thud(between(random,70,85),.25,.03);scuff('band',3500,1,.25,.02,.01);
  }else if(surface==='boards'){
    // A dock plank rings at a few hollow pitches that are not multiples of each other.
    const plank=between(random,150,180);
    [[1,1,.07],[1.78,.6,.05],[2.9,.35,.03],[4.6,.2,.02]].forEach(([ratio,amp,fade])=>thud(plank*ratio,amp,fade,0));
    scuff('band',2500,1,1.2,.006);
  }else if(surface==='snow'){
    // Packed snow creaks and crunches: many tiny cracks, and a squeak under the sole.
    const x=filter(filter(hiss(rate,out.length/rate,random),rate,'high',700),rate,'low',5000),grains=new Float32Array(out.length);
    for(let g=0;g<34;g++){
      const start=Math.round(between(random,0,.17)*rate),fade=between(random,.004,.011)*rate,amp=between(random,.3,1);
      for(let i=start;i<out.length&&i<start+fade*5;i++)grains[i]+=amp*Math.exp(-(i-start)/fade);
    }
    for(let i=0;i<out.length;i++)out[i]+=x[i]*grains[i]*swell(i/rate,.24,.02,.12);
    const squeak=filter(hiss(rate,out.length/rate,random),rate,'band',between(random,1100,1600),8);
    for(let i=0;i<out.length;i++)out[i]+=squeak[i]*3*swell(i/rate,.2,.03,.1);
  }else{
    // A hard floor in a room: a sharp heel and the room answering briefly.
    scuff('high',1800,.7,.9,.007);thud(between(random,135,165),.6,.025);scuff('low',2500,.7,.16,.09,.012);
  }
  return one(out);
}

export const voices={
  // American robin: a string of short carolled phrases, each two or three slurred whistles,
  // "cheerily, cheer-up, cheerio", with a breath between phrases.
  robin:{rate:32000,facts:{hertz:[1700,4200],seconds:[1.3,4.2],notes:[3,5],between:[.45,1]},make(random){
    const rate=this.rate,out=new Float32Array(rate*5);
    // A robin sings from a small set of phrases and keeps returning to them.
    const phrases=[0,1,2].map(()=>Array.from({length:whole(random,2,3)},()=>(
      {seconds:between(random,.075,.125),from:between(random,2200,3500),to:between(random,2200,3500),arch:between(random,-500,600),gap:between(random,.012,.03)})));
    const count=whole(random,3,5);
    let t=.03;
    for(let p=0;p<count;p++){
      for(const s of phrases[(p+(random()<.25?1:0))%3]){
        whistle(out,rate,t,s.seconds,u=>s.from+(s.to-s.from)*u+s.arch*Math.sin(Math.PI*u),{amp:.8,attack:.01,release:.02,overtones:[.07]});
        t+=s.seconds+s.gap;
      }
      t+=between(random,.3,.48);
    }
    return one(out.slice(0,Math.round((t-.25)*rate)));
  }},
  // Black-capped chickadee: two clear whistles, "fee-bee", the second about a whole tone
  // lower and with a catch in the middle of it.
  chickadee:{rate:32000,facts:{hertz:[3150,4250],seconds:[.82,1.1],notes:[2,2],drop:[1.1,1.22]},make(random){
    const rate=this.rate,out=new Float32Array(Math.round(rate*1.15));
    const fee=between(random,3900,4150),feeSeconds=between(random,.38,.44),gap=between(random,.1,.14),bee=fee/1.056/1.134;
    whistle(out,rate,.02,feeSeconds,glide(fee,fee/1.056),{amp:.8,attack:.035,release:.06,overtones:[.03]});
    whistle(out,rate,.02+feeSeconds+gap,between(random,.36,.42),glide(bee,bee*.99),
      {amp:.75,attack:.03,release:.07,overtones:[.03],loudness:u=>1-.6*Math.exp(-(((u-.42)/.045)**2))});
    return one(out.slice(0,Math.round((.02+feeSeconds+gap+.44)*rate)));
  }},
  // Northern cardinal: slow whistles slurred downward, "cheer, cheer", then a quick run of
  // upward ones, "birdie-birdie-birdie".
  cardinal:{rate:32000,facts:{sweep:[1750,4550],seconds:[1.3,3.2],notes:[6,10],falling:[2,3],rising:[4,7]},make(random){
    const rate=this.rate,out=new Float32Array(rate*4);
    const top=between(random,3900,4400),bottom=between(random,1900,2200);
    let t=.02;
    for(let i=whole(random,2,3);i>0;i--){
      const seconds=between(random,.32,.38);
      whistle(out,rate,t,seconds,u=>bottom*(top/bottom)**((1-u)**1.6),{amp:.8,attack:.02,release:.05,overtones:[.12,.04]});
      t+=seconds+between(random,.1,.14);
    }
    const low=between(random,1900,2200),high=between(random,3300,3700);
    for(let i=whole(random,4,7);i>0;i--){
      whistle(out,rate,t,.115,glide(low,high),{amp:.75,attack:.012,release:.03,overtones:[.1]});
      t+=.183;
    }
    return one(out.slice(0,Math.round(t*rate)));
  }},
  // Mourning dove: a soft, low "coo-OO, coo, coo, coo". The first note climbs and falls back.
  dove:{rate:16000,facts:{hertz:[410,700],seconds:[3,4.4],notes:[4,4]},make(random){
    const rate=this.rate,out=new Float32Array(rate*5),f=between(random,440,490),voice={overtones:[.06,.02]};
    let t=.03;
    whistle(out,rate,t,.95,u=>f*(1+.36*Math.exp(-(((u-.45)/.16)**2))),
      {...voice,amp:.8,attack:.07,release:.2,loudness:u=>.55+.45*Math.exp(-(((u-.48)/.2)**2))});
    t+=.95+between(random,.22,.3);
    for(let i=0;i<3;i++){
      const seconds=between(random,.5,.6);
      whistle(out,rate,t,seconds,glide(f*1.03,f*.97),{...voice,amp:.7,attack:.08,release:.2});
      t+=seconds+between(random,.24,.32);
    }
    return one(out.slice(0,Math.round((t-.2)*rate)));
  }},
  // Canada goose: a nasal two-part honk, "ha-RONK", the voice breaking upward part way through.
  goose:{rate:32000,facts:{pitch:[380,780],seconds:[.8,3.4],notes:[2,4],centre:[700,3200],breaks:[1.3,1.7]},make(random){
    const rate=this.rate,out=new Float32Array(rate*4);
    const low=between(random,400,470),high=low*between(random,1.42,1.58);
    const nasal=hertz=>(Math.exp(-(((hertz-1150)/520)**2))+.5*Math.exp(-(((hertz-2500)/700)**2))+.12);
    let t=.02;
    for(let i=whole(random,2,4);i>0;i--){
      const seconds=between(random,.3,.42),turn=between(random,.28,.38),rasp=between(random,38,52);
      voiced(out,rate,t,seconds,u=>{const k=clamp((u-turn)/.05,0,1);return (low+(high-low)*k*k*(3-2*k))*(1-.2*Math.max(0,u-.7));},
        hertz=>nasal(hertz)/Math.sqrt(hertz/low),{amp:.8,loudness:(u,s)=>1-.09*(1+Math.sin(TAU*rasp*s))});
      t+=seconds+between(random,.22,.4);
    }
    return one(out.slice(0,Math.round((t-.15)*rate)));
  }},
  // Red-tailed hawk: one long hoarse scream that slides downward, "keee-eeer".
  hawk:{rate:32000,facts:{hertz:[1800,3700],seconds:[2,2.8],notes:[1,1],falls:1.2},make(random){
    const rate=this.rate,seconds=between(random,2.1,2.6),out=new Float32Array(Math.round(rate*(seconds+.05)));
    const top=between(random,3200,3500),end=between(random,1950,2200),rasp=between(random,75,105);
    let phase=0,wander=0;
    for(let i=0;i<seconds*rate;i++){
      const u=i/(seconds*rate),t=i/rate;
      // The scream wavers: its pitch drifts a little either way as it falls.
      wander=wander*.985+(random()-.5)*.012;
      const hertz=(u<.08?top*(.86+.14*u/.08):end*(top/end)**((1-(u-.08)/.92)**1.4))*(1+wander);
      phase+=TAU*hertz/rate;
      const s=Math.sin(phase)+.4*Math.sin(2*phase)+.18*Math.sin(3*phase)+.08*Math.sin(4*phase);
      out[i]+=swell(t,seconds,.05,.3)*(u<.55?1:1-.7*(u-.55)/.45)*(1-.22*(1+Math.sin(TAU*rasp*t)))*s;
    }
    return one(out);
  }},
  // Great horned owl: five deep hoots in a stuttering rhythm, "hoo, h'HOO, hoo, hoo".
  owl:{rate:16000,facts:{hertz:[280,375],seconds:[2.4,3.2],notes:[5,5]},make(random){
    const rate=this.rate,out=new Float32Array(rate*4),f=between(random,305,345),pace=between(random,.95,1.08);
    for(const [at,seconds,amp] of [[0,.34,1],[.55,.13,.7],[.76,.4,1],[1.5,.42,.9],[2.25,.46,.85]])
      whistle(out,rate,.03+at*pace,seconds,u=>f*(1+.035*Math.sin(Math.PI*Math.min(1,u*1.6))-.04*u),
        {amp:amp*.8,attack:Math.min(.06,seconds*.35),release:Math.min(.16,seconds*.4),overtones:[.1,.03]});
    return one(out.slice(0,Math.round((.03+2.25*pace+.5)*rate)));
  }},
  // American bullfrog: a few slow, deep croaks, "jug-o-rum". The voice buzzes near 100 hertz
  // and the throat sac makes it loudest between 200 and 300.
  bullfrog:{rate:16000,facts:{pitch:[85,125],hertz:[170,350],seconds:[1.4,6.2],notes:[2,4]},make(random){
    const rate=this.rate,out=new Float32Array(rate*7),f=between(random,92,112);
    const sac=hertz=>Math.exp(-(((hertz-250)/110)**2))+.22*Math.exp(-(((hertz-1150)/260)**2))+.03;
    let t=.03;
    for(let i=whole(random,2,4);i>0;i--){
      const seconds=between(random,.55,.8);
      voiced(out,rate,t,seconds,u=>f*(1+.05*Math.sin(Math.PI*u)-.04*u),sac,{amp:.8,attack:.12,release:.2,harmonics:16,loudness:u=>.75+.25*Math.sin(Math.PI*u)});
      t+=seconds+between(random,.35,.7);
    }
    return one(out.slice(0,Math.round((t-.3)*rate)));
  }},
  // Spring peeper: one thin rising peep close to 2.9 kilohertz.
  peeper:{rate:32000,facts:{hertz:[2600,3300],seconds:[.08,.2],notes:[1,1]},make(random){
    const rate=this.rate,out=new Float32Array(Math.round(rate*.14)),f=between(random,2750,3000);
    whistle(out,rate,.01,.115,glide(f,f*1.07),{attack:.012,release:.04,overtones:[.04]});
    return one(out);
  }},
  // A pond of peepers: sixteen frogs, each peeping at its own pitch and its own steady pace.
  peepers:{rate:32000,loop:true,facts:{hertz:[2600,3350],seconds:[8,8],share:[2400,3600,.9]},make(random){
    const rate=this.rate,seconds=8,left=new Float32Array(rate*seconds),right=new Float32Array(rate*seconds);
    for(let frog=0;frog<16;frog++){
      const f=between(random,2700,3100),peep=new Float32Array(Math.round(rate*.13));
      whistle(peep,rate,.005,.115,glide(f,f*1.07),{attack:.012,release:.04,overtones:[.04]});
      const calls=whole(random,7,12),every=seconds/calls,first=random()*every,amp=.15+.85*random()**2,[l,r]=across(random());
      for(let c=0;c<calls;c++){
        const at=first+c*every+between(random,-.03,.03);
        lay(left,peep,rate,at,amp*l,true);lay(right,peep,rate,at,amp*r,true);
      }
    }
    return level([left,right]);
  }},
  // Field crickets: each chirp is three or four quick pulses near 4.7 kilohertz, two or three
  // chirps a second, and no two crickets keep the same time.
  crickets:{rate:32000,loop:true,facts:{hertz:[4200,5100],seconds:[6,6],share:[3900,5400,.9]},make(random){
    const rate=this.rate,seconds=6,left=new Float32Array(rate*seconds),right=new Float32Array(rate*seconds);
    for(let cricket=0;cricket<7;cricket++){
      const f=between(random,4300,5000),pulses=whole(random,3,4),beat=between(random,.034,.04),chirp=new Float32Array(Math.round(rate*(pulses*beat+.01)));
      for(let p=0;p<pulses;p++)whistle(chirp,rate,p*beat,.017,f,{attack:.004,release:.008});
      const calls=whole(random,12,17),every=seconds/calls,first=random()*every,amp=.2+.8*random()**2,[l,r]=across(random());
      for(let c=0;c<calls;c++){
        const at=first+c*every+between(random,-.012,.012);
        lay(left,chirp,rate,at,amp*l,true);lay(right,chirp,rate,at,amp*r,true);
      }
    }
    return level([left,right]);
  }},
  // Small waves on a shore: each one swells, slaps and drains, with a bubble or two.
  water:{rate:32000,loop:true,facts:{centre:[250,2200],seconds:[9,9]},make(random){
    const rate=this.rate,seconds=9,sides=[new Float32Array(rate*seconds),new Float32Array(rate*seconds)],laps=whole(random,6,7);
    for(let i=0;i<laps;i++){
      const lap=filter(hiss(rate,between(random,1,1.5),random),rate,'band',between(random,450,900),.9);
      const rise=between(random,.14,.25),drain=between(random,.22,.35);
      for(let j=0;j<lap.length;j++){const t=j/rate;lap[j]*=t<rise?(t/rise)**2:Math.exp(-(t-rise)/drain);}
      const slap=filter(hiss(rate,.12,random),rate,'band',between(random,1900,2600),1);
      for(let j=0;j<slap.length;j++)slap[j]*=.9*Math.exp(-j/rate/.03);
      lay(lap,slap,rate,rise);
      for(let b=whole(random,1,3);b>0;b--){
        const f=between(random,500,1300);
        whistle(lap,rate,rise+between(random,0,.4),between(random,.035,.07),glide(f,f*1.25),{amp:.05,attack:.004,release:.03});
      }
      const at=(i+between(random,.15,.85))*seconds/laps,[l,r]=across(between(random,.2,.8));
      lay(sides[0],lap,rate,at,l,true);lay(sides[1],lap,rate,at,r,true);
    }
    for(const side of sides)lay(side,endlessHiss(rate,seconds,random,x=>filter(x,rate,'low',500)),rate,0,.06);
    return level(sides);
  }},
  // The air the wind is made of: soft noise with nothing bright in it, the same strength all the
  // way round. It is never heard like this: sound-weather.js gives it its gusts and its tone.
  air:{rate:16000,loop:true,facts:{centre:[150,700],seconds:[11,11],above:[2000,.02]},make(random){
    const rate=this.rate,seconds=11;
    return level([0,1].map(()=>endlessHiss(rate,seconds,random,x=>filter(filter(filter(x,rate,'high',70),rate,'low',1500),rate,'low',1500),pink)));
  }},
  // Rain falling everywhere but here: a soft, dark wash far under the drops, which are separate
  // voices. A steady hiss with drops laid in it was the old rain, and it sounded like a radio.
  rain:{rate:16000,loop:true,facts:{centre:[150,800],seconds:[10,10],above:[2000,.06]},make(random){
    const rate=this.rate,seconds=10;
    return level([0,1].map(()=>endlessHiss(rate,seconds,random,x=>filter(filter(x,rate,'high',120),rate,'low',1000),pink)));
  }},
  // One raindrop on a path or on wet ground: a short splat over a faint thud. A big drop is
  // lower and lasts longer than a small one. Nothing in it is brighter than twice its own pitch.
  drop:{rate:32000,facts:{seconds:[.008,.1],centre:[500,4200],above:[6000,.05]},make(random){
    const rate=this.rate,out=new Float32Array(Math.round(rate*.09)),hertz=700*5**random(),fade=between(random,.006,.014)*(1500/hertz)**.4;
    const splat=filter(filter(hiss(rate,.09,random),rate,'band',hertz,between(random,1.5,3.5)),rate,'low',hertz*2),low=between(random,170,380);
    for(let i=0;i<out.length;i++){
      const t=i/rate;
      out[i]=Math.min(1,t/.0004)*Math.exp(-t/fade)*splat[i]+.012*Math.exp(-t/.007)*Math.sin(TAU*low*t*(1-3*t));
    }
    return one(out);
  }},
  // One drop on a leaf: a dull pat, lower and softer than a drop on the ground.
  drip:{rate:32000,facts:{seconds:[.01,.13],centre:[250,1700],above:[4000,.03]},make(random){
    const rate=this.rate,out=new Float32Array(Math.round(rate*.12)),hertz=450*2.9**random(),fade=between(random,.009,.02);
    const pat=filter(filter(hiss(rate,.12,random),rate,'band',hertz,between(random,1.2,2)),rate,'low',hertz*1.6);
    for(let i=0;i<out.length;i++){const t=i/rate;out[i]=Math.min(1,t/.0015)*Math.exp(-t/fade)*pat[i];}
    return one(out);
  }},
  // One drop on the lake: a tick, and the bubble it pulls under ringing briefly as it closes, its note rising.
  plink:{rate:32000,facts:{seconds:[.01,.11],hertz:[850,4200]},make(random){
    const rate=this.rate,out=new Float32Array(Math.round(rate*.1)),hertz=900*3.1**random(),rise=between(random,1.2,1.45),fade=between(random,.01,.024)*(2000/hertz)**.5;
    const tick=filter(filter(hiss(rate,.1,random),rate,'high',1500),rate,'low',5000);
    whistle(out,rate,.002,.095,glide(hertz,hertz*rise),{attack:.0015,release:.02,loudness:u=>Math.exp(-u*.095/fade)});
    for(let i=0;i<out.length;i++)out[i]+=.25*Math.exp(-i/rate/.0012)*tick[i];
    // A ringing note carries further than a splat of the same height, so it is kept lower.
    return level([out],.6)[0];
  }},
  // Leaves in moving air: hundreds of separate flicks and scrapes, bunched as a gust bunches
  // them, and no steady hiss between. sound-weather.js raises and lowers it with the wind.
  leaves:{rate:32000,loop:true,facts:{centre:[1700,3800],seconds:[10,10],above:[6000,.06]},make(random){
    const rate=this.rate,seconds=10,sides=[new Float32Array(rate*seconds),new Float32Array(rate*seconds)];
    // A flick is a short piece cut from one of four strips of noise, each in its own band.
    const strips=[1500,2100,2900,3900].map(hertz=>filter(filter(hiss(rate,2,random),rate,'band',hertz,1.4),rate,'low',5200));
    for(let bunch=0;bunch<70;bunch++){
      const middle=random()*seconds,spread=between(random,.08,.5),loud=.3+.7*random();
      for(let flick=whole(random,6,20);flick>0;flick--){
        const strip=strips[whole(random,0,3)],count=Math.round(between(random,.012,.07)*rate),from=whole(random,0,strip.length-count-1);
        const piece=new Float32Array(count),rise=between(random,.002,.01)*rate,fade=count/between(random,3,5);
        for(let i=0;i<count;i++)piece[i]=strip[from+i]*Math.min(1,i/rise)*Math.exp(-i/fade);
        const amp=loud*(.15+.85*random()**2),[l,r]=across(random()),at=middle+spread*(random()+random()-1);
        lay(sides[0],piece,rate,at,amp*l,true);lay(sides[1],piece,rate,at,amp*r,true);
      }
    }
    return level(sides);
  }},
  // Traffic on a road some way off: a low rumble, and a car passing now and then.
  traffic:{rate:16000,loop:true,facts:{centre:[40,520],seconds:[12,12]},make(random){
    const rate=this.rate,seconds=12;
    const rumble=endlessHiss(rate,seconds,random,x=>filter(filter(x,rate,'low',180),rate,'low',180));
    const tyres=endlessHiss(rate,seconds,random,x=>filter(x,rate,'band',900,.6));
    const cars=[0,1,2].map(i=>(i+random())*seconds/3);
    for(let i=0;i<rumble.length;i++){
      const t=i/rate;
      let passing=0;
      for(const at of cars){const d=Math.abs(t-at),apart=Math.min(d,seconds-d);passing+=Math.exp(-((apart/1.5)**2));}
      rumble[i]=rumble[i]*(.6+.4*passing)+tyres[i]*.012*(.3+passing*passing);
    }
    return level([rumble]);
  }},
  // Under the lake's surface: a slow, low rumble that swells and sinks, and a bubble rising now and then.
  deep:{rate:16000,loop:true,facts:{centre:[30,420],seconds:[8,8]},make(random){
    const rate=this.rate,seconds=8,turns=[1,2,3].map(()=>random()*TAU);
    const out=endlessHiss(rate,seconds,random,x=>filter(filter(x,rate,'low',140),rate,'low',140));
    for(let i=0;i<out.length;i++){
      const t=i/rate;
      out[i]*=.7+.15*Math.sin(TAU*t/seconds+turns[0])+.1*Math.sin(TAU*2*t/seconds+turns[1])+.05*Math.sin(TAU*3*t/seconds+turns[2]);
    }
    level([out]);
    for(let b=whole(random,3,5);b>0;b--){
      const f=between(random,260,520),bubble=new Float32Array(Math.round(rate*.09));
      whistle(bubble,rate,.005,between(random,.04,.07),glide(f,f*1.35),{amp:.07,attack:.004,release:.03});
      lay(out,bubble,rate,random()*seconds,1,true);
    }
    return one(out);
  }},
  // A commuter train's horn, far off: five horn bells sounding one chord (D sharp, F sharp,
  // G sharp, B and the D sharp above), blown twice, dulled and echoed by the distance.
  horn:{rate:16000,facts:{chord:[311.13,369.99,415.3,493.88,622.25],seconds:[6.5,8.2],notes:[2,2]},make(random){
    const rate=this.rate,dry=new Float32Array(Math.round(rate*7.6)),wave=new Float32Array(2048);
    for(const bell of this.facts.chord){
      const hertz=bell*(1+between(random,-.003,.003)),late=between(random,0,.06),step=hertz/rate*wave.length;
      // A horn bell holds one note, so one turn of its wave is drawn and then read round and round.
      wave.fill(0);
      for(let h=1;h<=7&&hertz*h<rate*.45;h++)for(let i=0;i<wave.length;i++)wave[i]+=Math.sin(TAU*h*i/wave.length+h*h*.7)/h**1.2;
      for(const [at,seconds] of [[.05,2.4],[3.15,3]]){
        const start=Math.round((at+late)*rate),count=Math.round((seconds-late)*rate);
        for(let i=0;i<count;i++){
          const place=i*step%wave.length,cell=place|0,next=(cell+1)%wave.length;
          dry[start+i]+=.2*(311/bell)**.3*swell(i/rate,seconds-late,.1,.35)*(wave[cell]+(wave[next]-wave[cell])*(place-cell));
        }
      }
    }
    filter(dry,rate,'low',1600);
    const out=dry.slice(),first=Math.round(.33*rate),second=Math.round(.81*rate);
    filter(dry,rate,'low',900);
    for(let i=first;i<out.length;i++)out[i]+=.32*dry[i-first]+(i>=second?.18*dry[i-second]:0);
    return one(out);
  }},
  'step-path':{rate:32000,facts:{seconds:[.03,.2],centre:[500,2600]},make(random){return footfall(this.rate,random,'path');}},
  'step-grass':{rate:32000,facts:{seconds:[.05,.25],centre:[200,1500]},make(random){return footfall(this.rate,random,'grass');}},
  'step-boards':{rate:32000,facts:{seconds:[.08,.35],hertz:[140,340]},make(random){return footfall(this.rate,random,'boards');}},
  'step-snow':{rate:32000,facts:{seconds:[.1,.3],centre:[1100,3500]},make(random){return footfall(this.rate,random,'snow');}},
  'step-indoors':{rate:32000,facts:{seconds:[.05,.45],centre:[400,4500]},make(random){return footfall(this.rate,random,'indoors');}}
};
export const voiceKinds=Object.keys(voices);
// The samples of one voice, as a list of channels.
export function renderVoice(kind,random=Math.random){
  const made=voices[kind].make(random);
  return Array.isArray(made)?made:[made];
}
