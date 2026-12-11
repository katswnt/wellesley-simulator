// Every hand-built outdoor feature that carries its own height, against the ground under it.
// node tools/audit-feature-heights.mjs prints the table, flagged rows first;
//   --json [file] writes every row; --before FILE adds the gaps of an earlier run (its --json)
//   as the "old ground" column; --markdown prints the table for SURVEY-REBUILD.md.
// tests/feature-heights.test.mjs pins it: nothing may be flagged that is not listed, with its
// reason, in survey/feature-height-allowances.json, and a listed row must still need its place.
//
// Four sources:
//   set      survey/hand-set-heights.json: each literal height against the ground at its point.
//   footing  the walker's height wherever it leaves the ground (the hAt chain in dist/world.js:
//            stairs, landings, terraces, porches, paving patches), found on a 1 m lattice and
//            grouped into connected pieces.
//   door     every leaf of the shared door batch: its sill against the footing just outside,
//            and against the bare ground there.
//   sills    per College footprint, the window sills that stand in the ground.
// A height is flagged when it lies more than 0.25 m under the ground, or more than 0.6 m over it
// without being raised on purpose. A piece of footing is raised on purpose when a walker can step
// onto it from the ground somewhere along its rim (a stair, a ramp, a terrace with a way up).
// The lattice finds the pieces, but a 1 m lattice can step over a short flight's first tread, so the
// way up is walked finely: from each plain ground cell beside a piece to the piece cell next to it,
// every limits.rim metres, taking the largest rise met on the way and stopping at a rail or wall.
// A flight marked cut lies in a trench where the ground is not drawn, so it is not held to the
// ground above it: Jewett's, Founders Terrace's and Tower Court's flights run through banks, and
// Stone-Davis's north flight falls between beds held at its landing (stoneDavisTerrainCut).
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {geo} from '../dist/map-data.js';
import {buildWaterQuery,sampleGrid} from '../dist/swimming.js';
import {campusCollision} from '../dist/world.js';
import {contains,edgeDistance,extent} from '../dist/landscape-kit.js';
import {buildings} from '../dist/room-directory.js';
import {build,panes} from './exterior-checks.mjs';
import {campusStairs} from '../dist/campus-stairs.js';
import {carveGround} from '../dist/terrain.js';
import {slaterPavingPlan} from '../dist/slater-entry-site.js';
import {lakeHousePaving} from '../dist/lake-house-entry-site.js';
import {harrisStairPaving} from '../dist/harris-stair.js';
import {hayGroundCutContains} from '../dist/hay-amphitheater-site.js';
import {yardWallGroundCut,yardWallLawnHeight} from '../dist/yard-walls.js';
import {stoneDavisEntryPaving} from '../dist/stone-davis-site.js';

export const limits={under:.25,over:.6,differs:.03,lattice:1,reach:.6,rim:.05};
const terrain=(x,z)=>sampleGrid(geo.dem,x,z);
const read=name=>JSON.parse(readFileSync(new URL('../survey/'+name,import.meta.url),'utf8'));
const round=(v,d=2)=>+v.toFixed(d);

// The College building a point belongs to: the footprint it is in, or the nearest within 30 m.
const college=buildings.map(b=>({name:b.name,poly:geo.buildings[b.footprint].poly,box:extent(geo.buildings[b.footprint].poly)}));
const mapped=geo.buildings.map(b=>({name:b.name,poly:b.poly,box:extent(b.poly)})).filter(b=>b.name);
function nearest(x,z){
  let best=30,name=null;
  for(const list of [college,mapped]){
    for(const b of list){
      if(x<b.box[0]-best||x>b.box[2]+best||z<b.box[1]-best||z>b.box[3]+best)continue;
      const d=contains(b.poly,x,z)?0:edgeDistance(b.poly,x,z);
      if(d<best){best=d;name=b.name;}
    }
    if(name)return name;
  }
  return 'open ground';
}

