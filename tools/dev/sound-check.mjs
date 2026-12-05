// Renders the campus sounds in headless Chromium and measures them, because a script cannot listen.
//
//   PLAYWRIGHT_MODULE=/path/to/playwright/index.js node tools/dev/sound-check.mjs <folder outside the repository>
//
// Every voice is played through the real sound engine into an OfflineAudioContext and judged
// against the facts beside it in dist/sound-voices.js: pitch, length, rhythm, no clipping. Then
// twenty seconds of each rain in tools/sound-analysis.mjs is rendered and held to the limits
// there, which tell rain from a hiss. Then five half-minute scenes (three in the
// open, one indoors, one under the lake) are rendered with the real soundscape choosing what
// plays. Each render is saved as a WAV file in the folder, for a person to listen to:
// voice-<name>.wav, weather-<name>.wav and scene-<name>.wav at the level the site plays them
// with the volume slider at its middle, where it starts, and scene-<name>-loud.wav raised to
// full scale. The source modules are served straight from dist/, so no server needs to run.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,extname,resolve,sep} from 'node:path';
import {judge,peak,rms,centre,wav,weatherMeasures,weatherSamples,weatherLimits,outside} from '../sound-analysis.mjs';
import {voices,voiceKinds} from '../../dist/sound-voices.js';
import {maxDrops} from '../../dist/sound-weather.js';

const out=process.argv[2];
if(!out)throw new Error('Name a folder outside the repository for the WAV files');
const root=resolve(import.meta.dirname,'../../dist');
if(resolve(out).startsWith(resolve(root,'..')+sep))throw new Error('The WAV files must not be written inside the repository');
await mkdir(out,{recursive:true});
const playwright=await import(process.env.PLAYWRIGHT_MODULE||'playwright'),chromium=playwright.chromium??playwright.default.chromium;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const page=await browser.newPage();
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Sound check</title>'});
  const file=resolve(join(root,url.pathname));
  if(!file.startsWith(root+sep)||extname(file)!=='.js')return route.abort();
  try{return route.fulfill({contentType:'application/javascript',body:await readFile(file)});}catch{return route.abort();}
});
await page.goto('https://campus.test/');

