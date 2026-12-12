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
import {walkingClearance} from '../dist/walk-geometry.js';
import {buildings,entrancePortals} from '../dist/room-directory.js';
import {academicExteriorReview} from './academic-exterior-review.mjs';
import {residenceExteriorReview} from './residence-exterior-review.mjs';

export const limits={spike:2.5,steep:60,step:.5,gap:.5,eye:1.2,standoff:6,behind:1.2};
const terrain=(x,z)=>sampleGrid(geo.dem,x,z);

// Every exterior draws through Batch. Each triangle is tagged with the footprint
// buildCampus was on when it was drawn and, sampled, the module that drew it.
// ground is what the buildings are seated on: the source grid here, the carved lawn in tools/audit-drawn-floors.mjs.
export function build(ground=terrain){
  const previous=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  const {appendTriangle,quad,mesh}=Batch.prototype,made=[],drawnBy=new Map();
  let current=-1;
  // Every sixteenth triangle of a batch is traced to its file. At every sixty-fourth a few
  // extra stone blocks on Pendleton shifted the samples off the generic walls entirely.
  const note=batch=>{
    if(batch.last===current&&++batch.count&15)return;
    batch.last=current;batch.count=0;
    for(const line of new Error().stack.split('\n').slice(1)){
      const file=/([\w-]+)\.m?js:\d+/.exec(line)?.[1];
      if(!file||file==='landscape-kit'||file==='exterior-checks')continue;
      if(!drawnBy.has(current))drawnBy.set(current,new Set());
      drawnBy.get(current).add(file);(batch.files??=new Set()).add(file);break;
    }
  };
  Batch.prototype.appendTriangle=function(...a){(this.owner??=[]).push(current);note(this);return appendTriangle.apply(this,a);};
  Batch.prototype.quad=function(a,b,c,d,color,uv){(this.quads??=[]).push([this.pos.length/9,color,uv!==undefined]);return quad.call(this,a,b,c,d,color,uv);};
  Batch.prototype.mesh=function(scene,map){const m=mesh.call(this,scene,map);made.push([this,m]);return m;};
  const list=[...geo.buildings],scene=new T.Scene();
  list.entries=function*(){for(let i=0;i<list.length;i++){current=i;yield [i,list[i]];}current=-1;};
  try{
    cleanSurveys(geo.buildings,ground);
    buildCampus(scene,{...geo,buildings:list},ground);
  }finally{Object.assign(Batch.prototype,{appendTriangle,quad,mesh});globalThis.document=previous;}
  scene.updateMatrixWorld(true);
  // buildCampus meshes its shared batches last, in a fixed order around the town massing.
  const at=made.findIndex(([,m])=>m?.name==='Town massing');
  const shared=Object.fromEntries(['bricks','stone','modernWall','trim','gothicWindows','roundWindows','plainWindows','doors','town','roofs','glassRoof'].map((key,i)=>[key,made[at-8+i]?.[0]]));
  return {scene,made,shared,drawnBy};
}

