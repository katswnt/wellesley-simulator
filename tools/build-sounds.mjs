// Builds the recorded sounds the soundscape plays from the list in tools/sound-recordings.json.
//
//   node tools/build-sounds.mjs           cut, balance and encode from the downloaded originals
//   node tools/build-sounds.mjs --fetch   download any original not yet on this computer first
//
// Each entry names one source recording (its address, licence and credit) and the piece of it
// to use. A call is cut out with short fades. A loop is cut long and its last two seconds are
// laid over its first two, so it repeats without a seam. Every piece is set to the loudness of
// the synthesised voice it replaces (measured the same way, as EBU R 128 loudness), so the
// levels the soundscape was balanced at still hold. The originals stay outside the repository
// (`~/wellesley-simulator-work/sound-sources/`); only the cut pieces ship, in
// `dist/assets/sounds/`, with `dist/sound-recordings.js` listing them for the game.
import {readFile,writeFile,mkdir,rm,readdir,access} from 'node:fs/promises';
import {execFileSync,spawnSync} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {voices,renderVoice,seeded} from '../dist/sound-voices.js';

const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const list=JSON.parse(await readFile(path.join(root,'tools/sound-recordings.json'),'utf8'));
const originals=path.join(os.homedir(),'wellesley-simulator-work/sound-sources');
const out=path.join(root,'dist/assets/sounds'),work=path.join(os.tmpdir(),'wellesley-sounds');
const rate=44100,crossfade=2,edge=.03;
const fetchMissing=process.argv.includes('--fetch');
await mkdir(originals,{recursive:true});await mkdir(work,{recursive:true});

const run=(cmd,args,opts={})=>execFileSync(cmd,args,{maxBuffer:1<<30,...opts});
const exists=f=>access(f).then(()=>true,()=>false);
const originalFor=entry=>path.join(originals,entry.id+path.extname(new URL(entry.url).pathname).toLowerCase());

// Mono samples at `rate` from a file, `from` to `to` seconds.
function decode(file,from,to){
  const pcm=run('ffmpeg',['-v','error','-ss',String(from),'-to',String(to),'-i',file,'-ac','1','-ar',String(rate),'-f','f32le','-']);
  return new Float32Array(pcm.buffer,pcm.byteOffset,pcm.byteLength/4).slice();
}
function writeWav(file,samples){
  const data=Buffer.alloc(samples.length*2),head=Buffer.alloc(44);
  samples.forEach((v,i)=>data.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*32767),i*2));
  head.write('RIFF',0);head.writeUInt32LE(36+data.length,4);head.write('WAVEfmt ',8);head.writeUInt32LE(16,16);
  head.writeUInt16LE(1,20);head.writeUInt16LE(1,22);head.writeUInt32LE(rate,24);head.writeUInt32LE(rate*2,28);
  head.writeUInt16LE(2,32);head.writeUInt16LE(16,34);head.write('data',36);head.writeUInt32LE(data.length,40);
  return writeFile(file,Buffer.concat([head,data]));
}
// EBU R 128 integrated loudness in LUFS. Clips too short to gate are measured looped to a few seconds.
async function lufs(samples){
  let longer=samples;
  if(samples.length<rate*3){longer=new Float32Array(rate*3);for(let i=0;i<longer.length;i++)longer[i]=samples[i%samples.length];}
  const file=path.join(work,'measure.wav');await writeWav(file,longer);
  const r=spawnSync('ffmpeg',['-nostats','-hide_banner','-i',file,'-af','ebur128','-f','null','-'],{encoding:'utf8'});
  const m=[...r.stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1);
  if(!m)throw new Error('no loudness reading');
  return Number(m[1]);
}
// The loudness each synthesised voice plays at, from three renderings, resampled to `rate`.
const target={};
async function targetFor(kind){
  if(kind in target)return target[kind];
  const readings=[];
  for(let k=0;k<3;k++){
    const [channel]=renderVoice(kind,seeded(11+k)),from=voices[kind].rate,length=Math.round(channel.length*rate/from),up=new Float32Array(length);
    for(let i=0;i<length;i++){const t=i*from/rate,j=Math.floor(t),u=t-j;up[i]=(channel[j]??0)*(1-u)+(channel[j+1]??0)*u;}
    readings.push(await lufs(up));
  }
  return target[kind]=readings.reduce((a,b)=>a+b)/readings.length;
}
// Cuts the loop's last `crossfade` seconds over its first, at equal power, so it repeats without a seam.
function seamless(samples){
  const f=Math.round(crossfade*rate),n=samples.length-f,out=samples.slice(0,n);
  for(let i=0;i<f;i++){const u=i/f;out[i]=samples[i]*Math.sqrt(u)+samples[n+i]*Math.sqrt(1-u);}
  return out;
}
function faded(samples){
  const f=Math.round(edge*rate),out=samples.slice();
  for(let i=0;i<f&&i<out.length;i++){const u=i/f;out[i]*=u;out[out.length-1-i]*=u;}
  return out;
}
// For a background: brings brief peaks (a big drop near the microphone, a passing truck) under
// the ceiling and leaves the rest alone, so the bed can reach its voice's loudness without
// clipping. The gain falls 5 ms ahead of a peak and recovers over about 80 ms.
function limited(samples,ceiling=.89){
  const look=Math.round(.005*rate),recover=1-Math.exp(-1/(.08*rate)),need=new Float32Array(samples.length);
  for(let i=0;i<samples.length;i++)need[i]=Math.min(1,ceiling/(Math.abs(samples[i])||1e-9));
  const out=new Float32Array(samples.length);let g=1;
  for(let i=0;i<samples.length;i++){
    let lowest=1;for(let k=Math.max(0,i-look);k<=Math.min(samples.length-1,i+look);k++)if(need[k]<lowest)lowest=need[k];
    g=Math.min(lowest,g+(1-g)*recover);out[i]=samples[i]*g;
  }
  return out;
}

