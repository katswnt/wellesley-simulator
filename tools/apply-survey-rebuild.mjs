// Swap the staged survey layers in survey/ into a copy of the map. See SURVEY-REBUILD.md.
//
//   node tools/apply-survey-rebuild.mjs --output /tmp/map-data.js [--layers trees,roofs,terrain]
//
// --output is required: this never chooses dist/map-data.js on its own. The renderer draws a
// vertex for every half-step of the height grid, so the 2 m terrain is not ready to ship as is.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const root=new URL('../',import.meta.url);
const EXPORT='export const geo = ';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export function readStaged(dir=new URL('survey/',root)){
  const layers=JSON.parse(readFileSync(new URL('rebuilt-layers.json',dir),'utf8'));
  return {layers,bytes:readFileSync(new URL(layers.terrain.file,dir))};
}

// The staged grid in the map's own shape: absolute metres, row-major north to south.
export function terrainGrid({terrain},bytes){
  const {x,z,step,cols,rows,sha256}=terrain;
  if(createHash('sha256').update(bytes).digest('hex')!==sha256)throw new Error('The terrain file does not match its recorded hash');
  if(bytes.length!==cols*rows*2)throw new Error('The terrain file does not match its recorded size');
  return {x,z,step,cols,rows,heights:Array.from({length:cols*rows},(_,i)=>bytes.readInt16LE(i*2)/100)};
}

// Returns a new map and what was left alone. A roof is swapped only where the outline it was
// fitted to, courtyards included, is still the outline in the map; an edited one needs a fresh fit.
export function applyLayers(geo,{layers,bytes},{terrain=true,trees=true,roofs=true}={}){
  const next=structuredClone(geo),stale=[];
  let swapped=0;
  if(terrain)next.dem=terrainGrid(layers,bytes);
  if(trees)Object.assign(next,{trees:layers.trees,treeInventory:layers.treeInventory,treeTaxa:layers.treeTaxa});
  if(roofs)for(const roof of layers.roofs){
    const building=next.buildings[roof.index];
    if(!building?.roofSurvey||!same(building.poly,roof.poly)||!same(building.holes??[],roof.holes??[])){stale.push(roof.index);continue;}
    building.roofSurvey=roof.roofSurvey;swapped++;
  }
  return {geo:next,swapped,stale};
}

export function readMap(path){
  const [header,source]=readFileSync(path,'utf8').split(EXPORT);
  return {header,geo:JSON.parse(source.trim().replace(/;$/,''))};
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const flag=name=>{const i=process.argv.indexOf('--'+name);return i<0?null:process.argv[i+1];};
  const output=flag('output'),chosen=(flag('layers')??'trees,roofs,terrain').split(',');
  if(!output){console.error('Name the file to write with --output.');process.exit(1);}
  const {header,geo}=readMap(flag('map')??new URL('dist/map-data.js',root));
  const result=applyLayers(geo,readStaged(),Object.fromEntries(['trees','roofs','terrain'].map(k=>[k,chosen.includes(k)])));
  writeFileSync(output,header+EXPORT+JSON.stringify(result.geo)+';\n');
  console.log(`Wrote ${output} with ${chosen.join(', ')}: ${result.swapped} roofs swapped, ${result.stale.length} left because their outline changed.`);
}