// All drawn triangles in world space, binned on a 4 m plan grid for level rays.
export function triangleIndex({scene,made,shared}){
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
  const out={rays:0,invisible:0,through:0,passage:0,enclosed:0,worstInvisible:0,worstThrough:0,at:[],lowWalls:[],blockedHits:[]};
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
      // A walk cut short by something solid ends where the walker's body can
      // stand, its clearance short of that thing, not against it: trim thinner
      // than the clearance on a wall behind is then never mistaken for a wall
      // in front of the outline.
      if(reach<limits.standoff)reach-=walkingClearance;
      const ground=rules.hAt(x+nx*.4,z+nz*.4);
      const cast=(side,height=limits.eye)=>tris.cast(x+nx*reach+nz*side*walkingClearance,ground+height,z+nz*reach-nx*side*walkingClearance,-nx,-nz,reach+2);
      let wall=cast(0);
      // The walker is as wide as its clearance. When nothing stands on the centre
      // line where the walk stops, a post or rail thinner than the walker, drawn
      // within the gap at either side of its body, is what stopped it.
      if(!wall||reach-wall.distance<-limits.gap)wall=[-1,1].map(side=>cast(side)).find(w=>w&&Math.abs(reach-w.distance)<=limits.gap)||wall;
      const lead=wall?reach-wall.distance:-2;
      out.rays++;
      if(lead<-limits.gap){out.invisible++;out.worstInvisible=Math.max(out.worstInvisible,-lead);}
      else if(lead>limits.gap){out.through++;out.worstThrough=Math.max(out.worstThrough,lead);}
      else continue;
      // Diagnostics only. Retain every raw miss and every early hit above.
      // At a rising bank, two lower rays can identify a solid low wall.
      // At a re-entrant corner, the first triangle can already lie inside
      // the player's clearance even several metres ahead of this edge.
      if(lead<0){
        const shin=cast(0,.30),hip=cast(0,.90);
        if([shin,hip].every(w=>w&&Math.abs(reach-w.distance)<=limits.gap)&&Math.abs(shin.distance-hip.distance)<.1)
          out.lowWalls.push([+x.toFixed(2),+z.toFixed(2),shin.source.name,hip.source.name]);
      }else{
        const wx=x+nx*lead,wz=z+nz*lead;
        if(!rules.canTraverse(wx,wz,rules.hAt(wx,wz)))out.blockedHits.push([+wx.toFixed(3),+wz.toFixed(3)]);
      }
      out.at.push([+x.toFixed(1),+z.toFixed(1),+lead.toFixed(2),wall?.source.name||'nothing drawn']);
    }
  }
  return out;
}

