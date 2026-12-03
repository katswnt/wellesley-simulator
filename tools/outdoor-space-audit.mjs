// Outdoor-space audit: where does the walkable campus disagree with public building
// outlines about what is ground and what is roof?
//
//   node tools/outdoor-space-audit.mjs --cache /tmp/wellesley-outdoor-audit
//
// For every College footprint the audit lays three public outline layers (MassGIS
// Building Structures, the College's building layer and OpenStreetMap) over the
// model as the player meets it: the game's own collision and the roofs it draws.
// It reports, largest first,
//   filled    ground a public outline leaves open and the model makes solid;
//   left-out  roof a public outline shows where the model has open sky and ground;
//   opening   enclosed courts in a public outline, and whether the model keeps them.
// A roof outline cannot say whether somebody can walk beneath it, so a "left-out"
// row is a question for the aerial and a ground view, never an answer.
//
// Options
//   --cache DIR     where the public layers are downloaded and reused (default above)
//   --refresh       download them again
//   --offline FILE  read outlines from a fixture (tests/fixtures/outdoor-spaces/outlines.json) instead
//   --register FILE the review register (default tests/fixtures/outdoor-spaces/reviewed.json)
//   --only a,b      audit only these footprint keys or indices
//   --json FILE     full result
//   --markdown      print the differences as a Markdown table with source and aerial links
//   --check         exit 1 if any difference is not in the review register
//   --views         print a standing view of each difference for tools/dev/shoot.mjs
//   --svg DIR       one labelled line drawing per footprint with a finding (vector data only)
//   --aerial DIR    spring 2025 MassGIS tiles with the same outlines over them, as local HTML
//                   pages. DIR must be outside the repository: no photograph is ever committed.
//   --write-fixture FILE   save the outlines the offline test needs
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,relative,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {cleanSurveys} from '../dist/survey-clean.js';
import {campusCollision} from '../dist/world.js';
import {buildCampus} from '../dist/campus-buildings.js';
import {buildings as directory} from '../dist/room-directory.js';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const AGENT='campus-footprint-audit/1.0';
export const services={
  massgis:'https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/Building_Structures/FeatureServer/0',
  college:'https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services/Wellesley_College_Buildings/FeatureServer/0',
  osm:'https://overpass-api.de/api/interpreter',
  aerial:'https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Aerial_Imagery_2025/MapServer',
};
// cell: grid spacing. open: half-width, in cells, of the square that a difference must
// contain to count, so strips narrower than (2*open+1)*cell = 3.5 m (eaves, a registration
// slip) drop out. area: smallest difference reported. margin: ground kept around a footprint.
// shift: how far, in cells, an outline layer may slide to register with the model.
export const defaults={cell:.5,open:3,area:20,margin:16,shift:8,headroom:2.2};
export const layers=['massgis','college','osm'];
// The College layer is a copy of the state roofprints with building names added, so the
// two count as one lineage when asking how many independent sources agree.
export const lineage={massgis:'state',college:'state',osm:'osm'};

// ---------------------------------------------------------------- coordinates
const K=Math.PI/180;
export const project=(lon,lat,origin=geo.origin)=>[(lon-origin[0])*111320*Math.cos(origin[1]*K),(origin[1]-lat)*111132];
export const unproject=(x,z,origin=geo.origin)=>[origin[0]+x/(111320*Math.cos(origin[1]*K)),origin[1]-z/111132];
const mercator=(lon,lat,level)=>{
  const n=256*2**level,s=Math.sin(lat*K);
  return [(lon+180)/360*n,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n];
};

// ---------------------------------------------------------------- public layers
const round2=v=>Math.round(v*100)/100;
const ring=points=>{
  const out=points.map(([lon,lat])=>project(lon,lat).map(round2));
  const a=out[0],b=out.at(-1);
  if(out.length>1&&a[0]===b[0]&&a[1]===b[1])out.pop();
  return out;
};
// The public Overpass servers answer 429, 502 or 504 when busy: wait and ask again, twice.
async function get(url,options,tries=3){
  const res=await fetch(url,{...options,headers:{'user-agent':AGENT,...options?.headers}});
  if(!res.ok&&tries>1&&(res.status===429||res.status>=500)){
    await new Promise(done=>setTimeout(done,15000));
    return get(url,options,tries-1);
  }
  if(!res.ok)throw new Error(`${res.status} ${res.statusText}: ${url.slice(0,120)}`);
  return res;
}
function campusBox(){
  const [w,n,e,s]=geo.bounds,[lon0,lat0]=unproject(w,s),[lon1,lat1]=unproject(e,n);
  return [lon0,lat0,lon1,lat1].map(v=>+v.toFixed(5));
}
async function arcgis(base,where,box){
  const features=[];
  for(let offset=0;;){
    const q=new URLSearchParams({where,outFields:'*',outSR:'4326',geometryPrecision:'7',f:'geojson',resultOffset:String(offset),orderByFields:'OBJECTID'});
    if(box){q.set('geometry',box.join(','));q.set('geometryType','esriGeometryEnvelope');q.set('inSR','4326');q.set('spatialRel','esriSpatialRelIntersects');}
    const page=await (await get(`${base}/query?${q}`)).json();
    if(page.error)throw new Error(JSON.stringify(page.error));
    features.push(...page.features);
    if(!page.exceededTransferLimit&&!page.properties?.exceededTransferLimit)break;
    offset+=page.features.length;
  }
  const info=await (await get(`${base}?f=json`)).json();
  return {features,lastEdit:info.editingInfo?.dataLastEditDate??null,name:info.name};
}
export async function download(cache,refresh=false){
  mkdirSync(cache,{recursive:true});
  const file=join(cache,'outlines-raw.json');
  if(existsSync(file)&&!refresh)return JSON.parse(readFileSync(file,'utf8'));
  const box=campusBox(),[w,s,e,n]=box;
  const query=`[out:json][timeout:90];(way["building"](${s},${w},${n},${e});relation["building"](${s},${w},${n},${e});way["building:part"](${s},${w},${n},${e}););out meta geom;`;
  const raw={fetched:new Date().toISOString(),box,services,
    massgis:await arcgis(services.massgis,'1=1',box),
    college:await arcgis(services.college,'1=1'),
    osm:await (await get(services.osm,{method:'POST',body:new URLSearchParams({data:query})})).json()};
  writeFileSync(file,JSON.stringify(raw));
  return raw;
}
// One record per polygon: {layer,id,name,date,basis,rings:[outer,...holes]} in map metres.
export function outlines(raw){
  const out=[];
  for(const layer of ['massgis','college'])for(const f of raw[layer].features){
    if(!f.geometry)continue;
    const p=f.properties,polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
    for(const rings of polys)out.push({layer,id:p.STRUCT_ID,name:(p.BldgName||'').trim()||undefined,date:String(p.SOURCEDATE||''),
      basis:[p.SOURCETYPE,p.SOURCEDATA].filter(Boolean).join(', '),edit:(p.EDIT_DATE||'').trim()||undefined,rings:rings.map(ring)});
  }
  const points=g=>g.map(p=>[p.lon,p.lat]);
  for(const e of raw.osm.elements){
    const tags=e.tags||{},meta={layer:'osm',name:tags.name,date:e.timestamp?.slice(0,10),basis:`version ${e.version}`,
      roofOnly:tags.building==='roof'||tags['building:part']==='roof'||undefined};
    if(e.type==='way'&&e.geometry?.length>3)out.push({...meta,id:`way/${e.id}`,rings:[ring(points(e.geometry))]});
    if(e.type==='relation'){
      const part=role=>e.members.filter(m=>m.role===role&&m.geometry?.length>3).map(m=>ring(points(m.geometry)));
      const inner=part('inner');
      for(const outer of part('outer'))out.push({...meta,id:`relation/${e.id}`,rings:[outer,...inner.filter(h=>inside(outer,...h[0]))]});
    }
  }
  return {fetched:raw.fetched,osmBase:raw.osm.osm3s?.timestamp_osm_base,massgisLastEdit:stamp(raw.massgis.lastEdit),collegeLastEdit:stamp(raw.college.lastEdit),outlines:out};
}
const stamp=ms=>ms?new Date(ms).toISOString().slice(0,10):null;

