// Drawn floors against the walker's footing, beside every College building.
// node tools/audit-drawn-floors.mjs prints each piece, largest first; --json [file] writes them.
// tests/drawn-floors.test.mjs pins it: no piece that is not listed there, and the list only shrinks.
//
// tools/audit-feature-heights.mjs starts from the footing and asks whether the ground agrees.
// This starts from what is drawn, because a porch drawn with no footing is invisible to it:
// Slater's portico was a slab on the lawn that a walker and a bicycle passed straight through.
//   through  a level surface drawn between shin and chest height over a spot the walker can
//            stand on: a platform, step or deck with no surface or barrier of its own.
//   hover    the underside of a slab between the lawn and a metre above it, with nothing drawn
//            between the two: a platform, step or walk that does not reach the ground.
// Both are read on a 0.25 m lattice within 8 m of each College footprint, on the carved lawn the
// game draws, and joined into pieces of one height (a flight is a piece per tread). Only level
// surfaces count, so the facets of a shrub do not; a piece under a square metre is trim or a sill.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {makeGrounds} from '../dist/campus-grounds.js';
import {contains,edgeDistance,extent} from '../dist/landscape-kit.js';
import {buildings} from '../dist/room-directory.js';
import {build} from './exterior-checks.mjs';

export const limits={lattice:.25,reach:8,shin:.15,chest:1.2,clear:.05,under:1,level:.98,same:.04,piece:1};

// Level triangles of every drawn mesh, binned on a 2 m plan grid: [facing up or down, nine coordinates, source].
function levelTriangles({scene,made,shared}){
  const byMesh=new Map(made.filter(([,m])=>m).map(([b,m])=>[m,b])),cells=new Map();
  scene.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||!o.geometry?.attributes.position)return;
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position.array,m=o.matrixWorld.elements;
    const batch=byMesh.get(o),name=o.name||Object.keys(shared).find(k=>shared[k]===batch)||'unnamed mesh';
    for(let i=0;i<p.length;i+=9){
      const v=[0,3,6].flatMap(k=>{const x=p[i+k],y=p[i+k+1],z=p[i+k+2];return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];});
      const ux=v[3]-v[0],uy=v[4]-v[1],uz=v[5]-v[2],wx=v[6]-v[0],wy=v[7]-v[1],wz=v[8]-v[2];
      const nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx,size=Math.hypot(nx,ny,nz);
      // A batch draws both faces of a quad in some houses: a level triangle counts either way up.
      if(!size||Math.abs(ny)/size<limits.level)continue;
      const tri={v,name};
      for(let x=Math.floor(Math.min(v[0],v[3],v[6])/2);x<=Math.floor(Math.max(v[0],v[3],v[6])/2);x++)
        for(let z=Math.floor(Math.min(v[2],v[5],v[8])/2);z<=Math.floor(Math.max(v[2],v[5],v[8])/2);z++){
          const key=x*8192+z;let cell=cells.get(key);if(!cell)cells.set(key,cell=[]);cell.push(tri);
        }
    }
  });
  // Heights of the level surfaces over (x,z), lowest first.
  return (x,z)=>{
    const hits=[];
    for(const tri of cells.get(Math.floor(x/2)*8192+Math.floor(z/2))||[]){
      const [ax,ay,az,bx,by,bz,cx,cy,cz]=tri.v,d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
      if(Math.abs(d)<1e-9)continue;
      const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,w=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d;
      if(u<0||w<0||u+w>1)continue;
      hits.push({y:u*ay+w*by+(1-u-w)*cy,tri});
    }
    return hits.sort((a,b)=>a.y-b.y);
  };
}

