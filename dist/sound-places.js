// What a place on the map sounds like: how far the nearest shore, lake and main road are, how
// wooded it is, how loud it was measured to be, and what is underfoot. Distances that change
// slowly are kept on a 40-metre grid and read between its points; the shore and the ground
// under a shoe are found exactly.
import {soundMap} from './sound-map.js';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const mainRoads=new Set(['primary','secondary','secondary_link']);
const carriageways=new Set(['primary','secondary','secondary_link','tertiary','residential','unclassified','service']);

function distanceToStretch(x,z,ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
  return Math.hypot(x-ax-t*dx,z-az-t*dz);
}
function inside(poly,x,z){
  let within=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [ax,az]=poly[i],[bx,bz]=poly[j];
    if((az>z)!==(bz>z)&&x<ax+(z-az)*(bx-ax)/(bz-az))within=!within;
  }
  return within;
}
const boxOf=poly=>{
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const [x,z] of poly){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,z);bottom=Math.max(bottom,z);}
  return {poly,left,right,top,bottom};
};
const inBox=(b,x,z)=>x>=b.left&&x<=b.right&&z>=b.top&&z<=b.bottom&&inside(b.poly,x,z);

// The measured level at a point, 0 (quiet) to 1 (loud), blended between the surveyed squares
// around it. Null where nobody took a reading nearby.
const squaresOf=new WeakMap();
export function loudnessAt(x,z,map=soundMap){
  let squares=squaresOf.get(map);
  if(!squares){squares=new Map(map.squares.map(([col,row,level])=>[col+','+row,level]));squaresOf.set(map,squares);}
  const fx=x/map.cell-.5,fz=z/map.cell-.5,col=Math.floor(fx),row=Math.floor(fz),u=fx-col,v=fz-row;
  let sum=0,weight=0;
  for(let dz=0;dz<2;dz++)for(let dx=0;dx<2;dx++){
    const level=squares.get((col+dx)+','+(row+dz));
    if(level===undefined)continue;
    const w=(dx?u:1-u)*(dz?v:1-v);
    sum+=level*w;weight+=w;
  }
  return weight<.2?null:sum/weight;
}