// Window panes that can be told from the geometry: every quad of the shared window
// batches and of a mesh named for its windows or casements, and upright glass-toned
// rectangles in the shared trim batch, where the hand-built houses draw their sashes.
// A trim quad drawn with texture coordinates is a surveyed wall, such as Shepard's slate, not glass.
// Darker glass that is not blue-green enough for the rule below, named one tone at a time:
// the French Carriage House's photographed panes.
const darkGlass=new Set(['#4d5556']);
const glassTone=color=>{
  if(typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color))return false;
  if(darkGlass.has(color.toLowerCase()))return true;
  const r=parseInt(color.slice(1,3),16),g=parseInt(color.slice(3,5),16),b=parseInt(color.slice(5,7),16);
  return g-r>=12&&b-r>=8&&r>=60&&r<=140&&g<=165;
};
// A mesh named for a curtain wall (the Campus Center, the Science Center, Pendleton West's
// east front) is glazing that is itself the wall: its glass rectangles are counted as panes
// and rows of kind 'curtain wall', but no wall stands behind them, so they skip the heads check.
export const curtainWall=name=>/curtain wall/i.test(name||'');
export function panes({made,shared}){
  const found=[];
  for(const [batch,mesh] of made){
    const named=/window|casement/i.test(mesh?.name||''),kind=batch===shared.gothicWindows?'gothicWindows':batch===shared.roundWindows?'roundWindows':batch===shared.plainWindows?'plainWindows':named?mesh.name:curtainWall(mesh?.name)?'curtain wall':batch===shared.trim?'trim glass':null;
    if(!kind||!mesh)continue;
    for(const [start,color,textured] of batch.quads||[]){
      if(kind==='trim glass'&&(textured||!glassTone(color)))continue;
      const o=start*9,c=[[0,1,2],[3,4,5],[6,7,8],[15,16,17]].map(k=>k.map(j=>batch.pos[o+j])).sort((m,n)=>m[1]-n[1]);
      const [a,b,d,e]=c,width=Math.hypot(b[0]-a[0],b[2]-a[2]),height=d[1]-a[1];
      if(Math.abs(b[1]-a[1])>.02||Math.abs(e[1]-d[1])>.02||width<.25||width>9||height<.3||height>7)continue;
      // Upright: each head corner stands over a sill corner.
      if(Math.min(Math.hypot(d[0]-a[0],d[2]-a[2]),Math.hypot(d[0]-b[0],d[2]-b[2]))>.06)continue;
      found.push({kind,owner:batch.owner[start],a,b,width,sill:a[1],head:d[1],ux:(b[0]-a[0])/width,uz:(b[2]-a[2])/width});
    }
  }
  // A lighter upper sash drawn inside its own pane is the same window.
  return found.filter(w=>!found.some(v=>v!==w&&v.owner===w.owner&&v.kind===w.kind&&v.head>=w.head-.001&&v.sill<=w.sill+.001&&v.width>w.width&&
    Math.abs((w.a[0]-v.a[0])*v.uz-(w.a[2]-v.a[2])*v.ux)<.08&&Math.abs((w.a[0]+w.b[0]-v.a[0]-v.b[0])*v.ux+(w.a[2]+w.b[2]-v.a[2]-v.b[2])*v.uz)/2<v.width/2));
}
// A sill is buried when it lies more than 5 cm under the source ground at either jamb.
export const sillBuried=w=>w.sill<terrain(w.a[0],w.a[2])-.05||w.sill<terrain(w.b[0],w.b[2])-.05;
// 4. A head is bare when no wall lies within 1.2 m behind it at either end or the middle;
// a sill is buried as sillBuried says.
function windowChecks(windows,tris,shared){
  const glazed=new Set(tris.sources.filter(s=>/window|casement/i.test(s.name)||s.batch===shared.gothicWindows||s.batch===shared.roundWindows||s.batch===shared.plainWindows||s.batch===shared.doors));
  const masonry=new Set([shared.bricks,shared.stone,shared.modernWall]),out=new Map();
  for(const w of windows){
    const row=out.get(w.owner)||out.set(w.owner,{windows:0,headsAbove:0,sillsBelow:0,kinds:{},bare:[]}).get(w.owner),poly=geo.buildings[w.owner]?.poly;
    row.windows++;row.kinds[w.kind]=(row.kinds[w.kind]||0)+1;
    const mx=(w.a[0]+w.b[0])/2,mz=(w.a[2]+w.b[2])/2,nx=w.uz,nz=-w.ux;
    const front=poly&&contains(poly,mx+nx*.7,mz+nz*.7),back=poly&&contains(poly,mx-nx*.7,mz-nz*.7);
    const ways=front===back?[1,-1]:[front?1:-1];
    // The frame, bars and sill drawn with a pane are not the wall behind it.
    const skip=t=>{
      const s=tris.sources[tris.src[t]];
      if(s.roof||glazed.has(s))return true;
      if(masonry.has(s.batch))return false;
      for(let k=0;k<9;k+=3){
        const x=tris.p[t*9+k]-w.a[0],y=tris.p[t*9+k+1],z=tris.p[t*9+k+2]-w.a[2],along=x*w.ux+z*w.uz;
        if(along<-.13||along>w.width+.13||y<w.sill-.13||y>w.head+.13||Math.abs(x*nx+z*nz)>.3)return false;
      }
      return true;
    };
    const backed=s=>ways.some(k=>tris.cast(w.a[0]+w.ux*s+nx*k*.01,w.head-.04,w.a[2]+w.uz*s+nz*k*.01,nx*k,nz*k,limits.behind,skip));
    if(w.kind!=='curtain wall'&&![.08,w.width/2,w.width-.08].every(backed)){row.headsAbove++;row.bare.push([+mx.toFixed(1),+w.head.toFixed(1),+mz.toFixed(1),w.kind]);}
    if(sillBuried(w))row.sillsBelow++;
  }
  return out;
}
// 5. Doors can be told from the geometry only as quads of the shared doors batch.
function doorChecks({shared,drawnBy}){
  const writers=shared.doors?.files||new Set(),doors=(shared.doors?.quads||[]).map(([start])=>{
    const p=shared.doors.pos,o=start*9;return {owner:shared.doors.owner[start],a:[p[o],p[o+2]],b:[p[o+3],p[o+5]]};
  });
  const gap=(x,z)=>doors.reduce((best,{a,b})=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
    return Math.min(best,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));
  },Infinity);
  return i=>{
    const drawn=doors.filter(d=>d.owner===i).length,portals=entrancePortals.filter(p=>p.building.footprint===i);
    if(!drawn&&![...drawnBy.get(i)||[]].some(file=>writers.has(file)))return {doors:null,portals:portals.length,doorGap:null,doorGaps:[]};
    const doorGaps=portals.map(p=>[p.building.id,...p.door.map(v=>+v.toFixed(1)),+Math.min(99,gap(...p.door)).toFixed(2)]);
    return {doors:drawn,portals:portals.length,doorGap:Math.max(0,...doorGaps.map(g=>g[3])),doorGaps};
  };
}