// In the page: helpers that render and hand back the samples as text.
await page.evaluate(async()=>{
  const [{createSoundEngine},{createSoundscape,bedLevel,variants},{buildSoundPlaces},{buildWaterQuery},{geo},{voices,renderVoice,seeded},{createRain},{soundPlan,rainStrength}]=await Promise.all(
    ['sound-engine','soundscape','sound-places','swimming','map-data','sound-voices','sound-weather','sound-plan'].map(name=>import('/'+name+'.js')));
  const rate=48000;
  const packed=buffer=>Array.from({length:buffer.numberOfChannels},(_,c)=>{
    const bytes=new Uint8Array(buffer.getChannelData(c).buffer);
    let text='';
    for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode.apply(null,bytes.subarray(i,i+32768));
    return btoa(text);
  });
  const water=buildWaterQuery(geo),places=buildSoundPlaces(geo,{shoreAt:water.shoreAt,deckAt:water.deckAt});
  // One voice through the engine's master gain. A bed is played twice round, to show the join.
  // `through` is 'input' for the master gain or 'outdoors' for the open-air path; shelter is null, 'indoors' or 'underwater'.
  window.renderOne=async(kind,seed,through='input',shelter=null)=>{
    const channels=renderVoice(kind,seeded(seed)),voice=voices[kind],seconds=channels[0].length/voice.rate*(voice.loop?2:1);
    const context=new OfflineAudioContext(2,Math.ceil(seconds*rate),rate),engine=createSoundEngine({makeContext:()=>context,store:null,page:null});
    engine.setShelter(shelter);
    engine.unlock();
    const buffer=context.createBuffer(channels.length,channels[0].length,voice.rate),source=context.createBufferSource();
    channels.forEach((samples,c)=>buffer.getChannelData(c).set(samples));
    source.buffer=buffer;source.loop=Boolean(voice.loop);source.connect(engine[through]);source.start();
    return packed(await context.startRendering());
  };
  // An offline context cannot be resumed before it starts, so the engine's own resume is stood in for
  // while the engine is woken, as the click that enters the campus wakes it.
  const woken=async context=>{
    const engine=createSoundEngine({makeContext:()=>context,store:null,page:null});
    context.resume=()=>Promise.resolve();
    await engine.wake();
    delete context.resume;
    return engine;
  };
  // The rain alone: the browser's own rendering of what tools/weather-render.mjs renders for the tests.
  window.renderWeather=async(sample,seconds,seed)=>{
    const context=new OfflineAudioContext(2,seconds*rate,rate),engine=await woken(context);
    const open={shore:400,water:400,lake:400,road:6000,woods:0,loud:null},weather=sample.weather??null;
    const plan=soundPlan({place:{...open,...sample.place},weather:weather?.kind??null,rainfall:rainStrength(weather),season:sample.season??'summer'});
    const random=seeded(seed),voice=seeded(seed+1),made=new Map();
    const buffer=kind=>{
      if(!made.has(kind))made.set(kind,Array.from({length:variants(kind)},()=>{
        const samples=renderVoice(kind,voice),held=context.createBuffer(samples.length,samples[0].length,voices[kind].rate);
        samples.forEach((channel,c)=>held.getChannelData(c).set(channel));
        return held;
      }));
      const list=made.get(kind);
      return list[Math.floor(voice()*list.length)];
    };
    let drops=0,most=0;
    const rain=plan.rain>0?createRain({context,out:engine.outdoors,buffer,random,onDrop:()=>drops++}):null;
    if(plan.beds.rain>0){
      const wash=context.createBufferSource(),level=context.createGain();
      wash.buffer=buffer('rain');wash.loop=true;level.gain.value=plan.beds.rain*bedLevel.rain;
      wash.connect(level).connect(engine.outdoors);wash.start();
    }
    const frame=()=>{
      const now=context.currentTime;
      rain?.steer(now,plan.rainfall,plan.rain,plan.drops);
      if(rain)most=Math.max(most,rain.live(now));
    };
    for(let k=1;k<seconds*30;k++)context.suspend(k/30).then(()=>{frame();context.resume();});
    frame();
    return {channels:packed(await context.startRendering()),drops,most};
  };
  // A scene: the real soundscape, stepped thirty times a second while the context renders.
  // indoors puts the walker inside a building for the whole scene; under is [from, to], the seconds spent beneath the lake.
  window.renderScene=async({seconds,seed,start,phase,hour,weather,season,early,from,to,speed,pause,indoors=false,under=null})=>{
    const context=new OfflineAudioContext(2,seconds*rate,rate),engine=await woken(context);
    const sounds=[];
    const scape=createSoundscape({engine,places,random:seeded(seed),clock:()=>start+context.currentTime*1000,season:{name:season,early},
      onSound:(kind,when)=>sounds.push([kind,Math.round(when*10)/10])});
    scape.setTime(phase,{hour,weather:weather?{kind:weather}:null});
    const length=Math.hypot(to[0]-from[0],to[1]-from[1]),yaw=Math.atan2(to[0]-from[0],to[1]-from[1]),step=1/30,surfaces={};
    let walked=0,most=0,mostDrops=0;
    const frame=t=>{
      const moving=t>=pause&&walked<length;
      if(moving)walked=Math.min(length,walked+speed*step);
      const x=from[0]+(to[0]-from[0])*walked/(length||1),z=from[1]+(to[1]-from[1])*walked/(length||1);
      if(indoors&&t>0){if(moving)scape.walkIndoors(speed);}
      else scape.hear({x,z,yaw,speed:moving?speed:0,move:under?'swim':'ground',underwater:Boolean(under&&t>=under[0]&&t<under[1]),active:true});
      if(indoors&&t===0)scape.setIndoors(true);
      scape.update(step);
      most=Math.max(most,scape.sounding);mostDrops=Math.max(mostDrops,scape.drops);
      if(moving){const s=places.surface(x,z);surfaces[s]=(surfaces[s]||0)+1;}
    };
    for(let k=1;k<seconds*30;k++)context.suspend(k*step).then(()=>{frame(k*step);context.resume();});
    frame(0);
    const rendered=await context.startRendering(),plan=JSON.parse(JSON.stringify(scape.plan)),place=places.at(to[0],to[1]);
    scape.dispose();
    return {channels:packed(rendered),plan,place,most,mostDrops,surfaces,sounds};
  };
  // A point on dry land within `metres` of the shore, searching outward from a start.
  window.shorePoint=(x,z,metres)=>{
    for(let r=0;r<120;r+=1)for(let a=0;a<Math.PI*2;a+=.2){
      const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
      if(!water(px,pz)&&water.shoreAt(px,pz).distance<metres)return [Math.round(px*10)/10,Math.round(pz*10)/10];
    }
    return null;
  };
});
const unpack=text=>{const bytes=Buffer.from(text,'base64');return new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4).slice();};