// Heights that are meant to stand clear of the ground: a landing, a deck, a sill.
// A floor datum is not a height anything stands on outdoors: it may stand over a falling site.
const raisedKind=/landing|stair row|row after|stair head|\btop\b|deck|bridge|ramp|terrace|threshold|sill|tread|wall top|veranda|portico|station|rotunda|turn|datum/i;
const groundKind=/foot|lower landing|bottom landing|lowest|walk$|^walk|plaza|path|approach|grass|lawn/i;
// A flight marked cut is laid in a trench: the drawn ground is removed over it, as it is in
// front of the yard walls (dist/yard-walls.js), where the survey's ramp stands above the yard.
// Behind Stone-Davis's forecourt walls the lawn is drawn as a strip over the grid, which is held
// under it, so the survey's ramp across the wall's line is not the ground there either.
const cuts=campusStairs.filter(p=>p.cut);
const inCut=(x,z)=>hayGroundCutContains(x,z)||yardWallGroundCut(x,z)||yardWallLawnHeight(x,z)!==null||harrisStairPaving(x,z)||lakeHousePaving(x,z)||stoneDavisEntryPaving(x,z)||cuts.some(p=>{
  const a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,v=-a*p.dz+b*p.dx;
  return s>=p.rows[0][0]-.5&&s<=p.rows.at(-1)[0]+.5&&Math.abs(v)<=p.width/2+.5;
});
function setRows(){
  return read('hand-set-heights.json').map(r=>{
    const gap=r.y-terrain(r.x,r.z),raised=raisedKind.test(r.what)&&!groundKind.test(r.what);
    return {source:'set',building:r.site,feature:r.what,x:r.x,z:r.z,height:r.y,gap:round(gap),raised,cut:inCut(r.x,r.z),where:r.file.replace('dist/','')+':'+r.line};
  });
}

// The largest rise a walker takes going straight from plain ground at (ax, az) to footing at
// (bx, bz), read every limits.rim metres; Infinity where a rail or wall stands in the way.
function climb(rules,ax,az,bx,bz){
  const n=Math.ceil(Math.hypot(bx-ax,bz-az)/limits.rim);
  let last=rules.hAt(ax,az),most=0;
  for(let k=1;k<=n;k++){
    const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n,h=rules.hAt(x,z);
    if(rules.solid(x,z,0,Math.max(h,last)))return Infinity;
    most=Math.max(most,Math.abs(h-last));last=h;
  }
  return most;
}
function footingRows(rules,ground){
  const [west,north,east,south]=geo.bounds,step=limits.lattice,cols=Math.floor((east-west-8)/step),rows=Math.floor((south-north-8)/step);
  const kind=new Uint8Array(cols*rows),gap=new Float32Array(cols*rows),at=i=>[west+4+(i%cols)*step,north+4+Math.floor(i/cols)*step];
  for(let i=0;i<kind.length;i++){
    const [x,z]=at(i),g=ground(x,z),h=rules.hAt(x,z);
    if(Math.abs(h-g)<=limits.differs)continue;
    gap[i]=h-g;kind[i]=rules.solid(x,z,0,h)?2:1;
  }
  const seen=new Uint8Array(kind.length),out=[];
  for(let start=0;start<kind.length;start++){
    if(kind[start]!==1||seen[start])continue;
    const cells=[start];seen[start]=1;
    let low=start,high=start,meets=Infinity,sx=0,sz=0,deepest=0;
    for(let n=0;n<cells.length;n++){
      const i=cells[n],c=i%cols,r=Math.floor(i/cols);
      const [x,z]=at(i);sx+=x;sz+=z;
      if(gap[i]<gap[low])low=i;
      if(gap[i]>gap[high])high=i;
      if(gap[i]<deepest&&!inCut(x,z))deepest=gap[i];
      for(let dc=-1;dc<=1;dc++)for(let dr=-1;dr<=1;dr++){
        if(!dc&&!dr)continue;
        const cc=c+dc,rr=r+dr;
        if(cc<0||rr<0||cc>=cols||rr>=rows)continue;
        const j=rr*cols+cc;
        if(kind[j]===1){if(!seen[j]){seen[j]=1;cells.push(j);}continue;}
        if(kind[j]===2||(dc&&dr))continue;
        // Plain ground beside the piece: the step a walker takes onto it.
        const [nx,nz]=at(j);
        if(rules.solid(nx,nz,0,ground(nx,nz)))continue;
        meets=Math.min(meets,climb(rules,nx,nz,x,z));
      }
    }
    if(cells.length<2)continue;
    const cx=sx/cells.length,cz=sz/cells.length,[lx,lz]=at(low),[hx,hz]=at(high);
    out.push({source:'footing',building:nearest(cx,cz),feature:'footing off the ground, '+cells.length+' m²',x:round(cx,1),z:round(cz,1),area:cells.length,
      low:round(gap[low]),lowAt:[lx,lz],open:round(deepest),high:round(gap[high]),highAt:[hx,hz],meets:Number.isFinite(meets)?round(meets):null,
      gap:round(-deepest>limits.under?deepest:gap[high]),raised:meets<=limits.under});
  }
  return out;
}

