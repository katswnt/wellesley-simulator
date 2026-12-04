// Measurements of a rendered sound, for the tests and for tools/dev/sound-check.mjs. Nobody
// who works on this by script can listen, so a voice is judged by what can be counted: how
// high it is, how long, how many notes, how far apart, and whether it ever clips.

export const peak=samples=>{let top=0;for(let i=0;i<samples.length;i++)top=Math.max(top,Math.abs(samples[i]));return top;};
export const rms=samples=>{let sum=0;for(let i=0;i<samples.length;i++)sum+=samples[i]*samples[i];return Math.sqrt(sum/(samples.length||1));};

// Loudness in windows of `hop` seconds.
export function envelope(samples,rate,hop=.005){
  const size=Math.round(rate*hop),out=new Float32Array(Math.floor(samples.length/size));
  for(let w=0;w<out.length;w++){
    let sum=0;
    for(let i=w*size;i<(w+1)*size;i++)sum+=samples[i]*samples[i];
    out[w]=Math.sqrt(sum/size);
  }
  return out;
}
// The stretches that sound, as {start,end} in seconds: louder than `floor` of the loudest
// window, with silences shorter than `gap` bridged and blips shorter than `least` dropped.
export function notes(samples,rate,{floor=.1,gap=.04,least=.02,hop=.005}={}){
  const loud=envelope(samples,rate,hop),top=Math.max(...loud),found=[];
  let start=-1,quiet=0;
  for(let w=0;w<=loud.length;w++){
    const on=w<loud.length&&loud[w]>top*floor;
    if(on){if(start<0)start=w;quiet=0;}
    else if(start>=0&&(++quiet*hop>=gap||w===loud.length)){
      const end=w-quiet+1;
      if((end-start)*hop>=least)found.push({start:start*hop,end:end*hop});
      start=-1;quiet=0;
    }
  }
  return found;
}
// Seconds from the first sounding moment to the last.
export function sounding(samples,rate,floor=.02){
  const loud=envelope(samples,rate),top=Math.max(...loud);
  let first=0,last=loud.length-1;
  while(first<last&&loud[first]<=top*floor)first++;
  while(last>first&&loud[last]<=top*floor)last--;
  return (last-first+1)*.005;
}