let result,campus;
export function exteriorChecks(){
  if(result)return result;
  const built=build(),tris=triangleIndex(built),rules=campusCollision(terrain),windows=panes(built);
  campus={built,tris,windows};
  const audited=new Set([...academicExteriorReview,...residenceExteriorReview].map(r=>r.id)),footprints=new Map();
  for(const b of buildings){
    if(!footprints.has(b.footprint))footprints.set(b.footprint,[]);
    footprints.get(b.footprint).push(b.id);
  }
  const glazing=windowChecks(windows,tris,built.shared),entrances=doorChecks(built);
  const rows=[...footprints].map(([i,ids])=>{
    const b=geo.buildings[i],rays=collisionRays(i,rules,tris),w=glazing.get(i)||{windows:0,headsAbove:0,sillsBelow:0,kinds:{},bare:[]};
    const row={key:ids.join('+'),footprint:i,ids,name:b.name||ids[0],audited:ids.some(id=>audited.has(id)),drawnBy:[...built.drawnBy.get(i)||[]].sort(),
      spikes:wallSpikes(b.roofSurvey),steepRoof:steepRoof(b.roofSurvey),
      rays:rays.rays,invisible:rays.invisible,through:rays.through,worstInvisible:+rays.worstInvisible.toFixed(2),worstThrough:+rays.worstThrough.toFixed(2),passageRays:rays.passage,enclosedRays:rays.enclosed,rayNotes:rays.at,
      lowWalls:rays.lowWalls,blockedHits:rays.blockedHits,
      windows:w.windows,windowKinds:w.kinds,headsAbove:w.headsAbove,sillsBelow:w.sillsBelow,bareHeads:w.bare,...entrances(i)};
    row.score=row.spikes+Math.round(row.steepRoof||0)+row.invisible+row.through+row.headsAbove+row.sillsBelow+Math.round(Math.max(0,(row.doorGap||0)-1));
    return row;
  }).sort((a,b)=>b.score-a.score||a.key.localeCompare(b.key));
  return result={limits,rows,sources:tris.sources.map(s=>s.name),triangles:tris.total};
}
// The campus the checks were measured on, built once: {built, tris, windows}. tools/build-building-register.mjs reads it.
export const exteriorCampus=()=>(exteriorChecks(),campus);

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const started=performance.now(),{rows}=exteriorChecks(),json=process.argv.indexOf('--json');
  if(json>0){
    const text=JSON.stringify(exteriorChecks(),null,1),file=process.argv[json+1];
    if(file)writeFileSync(file,text);else console.log(text);
  }else{
    const cols=[['building',r=>r.key.slice(0,44),45],['fp',r=>r.footprint,4],['seen',r=>r.audited?'yes':'NEW',5],['spikes',r=>r.spikes,7],['steep%',r=>r.steepRoof??'-',7],
      ['rays',r=>r.rays,6],['invis',r=>r.invisible,6],['low',r=>r.lowWalls.length,5],['thru',r=>r.through,6],['blocked',r=>r.blockedHits.length,8],
      ['wins',r=>r.windows||'-',6],['above',r=>r.windows?r.headsAbove:'-',6],['inGrnd',r=>r.windows?r.sillsBelow:'-',7],['doors',r=>r.doors??'?',6],['doorGap',r=>r.doorGap??'?',8]];
    console.log(cols.map(([name,,w])=>name.padEnd(w)).join(''));
    for(const r of rows)console.log(cols.map(([,get,w])=>String(get(r)).padEnd(w)).join(''));
    console.log('low: invis rays that meet a face at both 0.30 m and 0.90 m. blocked: thru hits that reject a standing walker. Both remain in the raw counts.');
    console.log('For named gardens, terraces and their approaches, see EXTERIOR-NOTES.md#named-outdoor-spaces.');
    console.log(`${rows.length} College footprints in ${Math.round(performance.now()-started)} ms. seen: looked at by the earlier visual audit. invis/thru: rays stopped more than ${limits.gap} m before, or reaching, a drawn wall. wins -: no window can be told from the geometry. doors ?: this exterior draws its doors where they cannot be told apart.`);
  }
}
