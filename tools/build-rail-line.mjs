// Builds dist/rail-line.js: the two tracks of the railway that passes the north edge of campus,
// from OpenStreetMap, in the map's metres.
//
//   node tools/build-rail-line.mjs --cache <folder outside the repository>
//
// One Overpass request, kept in the cache folder and read back as data, so a second run asks
// for nothing. --osm <file> reads a saved Overpass response instead. Only the main line is
// written: the two running tracks, the place on each where a train stands at Wellesley Square,
// and the station itself. Sidings, platforms and the abandoned branch are left out.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {geo} from '../dist/map-data.js';

const servers=['https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter'];
const south=42.290,west=-71.322,north=42.305,east=-71.285;
const query=`[out:json][timeout:60];(way["railway"](${south},${west},${north},${east});node["railway"](${south},${west},${north},${east}););out body geom;`;
// Track is kept this far past the edge of the map, so a train has somewhere to come from.
const beyond=250;

const args=process.argv.slice(2),option=name=>{const i=args.indexOf(name);return i<0?null:args[i+1];};
const cache=option('--cache'),saved=option('--osm');
if(!cache&&!saved)throw new Error('Name a cache folder outside the repository: --cache <folder>');

async function extract(){
  if(saved)return JSON.parse(await readFile(saved,'utf8'));
  await mkdir(cache,{recursive:true});
  const file=path.join(cache,'rail-overpass.json');
  try{return JSON.parse(await readFile(file,'utf8'));}catch{}
  let failure;
  for(const server of servers){
    try{
      const response=await fetch(server,{method:'POST',body:new URLSearchParams({data:query}),headers:{'User-Agent':'campus-survey-check'}});
      if(!response.ok)throw new Error(server+' answered '+response.status);
      const text=await response.text();
      JSON.parse(text);
      await writeFile(file,text);
      return JSON.parse(text);
    }catch(error){failure=error;}
  }
  throw failure;
}
const osm=await extract(),taken=osm.osm3s?.timestamp_osm_base;
if(!taken)throw new Error('The extract does not say when it was taken.');

// The map's own projection, as in tools/build-train-times.mjs.
const scale=111320*Math.cos(42.2932*Math.PI/180);
const project=({lon,lat})=>[(lon+71.3055)*scale,(42.2932-lat)*111132];
const main=osm.elements.filter(e=>e.type==='way'&&e.tags?.railway==='rail'&&e.tags.usage==='main'&&!e.tags.service)
  .map(way=>({ways:[way.id],nodes:[...way.nodes],points:way.geometry.map(project)}));
if(!main.length)throw new Error('No main-line track in the extract.');
// How many stretches each way has, to tell later which way a stretch of a joined track came from.
const stretches=new Map(main.map(piece=>[piece.ways[0],piece.nodes.length-1]));

// Ways that meet end to end are one track. A node where three ways meet would be a junction;
// there is none on this stretch, and the count below would show it.
const ends=new Map();
for(const piece of main)for(const node of [piece.nodes[0],piece.nodes.at(-1)])ends.set(node,(ends.get(node)??0)+1);
const chains=[...main];
for(let joined=true;joined;){
  joined=false;
  search:for(const a of chains)for(const b of chains){
    if(a===b)continue;
    const node=a.nodes.at(-1);
    if(ends.get(node)!==2||(b.nodes[0]!==node&&b.nodes.at(-1)!==node))continue;
    if(b.nodes[0]!==node){b.nodes.reverse();b.points.reverse();b.ways.reverse();}
    a.nodes.push(...b.nodes.slice(1));a.points.push(...b.points.slice(1));a.ways.push(...b.ways);
    chains.splice(chains.indexOf(b),1);joined=true;break search;
  }
}
for(const chain of chains)if(chain.points[0][0]>chain.points.at(-1)[0]){chain.nodes.reverse();chain.points.reverse();chain.ways.reverse();}