let failed=0;
const report=[];
for(const kind of voiceKinds){
  const voice=voices[kind],channels=(await page.evaluate(([k,seed])=>window.renderOne(k,seed),[kind,2026])).map(unpack);
  // A bed was played twice, so it lasts twice as long as its facts say.
  const facts=voice.loop?{...voice.facts,seconds:voice.facts.seconds.map(s=>s*2)}:voice.facts;
  const {measured,wrong}=judge(kind,channels,48000,facts,voice.loop);
  await writeFile(join(out,`voice-${kind}.wav`),wav(channels,48000));
  failed+=wrong.length;
  report.push({kind,ok:!wrong.length,...measured,...(wrong.length?{wrong}:{})});
  console.log(JSON.stringify(report.at(-1)));
}

// The open-air path must change nothing in the open, and must dull the sound for someone sheltered.
// The lapping water is a bed with much of its power high enough to show the dulling, and the
// crickets, the brightest bed, show the loss of loudness.
{
  const shelters=[['input',null],['outdoors',null],['outdoors','indoors'],['outdoors','underwater']];
  const heard=kind=>Promise.all(shelters.map(([through,shelter])=>page.evaluate(([k,t,s])=>window.renderOne(k,2026,t,s),[kind,through,shelter]).then(c=>unpack(c[0]))));
  const [[direct,open,inside,below],[chirps,,chirpsInside,chirpsBelow]]=await Promise.all([heard('water'),heard('crickets')]);
  let apart=0;
  for(let i=0;i<direct.length;i++)apart=Math.max(apart,Math.abs(direct[i]-open[i]));
  const middle=[direct,inside,below].map(c=>Math.round(centre(c,48000))),loud=[chirps,chirpsInside,chirpsBelow].map(c=>Math.round(rms(c)*1000)/1000),wrong=[];
  if(apart>1e-6)wrong.push('the open filter changes the sound by '+apart);
  if(!(middle[1]<middle[0]*.6&&middle[2]<middle[1]))wrong.push('a shelter does not dull the water');
  if(!(loud[1]<loud[0]/3&&loud[2]<loud[1]))wrong.push('a shelter does not quieten the crickets');
  failed+=wrong.length;
  console.log(JSON.stringify({check:'shelter',ok:!wrong.length,openDiffersBy:apart,waterCentreHz:{open:middle[0],indoors:middle[1],underwater:middle[2]},cricketsRms:{open:loud[0],indoors:loud[1],underwater:loud[2]},...(wrong.length?{wrong}:{})}));
}

// The rain alone, in drops, held to the limits that a hiss fails.
for(const sample of weatherSamples){
  const result=await page.evaluate(([s,seconds,seed])=>window.renderWeather(s,seconds,seed),[sample,20,2026]),channels=result.channels.map(unpack);
  const measures=weatherMeasures(channels[0],48000),wrong=sample.limits.flatMap(name=>outside(measures,weatherLimits[name]));
  if(result.most>maxDrops)wrong.push(`more than ${maxDrops} drops waited or sounded at once`);
  await writeFile(join(out,`weather-${sample.name}.wav`),wav(channels,48000));
  failed+=wrong.length;
  const round=object=>Object.fromEntries(Object.entries(object).map(([k,v])=>[k,typeof v==='number'?Math.round(v*1000)/1000:round(v)]));
  console.log(JSON.stringify({weather:sample.name,ok:!wrong.length,...round(measures),drops:result.drops,mostDrops:result.most,...(wrong.length?{wrong}:{})}));
}