let result;
export function drawnFloors(){
  if(result)return result;
  const terrain=buildTerrain(new T.Scene(),geo),ground=terrain.groundHeight,rules=campusCollision(ground),over=levelTriangles(build(ground));
  // What a visitor stands on, as dist/world.js has it: the pavement where there is one, the footing elsewhere.
  const paint=new Proxy({},{get:()=>()=>paint}),page=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  const paved=makeGrounds(new T.Scene(),geo,rules.hAt,rules.rooted,terrain.waterAt,terrain.bridgeHeight,()=>false,ground).surface;
  globalThis.document=page;
  const footing=(x,z)=>Math.max(rules.hAt(x,z),paved.groundAt(x,z)??-Infinity);
  const sites=new Map();
  for(const b of buildings){
    if(b.id==='whitin-house')continue;
    const site=sites.get(b.footprint)||sites.set(b.footprint,{names:[],poly:geo.buildings[b.footprint].poly}).get(b.footprint);
    site.names.push(b.name);
  }
  const step=limits.lattice,pieces=[];
  for(const {names,poly} of sites.values()){
    const [w,n,e,s]=extent(poly),x0=Math.floor((w-limits.reach)/step),z0=Math.floor((n-limits.reach)/step);
    const cols=Math.ceil((e-w+2*limits.reach)/step)+1,rows=Math.ceil((s-n+2*limits.reach)/step)+1;
    const size=cols*rows,layers={through:new Uint8Array(size),hover:new Uint8Array(size)};
    const height={through:new Float32Array(size),hover:new Float32Array(size)},top={through:new Float32Array(size),hover:new Float32Array(size)},from={through:[],hover:[]};
    const mark=(fault,i,hit,base)=>{layers[fault][i]=1;height[fault][i]=hit.y-base;top[fault][i]=hit.y;from[fault][i]=hit.tri;};
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const x=(x0+c)*step,z=(z0+r)*step;
      if(contains(poly,x,z)||edgeDistance(poly,x,z)>limits.reach)continue;
      const i=r*cols+c,lawn=ground(x,z),feet=footing(x,z),hits=over(x,z);
      // Through: something level drawn over the walker's feet, below the chest.
      const floor=rules.canTraverse(x,z,feet)?hits.findLast(h=>h.y>feet+limits.shin&&h.y<feet+limits.chest):null;
      if(floor)mark('through',i,floor,feet);
      // Hover: the first thing drawn above the lawn is the underside of a slab, with its top above it
      // and air beneath. A deck drawn as a single sheet has no underside to find and reads as through.
      const first=hits.find(h=>h.y>lawn+limits.clear);
      if(first&&first.y<lawn+limits.under&&!hits.some(h=>h.y<=lawn+limits.clear&&h.y>lawn-3)&&hits.some(h=>h!==first&&h.y>first.y+.02&&h.y<first.y+1.5))mark('hover',i,first,lawn);
    }
    for(const fault of ['through','hover']){
     const kind=layers[fault],seen=new Uint8Array(size);
     for(let start=0;start<size;start++){
      if(!kind[start]||seen[start])continue;
      const cells=[start];seen[start]=1;let sx=0,sz=0,high=0,sources=new Set();
      for(let k=0;k<cells.length;k++){
        const i=cells[k],c=i%cols,r=Math.floor(i/cols),tri=from[fault][i];
        sx+=(x0+c)*step;sz+=(z0+r)*step;high=Math.max(high,height[fault][i]);sources.add(tri.name);
        for(let dc=-1;dc<=1;dc++)for(let dr=-1;dr<=1;dr++){
          const cc=c+dc,rr=r+dr,j=rr*cols+cc;
          if(cc<0||rr<0||cc>=cols||rr>=rows||seen[j]||!kind[j]||Math.abs(top[fault][j]-top[fault][i])>limits.same)continue;
          seen[j]=1;cells.push(j);
        }
      }
      const area=cells.length*step*step;
      if(area<limits.piece)continue;
      pieces.push({building:names.join(' / '),fault,area:+area.toFixed(1),high:+high.toFixed(2),
        x:+(sx/cells.length).toFixed(1),z:+(sz/cells.length).toFixed(1),drawn:[...sources].join(', ')});
     }
    }
  }
  pieces.sort((a,b)=>b.area-a.area);
  return result={limits,pieces};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {pieces}=drawnFloors(),at=process.argv.indexOf('--json');
  if(at>0){
    const text=JSON.stringify({limits,pieces},null,1);
    if(process.argv[at+1])writeFileSync(process.argv[at+1],text);else console.log(text);
  }else{
    console.log(['building','fault','m²','up to','x, z','drawn in'].map((h,i)=>h.padEnd([46,9,7,7,16,0][i])).join(''));
    for(const p of pieces)console.log([p.building.slice(0,44),p.fault,p.area,p.high+' m',p.x+', '+p.z,p.drawn].map((c,i)=>String(c).padEnd([46,9,7,7,16,0][i])).join(''));
    const count=fault=>pieces.filter(p=>p.fault===fault).length;
    console.log(`${pieces.length} pieces: ${count('through')} a walker passes through, ${count('hover')} hovering over the lawn.`);
    console.log(`through: a level surface drawn ${limits.shin} to ${limits.chest} m over footing a walker can stand on. hover: an underside up to ${limits.under} m over the lawn with nothing under it.`);
  }
}