// The part of a track inside the map and a little past it, west to east.
const [mapWest,mapNorth,mapEast,mapSouth]=geo.bounds;
const box=[mapWest-beyond,mapNorth-beyond,mapEast+beyond,mapSouth+beyond];
function clipped(a,b){
  let t0=0,t1=1;
  for(const [p,q] of [[a[0]-b[0],a[0]-box[0]],[b[0]-a[0],box[2]-a[0]],[a[1]-b[1],a[1]-box[1]],[b[1]-a[1],box[3]-a[1]]]){
    if(p===0){if(q<0)return null;continue;}
    const r=q/p;
    if(p<0)t0=Math.max(t0,r);else t1=Math.min(t1,r);
    if(t0>t1)return null;
  }
  const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  return [at(t0),at(t1)];
}
const inMap=([x,z])=>x>=mapWest&&x<=mapEast&&z>=mapNorth&&z<=mapSouth;
const stops=osm.elements.filter(e=>e.type==='node'&&e.tags?.railway==='stop');
const tracks=[];
for(const chain of chains){
  const points=[],waysKept=[];
  let metres=0,wayAt=0,waySpan=stretches.get(chain.ways[0]);
  for(let i=1;i<chain.points.length;i++){
    if(i>waySpan){wayAt++;waySpan+=stretches.get(chain.ways[wayAt]);}
    const piece=clipped(chain.points[i-1],chain.points[i]);
    if(!piece)continue;
    const last=points.at(-1);
    if(!last||Math.hypot(last[0]-piece[0][0],last[1]-piece[0][1])>.05)points.push(piece[0]);
    points.push(piece[1]);
    if(!waysKept.includes(chain.ways[wayAt]))waysKept.push(chain.ways[wayAt]);
    // Metres inside the map itself, sampled along the stretch.
    const length=Math.hypot(piece[1][0]-piece[0][0],piece[1][1]-piece[0][1]),steps=Math.max(1,Math.ceil(length));
    for(let s=0;s<steps;s++){
      const t=(s+.5)/steps;
      if(inMap([piece[0][0]+(piece[1][0]-piece[0][0])*t,piece[0][1]+(piece[1][1]-piece[0][1])*t]))metres+=length/steps;
    }
  }
  if(metres<1)continue;
  const stop=stops.find(node=>chain.nodes.includes(node.id));
  if(!stop)throw new Error('No stop position on the track of ways '+chain.ways.join(', '));
  tracks.push({points,ways:waysKept,stop:project(stop),metres});
}
if(tracks.length!==2)throw new Error('Expected two running tracks, found '+tracks.length);
// North first. The tracks run side by side, so the one whose middle lies further north is it.
const middle=track=>track.points[Math.floor(track.points.length/2)];
const beside=(track,[x,z])=>track.points.reduce((best,p)=>Math.hypot(p[0]-x,p[1]-z)<Math.hypot(best[0]-x,best[1]-z)?p:best);
tracks.sort((a,b)=>middle(a)[1]-beside(b,middle(a))[1]);
tracks[0].side='north';tracks[1].side='south';

const station=osm.elements.find(e=>e.type==='node'&&e.tags?.railway==='station'&&e.tags.name==='Wellesley Square');
if(!station)throw new Error('Wellesley Square station is not in the extract.');
const fixed=([x,z])=>'['+x.toFixed(1)+','+z.toFixed(1)+']';
const out=`// Generated by tools/build-rail-line.mjs. Do not edit by hand.
// The two running tracks of the railway past the north edge of campus (the MBTA
// Framingham/Worcester Line), from OpenStreetMap. © OpenStreetMap contributors, Open Database
// License 1.0: https://www.openstreetmap.org/copyright | https://opendatacommons.org/licenses/odbl/1-0/
// Overpass extract of ${taken}. Metres, x east and z south, as in map-data.js.
// Each track runs west to east and is kept ${beyond} m past the edge of the map. stop is where
// OpenStreetMap marks a train standing at Wellesley Square. See DATA-SOURCES.md, Railway line.
export const railStation={x:${project(station)[0].toFixed(1)},z:${project(station)[1].toFixed(1)}};
export const railTracks=[
${tracks.map(track=>`{"side":"${track.side}","osmWays":[${track.ways.join(',')}],"stop":${fixed(track.stop)},\n "points":[${track.points.map(fixed).join(',')}]}`).join(',\n')}
];
`;
const target=fileURLToPath(new URL('../dist/rail-line.js',import.meta.url));
await writeFile(target,out);
console.log(`Wrote ${target}: ${tracks.map(track=>`${track.side} track ${track.metres.toFixed(0)} m inside the map, ways ${track.ways.join(' ')}`).join('; ')}.`);