function doorRows(built,rules){
  const batch=built.shared.doors,out=[];
  for(const [start] of batch?.quads||[]){
    const o=start*9,p=batch.pos,c=[[0,1,2],[3,4,5],[6,7,8],[15,16,17]].map(k=>k.map(j=>p[o+j])).sort((m,n)=>m[1]-n[1]);
    const [a,b]=c,width=Math.hypot(b[0]-a[0],b[2]-a[2]);
    if(width<.3||Math.abs(a[1]-b[1])>.05||c[2][1]-a[1]<1.2)continue;
    const owner=batch.owner[start],poly=geo.buildings[owner]?.poly,mx=(a[0]+b[0])/2,mz=(a[2]+b[2])/2,ux=(b[0]-a[0])/width,uz=(b[2]-a[2])/width;
    // Outside is the side of the leaf a walker can stand on; failing that, the side not in its footprint.
    let nx=uz,nz=-ux;
    const open=k=>!rules.solid(mx+nx*k*limits.reach,mz+nz*k*limits.reach,0,rules.hAt(mx+nx*k*limits.reach,mz+nz*k*limits.reach));
    if(open(1)!==open(-1)?open(-1):poly&&contains(poly,mx+nx*.7,mz+nz*.7)&&!contains(poly,mx-nx*.7,mz-nz*.7)){nx=-nx;nz=-nz;}
    const ox=mx+nx*limits.reach,oz=mz+nz*limits.reach,feet=rules.hAt(ox,oz);
    out.push({source:'door',building:geo.buildings[owner]?.name||nearest(mx,mz),feature:'door leaf '+round(width,1)+' m wide',x:round(mx,1),z:round(mz,1),height:round(a[1]),
      gap:round(a[1]-feet),ground:round(a[1]-terrain(ox,oz)),raised:false});
  }
  // The two leaves of a pair, and a door drawn twice, are one row.
  return out.filter((d,i)=>!out.some((e,j)=>j<i&&e.building===d.building&&Math.hypot(e.x-d.x,e.z-d.z)<1.6&&Math.abs(e.height-d.height)<.05));
}

function sillRows(built){
  const worst=new Map();
  for(const w of panes(built)){
    const depth=Math.min(w.sill-terrain(w.a[0],w.a[2]),w.sill-terrain(w.b[0],w.b[2]));
    if(depth>=-.05)continue;
    const row=worst.get(w.owner)||worst.set(w.owner,{count:0,gap:0}).get(w.owner);
    row.count++;
    if(depth<row.gap)Object.assign(row,{gap:depth,x:(w.a[0]+w.b[0])/2,z:(w.a[2]+w.b[2])/2,height:w.sill});
  }
  return [...worst].map(([owner,r])=>({source:'sills',building:geo.buildings[owner]?.name||nearest(r.x,r.z),feature:r.count+' window sill'+(r.count>1?'s':'')+' in the ground; the deepest',
    x:round(r.x,1),z:round(r.z,1),height:round(r.height),count:r.count,gap:round(r.gap),raised:false}));
}