// ---------------------------------------------------------------- grids
export function inside(poly,x,z){
  let c=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];
    if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))c=!c;
  }
  return c;
}
const extent=rings=>{
  const box=[Infinity,Infinity,-Infinity,-Infinity];
  for(const r of rings)for(const [x,z] of r){box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],z);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],z);}
  return box;
};
const touches=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
function makeGrid(box,cell){
  const x0=Math.floor(box[0]/cell)*cell,z0=Math.floor(box[1]/cell)*cell,nx=Math.ceil((box[2]-x0)/cell),nz=Math.ceil((box[3]-z0)/cell);
  return {x0,z0,nx,nz,cell,size:nx*nz,x:i=>x0+(i+.5)*cell,z:j=>z0+(j+.5)*cell};
}
// Even-odd fill of one polygon (outer ring and holes), OR-ed into mask.
function fill(mask,g,rings,value=1){
  const box=extent(rings),j0=Math.max(0,Math.floor((box[1]-g.z0)/g.cell-.5)),j1=Math.min(g.nz-1,Math.ceil((box[3]-g.z0)/g.cell-.5));
  for(let j=j0;j<=j1;j++){
    const z=g.z(j),xs=[];
    for(const r of rings)for(let i=0,k=r.length-1;i<r.length;k=i++){
      const a=r[i],b=r[k];
      if((a[1]>z)!==(b[1]>z))xs.push(a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]));
    }
    xs.sort((a,b)=>a-b);
    for(let k=0;k+1<xs.length;k+=2){
      const i0=Math.max(0,Math.ceil((xs[k]-g.x0)/g.cell-.5)),i1=Math.min(g.nx-1,Math.floor((xs[k+1]-g.x0)/g.cell-.5));
      for(let i=i0;i<=i1;i++)mask[j*g.nx+i]=value;
    }
  }
}
function shifted(mask,g,di,dj){
  if(!di&&!dj)return mask;
  const out=new Uint8Array(g.size);
  for(let j=0;j<g.nz;j++){
    const sj=j-dj;if(sj<0||sj>=g.nz)continue;
    for(let i=0;i<g.nx;i++){const si=i-di;if(si>=0&&si<g.nx)out[j*g.nx+i]=mask[sj*g.nx+si];}
  }
  return out;
}
// Square erosion (keep=1) or dilation (keep=0) by k cells, in two passes.
function morph(mask,g,k,erode){
  const pass=(src,step,count,lines)=>{
    const out=new Uint8Array(g.size);
    for(let l=0;l<lines;l++)for(let p=0;p<count;p++){
      let v=erode?1:0;
      for(let d=-k;d<=k&&v===(erode?1:0);d++){
        const q=p+d,s=q<0||q>=count?0:src[step===1?l*g.nx+q:q*g.nx+l];
        if(erode?!s:s)v=erode?0:1;
      }
      out[step===1?l*g.nx+p:p*g.nx+l]=v;
    }
    return out;
  };
  return pass(pass(mask,1,g.nx,g.nz),g.nx,g.nz,g.nx);
}
const opened=(mask,g,k)=>morph(morph(mask,g,k,true),g,k,false);
function components(mask,g){
  const seen=new Uint8Array(g.size),out=[];
  for(let start=0;start<g.size;start++){
    if(!mask[start]||seen[start])continue;
    const cells=[start];seen[start]=1;
    for(let n=0;n<cells.length;n++){
      const c=cells[n],i=c%g.nx;
      for(const d of [i>0?-1:0,i<g.nx-1?1:0,-g.nx,g.nx]){
        const q=c+d;
        if(d&&q>=0&&q<g.size&&mask[q]&&!seen[q]){seen[q]=1;cells.push(q);}
      }
    }
    out.push(cells);
  }
  return out;
}
// Open cells of a layer that cannot reach the edge of the window: enclosed courts.
function enclosed(roof,g){
  const out=new Uint8Array(g.size).fill(1),queue=[];
  for(let c=0;c<g.size;c++)if(roof[c])out[c]=0;
  const push=c=>{if(out[c]){out[c]=0;queue.push(c);}};
  for(let i=0;i<g.nx;i++){push(i);push((g.nz-1)*g.nx+i);}
  for(let j=0;j<g.nz;j++){push(j*g.nx);push(j*g.nx+g.nx-1);}
  for(let n=0;n<queue.length;n++){
    const c=queue[n],i=c%g.nx;
    if(i>0)push(c-1);if(i<g.nx-1)push(c+1);if(c>=g.nx)push(c-g.nx);if(c<g.size-g.nx)push(c+g.nx);
  }
  return out;
}
// The widest square that fits inside a set of cells, as a width in metres.
function width(cells,g){
  let mask=new Uint8Array(g.size),n=0;
  for(const c of cells)mask[c]=1;
  while(n<60){const next=morph(mask,g,1,true);if(!next.some(Boolean))break;mask=next;n++;}
  return (2*n+1)*g.cell;
}

