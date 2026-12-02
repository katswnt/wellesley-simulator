// A scripted exterior audit: builds the outdoor campus headlessly once and measures,
// on every College footprint and every side, the five defect classes the visual audit
// kept finding. node tools/exterior-checks.mjs prints a table, worst first;
// --json [file] writes the full result. tests/exterior-checks.test.mjs pins it.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {cleanSurveys} from '../dist/survey-clean.js';
import {campusCollision} from '../dist/world.js';
import {buildCampus} from '../dist/campus-buildings.js';
import {Batch,contains,edgeDistance} from '../dist/landscape-kit.js';
import {buildings,entrancePortals} from '../dist/room-directory.js';
import {academicExteriorReview} from './academic-exterior-review.mjs';
import {residenceExteriorReview} from './residence-exterior-review.mjs';

export const limits={spike:2.5,steep:60,step:.5,gap:.5,eye:1.2,standoff:6,behind:1.2};
const terrain=(x,z)=>sampleGrid(geo.dem,x,z);

// Every exterior draws through Batch. Each triangle is tagged with the footprint
// buildCampus was on when it was drawn and, sampled, the module that drew it.
function build(){
  const previous=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  const {appendTriangle,quad,mesh}=Batch.prototype,made=[],drawnBy=new Map();
  let current=-1;
  const note=batch=>{
    if(batch.last===current&&++batch.count&63)return;
    batch.last=current;batch.count=0;
    for(const line of new Error().stack.split('\n').slice(1)){
      const file=/([\w-]+)\.m?js:\d+/.exec(line)?.[1];
      if(!file||file==='landscape-kit'||file==='exterior-checks')continue;
      if(!drawnBy.has(current))drawnBy.set(current,new Set());
      drawnBy.get(current).add(file);break;
    }
  };
  Batch.prototype.appendTriangle=function(...a){(this.owner??=[]).push(current);note(this);return appendTriangle.apply(this,a);};
  Batch.prototype.quad=function(a,b,c,d,color,uv){(this.quads??=[]).push([this.pos.length/9,color]);return quad.call(this,a,b,c,d,color,uv);};
  Batch.prototype.mesh=function(scene,map){const m=mesh.call(this,scene,map);made.push([this,m]);return m;};
  const list=[...geo.buildings],scene=new T.Scene();
  list.entries=function*(){for(let i=0;i<list.length;i++){current=i;yield [i,list[i]];}current=-1;};
  try{
    cleanSurveys(geo.buildings,terrain);
    buildCampus(scene,{...geo,buildings:list},terrain);
  }finally{Object.assign(Batch.prototype,{appendTriangle,quad,mesh});globalThis.document=previous;}
  scene.updateMatrixWorld(true);
  // buildCampus meshes its shared batches last, in a fixed order around the town massing.
  const at=made.findIndex(([,m])=>m?.name==='Town massing');
  const shared=Object.fromEntries(['bricks','stone','modernWall','trim','gothicWindows','plainWindows','doors','town','roofs','glassRoof'].map((key,i)=>[key,made[at-7+i]?.[0]]));
  return {scene,made,shared,drawnBy};
}