function transform(re,im){
  const n=re.length;
  for(let i=1,j=0;i<n;i++){
    let bit=n>>1;
    for(;j&bit;bit>>=1)j^=bit;
    j^=bit;
    if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}
  }
  for(let size=2;size<=n;size<<=1){
    const step=-2*Math.PI/size;
    for(let i=0;i<n;i+=size)for(let k=0;k<size/2;k++){
      const c=Math.cos(step*k),s=Math.sin(step*k),a=i+k,b=a+size/2;
      const x=re[b]*c-im[b]*s,y=re[b]*s+im[b]*c;
      re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y;
    }
  }
}
// Strength at each frequency over a stretch of the sound: {strength, hertzPerBin}.
export function spectrum(samples,rate,from=0,to=samples.length/rate){
  const a=Math.max(0,Math.round(from*rate)),b=Math.min(samples.length,Math.round(to*rate)),count=Math.max(2,b-a);
  let n=1024;while(n<count&&n<1<<17)n<<=1;
  const re=new Float64Array(n),im=new Float64Array(n),used=Math.min(count,n);
  for(let i=0;i<used;i++)re[i]=samples[a+i]*(.5-.5*Math.cos(2*Math.PI*i/(used-1)));
  transform(re,im);
  const strength=new Float64Array(n/2);
  for(let i=0;i<n/2;i++)strength[i]=Math.hypot(re[i],im[i]);
  return {strength,hertzPerBin:rate/n};
}
// The strongest frequency in a stretch, optionally only between two frequencies.
export function strongest(samples,rate,from,to,low=20,high=rate/2){
  const {strength,hertzPerBin}=spectrum(samples,rate,from,to);
  let best=1;
  for(let i=Math.max(1,Math.ceil(low/hertzPerBin));i<strength.length-1&&i*hertzPerBin<=high;i++)if(strength[i]>strength[best])best=i;
  const l=strength[best-1],m=strength[best],r=strength[best+1]??0,bend=l-2*m+r;
  return (best+(bend?(l-r)/(2*bend):0))*hertzPerBin;
}
// The frequency that halves the sound's power either side: its centre of weight.
export function centre(samples,rate,from,to){
  const {strength,hertzPerBin}=spectrum(samples,rate,from,to);
  let weight=0,total=0;
  for(let i=1;i<strength.length;i++){const p=strength[i]*strength[i];weight+=p*i*hertzPerBin;total+=p;}
  return total?weight/total:0;
}
// The part of the sound's power that lies between two frequencies, 0 to 1.
export function share(samples,rate,low,high){
  const {strength,hertzPerBin}=spectrum(samples,rate);
  let inside=0,total=0;
  for(let i=1;i<strength.length;i++){const p=strength[i]*strength[i],f=i*hertzPerBin;total+=p;if(f>=low&&f<=high)inside+=p;}
  return total?inside/total:0;
}
// The rate at which a buzzing or honking voice repeats, found by sliding it against itself.
export function repeats(samples,rate,from,to,low,high){
  const a=Math.round(from*rate),b=Math.min(samples.length,Math.round(to*rate));
  let best=0,bestLag=0;
  for(let lag=Math.floor(rate/high);lag<=Math.ceil(rate/low);lag++){
    let sum=0,own=0,other=0;
    for(let i=a;i+lag<b;i++){sum+=samples[i]*samples[i+lag];own+=samples[i]*samples[i];other+=samples[i+lag]*samples[i+lag];}
    const match=sum/Math.sqrt(own*other||1);
    if(match>best){best=match;bestLag=lag;}
  }
  return bestLag?rate/bestLag:0;
}
// How uneven the loudness is over time: the spread of the envelope over its mean.
export function unevenness(samples,rate){
  const loud=envelope(samples,rate,.05);
  let mean=0;for(const v of loud)mean+=v;mean/=loud.length;
  let spread=0;for(const v of loud)spread+=(v-mean)**2;
  return Math.sqrt(spread/loud.length)/(mean||1);
}

// The measures below are for weather. Wind and rain are noise, so pitch and rhythm say nothing
// about them; what tells a gust from a hiss is how the power is spread over frequency and how
// the loudness moves in time.