// geo is the campus database. shoreAt and deckAt come from the water query in swimming.js
// when one is to hand; without them the shore is read from the grid and no deck is found.
export function buildSoundPlaces(geo,{shoreAt=null,deckAt=null,map=soundMap}={}){
  const step=40,[left,top,right,bottom]=geo.bounds;
  const cols=Math.ceil((right-left)/step)+1,rows=Math.ceil((bottom-top)/step)+1;
  const water=new Float32Array(cols*rows),lake=new Float32Array(cols*rows),road=new Float32Array(cols*rows),wooded=new Float32Array(cols*rows);
  const bodies=(geo.water??[]).map(body=>({...boxOf(body.poly),holes:body.holes??[],rings:[body.poly,...body.holes??[]],waban:body.name==='Lake Waban'}));
  const roads=(geo.paths??[]).filter(p=>mainRoads.has(p.kind));
  const woods=(geo.woods??[]).map(w=>boxOf(w.poly));
  // Trees counted into the grid's cells, so a node can add up the ones around it.
  const trees=new Uint16Array(cols*rows);
  for(const [x,z] of geo.trees??[]){
    const c=Math.round((x-left)/step),r=Math.round((z-top)/step);
    if(c>=0&&c<cols&&r>=0&&r<rows)trees[r*cols+c]++;
  }
  // A grid point is measured the first time the walker comes near it, so nothing is worked out for
  // parts of the map nobody visits and no single frame pays for the whole campus.
  water.fill(NaN);
  function measure(i){
    const c=i%cols,r=(i-c)/cols,x=left+c*step,z=top+r*step;
    let nearWater=Infinity,nearLake=Infinity,nearRoad=Infinity;
    for(const body of bodies){
      // A far-off pond cannot be the nearest: skip it without walking its shore.
      const reach=Math.max(body.left-x,x-body.right,body.top-z,z-body.bottom,0);
      if(reach>=(body.waban?nearLake:nearWater))continue;
      let d=Infinity;
      if(inBox(body,x,z)&&!body.holes.some(hole=>inside(hole,x,z)))d=0;
      else{
        // The nearest corner of the shore is near enough from far away; close in, measure to its edges.
        for(const ring of body.rings)for(let k=0;k<ring.length;k++){const dx=x-ring[k][0],dz=z-ring[k][1],d2=dx*dx+dz*dz;if(d2<d)d=d2;}
        d=Math.sqrt(d);
        if(d<160)for(const ring of body.rings)for(let k=0,j=ring.length-1;k<ring.length;j=k++)
          d=Math.min(d,distanceToStretch(x,z,ring[j][0],ring[j][1],ring[k][0],ring[k][1]));
      }
      nearWater=Math.min(nearWater,d);
      if(body.waban)nearLake=Math.min(nearLake,d);
    }
    for(const path of roads)for(let k=1;k<path.points.length;k++)
      nearRoad=Math.min(nearRoad,distanceToStretch(x,z,path.points[k-1][0],path.points[k-1][1],path.points[k][0],path.points[k][1]));
    let around=0;
    for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){
      const cc=c+dc,rr=r+dr;
      if(cc>=0&&cc<cols&&rr>=0&&rr<rows)around+=trees[rr*cols+cc];
    }
    water[i]=nearWater;lake[i]=nearLake;road[i]=nearRoad;
    // Mapped woodland counts in full; elsewhere it is a matter of how many crowns stand around.
    wooded[i]=woods.some(w=>inBox(w,x,z))?1:clamp((around-14)/26,0,1);
  }
  function read(field,x,z){
    const fx=clamp((x-left)/step,0,cols-1),fz=clamp((z-top)/step,0,rows-1);
    const c=Math.min(Math.floor(fx),cols-2),r=Math.min(Math.floor(fz),rows-2),u=fx-c,v=fz-r,i=r*cols+c;
    if(water[i]!==water[i])measure(i);
    if(water[i+1]!==water[i+1])measure(i+1);
    if(water[i+cols]!==water[i+cols])measure(i+cols);
    if(water[i+cols+1]!==water[i+cols+1])measure(i+cols+1);
    return (field[i]*(1-u)+field[i+1]*u)*(1-v)+(field[i+cols]*(1-u)+field[i+cols+1]*u)*v;
  }
  // Fills `out` with what is around a point: metres to the nearest shore, any water, Lake Waban
  // and a main road; `woods` from 0 (open) to 1; and `loud`, the measured level or null.
  function at(x,z,out={}){
    out.water=read(water,x,z);
    out.shore=out.water<70&&shoreAt?Math.min(shoreAt(x,z).distance,out.water+step):out.water;
    out.lake=read(lake,x,z);
    out.road=read(road,x,z);
    out.woods=read(wooded,x,z);
    out.loud=loudnessAt(x,z,map);
    return out;
  }

  // Every stretch of path and road, filed by the 24-metre squares it passes through.
  const filed=new Map(),file=24;
  for(const path of geo.paths??[]){
    if(path.tunnel)continue;
    const reach=(path.width||2)/2+.4,drive=carriageways.has(path.kind);
    for(let k=1;k<path.points.length;k++){
      const [ax,az]=path.points[k-1],[bx,bz]=path.points[k],stretch={ax,az,bx,bz,reach,drive};
      for(let c=Math.floor((Math.min(ax,bx)-reach)/file);c<=Math.floor((Math.max(ax,bx)+reach)/file);c++)
        for(let r=Math.floor((Math.min(az,bz)-reach)/file);r<=Math.floor((Math.max(az,bz)+reach)/file);r++){
          const key=c+','+r;
          if(!filed.has(key))filed.set(key,[]);
          filed.get(key).push(stretch);
        }
    }
  }
  const buildings=(geo.buildings??[]).map(b=>boxOf(b.poly));
  // What a shoe lands on: 'boards' on a dock or footbridge, 'path' on a walk, road, terrace or
  // roof, and 'grass' anywhere else.
  function surface(x,z){
    let onPath=false,onDrive=false;
    for(const s of filed.get(Math.floor(x/file)+','+Math.floor(z/file))??[]){
      if(distanceToStretch(x,z,s.ax,s.az,s.bx,s.bz)>s.reach)continue;
      onPath=true;onDrive||=s.drive;
    }
    // A road bridge is paved; any other deck over water is planked.
    if(!onDrive&&deckAt&&deckAt(x,z)!==null)return 'boards';
    if(onPath)return 'path';
    for(const b of buildings)if(inBox(b,x,z))return 'path';
    return 'grass';
  }
  return {at,surface,loudness:(x,z)=>loudnessAt(x,z,map)};
}