// ---------------------------------------------------------------- the model as played
// The ground the game stands buildings and the player on: the elevation grid with its
// shore and Founders terrace shaping, not the raw grid.
const terrain=buildTerrain(new T.Scene(),geo).groundHeight;
// Every roof and floor triangle the campus draws, as the highest drawn surface over each
// half-metre of the map. Walls are vertical and add nothing.
function drawnTops(cell=.5){
  const previous=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  const scene=new T.Scene();
  try{cleanSurveys(geo.buildings,terrain);buildCampus(scene,geo,terrain);}finally{globalThis.document=previous;}
  scene.updateMatrixWorld(true);
  const [w,n,e,s]=geo.bounds,g=makeGrid([w,n,e,s],cell),top=new Float32Array(g.size).fill(-1e9);
  const v=new T.Vector3(),p=[0,0,0,0,0,0,0,0,0];
  scene.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||!o.geometry?.attributes.position)return;
    const pos=o.geometry.attributes.position,index=o.geometry.index,count=index?index.count:pos.count;
    for(let t=0;t+2<count;t+=3){
      for(let k=0;k<3;k++){
        v.fromBufferAttribute(pos,index?index.getX(t+k):t+k).applyMatrix4(o.matrixWorld);
        p[k*3]=v.x;p[k*3+1]=v.y;p[k*3+2]=v.z;
      }
      const [ax,ay,az,bx,by,bz,cx,cy,cz]=p,det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
      if(Math.abs(det)<1e-3)continue;
      const i0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-g.x0)/cell-.5)),i1=Math.min(g.nx-1,Math.floor((Math.max(ax,bx,cx)-g.x0)/cell-.5));
      const j0=Math.max(0,Math.ceil((Math.min(az,bz,cz)-g.z0)/cell-.5)),j1=Math.min(g.nz-1,Math.floor((Math.max(az,bz,cz)-g.z0)/cell-.5));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
        const x=g.x(i),z=g.z(j),l1=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/det,l2=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/det,l3=1-l1-l2;
        if(l1<0||l2<0||l3<0)continue;
        const y=l1*ay+l2*by+l3*cy,c=j*g.nx+i;
        if(y>top[c])top[c]=y;
      }
    }
  });
  return (x,z)=>{
    const i=Math.floor((x-g.x0)/cell),j=Math.floor((z-g.z0)/cell);
    return i<0||j<0||i>=g.nx||j>=g.nz?-1e9:top[j*g.nx+i];
  };
}
let played;
export function model(){
  if(played)return played;
  const topAt=drawnTops(),rules=campusCollision(terrain),all=rules.walkingGeo.buildings;
  const footprints=new Map();
  for(const b of directory){
    if(!footprints.has(b.footprint))footprints.set(b.footprint,[]);
    footprints.get(b.footprint).push(b.id);
  }
  return played={geo,rules,topAt,footprints,
    // Collision polygons: the mapped footprints first, then the blocks added by hand.
    solids:all.map((b,i)=>({index:i,mapped:i<geo.buildings.length,name:b.name||b.hall,rings:[b.poly,...b.holes||[]],box:extent([b.poly])}))};
}

// ---------------------------------------------------------------- one footprint
function describe(cells,g){
  let sx=0,sz=0,box=[Infinity,Infinity,-Infinity,-Infinity];
  for(const c of cells){
    const x=g.x(c%g.nx),z=g.z(Math.floor(c/g.nx));
    sx+=x;sz+=z;box=[Math.min(box[0],x),Math.min(box[1],z),Math.max(box[2],x),Math.max(box[3],z)];
  }
  // A point of the patch nearest its centroid, so the label always lies on the patch.
  const cx=sx/cells.length,cz=sz/cells.length;let best=cells[0],d=Infinity;
  for(const c of cells){const q=(g.x(c%g.nx)-cx)**2+(g.z(Math.floor(c/g.nx))-cz)**2;if(q<d){d=q;best=c;}}
  const half=g.cell/2;
  return {area:+(cells.length*g.cell*g.cell).toFixed(1),width:width(cells,g),at:[+g.x(best%g.nx).toFixed(1),+g.z(Math.floor(best/g.nx)).toFixed(1)],
    box:[box[0]-half,box[1]-half,box[2]+half,box[3]+half].map(v=>+v.toFixed(1))};
}
const share=(cells,mask)=>+(cells.reduce((n,c)=>n+(mask[c]?1:0),0)/cells.length).toFixed(2);

