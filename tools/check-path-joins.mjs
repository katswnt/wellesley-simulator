// Finds every node where two mapped ways meet end to end and their ribbons do not share
// one end edge: the step that tears a walk where it changes way. Run node tools/check-path-joins.mjs.
// The paths are built as the game builds them, without a browser.
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {makeGrounds} from '../dist/campus-grounds.js';
import {campusCollision} from '../dist/world.js';
import {tornJoins} from '../dist/path-joins.js';

export function drawnPathEnds(){
  // Texture paint calls go nowhere.
  const paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document??={createElement:()=>({getContext:()=>paint})};
  const terrain=buildTerrain(new T.Scene(),geo);
  const {hAt,rooted}=campusCollision(terrain.groundHeight);
  return makeGrounds(new T.Scene(),geo,hAt,rooted,terrain.waterAt,terrain.bridgeHeight,()=>false,terrain.groundHeight).pathEnds;
}

if(import.meta.url===new URL(process.argv[1],'file:').href){
  const ends=drawnPathEnds(),torn=tornJoins(ends).sort((a,b)=>b.gap-a.gap);
  const met=new Map();
  for(const {kind,at} of ends)if(kind!=null)met.set(kind+at,(met.get(kind+at)||0)+1);
  console.log([...met.values()].filter(count=>count===2).length+' nodes where two ways meet end to end, '+torn.length+' torn');
  for(const {at,kind,gap} of torn)console.log(kind.padEnd(5)+String(at).padEnd(16)+gap.toFixed(2)+' m');
  process.exitCode=torn.length?1:0;
}