// The power at each frequency, averaged over the whole sound in overlapping pieces, so that one
// piece's chance ups and downs do not pass for the shape of the sound: {power, hertzPerBin}.
export function averagePower(samples,rate,size=4096){
  const power=new Float64Array(size/2),re=new Float64Array(size),im=new Float64Array(size);
  let pieces=0;
  for(let at=0;at+size<=samples.length;at+=size/2,pieces++){
    for(let i=0;i<size;i++){re[i]=samples[at+i]*(.5-.5*Math.cos(2*Math.PI*i/(size-1)));im[i]=0;}
    transform(re,im);
    for(let i=0;i<size/2;i++)power[i]+=re[i]*re[i]+im[i]*im[i];
  }
  if(pieces)for(let i=0;i<power.length;i++)power[i]/=pieces;
  return {power,hertzPerBin:rate/size};
}
// How much the ear makes of each frequency at a moderate level (the A curve), as a weight on power.
export function earWeight(hertz){
  const f=hertz*hertz,r=12194**2*f*f/((f+20.6**2)*Math.sqrt((f+107.7**2)*(f+737.9**2))*(f+12194**2));
  return r*r*1.585;
}
// How even the power is from 20 Hz to 20 kHz: 1 for a pure hiss, near 0 for a sound that keeps to
// one part of the range. It is the geometric mean of the power over its ordinary mean.
function evenness(power,hertzPerBin,weight){
  let logs=0,sum=0,count=0;
  for(let i=Math.ceil(20/hertzPerBin);i<power.length&&i*hertzPerBin<=20000;i++){
    const p=power[i]*(weight?earWeight(i*hertzPerBin):1)+1e-30;
    logs+=Math.log(p);sum+=p;count++;
  }
  return count&&sum?Math.exp(logs/count)/(sum/count):0;
}
// The loudness in quarter-second steps, in decibels, and how it moves: `depth` is the gap between
// the loud moments and the quiet ones (the 95th and 5th hundredths), and `rate` is how many times
// a second it swells by 3 dB or more and falls back.
export function swell(samples,rate,{window=.25,swing=3}={}){
  const loud=Array.from(envelope(samples,rate,window),v=>20*Math.log10(Math.max(v,1e-6))),sorted=[...loud].sort((p,q)=>p-q);
  const at=share=>sorted[Math.min(sorted.length-1,Math.floor(share*sorted.length))]??0;
  let swells=0,low=loud[0],high=loud[0],rising=false;
  for(const v of loud){
    if(rising){if(v>high)high=v;else if(v<high-swing){rising=false;low=v;swells++;}}
    else if(v<low)low=v;else if(v>low+swing){rising=true;high=v;}
  }
  return {depth:at(.95)-at(.05),rate:swells/(loud.length*window||1)};
}
// Peak over average, in decibels: about 5 for an even hiss, far more for separate drops.
export const crest=samples=>20*Math.log10(peak(samples)/(rms(samples)||1e-12)||1e-12);
// The part of the time that is all but silent: hundredths of a second some 30 dB below the
// loudest ones. Between separate drops there are gaps; in a hiss there are none.
export function gaps(samples,rate){
  const loud=envelope(samples,rate,.01),sorted=[...loud].sort((p,q)=>p-q),top=sorted[Math.floor(.99*sorted.length)]??0;
  let quiet=0;
  for(const v of loud)if(v<top/30)quiet++;
  return loud.length?quiet/loud.length:0;
}
// Everything that tells weather from white noise, for one channel of a rendered sound.
// `heard` repeats two of the measures with each frequency weighed as the ear weighs it, because
// a rumble too low to hear, or for a laptop to play, hides how hissy the rest is.
export function weatherMeasures(samples,rate){
  const {power,hertzPerBin}=averagePower(samples,rate),moves=swell(samples,rate);
  const sums=weight=>{
    let total=0,weighed=0,over2=0,over6=0;
    for(let i=1;i<power.length;i++){
      const f=i*hertzPerBin,p=power[i]*(weight?earWeight(f):1);
      total+=p;weighed+=p*f;if(f>2000)over2+=p;if(f>6000)over6+=p;
    }
    return {centre:total?weighed/total:0,above2k:total?over2/total:0,above6k:total?over6/total:0};
  };
  const level=rms(samples),plain=sums(false),ear=sums(true);
  return {rmsDb:20*Math.log10(level||1e-12),peakDb:20*Math.log10(peak(samples)||1e-12),flatness:evenness(power,hertzPerBin,false),...plain,
    depthDb:moves.depth,swellsPerSecond:moves.rate,crestDb:crest(samples),gaps:gaps(samples,rate),
    heard:{flatness:evenness(power,hertzPerBin,true),centre:ear.centre,above2k:ear.above2k}};
}
// What the tests and tools/dev/sound-check.mjs hold twenty seconds of wind or rain to, so that
// neither can go back to being a hiss. Each entry is [least, most] for a measure above.
export const weatherLimits={
  // Open ground: low, with next to nothing above 2 kHz even as the ear weighs it, and moving
  // by 8 dB or more between lull and gust, a gust every few seconds.
  wind:{flatness:[0,.02],centre:[80,700],above2k:[0,.02],above6k:[0,.002],depthDb:[8,60],swellsPerSecond:[.08,.6],'heard.above2k':[0,.12]},
  // Near trees in leaf the rustle adds a quieter, higher layer, and it gusts with the rest.
  windInLeaf:{flatness:[0,.02],centre:[80,1200],above2k:[.005,.2],above6k:[0,.01],depthDb:[8,60],swellsPerSecond:[.08,.6],'heard.above2k':[.03,.5]},
  // Drops: far peakier than a hiss (whose crest is about 13 dB), and not bright.
  rain:{flatness:[0,.2],centre:[500,3200],above6k:[0,.06],crestDb:[17,60]},
  // In a light rain most of the time is the silence between single drops; in a heavy one they run together.
  lightRain:{gaps:[.5,1],crestDb:[24,60]},
  heavyRain:{gaps:[0,.2]}
};
// Twenty seconds of each of these is rendered and held to the limits named. weather is what
// the campus clock would report (a wind in km/h, a kind, the words of the report), place is
// what differs from an open lawn, and season decides whether the trees are in leaf.
export const weatherSamples=[
  // A clear day from the Menu: no wind is reported, so the breeze is a light one.
  {name:'wind-light',weather:null,limits:['wind']},
  {name:'wind-breezy',weather:{wind:20},limits:['wind']},
  {name:'wind-gusty',weather:{wind:38},limits:['wind']},
  {name:'wind-gusty-under-trees',weather:{wind:38},place:{woods:1},limits:['windInLeaf']},
  {name:'rain-light',weather:{kind:'rain',label:'Light Rain',wind:0},limits:['rain','lightRain']},
  // The Menu's rain.
  {name:'rain-steady',weather:{kind:'rain',label:'Rain',wind:0},limits:['rain']},
  {name:'rain-heavy',weather:{kind:'rain',label:'Heavy Rain',wind:0},limits:['rain','heavyRain']},
  {name:'rain-on-the-lake',weather:{kind:'rain',label:'Rain',wind:0},place:{shore:2,water:2,lake:2},limits:['rain']},
  {name:'rain-under-trees',weather:{kind:'rain',label:'Rain',wind:0},place:{woods:1},limits:['rain']}
];
// Holds measures to limits. Returns what is wrong, empty when everything is inside.
export function outside(measures,limits){
  const wrong=[];
  for(const [name,[least,most]] of Object.entries(limits)){
    const value=name.split('.').reduce((from,key)=>from?.[key],measures);
    if(!(value>=least&&value<=most))wrong.push(`${name} ${Math.round(value*10000)/10000} is outside ${least} to ${most}`);
  }
  return wrong;
}