export function auditFootprint(index,sources,options={}){
  const o={...defaults,...options},{rules,topAt,solids,footprints}=model(),own=solids[index];
  const box=[own.box[0]-o.margin,own.box[1]-o.margin,own.box[2]+o.margin,own.box[3]+o.margin],g=makeGrid(box,o.cell);
  // The model's own outlines in this window.
  const mapped=new Uint8Array(g.size),ownMask=new Uint8Array(g.size),outlined=new Uint8Array(g.size);
  for(const s of solids){
    if(!touches(s.box,box))continue;
    fill(outlined,g,s.rings);
    if(s.mapped)fill(mapped,g,s.rings);
    if(s.index===index)fill(ownMask,g,s.rings);
  }
  // Each public layer, slid to its best registration with the mapped outlines.
  const near=sources.filter(s=>touches(extent(s.rings),box)),seen={},mappedCells=[];
  for(let c=0;c<g.size;c++)if(mapped[c])mappedCells.push(c);
  for(const layer of layers){
    const polys=near.filter(s=>s.layer===layer);
    let roof=new Uint8Array(g.size);
    for(const s of polys)fill(roof,g,s.rings);
    const overlap=(di,dj)=>{
      let n=0;
      for(const c of mappedCells){const i=c%g.nx-di,j=Math.floor(c/g.nx)-dj;if(i>=0&&j>=0&&i<g.nx&&j<g.nz&&roof[j*g.nx+i])n++;}
      return n;
    };
    let best=[0,0],most=overlap(0,0);
    for(let dj=-o.shift;dj<=o.shift;dj++)for(let di=-o.shift;di<=o.shift;di++){
      const n=overlap(di,dj);
      if(n>most||(n===most&&Math.hypot(di,dj)<Math.hypot(...best))){most=n;best=[di,dj];}
    }
    const covers=share(mappedCells.filter(c=>ownMask[c]),shifted(roof,g,...best));
    // A layer with almost nothing under this footprint has no record of it; it is not
    // evidence that the whole building is open ground.
    seen[layer]={polys,tried:sources.some(s=>s.layer===layer),present:covers>=.2,covers,shift:best.map(v=>+(v*o.cell).toFixed(1)),roof:shifted(roof,g,...best),raw:roof};
  }
  // What the player meets: solid ground, walkable ground under a drawn roof, or open sky.
  const cared=new Uint8Array(g.size);
  for(let c=0;c<g.size;c++)cared[c]=outlined[c]||layers.some(l=>seen[l].roof[c])?1:0;
  const zone=morph(cared,g,3,false),solid=new Uint8Array(g.size),sky=new Uint8Array(g.size),roofed=new Uint8Array(g.size);
  for(let c=0;c<g.size;c++){
    if(!zone[c])continue;
    const x=g.x(c%g.nx),z=g.z(Math.floor(c/g.nx)),feet=rules.hAt(x,z);
    if(outlined[c]&&rules.solid(x,z,0,feet))solid[c]=1;
    else if(topAt(x,z)-feet>=o.headroom)roofed[c]=1;
    else sky[c]=1;
  }
  const nearOwn=morph(ownMask,g,Math.round(8/o.cell),false);
  // This footprint and the hand-built blocks around it. A neighbour's mapped footprint is
  // left to its own row; the College layer, which holds College buildings only, would
  // otherwise call every neighbour open ground.
  const mine=new Uint8Array(g.size);
  for(let c=0;c<g.size;c++)mine[c]=ownMask[c]||(outlined[c]&&!mapped[c])?1:0;
  const base=geo.buildings[index]?.structureId?'state':'osm';
  const filledVotes=new Uint8Array(g.size),leftVotes=new Uint8Array(g.size),per={};
  for(const layer of layers){
    const s=seen[layer];if(!s.present)continue;
    const filled=new Uint8Array(g.size),left=new Uint8Array(g.size);
    for(let c=0;c<g.size;c++){
      if(solid[c]&&!s.roof[c])filled[c]=1;
      if(sky[c]&&s.roof[c])left[c]=1;
    }
    per[layer]={filled:opened(filled,g,o.open),left:opened(left,g,o.open),courts:enclosed(s.roof,g)};
    for(let c=0;c<g.size;c++){filledVotes[c]+=per[layer].filled[c];leftVotes[c]+=per[layer].left[c];}
  }
  const findings=[];
  const collect=(kind,votes)=>{
    for(const cells of components(votes,g)){
      if(cells.length*o.cell*o.cell<o.area)continue;
      if(!cells.some(c=>nearOwn[c])||(kind==='filled'&&share(cells,mine)<.5))continue;
      const by={},ids=new Set();
      for(const layer of layers){
        if(!per[layer])continue;
        by[layer]=share(cells,per[layer][kind==='filled'?'filled':'left']);
      }
      const d=describe(cells,g);
      // Which public records speak for this patch: for "left-out" the outlines that cover it,
      // for "filled" the outlines that stand beside it.
      for(const s of near){
        if(!per[s.layer]||!by[s.layer])continue;
        const sh=seen[s.layer].shift,[x,z]=[d.at[0]-sh[0],d.at[1]-sh[1]];
        const hit=kind==='left-out'?inside(s.rings[0],x,z)&&!s.rings.slice(1).some(h=>inside(h,x,z)):touches(extent(s.rings),[d.box[0]-sh[0]-2,d.box[1]-sh[1]-2,d.box[2]-sh[0]+2,d.box[3]-sh[1]+2]);
        if(hit)ids.add(`${s.layer}:${s.id}`);
      }
      const agree=new Set(layers.filter(l=>by[l]>=.5).map(l=>lineage[l]));
      findings.push({kind,...d,by,lineages:[...agree].sort(),
        // In a "filled" patch: is the open ground an enclosed court in that layer, or a recess open to the outside?
        court:kind==='filled'?layers.filter(l=>per[l]&&by[l]>=.5&&share(cells,per[l].courts)>=.5):undefined,
        attached:kind==='left-out'?cells.some(c=>morph1(ownMask,g,c)):undefined,
        mappedSolid:share(cells,mapped),handBlock:share(cells,outlined)-share(cells,mapped)>0?+(share(cells,outlined)-share(cells,mapped)).toFixed(2):0,
        records:[...ids].sort(),cells});
    }
  };
  collect('filled',filledVotes);collect('left-out',leftVotes);
  for(const f of findings){
    // A bay drawn a few metres along the wall in one outline shows up as a filled patch
    // beside a left-out patch of about the same size: displacement, not omission.
    f.displaced=findings.some(q=>q.kind!==f.kind&&Math.hypot(q.at[0]-f.at[0],q.at[1]-f.at[1])<15&&q.area>f.area*.4&&q.area<f.area*2.5&&layers.some(l=>f.by[l]>=.5&&q.by[l]>=.5))||undefined;
    const block=f.handBlock>=.5,other=f.lineages.filter(l=>l!==base);
    f.reading=block?'a block added by hand stands outside every outline that disagrees'
      :f.lineages.length>1?'every lineage disagrees with the model'
      :other.length?`the ${other[0]==='state'?'state roofprint':'OpenStreetMap outline'} disagrees with the ${base==='state'?'state roofprint':'OpenStreetMap outline'} the model was built on`
      :`only the model's own base (${base}) disagrees: the model departs from the outline it was built on`;
    f.stale=!block&&base==='state'&&f.lineages.join()==='osm'||undefined;
  }
  // Enclosed courts in any layer, and what the model does with them.
  const openings=[];
  const courtVotes=new Uint8Array(g.size);
  for(const layer of layers)if(per[layer])for(let c=0;c<g.size;c++)courtVotes[c]|=per[layer].courts[c];
  for(const cells of components(opened(courtVotes,g,1),g)){
    if(cells.length*o.cell*o.cell<o.area||!cells.some(c=>nearOwn[c]))continue;
    openings.push({kind:'opening',...describe(cells,g),by:Object.fromEntries(layers.filter(l=>per[l]).map(l=>[l,share(cells,per[l].courts)])),
      walkable:+(1-share(cells,solid)).toFixed(2),underRoof:share(cells,roofed),cells});
  }
  // The model's own holes, and whether collision and drawing honour them.
  const holes=(geo.buildings[index]?.holes||[]).map(h=>{
    const m=new Uint8Array(g.size);fill(m,g,[h]);
    const cells=[];for(let c=0;c<g.size;c++)if(m[c])cells.push(c);
    return {kind:'model-hole',...describe(cells,g),walkable:+(1-share(cells,solid)).toFixed(2),underRoof:share(cells,roofed),
      by:Object.fromEntries(layers.filter(l=>seen[l].present).map(l=>[l,+(1-share(cells,seen[l].roof)).toFixed(2)]))};
  });
  const rank=f=>f.area*(f.lineages.length>1?2:1)*(f.court?.length?1.5:1)*(f.displaced?.3:1)*(f.stale?.25:1);
  findings.sort((a,b)=>rank(b)-rank(a));
  const key=(footprints.get(index)||[`footprint-${index}`]).join('+');
  findings.forEach((f,n)=>{f.id=`${key}#${n+1}`;f.score=Math.round(rank(f));});
  return {key,footprint:index,name:geo.buildings[index]?.name||directory.filter(b=>b.footprint===index).map(b=>b.name).join(' / ')||key,base,grid:g,
    layers:Object.fromEntries(layers.filter(l=>seen[l].tried).map(l=>[l,{present:seen[l].present,tried:true,covers:seen[l].covers,shift:seen[l].shift,
      records:seen[l].polys.filter(s=>s.rings[0].some(p=>inside(own.rings[0],p[0]+seen[l].shift[0],p[1]+seen[l].shift[1]))||own.rings[0].some(p=>inside(s.rings[0],p[0]-seen[l].shift[0],p[1]-seen[l].shift[1])))
        .map(s=>({id:s.id,name:s.name,date:s.date,basis:s.basis,edit:s.edit,holes:s.rings.length-1,points:s.rings[0].length}))}])),
    findings,openings,holes,masks:{solid,sky,roofed,ownMask},seen};
}
// True when a cell lies within two cells of the mask.
function morph1(mask,g,c){
  const i=c%g.nx,j=Math.floor(c/g.nx);
  for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){
    const q=(j+dj)*g.nx+i+di;
    if(i+di>=0&&i+di<g.nx&&j+dj>=0&&j+dj<g.nz&&mask[q])return true;
  }
  return false;
}