const made={};
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
for(const entry of list){
  const original=originalFor(entry);
  if(!await exists(original)){
    if(!fetchMissing)throw new Error(`${entry.id}: original not downloaded; run with --fetch`);
    const response=await fetch(entry.url,{headers:{'user-agent':'campus-soundscape-builder/1.0'}});
    if(!response.ok)throw new Error(`${entry.id}: ${response.status} from ${entry.url}`);
    await writeFile(original,Buffer.from(await response.arrayBuffer()));
  }
  // A layered entry sums all its cuts into one piece: several passing cars heard together are
  // the steady hum of a road some way off.
  const groups=entry.layered?[entry.cuts]:entry.cuts.map(cut=>[cut]);
  for(const [n,group] of groups.entries()){
    const layers=[];
    for(const [from,to] of group){
      let samples=decode(original,from,to+(voices[entry.kind].loop?crossfade:0));
      // Take out what lies below (and above) the voice: wind, traffic, handling, other birds.
      const filters=[entry.highpass&&`highpass=f=${entry.highpass}`,entry.lowpass&&`lowpass=f=${entry.lowpass}`].filter(Boolean);
      if(filters.length){
        const file=path.join(work,'hp.wav');await writeWav(file,samples);
        const pcm=run('ffmpeg',['-v','error','-i',file,'-af',filters.join(','),'-f','f32le','-']);
        samples=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.byteLength/4).slice();
      }
      layers.push(voices[entry.kind].loop?seamless(samples):faded(samples));
    }
    let samples=new Float32Array(Math.min(...layers.map(l=>l.length)));
    for(const layer of layers)for(let i=0;i<samples.length;i++)samples[i]+=layer[i];
    const gain=10**((await targetFor(entry.kind)+(entry.trim??0)-await lufs(samples))/20);
    for(let i=0;i<samples.length;i++)samples[i]*=gain;
    if(voices[entry.kind].loop)samples=limited(samples);
    let peak=0;for(let i=0;i<samples.length;i++)peak=Math.max(peak,Math.abs(samples[i]));
    // Keep a little headroom: the soundscape mixes many voices into one master. A real call is
    // far peakier than a synthesised whistle of the same loudness, so a piece held under the
    // ceiling may fall short of its voice's loudness; the shortfall is listed with the piece and
    // made up as it plays, where the soundscape's voices are mixed far below full scale.
    if(peak>.89)for(let i=0;i<samples.length;i++)samples[i]*=.89/peak;
    const short=Math.min(12,Math.max(0,await targetFor(entry.kind)+(entry.trim??0)-await lufs(samples)));
    const name=`${entry.id}-${n+1}.mp3`,wav=path.join(work,'cut.wav');
    await writeWav(wav,samples);
    run('ffmpeg',['-v','error','-y','-i',wav,'-codec:a','libmp3lame','-q:a','5','-map_metadata','-1',path.join(out,name)]);
    (made[entry.kind]??=[]).push({file:'assets/sounds/'+name,seconds:+(samples.length/rate).toFixed(2),source:entry.id,
      ...(short>.5?{gain:+(10**(short/20)).toFixed(2)}:{})});
  }
}
const header=`// Generated by tools/build-sounds.mjs from tools/sound-recordings.json. Do not edit.
// The recorded pieces each voice plays, in place of the one worked out in sound-voices.js.
// Sources, licences and credits are in tools/sound-recordings.json and NOTICES.md.
`;