// Eastern Standard Time is five hours behind Greenwich and Eastern Daylight Time four.
const shore=await page.evaluate(()=>window.shorePoint(-209,180,3));
if(!shore)throw new Error('No dry point within 3 m of the Lake Waban shore was found');
const scenes=[
  // A Wednesday in May, starting fifteen seconds before the 12:57 inbound train calls at Wellesley Square.
  {name:'noon-quad-may',seed:5,start:Date.UTC(2027,4,12,16,56,45),phase:'day',hour:12.95,weather:null,season:'spring',early:false,from:[-200,-287],to:[-165,-280],speed:1.9,pause:10,expect:['horn','step-path']},
  {name:'dusk-lake-april',seed:8,start:Date.UTC(2027,3,14,23,25),phase:'dusk',hour:19.4,weather:null,season:'spring',early:false,from:shore,to:[shore[0]+3,shore[1]],speed:1.2,pause:26,expect:['step-grass']},
  {name:'rainy-night-july',seed:13,start:Date.UTC(2027,6,15,2,5),phase:'night',hour:22.1,weather:'rain',season:'summer',early:false,from:[-37.75,32.74],to:[-20,60],speed:1.9,pause:8,expect:['step-path','drop']},
  // The same rainy night from inside a building near the tower, standing and then walking the floor.
  {name:'indoors-rainy-night',seed:21,start:Date.UTC(2027,6,15,2,5),phase:'night',hour:22.1,weather:'rain',season:'summer',early:false,from:[-37.75,32.74],to:[-20,60],speed:2.1,pause:8,indoors:true,expect:['step-indoors'],never:['step-path','step-grass','owl','bullfrog']},
  // Swimming off the shore at dusk in April: under the surface from the eighth second to the twenty-second.
  {name:'underwater-dusk-april',seed:8,start:Date.UTC(2027,3,14,23,25),phase:'dusk',hour:19.4,weather:null,season:'spring',early:false,from:shore,to:shore,speed:0,pause:0,under:[8,22],expect:[]}
];
for(const scene of scenes){
  const result=await page.evaluate(s=>window.renderScene({seconds:30,...s}),scene),channels=result.channels.map(unpack),drops={drop:0,drip:0,plink:0};
  const top=Math.max(...channels.map(peak)),level=rms(channels[0]),wrong=[];
  if(top>=.98)wrong.push('clips');
  // Indoors on a wet night is the quietest of the scenes: rain on the roof and the visitor's own steps.
  if(!(level>.0015))wrong.push('is all but silent');
  if(result.most>12)wrong.push('more than twelve voices sounded at once');
  if(result.mostDrops>maxDrops)wrong.push(`more than ${maxDrops} drops waited or sounded at once`);
  // Raindrops are counted apart from the calls and the footsteps.
  const fallen=result.sounds.filter(([kind])=>kind in drops).length;
  result.sounds=result.sounds.filter(([kind])=>!(kind in drops)||(drops[kind]++,false));
  const calls=result.sounds.filter(([kind])=>!kind.startsWith('step-')),steps=result.sounds.length-calls.length;
  for(const kind of scene.expect)if(!(kind in drops?drops[kind]:result.sounds.some(([k])=>k===kind)))wrong.push('no '+kind+' was heard');
  for(const kind of scene.never??[])if(result.sounds.some(([k])=>k===kind))wrong.push('a '+kind+' was heard');
  // Under water nothing new calls, and the sound is duller than at the surface.
  if(scene.under){
    const [down,up]=scene.under,piece=(a,b)=>channels[0].subarray(a*48000,b*48000),above=centre(piece(2,down),48000),below=centre(piece(down+3,up),48000);
    if(result.sounds.some(([,when])=>when>down+.5&&when<up))wrong.push('something called while under water');
    if(!(below<above/3))wrong.push(`under water is not duller: centre ${Math.round(below)} Hz against ${Math.round(above)} Hz above`);
    result.place.centreAboveHz=above;result.place.centreBelowHz=below;
  }
  await writeFile(join(out,`scene-${scene.name}.wav`),wav(channels,48000));
  await writeFile(join(out,`scene-${scene.name}-loud.wav`),wav(channels.map(c=>c.map(v=>v*.9/top)),48000));
  failed+=wrong.length;
  const round=object=>Object.fromEntries(Object.entries(object).map(([k,v])=>[k,typeof v==='number'?Math.round(v*100)/100:v]));
  console.log(JSON.stringify({scene:scene.name,ok:!wrong.length,peak:Math.round(top*1000)/1000,rms:Math.round(level*10000)/10000,mostVoices:result.most,footsteps:steps,drops:fallen,mostDrops:result.mostDrops,calls:calls.map(([kind,when])=>kind+'@'+when).join(' '),
    beds:round(result.plan.beds),callsPerMinute:round(result.plan.calls),place:round(result.place),walkedOn:result.surfaces,...(wrong.length?{wrong}:{})}));
}
await browser.close();
if(errors.length){console.log('Page errors: '+errors.join(' | '));failed++;}
console.log(failed?`FAILED: ${failed} problem(s).`:`All ${voiceKinds.length} voices, ${weatherSamples.length} rains and ${scenes.length} scenes measured as described. WAV files are in ${resolve(out)}`);
process.exit(failed?1:0);