export function audit(sources,options={}){
  const {footprints}=model(),only=options.only;
  const rows=[...footprints.keys()].sort((a,b)=>a-b).map(i=>auditFootprint(i,sources,options))
    .filter(r=>!only||only.includes(r.key)||only.includes(String(r.footprint)));
  // A patch between two footprints is found from both: keep it where it scored highest.
  const kept=[],overlap=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
  const size=b=>(b[2]-b[0])*(b[3]-b[1]);
  for(const f of rows.flatMap(r=>r.findings).sort((a,b)=>b.score-a.score))
    if(!kept.some(k=>k.kind===f.kind&&overlap(k.box,f.box)>=.6*Math.min(size(k.box),size(f.box))))kept.push(f);
  for(const r of rows){
    r.findings=r.findings.filter(f=>kept.includes(f));
    r.findings.forEach((f,n)=>{f.id=`${r.key}#${n+1}`;});
  }
  return rows;
}
// The parts of a result that are worth printing or pinning.
// Where to look something up: the public record behind an outline, and the aerial tile
// and coordinates over a map point.
export const recordLink=record=>{
  const cut=record.indexOf(':'),layer=record.slice(0,cut),id=record.slice(cut+1);
  return layer==='osm'?`https://www.openstreetmap.org/${id}`:`${services[layer]}/query?where=STRUCT_ID%3D%27${id}%27&outFields=*&outSR=4326&f=geojson`;
};
export function place(x,z,level=20){
  const [lon,lat]=unproject(x,z),[px,py]=mercator(lon,lat,level);
  return {lat:+lat.toFixed(6),lon:+lon.toFixed(6),tile:`${services.aerial}/tile/${level}/${Math.floor(py/256)}/${Math.floor(px/256)}`};
}
export const summary=rows=>rows.map(r=>({key:r.key,footprint:r.footprint,name:r.name,base:r.base,
  layers:r.layers,holes:r.holes,
  openings:r.openings.map(({cells,...f})=>({...f,where:place(...f.at)})),findings:r.findings.map(({cells,...f})=>({...f,where:place(...f.at)}))}));

// A standing point for tools/dev/shoot.mjs: open ground with a clear line to the patch.
// For a filled patch the first solid thing on that line is the patch itself.
export function viewpoint(f){
  const {rules}=model(),[cx,cz]=f.at,clear=(x,z)=>!rules.solid(x,z,.35,rules.hAt(x,z));
  const within=(x,z)=>x>=f.box[0]-.5&&x<=f.box[2]+.5&&z>=f.box[1]-.5&&z<=f.box[3]+.5;
  for(const d of [14,18,10,24,7])for(let k=0;k<24;k++){
    const a=k*Math.PI/12,x=cx+d*Math.cos(a),z=cz+d*Math.sin(a);
    if(!clear(x,z)||within(x,z))continue;
    let ok=true;
    for(let s=.5;s<d&&ok;s+=.5){
      const px=x+(cx-x)*s/d,pz=z+(cz-z)*s/d;
      if(!clear(px,pz)){ok=f.kind==='filled'&&within(px,pz);break;}
    }
    if(ok)return `@${x.toFixed(1)},${z.toFixed(1)},${cx},${cz},-0.05`;
  }
  return null;
}

// ---------------------------------------------------------------- drawings
const INK={model:'#222',massgis:'#1565c0',college:'#2e7d32',osm:'#e65100',filled:'#c62828','left-out':'#6a1b9a',opening:'#00838f'};
const NAMES={massgis:'MassGIS Building Structures',college:'College building layer',osm:'OpenStreetMap'};
const DASH={massgis:'none',college:'2 3',osm:'6 3'};
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function runs(cells,g){
  // Horizontal runs of cells as one path: compact and exact.
  const sorted=[...cells].sort((a,b)=>a-b),out=[];
  for(let n=0;n<sorted.length;){
    let m=n;while(m+1<sorted.length&&sorted[m+1]===sorted[m]+1&&(sorted[m]+1)%g.nx)m++;
    out.push([sorted[n]%g.nx,Math.floor(sorted[n]/g.nx),m-n+1]);n=m+1;
  }
  return out;
}
// Whether the game blocks the player anywhere inside a collision outline.
function stands(s){
  const {rules}=model(),[x0,z0,x1,z1]=s.box;
  for(let z=z0+.5;z<z1;z+=1)for(let x=x0+.5;x<x1;x+=1)
    if(inside(s.rings[0],x,z)&&rules.solid(x,z,0,rules.hAt(x,z)))return true;
  return false;
}