// All drawn triangles in world space, binned on a 4 m plan grid for level rays.
function triangleIndex({scene,made,shared}){
  const byMesh=new Map(made.filter(([,m])=>m).map(([b,m])=>[m,b])),chunks=[],sources=[];
  let total=0;
  scene.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||!o.geometry?.attributes.position)return;
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=Float32Array.from(g.attributes.position.array),m=o.matrixWorld.elements;
    if(!o.matrixWorld.equals(new T.Matrix4()))for(let i=0;i<p.length;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2];
      p[i]=m[0]*x+m[4]*y+m[8]*z+m[12];p[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];p[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
    }
    const batch=byMesh.get(o),roof=batch===shared.roofs||batch===shared.glassRoof||/roof|dome|cushion/i.test(o.name);
    sources.push({name:o.name||Object.keys(shared).find(k=>shared[k]===batch)||'unnamed mesh',batch,roof,from:total});
    chunks.push(p);total+=p.length/9;
  });
  const p=new Float32Array(total*9),src=new Int16Array(total),cells=new Map();
  chunks.forEach((c,i)=>{p.set(c,sources[i].from*9);src.fill(i,sources[i].from,sources[i].from+c.length/9);});
  for(let t=0;t<total;t++){
    const o=t*9,x0=Math.min(p[o],p[o+3],p[o+6])-.6,x1=Math.max(p[o],p[o+3],p[o+6])+.6,z0=Math.min(p[o+2],p[o+5],p[o+8])-.6,z1=Math.max(p[o+2],p[o+5],p[o+8])+.6;
    for(let x=Math.floor(x0/4);x<=Math.floor(x1/4);x++)for(let z=Math.floor(z0/4);z<=Math.floor(z1/4);z++){
      const key=x*8192+z;let cell=cells.get(key);if(!cell)cells.set(key,cell=[]);cell.push(t);
    }
  }
  // The nearest triangle a level ray meets within far, or null. skip(t) leaves a triangle out.
  function cast(ox,oy,oz,dx,dz,far,skip){
    let best=far,hit=-1,lastKey=NaN;
    for(let s=0;s<=far+1;s+=1){
      const key=Math.floor((ox+dx*Math.min(s,far))/4)*8192+Math.floor((oz+dz*Math.min(s,far))/4);
      if(key===lastKey)continue;lastKey=key;
      for(const t of cells.get(key)||[]){
        const o=t*9,ay=p[o+1],by=p[o+4],cy=p[o+7];
        if((ay>oy&&by>oy&&cy>oy)||(ay<oy&&by<oy&&cy<oy))continue;
        const ax=p[o],az=p[o+2],e1x=p[o+3]-ax,e1y=by-ay,e1z=p[o+5]-az,e2x=p[o+6]-ax,e2y=cy-ay,e2z=p[o+8]-az;
        const hx=-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y,det=e1x*hx+e1y*hy+e1z*hz;
        if(Math.abs(det)<1e-9)continue;
        const f=1/det,sx=ox-ax,sy=oy-ay,sz=oz-az,u=f*(sx*hx+sy*hy+sz*hz);
        if(u<0||u>1)continue;
        const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(dx*qx+dz*qz);
        if(v<0||u+v>1)continue;
        const d=f*(e2x*qx+e2y*qy+e2z*qz);
        if(d>=0&&d<best&&!skip?.(t)){best=d;hit=t;}
      }
    }
    return hit<0?null:{distance:best,triangle:hit,source:sources[src[hit]]};
  }
  return {p,src,sources,cast,total};
}

// 1. Wall tops: ring samples more than 2.5 m above or below both neighbours.
export function wallSpikes(survey){
  let count=0;
  for(const ring of survey?.edges||[]){
    const h=ring.map(i=>survey.v[3*i+1]/10),n=h.length;
    for(let i=0;i<n;i++){
      const a=h[(i+n-1)%n],b=h[i],c=h[(i+1)%n];
      if(b-Math.max(a,c)>limits.spike||Math.min(a,c)-b>limits.spike)count++;
    }
  }
  return count;
}
// 2. Roof: percent of the surveyed roof's area steeper than 60 degrees.
export function steepRoof(survey){
  if(!survey)return null;
  let total=0,steep=0;const P=k=>[survey.v[3*k]/10,survey.v[3*k+1]/10,survey.v[3*k+2]/10];
  for(let t=0;t<survey.t.length;t+=3){
    const a=P(survey.t[t]),b=P(survey.t[t+1]),c=P(survey.t[t+2]),u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],area=Math.hypot(...n)/2;
    if(area<1e-6)continue;
    total+=area;
    if(Math.atan2(Math.hypot(n[0],n[2]),Math.abs(n[1]))*180/Math.PI>limits.steep)steep+=area;
  }
  return total?+(100*steep/total).toFixed(1):0;
}