// A 16-bit WAV file of the channels, as bytes.
export function wav(channels,rate){
  const frames=channels[0].length,count=channels.length,bytes=Buffer.alloc(44+frames*count*2);
  bytes.write('RIFF',0);bytes.writeUInt32LE(36+frames*count*2,4);bytes.write('WAVEfmt ',8);
  bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(count,22);bytes.writeUInt32LE(rate,24);
  bytes.writeUInt32LE(rate*count*2,28);bytes.writeUInt16LE(count*2,32);bytes.writeUInt16LE(16,34);
  bytes.write('data',36);bytes.writeUInt32LE(frames*count*2,40);
  for(let i=0;i<frames;i++)for(let c=0;c<count;c++)
    bytes.writeInt16LE(Math.round(Math.max(-1,Math.min(1,channels[c][i]))*32767),44+(i*count+c)*2);
  return bytes;
}

// Checks one rendered voice against the facts written beside it in dist/sound-voices.js.
// Returns what was measured and a list of what is wrong, empty when the voice is as described.
export function judge(kind,channels,rate,facts,loop=false){
  const mono=channels[0],wrong=[],measured={};
  const within=(name,value,[low,high])=>{measured[name]=Math.round(value*1000)/1000;if(!(value>=low&&value<=high))wrong.push(`${name} ${measured[name]} is outside ${low} to ${high}`);};
  measured.peak=Math.round(Math.max(...channels.map(peak))*1000)/1000;
  if(measured.peak>=1)wrong.push('clips');
  if(measured.peak<.5)wrong.push('is too faint to judge: peak '+measured.peak);
  if(channels.some(c=>c.some(v=>!Number.isFinite(v))))wrong.push('has samples that are not numbers');
  const found=notes(mono,rate,kind==='robin'?{gap:.15}:kind==='horn'?{gap:.25,floor:.25}:{});
  if(facts.seconds)within('seconds',loop?mono.length/rate:sounding(mono,rate),facts.seconds);
  if(facts.notes)within('notes',found.length,facts.notes);
  if(facts.hertz){
    // Each note's strongest frequency must lie in the voice's range.
    const pitches=(loop?[{start:0,end:mono.length/rate}]:found).map(n=>strongest(mono,rate,n.start,n.end));
    measured.lowest=Math.round(Math.min(...pitches));measured.highest=Math.round(Math.max(...pitches));
    if(!pitches.length||measured.lowest<facts.hertz[0]||measured.highest>facts.hertz[1])wrong.push(`pitch ${measured.lowest} to ${measured.highest} Hz leaves ${facts.hertz[0]} to ${facts.hertz[1]}`);
  }
  if(facts.pitch)for(const [i,n] of found.entries())within('repeats'+i,repeats(mono,rate,n.start+(n.end-n.start)*.5,n.end-(n.end-n.start)*.1,facts.pitch[0]*.8,facts.pitch[1]*1.25),facts.pitch);
  if(facts.breaks)for(const [i,n] of found.entries()){
    // A honk starts low and breaks upward: compare its opening with its close.
    const length=n.end-n.start,span=[facts.pitch[0]*.8,facts.pitch[1]*1.25];
    within('breaks'+i,repeats(mono,rate,n.start+length*.6,n.end-length*.1,...span)/repeats(mono,rate,n.start+length*.03,n.start+length*.24,...span),facts.breaks);
  }
  if(facts.sweep){
    // A slurred whistle is judged by where it starts and where it ends.
    let falling=0,rising=0;
    const ends=[];
    for(const n of found){
      const piece=Math.min(.03,(n.end-n.start)/4),from=strongest(mono,rate,n.start+.01,n.start+.01+piece),to=strongest(mono,rate,n.end-.015-piece,n.end-.015);
      ends.push(from,to);
      if(from>to*1.12)falling++;else if(to>from*1.12)rising++;
    }
    measured.lowest=Math.round(Math.min(...ends));measured.highest=Math.round(Math.max(...ends));
    if(measured.lowest<facts.sweep[0]||measured.highest>facts.sweep[1])wrong.push(`slurs run ${measured.lowest} to ${measured.highest} Hz, outside ${facts.sweep[0]} to ${facts.sweep[1]}`);
    within('falling',falling,facts.falling);within('rising',rising,facts.rising);
  }
  if(facts.centre)within('centre',centre(mono,rate),facts.centre);
  if(facts.share)within('share',share(mono,rate,facts.share[0],facts.share[1]),[facts.share[2],1]);
  if(facts.steady)within('unevenness',unevenness(mono,rate),[0,facts.steady]);
  // No more than a set part of the power lies above a frequency: [hertz, most].
  if(facts.above)within('above',share(mono,rate,facts.above[0],rate/2),[0,facts.above[1]]);
  if(facts.between&&found.length>1)for(let i=1;i<found.length;i++)within('gap'+i,found[i].start-found[i-1].start,facts.between);
  if(facts.drop&&found.length===2){
    const first=found[0],second=found[1];
    within('drop',strongest(mono,rate,first.end-.12,first.end-.02)/strongest(mono,rate,second.start+.02,second.start+.12),facts.drop);
  }
  if(facts.falls&&found.length){
    const {start,end}=found[0],third=(end-start)/3;
    within('falls',strongest(mono,rate,start,start+third)/strongest(mono,rate,end-third,end),[facts.falls,4]);
  }
  if(facts.chord)for(const tone of facts.chord){
    const heard=strongest(mono,rate,.5,2.2,tone*.97,tone*1.03);
    measured['tone'+Math.round(tone)]=Math.round(heard*10)/10;
    if(Math.abs(heard/tone-1)>.012)wrong.push(`chord tone ${tone} Hz is heard at ${heard.toFixed(1)}`);
  }
  if(loop)for(const c of channels){
    // A bed joins up when the step from its last sample to its first is no bigger than its steps elsewhere.
    let most=0;for(let i=1;i<c.length;i++)most=Math.max(most,Math.abs(c[i]-c[i-1]));
    if(Math.abs(c[0]-c[c.length-1])>most)wrong.push('does not join up where it repeats');
  }
  return {measured,wrong};
}