// A labelled line drawing made only from outlines: no imagery. to(x,z) maps metres to pixels.
export function drawing(row,{scale=4,to,width,height,background=true,title=true,tint=.45}={}){
  const g=row.grid,W=width??Math.ceil(g.nx*g.cell*scale),H=height??Math.ceil(g.nz*g.cell*scale);
  to??=(x,z)=>[(x-g.x0)*scale,(z-g.z0)*scale];
  const path=(rings,dx=0,dz=0)=>rings.map(r=>'M'+r.map(p=>to(p[0]+dx,p[1]+dz).map(v=>v.toFixed(1)).join(',')).join('L')+'Z').join('');
  const {solids}=model(),box=[g.x0,g.z0,g.x0+g.nx*g.cell,g.z0+g.nz*g.cell],parts=[],drawn=layers.filter(l=>row.seen[l].tried);
  const notes=[...row.openings.map((f,n)=>[`O${n+1}`,f]),...row.findings.map((f,n)=>[String(n+1),f])];
  const legendH=title?130+16*(drawn.length+notes.length):0,full=title?Math.max(W,640):W;
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${H+legendH}" width="${full}" height="${H+legendH}" font-family="system-ui,sans-serif" font-size="12">`);
  if(background){
    parts.push(`<rect width="${full}" height="${H+legendH}" fill="#fff"/>`);
    // Mapped walks and roads, for bearings.
    const walks=geo.paths.filter(p=>touches(extent([p.points]),box)).map(p=>'M'+p.points.map(q=>to(...q).map(v=>v.toFixed(1)).join(',')).join('L')).join('');
    parts.push(`<clipPath id="map"><rect width="${W}" height="${H}"/></clipPath><g clip-path="url(#map)"><path d="${walks}" fill="none" stroke="#c9c2b0" stroke-width="2"/>`);
  }
  for(const s of solids){
    if(!touches(s.box,box))continue;
    // An outline the game no longer blocks (a building taken down) is drawn dotted and unfilled.
    const blocks=stands(s),own=s.index===row.footprint;
    parts.push(`<path d="${path(s.rings)}" fill="${background&&blocks?(own?'#d9d9d9':'#eeeeee'):'none'}" fill-rule="evenodd" stroke="${blocks?INK.model:'#888'}" stroke-width="${own?1.6:.8}"${blocks?s.mapped?'':' stroke-dasharray="2 2"':' stroke-dasharray="1 3"'}/>`);
  }
  for(const layer of drawn){
    const s=row.seen[layer];
    for(const p of s.polys)parts.push(`<path d="${path(p.rings,...s.shift)}" fill="none" fill-rule="evenodd" stroke="${INK[layer]}" stroke-width="1.4" stroke-dasharray="${DASH[layer]}"/>`);
  }
  for(const [label,f] of notes){
    const [x0,z0]=to(g.x0,g.z0),[x1,z1]=to(g.x0+g.cell,g.z0+g.cell),cw=x1-x0,ch=z1-z0;
    const d=runs(f.cells,g).map(([i,j,n])=>`M${(x0+i*cw).toFixed(1)},${(z0+j*ch).toFixed(1)}h${(n*cw).toFixed(1)}v${ch.toFixed(1)}h${(-n*cw).toFixed(1)}Z`).join('');
    // A court's label sits in its corner, clear of the label of a difference on the same ground.
    const [lx,ly]=f.kind==='opening'?to(f.box[0]+2.5,f.box[1]+2.5):to(...f.at);
    parts.push(`<path d="${d}" fill="${INK[f.kind]}" fill-opacity="${tint}"/>`,
      `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="10" fill="#fff" stroke="${INK[f.kind]}" stroke-width="1.5"/><text x="${lx.toFixed(1)}" y="${(ly+4).toFixed(1)}" text-anchor="middle" font-weight="700" fill="${INK[f.kind]}">${label}</text>`);
  }
  if(background)parts.push('</g>');
  if(title){
    const [bx,by]=[12,H-14],m=10*scale;
    parts.push(`<path d="M${bx},${by}h${m}M${bx},${by-4}v8M${bx+m},${by-4}v8" stroke="#000" fill="none"/><text x="${bx+m+6}" y="${by+4}">10 m</text>`,
      `<path d="M${W-22},42v-26l-6,10M${W-22},16l6,10" stroke="#000" fill="none"/><text x="${W-26}" y="56">N</text>`,
      `<path d="M0,${H}h${full}" stroke="#999"/>`);
    let y=H+18;
    const line=(color,dash,text)=>{parts.push(`<path d="M12,${y-4}h28" stroke="${color}" stroke-width="2" stroke-dasharray="${dash}"/><text x="48" y="${y}">${esc(text)}</text>`);y+=16;};
    parts.push(`<text x="12" y="${y}" font-weight="700">${esc(row.name)} (footprint ${row.footprint})</text>`);y+=16;
    parts.push(`<text x="12" y="${y}">Map metres: west ${box[0].toFixed(0)}, north ${box[1].toFixed(0)}, east ${box[2].toFixed(0)}, south ${box[3].toFixed(0)}. North is up. Vector outlines only.</text>`);y+=18;
    line(INK.model,'none','Model: what blocks the player (grey)');
    line(INK.model,'2 2','Model: a block added by hand');
    line('#888','1 3','Model: a mapped outline that blocks nothing (the building is gone)');
    line('#c9c2b0','none','Mapped walks and roads');
    for(const layer of drawn){
      const s=row.layers[layer];
      line(INK[layer],DASH[layer],`${NAMES[layer]}${s.present?`, slid ${s.shift[0]} m east, ${s.shift[1]} m south to register`:': no outline under this footprint'}`);
    }
    for(const [label,f] of notes){
      const says=layers.filter(l=>f.by[l]>=.5).map(l=>NAMES[l]).join(' and ');
      const text=f.kind==='opening'?`enclosed court in ${says}: ${f.area} m², ${Math.round(f.walkable*100)}% walkable in the model`
        :f.kind==='filled'?`solid in the model, open in ${says}: ${f.area} m²`:`roof in ${says}, open sky in the model: ${f.area} m²`;
      parts.push(`<rect x="20" y="${y-11}" width="12" height="12" fill="${INK[f.kind]}" fill-opacity=".45"/><text x="48" y="${y}">${label}  ${esc(text)}${f.verdict&&f.verdict!=='new'?` (${f.verdict})`:''}</text>`);y+=16;
    }
  }
  parts.push('</svg>');
  return parts.join('\n');
}
// Aerial tiles for one footprint window, saved under dir, with the outlines over them.
async function aerialPage(row,dir,level=20){
  const g=row.grid,corner=(x,z)=>mercator(...unproject(x,z),level);
  const [px0,py0]=corner(g.x0,g.z0),[px1,py1]=corner(g.x0+g.nx*g.cell,g.z0+g.nz*g.cell);
  const W=Math.ceil(px1-px0),H=Math.ceil(py1-py0),tiles=[],wanted=[];
  for(let ty=Math.floor(py0/256);ty<=Math.floor(py1/256);ty++)for(let tx=Math.floor(px0/256);tx<=Math.floor(px1/256);tx++){
    const file=join(dir,'tiles',String(level),String(ty),`${tx}.jpg`);
    if(!existsSync(file))wanted.push([file,`${services.aerial}/tile/${level}/${ty}/${tx}`]);
    tiles.push(`<img src="tiles/${level}/${ty}/${tx}.jpg" style="left:${(tx*256-px0).toFixed(1)}px;top:${(ty*256-py0).toFixed(1)}px">`);
  }
  for(let n=0;n<wanted.length;n+=8)await Promise.all(wanted.slice(n,n+8).map(async([file,url])=>{
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,Buffer.from(await (await get(url)).arrayBuffer()));
  }));
  const to=(x,z)=>{const [px,py]=corner(x,z);return [px-px0,py-py0];};
  // Mapped walk and road centrelines are ground-level marks: they show how well the tiles register.
  const box=[g.x0,g.z0,g.x0+g.nx*g.cell,g.z0+g.nz*g.cell];
  const walks=geo.paths.filter(p=>touches(extent([p.points]),box)).map(p=>'M'+p.points.map(q=>to(...q).map(v=>v.toFixed(1)).join(',')).join('L')).join('');
  const svg=drawing(row,{to,width:W,height:H,background:false,title:false,tint:.22})
    .replace('</svg>',`<path d="${walks}" fill="none" stroke="#ffeb3b" stroke-width="1" stroke-opacity=".8"/></svg>`);
  const [lon,lat]=unproject(g.x0+g.nx*g.cell/2,g.z0+g.nz*g.cell/2);
  const caption=`${row.name} (footprint ${row.footprint}) · MassGIS spring 2025 aerial, level ${level}, centre ${lat.toFixed(6)}, ${lon.toFixed(6)} · black model, blue MassGIS, green College, orange OSM · red filled, purple left-out, teal court`;
  writeFileSync(join(dir,`${row.key}.html`),`<!doctype html><meta charset="utf-8"><title>${esc(row.key)}</title>
<style>body{margin:0;font:13px system-ui}#m{position:relative;width:${W}px;height:${H}px;overflow:hidden}#m img{position:absolute;width:256px;height:256px}#m svg{position:absolute;left:0;top:0}#m.plain svg{display:none}p{margin:4px 8px}</style>
<p>${esc(caption)}. Click the picture to hide or show the outlines.</p><div id="m" onclick="this.classList.toggle('plain')">${tiles.join('')}${svg}</div>`);
  return {file:join(dir,`${row.key}.html`),width:W,height:H+40};
}