// 3. Collision against drawn walls. Every 0.5 m along each collision ring a walker
// starts in the open and walks square at the wall. The outline should stand within
// 0.5 m of the first thing drawn at waist height.
function collisionRays(i,rules,tris){
  const own=rules.walkingGeo.buildings[i],mapped=geo.buildings[i],count=geo.buildings.length;
  const blocks=rules.walkingGeo.buildings.slice(count).filter(q=>q.hall?q.hall===mapped.name:q.poly.some(p=>contains(mapped.poly,...p)||edgeDistance(mapped.poly,...p)<4));
  const inside=(x,z)=>(contains(own.poly,x,z)&&!(own.holes||[]).some(h=>contains(h,x,z)))||blocks.some(q=>contains(q.poly,x,z));
  const blocked=(x,z)=>rules.solid(x,z,0,rules.hAt(x,z));
  const out={rays:0,invisible:0,through:0,passage:0,enclosed:0,worstInvisible:0,worstThrough:0,at:[]};
  for(const ring of [own.poly,...own.holes||[],...blocks.map(q=>q.poly)])for(let k=0;k<ring.length;k++){
    const a=ring[k],b=ring[(k+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(len<.3)continue;
    const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
    for(let t=len<limits.step?len/2:limits.step/2;t<len;t+=limits.step){
      const x=a[0]+ux*t,z=a[1]+uz*t,left=inside(x+uz*.2,z-ux*.2),right=inside(x-uz*.2,z+ux*.2);
      if(left===right)continue;
      const nx=left?-uz:uz,nz=left?ux:-ux;
      // An opening registered as a passage is not solid behind its outline.
      if(!blocked(x-nx*.3,z-nz*.3)){out.passage++;continue;}
      let reach=0;
      while(reach<limits.standoff&&!blocked(x+nx*(reach+.25),z+nz*(reach+.25)))reach+=.25;
      if(reach<1){out.enclosed++;continue;}
      const y=rules.hAt(x+nx*.4,z+nz*.4)+limits.eye,wall=tris.cast(x+nx*reach,y,z+nz*reach,-nx,-nz,reach+2);
      const lead=wall?reach-wall.distance:-2;
      out.rays++;
      if(lead<-limits.gap){out.invisible++;out.worstInvisible=Math.max(out.worstInvisible,-lead);}
      else if(lead>limits.gap){out.through++;out.worstThrough=Math.max(out.worstThrough,lead);}
      else continue;
      out.at.push([+x.toFixed(1),+z.toFixed(1),+lead.toFixed(2),wall?.source.name||'nothing drawn']);
    }
  }
  return out;
}

let result;
export function exteriorChecks(){
  if(result)return result;
  const built=build(),tris=triangleIndex(built),rules=campusCollision(terrain);
  const audited=new Set([...academicExteriorReview,...residenceExteriorReview].map(r=>r.id)),footprints=new Map();
  for(const b of buildings){
    if(!footprints.has(b.footprint))footprints.set(b.footprint,[]);
    footprints.get(b.footprint).push(b.id);
  }
  const rows=[...footprints].map(([i,ids])=>{
    const b=geo.buildings[i],rays=collisionRays(i,rules,tris);
    const row={key:ids.join('+'),footprint:i,ids,name:b.name||ids[0],audited:ids.some(id=>audited.has(id)),drawnBy:[...built.drawnBy.get(i)||[]].sort(),
      spikes:wallSpikes(b.roofSurvey),steepRoof:steepRoof(b.roofSurvey),
      rays:rays.rays,invisible:rays.invisible,through:rays.through,worstInvisible:+rays.worstInvisible.toFixed(2),worstThrough:+rays.worstThrough.toFixed(2),passageRays:rays.passage,enclosedRays:rays.enclosed,rayNotes:rays.at};
    row.score=row.spikes+Math.round(row.steepRoof||0)+row.invisible+row.through;
    return row;
  }).sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key));
  return result={limits,rows,sources:tris.sources.map(s=>s.name),triangles:tris.total};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const started=performance.now(),{rows}=exteriorChecks(),json=process.argv.indexOf('--json');
  if(json>0){
    const text=JSON.stringify(exteriorChecks(),null,1),file=process.argv[json+1];
    if(file)writeFileSync(file,text);else console.log(text);
  }else{
    const cols=[['building',r=>r.key.slice(0,44),45],['fp',r=>r.footprint,4],['seen',r=>r.audited?'yes':'NEW',5],['spikes',r=>r.spikes,7],['steep%',r=>r.steepRoof??'-',7],
      ['rays',r=>r.rays,6],['invis',r=>r.invisible,6],['thru',r=>r.through,6]];
    console.log(cols.map(([name,,w])=>name.padEnd(w)).join(''));
    for(const r of rows)console.log(cols.map(([,get,w])=>String(get(r)).padEnd(w)).join(''));
    console.log(`${rows.length} College footprints in ${Math.round(performance.now()-started)} ms. seen: looked at by the earlier visual audit. invis/thru: rays stopped more than ${limits.gap} m before, or reaching, a drawn wall.`);
  }
}