// The credits: listed with the pieces for the field guide's page, and in NOTICES.md between its markers.
const names={robin:'American robin',chickadee:'Black-capped chickadee',cardinal:'Northern cardinal',dove:'Mourning dove',
  goose:'Canada goose',hawk:'Red-tailed hawk',owl:'Owls',bullfrog:'American bullfrog',peeper:'Spring peeper',
  peepers:'Spring peepers at night',crickets:'Crickets and katydids',water:'Water on the shore',rain:'Rain',traffic:'Distant traffic'};
const licences={'Public domain':'https://creativecommons.org/publicdomain/mark/1.0/','CC0 1.0':'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY 3.0':'https://creativecommons.org/licenses/by/3.0/','CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/',
  'CC BY-SA 3.0':'https://creativecommons.org/licenses/by-sa/3.0/','CC BY-SA 4.0':'https://creativecommons.org/licenses/by-sa/4.0/'};
const used=list.filter(e=>made[e.kind]?.some(p=>p.source===e.id));
const credits=used.map(({id,kind,title,licence,credit,page})=>({id,kind,voice:names[kind]??kind,title,licence,credit,page}));
await writeFile(path.join(root,'dist/sound-recordings.js'),header+
  'export const recordings='+JSON.stringify(made,null,0).replace(/\],"/g,'],\n  "').replace(/^\{/,'{\n  ').replace(/\}$/,'\n}')+';\n'+
  'export const recordingCredits='+JSON.stringify(credits).replace(/\},\{/g,'},\n  {')+';\n'+
  'export const recordingLicences='+JSON.stringify(licences)+';\n');
const notices=path.join(root,'NOTICES.md'),text=await readFile(notices,'utf8'),start='<!-- recordings:start -->',end='<!-- recordings:end -->';
const block=start+'\n'+used.map(e=>`- ${names[e.kind]??e.kind}: [${e.title}](${e.page}), by ${e.credit}. [${e.licence}](${licences[e.licence]}).`).join('\n')+'\n'+end;
if(!text.includes(start))throw new Error('NOTICES.md has no recordings markers');
await writeFile(notices,text.replace(new RegExp(start+'[\\s\\S]*?'+end),block));
let bytes=0;for(const f of await readdir(out))bytes+=(await readFile(path.join(out,f))).length;
console.log(`${Object.values(made).flat().length} pieces for ${Object.keys(made).length} voices, ${(bytes/1024).toFixed(0)} KB`);