// ---------------------------------------------------------------- review register
// Every difference somebody has looked at, with what they concluded. A difference with no
// entry is new. An entry belongs to the nearest difference of its footprint and kind that
// comes within 2 m of its point, and to that one only: a patch that splits, or a second
// patch that appears beside a reviewed one, is new.
export const verdicts={
  confirmed:'aerial and game view agree the model is wrong here',
  unsettled:'looked at; the aerial cannot decide (lean, shadow, tree cover or a roof that may be walkable)',
  unreviewed:'listed, not yet looked at',
  documented:'the model departs from the outlines on evidence already recorded in the repository',
  'stale-outline':'the outline that disagrees is out of date or incomplete; the aerial supports the model',
  'ruled-out':'false alarm',
};
export const registerPath=join(ROOT,'tests/fixtures/outdoor-spaces/reviewed.json');
export const readRegister=(file=registerPath)=>existsSync(file)?JSON.parse(readFileSync(file,'utf8')).entries:[];
export function review(rows,entries){
  const pairs=[];
  for(const r of rows)for(const f of r.findings){
    f.verdict='new';delete f.note;
    for(const e of entries){
      if(e.footprint!==r.footprint||e.kind!==f.kind)continue;
      let d=Infinity;
      for(const c of f.cells)d=Math.min(d,Math.hypot(r.grid.x(c%r.grid.nx)-e.at[0],r.grid.z(Math.floor(c/r.grid.nx))-e.at[1]));
      if(d<=2)pairs.push({d,far:Math.hypot(f.at[0]-e.at[0],f.at[1]-e.at[1]),f,e});
    }
  }
  const used=new Set();
  for(const {f,e} of pairs.sort((a,b)=>a.d-b.d||a.far-b.far)){
    if(f.verdict!=='new'||used.has(e))continue;
    f.verdict=e.verdict;f.note=e.note;used.add(e);
  }
  return {fresh:rows.flatMap(r=>r.findings.filter(f=>f.verdict==='new')),gone:entries.filter(e=>!used.has(e))};
}

// ---------------------------------------------------------------- fixture
const deci=rings=>rings.map(r=>r.flatMap(p=>[Math.round(p[0]*100),Math.round(p[1]*100)]));
const undeci=rings=>rings.map(r=>Array.from({length:r.length/2},(_,i)=>[r[2*i]/100,r[2*i+1]/100]));
export const readFixture=file=>{
  const f=JSON.parse(readFileSync(file,'utf8'));
  return {...f,outlines:f.outlines.map(s=>({...s,rings:undeci(s.rings)}))};
};
// The College layer names no redistribution terms, so its geometry stays out of the
// repository: the fixture holds the state roofprints and OpenStreetMap outlines only.
export function fixture(data,rows){
  const boxes=rows.map(r=>[r.grid.x0,r.grid.z0,r.grid.x0+r.grid.nx*r.grid.cell,r.grid.z0+r.grid.nz*r.grid.cell]);
  const keep=data.outlines.filter(s=>s.layer!=='college'&&boxes.some(b=>touches(extent(s.rings),b)));
  return {note:'Public building outlines near College footprints, in map centimetres (east, south). MassGIS Building Structures: MassGIS (Bureau of Geographic Information), Commonwealth of Massachusetts EOTSS. OpenStreetMap: (c) OpenStreetMap contributors, ODbL 1.0. Written by tools/outdoor-space-audit.mjs --write-fixture.',
    fetched:data.fetched,osmBase:data.osmBase,massgisLastEdit:data.massgisLastEdit,
    outlines:keep.map(({rings,...s})=>({...s,rings:deci(rings)}))};
}