const sameSpot=(a,b,within)=>Math.hypot(a.x-b.x,a.z-b.z)<=within;
export function allowanceFor(row,allowances){
  return allowances.find(a=>a.source===row.source&&a.building===row.building&&sameSpot(a,row,a.within??3));
}
let result;
export function featureHeights(){
  if(result)return result;
  // The shore-carved lawn under this porch is nearly 3 m below the source DEM.
  // Use its in-game ground for both the footing and the neighboring cells it meets.
  const [west,north,east,south]=extent(slaterPavingPlan.flat()),margin=limits.lattice;
  const carved=carveGround(geo.dem,buildWaterQuery(geo)).grid;
  const footingGround=(x,z)=>x>=west-margin&&x<=east+margin&&z>=north-margin&&z<=south+margin?sampleGrid(carved,x,z):terrain(x,z);
  const rules=campusCollision(footingGround),built=build();
  const rows=[...setRows(),...footingRows(rules,footingGround),...doorRows(built,rules),...sillRows(built)];
  const allowances=read('feature-height-allowances.json');
  for(const row of rows){
    // Under the ground counts only where the ground is drawn: not in the trench of a cut flight.
    // A door is also held to the bare ground before it, so one that stands in a trench with its stair is caught.
    const under=row.source==='footing'?row.open<-limits.under:row.source==='door'?Math.min(row.gap,row.ground)<-limits.under:row.gap<-limits.under&&!row.cut;
    const over=row.source==='footing'?row.high>limits.over&&!row.raised:row.gap>limits.over&&!row.raised;
    row.fault=under?'under':over?'over':null;
    row.allowed=row.fault?allowanceFor(row,allowances)?.reason??null:null;
  }
  const unused=allowances.filter(a=>!rows.some(r=>r.fault&&allowanceFor(r,[a])));
  return result={limits,rows,flagged:rows.filter(r=>r.fault&&!r.allowed),left:rows.filter(r=>r.fault&&r.allowed),unused};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {rows,flagged,left,unused}=featureHeights(),arg=name=>{const i=process.argv.indexOf(name);return i>0?process.argv[i+1]||true:null;};
  const before=typeof arg('--before')==='string'?JSON.parse(readFileSync(arg('--before'),'utf8')).rows:null;
  for(const row of rows){
    const old=before?.filter(b=>b.source===row.source&&b.building===row.building&&sameSpot(b,row,row.source==='footing'?4:.6))
      .sort((a,b)=>Math.hypot(a.x-row.x,a.z-row.z)-Math.hypot(b.x-row.x,b.z-row.z))[0];
    row.old=old?(row.source==='footing'?[old.low,old.high]:old.gap):null;
  }
  if(arg('--json')){
    const text=JSON.stringify({limits,rows,flagged:flagged.length,left:left.length},null,1);
    if(typeof arg('--json')==='string')writeFileSync(arg('--json'),text);else console.log(text);
  }else{
    const signed=v=>v===null||v===undefined?'':Array.isArray(v)?v.map(signed).join(' to '):(v>0?'+':'')+v.toFixed(2);
    const order=r=>(r.fault&&!r.allowed?0:r.fault?1:2);
    const shown=rows.filter(r=>arg('--all')||r.fault).sort((a,b)=>order(a)-order(b)||a.building.localeCompare(b.building)||a.source.localeCompare(b.source)||a.x-b.x);
    const cells=r=>[r.building,r.source,r.feature+(r.where?' ('+r.where+')':''),r.x+', '+r.z,signed(r.old),signed(r.source==='footing'?[r.low,r.high]:r.gap),r.fault?(r.allowed?'left: '+r.allowed:r.fault.toUpperCase()):''];
    const head=['building','source','feature','x, z','old gap','new gap','flag'];
    if(arg('--markdown')){
      console.log('| '+head.join(' | ')+' |\n|'+head.map(()=>'---').join('|')+'|');
      for(const r of shown)console.log('| '+cells(r).join(' | ')+' |');
    }else{
      const widths=[34,8,58,16,16,16,0];
      console.log(head.map((h,i)=>h.padEnd(widths[i])).join(''));
      for(const r of shown)console.log(cells(r).map((c,i)=>String(c).slice(0,widths[i]?widths[i]-1:200).padEnd(widths[i])).join(''));
    }
    console.log(`${rows.length} heights: ${flagged.length} flagged, ${left.length} left with a reason, ${unused.length} allowances no longer needed.`);
    console.log(`Gap is the feature less the ground (m). Flagged: more than ${limits.under} m under, or more than ${limits.over} m over without a way up from the ground.`);
  }
}