// ---------------------------------------------------------------- command line
const ORDER=['new','confirmed','unsettled','unreviewed','documented','stale-outline','ruled-out'];
const ranked=rows=>rows.flatMap(r=>r.findings.map(f=>({r,f}))).sort((a,b)=>ORDER.indexOf(a.f.verdict)-ORDER.indexOf(b.f.verdict)||b.f.score-a.f.score);
function table(rows){
  const all=ranked(rows);
  const cols=[['finding',({f})=>f.id,44],['verdict',({f})=>f.verdict==='new'?'NEW':f.verdict,14],['kind',({f})=>f.kind,9],['m²',({f})=>f.area,7],['wide',({f})=>f.width,6],['at x,z',({f})=>f.at.join(','),15],
    ['outlines that disagree',({f})=>layers.filter(l=>f.by[l]>=.5).join('+')||'-',23],['shape',({f})=>f.court?.length?'court':f.handBlock>=.5?'hand block':f.kind==='filled'?'recess':f.attached?'attached':'detached',10]];
  console.log(cols.map(([n,,w])=>n.padEnd(w)).join(''));
  for(const item of all)console.log(cols.map(([,get,w])=>String(get(item)).padEnd(w)).join(''));
  console.log('\nEnclosed courts in the outlines, and the model\'s own holes:');
  for(const r of rows)for(const f of [...r.openings,...r.holes])
    console.log(`  ${r.key.padEnd(42)} ${f.kind.padEnd(11)} ${String(f.area).padEnd(6)} m² at ${f.at.join(',').padEnd(14)} walkable ${Math.round(f.walkable*100)}%, under a drawn roof ${Math.round(f.underRoof*100)}%; open in ${Object.entries(f.by).map(([l,v])=>`${l} ${Math.round(v*100)}%`).join(', ')}`);
  const missing=rows.flatMap(r=>layers.filter(l=>r.layers[l]&&!r.layers[l].present&&r.layers[l].tried).map(l=>`${r.key} (${l})`));
  console.log(`\n${rows.length} College footprints, ${all.length} differences of at least ${defaults.area} m² and ${(2*defaults.open+1)*defaults.cell} m across.`);
  if(missing.length)console.log(`No outline under: ${missing.join(', ')}.`);
  console.log(`filled: solid in the model, open in the named outlines. left-out: roof in the named outlines, open sky and walkable in the model.
A roof outline cannot show whether the ground beneath is walkable. Check every NEW row against the aerial and a ground view,
then record what you saw in ${relative(ROOT,registerPath)}.`);
  for(const [v,text] of Object.entries(verdicts))console.log(`  ${v.padEnd(14)}${text}`);
}
async function main(){
  const arg=name=>{const i=process.argv.indexOf(name);return i<0?null:process.argv[i+1]??'';};
  const cache=arg('--cache')||'/tmp/wellesley-outdoor-audit',offline=arg('--offline');
  const data=offline?readFixture(offline):outlines(await download(cache,process.argv.includes('--refresh')));
  const only=arg('--only')?.split(',').filter(Boolean);
  const rows=audit(data.outlines,{only}),{fresh,gone}=review(rows,readRegister(arg('--register')||undefined));
  console.log(`Outlines: ${offline?`fixture ${offline}`:`downloaded ${data.fetched}`}. OpenStreetMap as of ${data.osmBase}; MassGIS layer last edited ${data.massgisLastEdit}${data.collegeLastEdit?`; College layer last edited ${data.collegeLastEdit}`:''}.\n`);
  table(rows);
  if(!only)for(const e of gone)console.log(`No longer found: ${e.verdict} ${e.kind} at ${e.at.join(',')} on footprint ${e.footprint}. If a fix removed it, take it out of the register.`);
  if(fresh.length)console.log(`\n${fresh.length} NEW difference${fresh.length>1?'s':''}: ${fresh.map(f=>f.id).join(', ')}`);
  if(arg('--json'))writeFileSync(arg('--json'),JSON.stringify({fetched:data.fetched,osmBase:data.osmBase,massgisLastEdit:data.massgisLastEdit,collegeLastEdit:data.collegeLastEdit,defaults,rows:summary(rows)},null,1)+'\n');
  if(process.argv.includes('--markdown')){
    console.log('\n| Difference | Verdict | Kind | m² | Map x, z | Latitude, longitude | Outline records | Aerial tile |\n|---|---|---|---|---|---|---|---|');
    for(const {f} of ranked(rows)){
      const w=place(...f.at);
      console.log(`| \`${f.id}\` | ${f.verdict} | ${f.kind} | ${f.area} | ${f.at.join(', ')} | ${w.lat}, ${w.lon} | ${f.records.map(r=>`[${r.replace(':',' ')}](${recordLink(r)})`).join(', ')} | [${w.tile.split('/tile/')[1]}](${w.tile}) |`);
    }
  }
  if(arg('--write-fixture')&&only)throw new Error('--write-fixture needs the whole campus: drop --only.');
  if(arg('--write-fixture'))writeFileSync(arg('--write-fixture'),JSON.stringify(fixture(data,rows))+'\n');
  if(process.argv.includes('--views'))for(const r of rows)for(const f of r.findings){
    const v=viewpoint(f);
    console.log(v?`${f.id.replace('#','-')}=${v}`:`# ${f.id}: no open ground with a clear line to it`);
  }
  if(arg('--svg')){
    mkdirSync(arg('--svg'),{recursive:true});
    for(const r of rows)if(only||r.findings.length||r.openings.length)writeFileSync(join(arg('--svg'),`${r.key.replaceAll('+','_')}.svg`),drawing(r)+'\n');
  }
  if(arg('--aerial')){
    const dir=resolve(arg('--aerial'));
    if(!relative(ROOT,dir).startsWith('..'))throw new Error('--aerial must point outside the repository: no photograph is committed.');
    mkdirSync(dir,{recursive:true});
    const pages=[];
    for(const r of rows)pages.push(await aerialPage(r,dir));
    writeFileSync(join(dir,'pages.json'),JSON.stringify(pages));
    console.log(`\n${pages.length} aerial pages in ${dir}. MassGIS orthophotography: view locally, do not commit.`);
  }
  if(process.argv.includes('--check')&&fresh.length)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
