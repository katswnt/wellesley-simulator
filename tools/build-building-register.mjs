// The building register: one entry per College footprint saying what was measured, what the
// model actually draws, what is recorded about the building, what was assumed and where the
// reference material is. node tools/build-building-register.mjs writes
//   survey/building-register.json  the register (generated; do not edit by hand)
//   BUILDING-REGISTER.md           the same, to read: a summary table, worst first, then a section per building
// Hand-kept inputs: survey/building-records.json (facts, each with its source) and
// survey/building-assumptions.json (what was assumed, why, on what source, where in the code).
// The local reference collection (~/Documents/wellesley-refs, or WELLESLEY_REFS) is only listed: folder
// paths, file counts and source links. When it is absent, the references already in the register are kept.
// tests/building-register.test.mjs checks the committed register against a fresh build and pins every disagreement.
import {existsSync,readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {contains,extent} from '../dist/landscape-kit.js';
import {buildings as directory} from '../dist/room-directory.js';
import {exteriorChecks,exteriorCampus,sillBuried} from './exterior-checks.mjs';

const root=new URL('../',import.meta.url),file=name=>new URL(name,root);
const readJson=name=>JSON.parse(readFileSync(file(name),'utf8'));
export const registerFile='survey/building-register.json',pageFile='BUILDING-REGISTER.md';
export const refsRoot=process.env.WELLESLEY_REFS||join(homedir(),'Documents','wellesley-refs');
const terrain=(x,z)=>sampleGrid(geo.dem,x,z);
const r2=v=>v==null||!Number.isFinite(v)?null:Math.round(v*100)/100;
const median=list=>{if(!list.length)return null;const s=[...list].sort((a,b)=>a-b),m=s.length>>1;return s.length&1?s[m]:(s[m-1]+s[m])/2;};
const quantile=(list,q)=>{if(!list.length)return null;const s=[...list].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.max(0,Math.round(q*(s.length-1))))];};

// What counts as a disagreement. Each limit is explained where it is used in disagreementsOf.
export const tolerance={
  // The wall top may stand this far under the LiDAR eave. `height` is the 35th percentile of all roof returns
  // (DATA-SOURCES.md, Geometry and scale), so over a pitched roof it lies above the eave line: a plain gable of
  // rise R puts it 0.35 R over the eave, and the campus's steeper roofs rise 5 to 7 m. 2.5 m allows a 7 m rise.
  under:2.5,
  // ...and this far over it. Over a flat or low roof the 35th percentile is the roof itself, so a wall that
  // rises well past it is drawn too tall: 1.5 m allows a parapet and the drip edge.
  over:1.5,
  // Sill levels closer than this are one row of windows (a storey is 3.3 to 4.2 m on this campus).
  row:1.5,
  // Window rows are held to the recorded storeys of the main mass at the least, and at the most to its tallest
  // recorded part plus one row for a half storey (dormers) and one for a basement the slope exposes.
  storeys:'main mass to tallest part, +1 for a half storey, +1 for a basement'
};

// The walls each footprint draws, read from the triangles: upright faces that are not roof, glass, door or
// town massing, standing within 0.6 m of the outline and running along it. At each metre of the outline the
// highest such face is the wall top there.
function wallTops(tris,shared,outlines){
  const {p,src,sources,total}=tris,skip=new Set(),cells=new Map(),near=.6,cell=2;
  sources.forEach((s,i)=>{if(s.roof||s.batch===shared.town||/window|casement|door/i.test(s.name)||[shared.gothicWindows,shared.roundWindows,shared.plainWindows,shared.doors].includes(s.batch))skip.add(i);});
  const faces=[];
  for(let t=0;t<total;t++){
    if(skip.has(src[t]))continue;
    const o=t*9,ax=p[o],ay=p[o+1],az=p[o+2],bx=p[o+3],by=p[o+4],bz=p[o+5],cx=p[o+6],cy=p[o+7],cz=p[o+8];
    const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,n=Math.hypot(nx,ny,nz);
    if(n<1e-6||Math.abs(ny)>.26*n||Math.max(ay,by,cy)-Math.min(ay,by,cy)<.3)continue;
    // An upright face's plan is a line: its direction is along the wall, square to the normal.
    const h=Math.hypot(nx,nz),dx=-nz/h,dz=nx/h,s=[ax*dx+az*dz,bx*dx+bz*dz,cx*dx+cz*dz],off=ax*-dz+az*dx;
    const f={dx,dz,off,s0:Math.min(...s),s1:Math.max(...s),v:[[s[0],ay],[s[1],by],[s[2],cy]]};
    faces.push(f);
    const x0=Math.min(ax,bx,cx)-near,x1=Math.max(ax,bx,cx)+near,z0=Math.min(az,bz,cz)-near,z1=Math.max(az,bz,cz)+near;
    for(let x=Math.floor(x0/cell);x<=Math.floor(x1/cell);x++)for(let z=Math.floor(z0/cell);z<=Math.floor(z1/cell);z++){
      const key=x*16384+z;(cells.get(key)||cells.set(key,[]).get(key)).push(f);
    }
  }
  // The top of an upright face at station s along it.
  const topAt=(f,s)=>{
    let top=-Infinity;
    for(let i=0;i<3;i++){
      const [sa,ya]=f.v[i],[sb,yb]=f.v[(i+1)%3];
      if(s<Math.min(sa,sb)-1e-6||s>Math.max(sa,sb)+1e-6)continue;
      top=Math.max(top,Math.abs(sb-sa)<1e-6?Math.max(ya,yb):ya+(yb-ya)*(s-sa)/(sb-sa));
    }
    return top;
  };
  return outlines.map(rings=>rings.map(ring=>ring.map((a,k)=>{
    const b=ring[(k+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len,tops=[];
    for(let t=.5;t<len;t+=1){
      const x=a[0]+ux*t,z=a[1]+uz*t;let top=-Infinity;
      for(const f of cells.get(Math.floor(x/cell)*16384+Math.floor(z/cell))||[]){
        if(Math.abs(f.dx*ux+f.dz*uz)<.85||Math.abs(x*-f.dz+z*f.dx-f.off)>near)continue;
        const s=x*f.dx+z*f.dz;
        if(s<f.s0-.05||s>f.s1+.05)continue;
        top=Math.max(top,topAt(f,Math.min(f.s1,Math.max(f.s0,s))));
      }
      tops.push(top);
    }
    return tops;
  })));
}

// Sill levels closer than tolerance.row are one row.
function rowsOf(sills){
  const rows=[];
  for(const y of [...sills].sort((a,b)=>a-b)){
    const last=rows.at(-1);
    if(last&&y-last.top<=tolerance.row){last.top=y;last.panes++;last.sum+=y;}
    else rows.push({top:y,panes:1,sum:y});
  }
  return rows.map(r=>({sill:r2(r.sum/r.panes),panes:r.panes}));
}

const ringsOf=b=>{
  const poly=b.poly.filter((p,i)=>!i||p[0]!==b.poly[0][0]||p[1]!==b.poly[0][1]);
  return [poly,...(b.holes||[])];
};
function groundUnder(rings){
  const [x0,z0,x1,z1]=extent(rings[0]),levels=[];
  for(let x=Math.ceil(x0/2)*2;x<=x1;x+=2)for(let z=Math.ceil(z0/2)*2;z<=z1;z+=2){
    if(contains(rings[0],x,z)&&!rings.slice(1).some(h=>contains(h,x,z)))levels.push(terrain(x,z));
  }
  const edges=[];
  rings.forEach((ring,r)=>ring.forEach((a,k)=>{
    const b=ring[(k+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]),along=[];
    for(let t=0;t<=len+1e-6;t+=Math.min(.5,len||1)){const y=terrain(a[0]+(b[0]-a[0])*t/(len||1),a[1]+(b[1]-a[1])*t/(len||1));along.push(y);levels.push(y);}
    edges.push({ring:r,edge:k,a,b,length:len,min:Math.min(...along),max:Math.max(...along)});
  }));
  const corners=rings[0].map(p=>terrain(...p));
  return {lowest:Math.min(...levels),highest:Math.max(...levels),meanAtCorners:corners.reduce((s,y)=>s+y,0)/corners.length,edges};
}

// The eave and roof the survey measured for a footprint.
function surveyed(b){
  const s=b.roofSurvey;
  if(!s)return null;
  let top=-Infinity;for(let i=1;i<s.v.length;i+=3)top=Math.max(top,s.v[i]/10);
  const rim=(s.edges||[]).flatMap(ring=>ring.map(k=>s.v[3*k+1]/10));
  return {highest:top,rim:median(rim)};
}

const nearestEdge=(edges,x,z)=>{
  let best=Infinity,at=null;
  for(const e of edges){
    const dx=e.b[0]-e.a[0],dz=e.b[1]-e.a[1],t=Math.max(0,Math.min(1,((x-e.a[0])*dx+(z-e.a[1])*dz)/(dx*dx+dz*dz||1)));
    const d=Math.hypot(x-e.a[0]-t*dx,z-e.a[1]-t*dz);
    if(d<best){best=d;at=e;}
  }
  return at;
};

// Measured and modelled, from one build of the campus.
export function measureCampus(){
  const {rows}=exteriorChecks(),{built,tris,windows}=exteriorCampus();
  const outlines=rows.map(r=>ringsOf(geo.buildings[r.footprint]));
  const tops=wallTops(tris,built.shared,outlines);
  return rows.map((row,n)=>{
    const b=geo.buildings[row.footprint],rings=outlines[n],ground=groundUnder(rings),survey=surveyed(b);
    const height=Number(b.height)||null,ref=ground.meanAtCorners;
    const generic=row.drawnBy.includes('campus-buildings'),[x0,z0,x1,z1]=extent(rings[0]),small=(x1-x0)*(z1-z0)<140;
    const own=windows.filter(w=>w.owner===row.footprint),samples=tops[n].flat(2).filter(Number.isFinite);
    // The generic path and every module that draws the surveyed roof take the eave from its rim; the generic
    // path without a survey stands its walls at the mean corner ground plus max(3.8 m, height).
    const drawsSurvey=row.drawnBy.includes('survey-roof')||(generic&&b.roofSurvey);
    const eave=drawsSurvey&&survey?.rim!=null?{from:'surveyed roof rim',level:r2(survey.rim)}:
      generic?{from:height?'LiDAR eave height':'default height ('+(small?5:11)+' m)',level:r2(ref+Math.max(3.8,height||(small?5:11)))}:
      row.drawnBy.length?{from:'set inside the bespoke module',level:null}:{from:samples.length?'set outside the per-footprint loop':'not drawn by buildCampus',level:null};
    const sampleCount=tops[n].flat(2).length,edges=ground.edges.map(e=>({...e,panes:[]}));
    for(const w of own)nearestEdge(edges,(w.a[0]+w.b[0])/2,(w.a[2]+w.b[2])/2).panes.push(w);
    const walls=edges.map(e=>{
      const rows=rowsOf(e.panes.map(w=>w.sill)),wall={ring:e.ring,edge:e.edge,length:r2(e.length),groundMin:r2(e.min),groundMax:r2(e.max),rise:r2(e.max-e.min)};
      const top=tops[n][e.ring][e.edge].filter(Number.isFinite);
      if(top.length)wall.wallTop=r2(median(top));
      if(e.panes.length)Object.assign(wall,{panes:e.panes.length,windowRows:rows.length,rowSills:rows.map(r=>r.sill),buriedSills:e.panes.filter(sillBuried).length});
      return wall;
    });
    // The lowest sill, and the sill nearest the ground (its height over the higher jamb's ground; under it when negative).
    const over=w=>w.sill-Math.max(terrain(w.a[0],w.a[2]),terrain(w.b[0],w.b[2]));
    const lowest=own.length?Math.min(...own.map(w=>w.sill)):null,nearest=own.reduce((best,w)=>!best||over(w)<over(best)?w:best,null);
    const wallTop=samples.length?median(samples):null;
    return {
      key:row.key,ids:row.ids,footprint:row.footprint,
      names:row.ids.map(id=>directory.find(d=>d.id===id)?.name||id),outline:b.name||null,
      measured:{
        eave:{aboveGround:height,level:height==null?null:r2(ref+height),estimated:!!b.heightEstimated,
          source:b.heightEstimated?'estimated (heightEstimated in dist/map-data.js)':height==null?'none':'2021 LiDAR, 35th percentile of roof returns above the ground'},
        roof:survey?{highest:r2(survey.highest),rimMedian:r2(survey.rim)}:null,
        ground:{lowest:r2(ground.lowest),highest:r2(ground.highest),meanAtCorners:r2(ref)},
        walls
      },
      modelled:{
        drawnBy:row.drawnBy,path:generic?'generic walls in dist/campus-buildings.js':'bespoke',
        wallTop:wallTop==null?null:{median:r2(wallTop),aboveGround:r2(wallTop-ref),low:r2(quantile(samples,.1)),high:r2(quantile(samples,.9)),coverage:r2(samples.length/(sampleCount||1))},
        eave,
        windowRows:Math.max(0,...walls.map(w=>w.windowRows||0)),
        lowestSill:r2(lowest),sillNearestGround:nearest&&{level:r2(nearest.sill),aboveGround:r2(over(nearest))},
        panes:row.windows,buriedSills:row.sillsBelow,headsAboveWall:row.headsAbove
      }
    };
  });
}

// --- recorded facts and assumptions, hand-kept ---
const records=()=>readJson('survey/building-records.json').buildings;
const assumptions=()=>readJson('survey/building-assumptions.json').buildings;

// --- references: the local collection and the Street View links in EXTERIOR-NOTES.md ---
// Collection folders that are not named with a directory id.
export const referenceAliases={
  'hazard-quadrangle':['beebe-hall','cazenove-hall','pomeroy-hall','shafer-hall'],
  'galen-stone-tower':['green-hall'],'green-hall-archway':['green-hall'],'platform-nine-three-quarters':['founders-hall'],
  'founders-green-renovation':['founders-hall','green-hall'],'pendleton-hall':['pendleton-east','pendleton-west'],
  'stone-davis':['stone-davis-hall'],'tau-zeta-epsilon-house':['tau-zeta-epsilon'],'zeta-alpha-house':['zeta-alpha'],
  'instead-house':['homestead-instead'],'dower-hall':['dower-orchard'],'botanic-gardens':['global-flora'],
  'margaret-clapp-library-cafe':['clapp-library'],'sage-hall':['science-center']
};
const idsFor=folder=>referenceAliases[folder]||(directory.some(d=>d.id===folder)?[folder]:[]);
const kindOf=name=>{
  if(/^(sources\.txt|manifest\.json|shots\.json)$/.test(name))return null;
  if(name.startsWith('_contact'))return 'contact sheet';
  const ext=/\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase();
  if(!['jpg','jpeg','png','jp2','webp','gif','tif','tiff'].includes(ext))return ext||'other';
  const prefix=/^([a-z]+)[-_]/i.exec(name)?.[1]?.toLowerCase();
  return {streetview:'Street View',commons:'Wikimedia Commons',college:'College',loc:'Library of Congress',ia:'Internet Archive',sanborn:'Sanborn'}[prefix]||'other image';
};
// Licence pages, the collector's own client page and personal (~user) pages are not sources.
const keepUrl=url=>!/creativecommons\.org|wellesleysimulator\.katswint\.com|\/~/.test(url);
const urlsIn=text=>{
  const urls=(text.match(/https?:\/\/[^\s)"'<>\]]+/g)||[]).map(u=>u.replace(/[.,;]+$/,'')).filter(u=>!u.includes('<')&&!u.endsWith('pano_id='));
  for(const [,pano] of text.matchAll(/^\s*panorama\s+([\w-]{10,})\s*$/gm))urls.push('https://www.google.com/maps/@?api=1&map_action=pano&pano_id='+pano);
  return urls.filter(keepUrl);
};
function localReferences(){
  if(!existsSync(refsRoot))return null;
  const out=new Map(),entry=id=>out.get(id)||out.set(id,{folders:[],files:{},sheet:false,sources:new Set()}).get(id);
  const addFolder=(rel,folder)=>{
    const ids=idsFor(folder),dir=join(refsRoot,rel);
    if(!ids.length||!existsSync(dir)||!statSync(dir).isDirectory())return;
    const names=readdirSync(dir).filter(n=>!n.startsWith('.'));
    for(const id of ids){
      const e=entry(id);e.folders.push(rel);
      for(const n of names){const k=kindOf(n);if(k)e.files[k]=(e.files[k]||0)+1;}
      for(const n of names.filter(n=>/\.(txt|json)$/.test(n)))for(const u of urlsIn(readFileSync(join(dir,n),'utf8')))e.sources.add(u);
    }
  };
  for(const name of readdirSync(refsRoot)){
    if(name.startsWith('.')||!statSync(join(refsRoot,name)).isDirectory())continue;
    if(name.startsWith('_')||['sheets','owner-photos','map-reference-screenshots'].includes(name)){
      if(name==='sheets')continue;
      if(['_floorplans','_public-domain','_details'].includes(name))for(const sub of readdirSync(join(refsRoot,name)))addFolder(name+'/'+sub,sub);
      continue;
    }
    addFolder(name,name);
  }
  if(existsSync(join(refsRoot,'sheets')))for(const sheet of readdirSync(join(refsRoot,'sheets'))){
    const folder=sheet.replace(/\.[a-z]+$/i,'');
    for(const id of idsFor(folder))Object.assign(entry(id),{sheet:true,sheetPath:'sheets/'+sheet});
  }
  // Floor-plan manifests list records by building; the public-domain manifest lists photographs by folder.
  for(const m of ['_floorplans/buildings-manifest.json','_floorplans/dorms-manifest.json']){
    if(!existsSync(join(refsRoot,m)))continue;
    for(const record of JSON.parse(readFileSync(join(refsRoot,m),'utf8')).records||[])
      for(const folder of record.buildings||[])for(const id of idsFor(folder))for(const u of [record.source_url,record.source_page].filter(Boolean).filter(keepUrl))entry(id).sources.add(u);
  }
  const owner=join(refsRoot,'owner-photos');
  const ownerCount=existsSync(owner)?readdirSync(owner,{recursive:true}).filter(n=>/\.(jpe?g|png|heic|webp)$/i.test(n)).length:0;
  return {byId:out,ownerCount};
}

// Building names as EXTERIOR-NOTES.md writes them.
const shortNames={
  'tower-court':/tower court/i,'claflin-hall':/claflin/i,'severance-hall':/severance(?! green)/i,
  'green-hall':/green hall|galen stone/i,'founders-hall':/founders(?! (dell|green))/i,
  'pendleton-east':/pendleton(?! west)/i,'pendleton-west':/pendleton west/i,'houghton-chapel':/houghton|chapel/i,
  'clapp-library':/clapp/i,'campus-center':/campus center|lulu/i,'davis-museum':/davis museum/i,'collins-cinema':/collins/i,
  'davis-garage':/davis (parking|garage)/i,'stone-davis-hall':/stone[–-]davis/i,'alumnae-hall':/alumnae hall/i,
  'whitin-observatory':/whitin observatory|observatory/i,'whitin-house':/whitin house/i,'global-flora':/global flora|conservatory/i,
  'child-study-center':/child study|page school/i,'childrens-center':/children’s center|children's center/i,
  'french-carriage-house':/carriage house/i,'french-house':/french house(?! carriage)/i,'structure-238':/weston terrace/i,'structure-292':/weston terrace/i,
  'structure-288':/footprint 288/i,'structure-308':/footprint 308/i,'structure-309':/footprint 309/i,
  'stone-center':/simpson|stone center/i,'health-services':/\bkao\b/i,'college-club':/college club/i,'butler-boathouse':/butler|boathouse/i,
  'homestead-instead':/homestead|instead/i,'dower-orchard':/dower/i,'keohane-sports-center':/keohane/i,'jewett-arts-center':/jewett/i,
  'science-center':/science center/i,'presidents-house':/president’s house|president's house/i,'ridgeway-apartments':/ridgeway/i
};
export function nameMatcher(){
  return directory.map(d=>{
    const base=d.name.replace(/\s*[·(].*$/,'').trim(),word=/^([A-Z][a-z’']+)\s+(Hall|House|Lodge)$/.exec(base)?.[1];
    const own=shortNames[d.id],group=/^(beebe|cazenove|pomeroy|shafer)-hall$/.test(d.id)?/hazard quadrangle/i:null;
    // A mapped structure's directory name is its area ("Academic Quad · mapped structure 286"), not a name.
    if(d.id.startsWith('structure-'))return {id:d.id,test:text=>!!own?.test(text)};
    const patterns=[own,group,new RegExp(base.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),word&&!/^(Lake|Green|French|Whitin|Stone|Davis)$/.test(word)?new RegExp('\\b'+word+'\\b'):null].filter(Boolean);
    return {id:d.id,test:text=>patterns.some(p=>p.test(text))};
  });
}
// Outdoor places that lead a paragraph of their own: its links belong to the place, not to a building.
const places=/^(at )?(harris|founders dell|severance green|tupelo|alumnae valley)/i;
// Street View links, each attached to the buildings its paragraph names first: its bold lead, else its
// first sentence, else its section heading.
export function streetViewLinks(){
  const match=nameMatcher(),out=new Map(),lines=readFileSync(file('EXTERIOR-NOTES.md'),'utf8').split('\n');
  let heading='';
  lines.forEach((line,i)=>{
    if(/^#/.test(line)){heading=line.replace(/^#+\s*/,'');return;}
    const links=[...line.matchAll(/\[([^\]]+)\]\((https:\/\/www\.google\.com\/maps[^)\s]+)\)/g)];
    if(!links.length)return;
    const plain=line.replace(/\[([^\]]*)\]\([^)]*\)/g,'$1'),lead=/^\s*(?:- )?\*\*([^*]+)\*\*/.exec(plain)?.[1],first=plain.split(/(?<=[.!?])\s/)[0];
    let ids=[];
    if(places.test(lead||first))return;
    for(const text of [lead,first,heading]){if(!text)continue;ids=match.filter(m=>m.test(text)).map(m=>m.id);if(ids.length)break;}
    for(const id of ids)for(const [,label,url] of links){
      const list=out.get(id)||out.set(id,[]).get(id);
      if(!list.some(l=>l.url===url))list.push({url,label,at:'EXTERIOR-NOTES.md:'+(i+1)});
    }
  });
  return out;
}

// --- disagreements ---
// The window rows a storey reading allows: [main mass, tallest part + half storey + basement].
export function storeyRange(r){
  // Page references such as "(p.3)" are not counts.
  const parts=Object.values(r.parts||{}).map(p=>String(p).replace(/\(?\bpp?\.\s*[\d\-–, ]+\)?/g,''));
  const tallest=Math.max(r.value,...parts.flatMap(p=>[...p.matchAll(/(\d+)(?:\s*1\/2|½)?(?:\s*-\s*(\d+))?/g)].map(m=>+(m[2]||m[1]))));
  const half=r.halfStorey||parts.some(p=>/1\/2|½/.test(p)),basement=!!r.basement||parts.some(p=>/\bB\b|\dB/.test(p));
  return [Math.floor(r.value),tallest+(half?1:0)+(basement?1:0)];
}

export function disagreementsOf(entry){
  const out=[],{measured:m,modelled:d}=entry;
  // Wall top against the LiDAR eave: only where the eave was measured, not estimated.
  if(d.wallTop&&m.eave.level!=null&&!m.eave.estimated){
    const gap=d.wallTop.median-m.eave.level,rim=m.roof?.rimMedian;
    // Say whether the walls at least follow the surveyed roof rim, which tells a drawing fault from a percentile that reads oddly.
    const against=`${d.wallTop.aboveGround} m against ${m.eave.aboveGround} m over the ground; ${rim==null?'no surveyed rim':Math.abs(rim-d.wallTop.median)<=.5?'they follow the surveyed roof rim':`the surveyed roof rim is at ${r2(rim-m.ground.meanAtCorners)} m`}`;
    if(gap<-tolerance.under)out.push(['eave',`walls top out ${(-gap).toFixed(1)} m under the LiDAR eave (${against})`]);
    if(gap>tolerance.over)out.push(['eave',`walls top out ${gap.toFixed(1)} m over the LiDAR eave (${against})`]);
  }
  // Window rows against recorded storeys: a disagreement only when the rows fit no stated reading.
  const readings=entry.ids.flatMap(id=>entry.recorded[id]?.storeys?.readings||[]);
  if(readings.length&&d.panes){
    const ranges=readings.map(storeyRange);
    if(!ranges.some(([low,high])=>d.windowRows>=low&&d.windowRows<=high))
      out.push(['storeys',`${d.windowRows} window rows on the fullest wall; the records allow ${[...new Set(ranges.map(([l,h])=>l===h?l:l+' to '+h))].join(' or ')}`]);
  }
  // Construction year against a year an inventory form states, where the two are more than two years apart.
  for(const id of entry.ids){
    const {year,formYear}=entry.recorded[id]||{};
    if(year&&formYear&&Math.abs(year.value-formYear.value)>2)
      out.push(['year',`${formYear.source} gives ${formYear.value}; ${year.source} gives ${year.value}`]);
  }
  if(d.buriedSills>0)out.push(['sills',`${d.buriedSills} window sill${d.buriedSills===1?'':'s'} under the ground, the deepest ${r2(-d.sillNearestGround.aboveGround)} m under`]);
  return out;
}

export function buildRegister({previous}={}){
  const measured=measureCampus(),rec=records(),assumed=assumptions(),local=localReferences(),views=streetViewLinks();
  const before=new Map((previous?.buildings||[]).map(b=>[b.key,b]));
  const list=measured.map(e=>{
    const recorded=Object.fromEntries(e.ids.filter(id=>rec[id]).map(id=>[id,rec[id]]));
    const assumptions=e.ids.flatMap(id=>(assumed[id]||[]).map(a=>({building:id,...a})));
    let collection;
    if(local){
      const parts=e.ids.map(id=>local.byId.get(id)).filter(Boolean),files={};
      for(const p of parts)for(const [k,n] of Object.entries(p.files))files[k]=(files[k]||0)+n;
      collection={folders:[...new Set(parts.flatMap(p=>p.folders))].sort(),files:Object.fromEntries(Object.entries(files).sort()),
        comparisonSheet:parts.find(p=>p.sheet)?.sheetPath||null,sources:[...new Set(parts.flatMap(p=>[...p.sources]))].sort()};
    }else collection=before.get(e.key)?.references?.collection??null;
    const references={collection,streetView:e.ids.flatMap(id=>views.get(id)||[]).filter((v,i,all)=>all.findIndex(w=>w.url===v.url)===i)};
    const entry={...e,recorded,assumptions,references};
    entry.disagreements=disagreementsOf(entry).map(([kind,note])=>({kind,note}));
    return entry;
  });
  return {
    generated:'Generated by tools/build-building-register.mjs from the built campus, survey/building-records.json and survey/building-assumptions.json. Do not edit by hand; run node tools/build-building-register.mjs.',
    tolerance,
    collection:local?{root:'~/Documents/wellesley-refs',ownerPhotographs:local.ownerCount}:(previous?.collection??null),
    buildings:list
  };
}

// --- the readable page ---
const fmt=v=>v==null?'—':String(v);
const score=b=>[b.disagreements.length,b.modelled.buriedSills,Math.abs((b.modelled.wallTop?.median??0)-(b.measured.eave.level??b.modelled.wallTop?.median??0))];
export function renderPage(register){
  const rows=[...register.buildings].sort((a,b)=>{const x=score(a),y=score(b);return y[0]-x[0]||y[1]-x[1]||y[2]-x[2]||a.key.localeCompare(b.key);});
  const storeys=b=>b.ids.map(id=>b.recorded[id]?.storeys).filter(Boolean).map(s=>s.value+(s.halfStorey?'½':'')).join(', ')||null;
  const rise=b=>r2(Math.max(0,...b.measured.walls.map(w=>w.rise)));
  const plural=(n,word)=>n+' '+word+(n===1?'':'s');
  const refs=b=>{const c=b.references.collection,f=c?.folders.length||0,v=b.references.streetView.length;return f+v?'yes: '+[f&&plural(f,'folder'),v&&plural(v,'Street View link')].filter(Boolean).join(', '):'no';};
  const anchor=b=>b.key.replace(/\+/g,'--');
  const lines=[
    '# Building register','',
    '<!-- Generated by tools/build-building-register.mjs. Do not edit by hand. -->','',
    'One entry per College footprint: what the 2021 survey measured, what the model draws (read from the built triangles, not from the code), what the records say, what was assumed and where the reference material is. The full register, with every wall and source link, is [survey/building-register.json](survey/building-register.json). Run `node tools/build-building-register.mjs` after changing a building; [tests/building-register.test.mjs](tests/building-register.test.mjs) fails when the register is out of date or a new disagreement appears.','',
    'Heights are metres over the mean ground at the outline’s corners, the reference the LiDAR eave height uses. **Eave** is the measured LiDAR eave against the median top of the walls the model draws along the outline. **Rows** are the most window rows on any one wall (sills within '+tolerance.row+' m are one row). **Rise** is the largest climb of the ground along one wall. Recorded facts live in [survey/building-records.json](survey/building-records.json) and assumptions in [survey/building-assumptions.json](survey/building-assumptions.json); both are kept by hand, each value with its source.','',
    `A disagreement is a wall top more than ${tolerance.under} m under or ${tolerance.over} m over the measured eave, window rows that differ from recorded storeys, or any window sill under the ground. ${register.collection?`The local collection also holds ${register.collection.ownerPhotographs} of the owner’s own photographs, not filed by building.`:''}`,'',
    '| Building | Storeys recorded / window rows | Eave measured / walls | Buried sills | Ground rise | Assumptions | References | Disagreements |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |'
  ];
  for(const b of rows){
    const e=b.measured.eave,eave=`${fmt(e.aboveGround)}${e.estimated?' (est.)':''} / ${fmt(b.modelled.wallTop?.aboveGround)}`;
    lines.push(`| [${b.names.join(', ')}](#${anchor(b)}) | ${fmt(storeys(b))} / ${b.modelled.panes?b.modelled.windowRows:'—'} | ${eave} | ${b.modelled.buriedSills} | ${rise(b)} | ${b.assumptions.length} | ${refs(b)} | ${b.disagreements.map(d=>d.kind).join(', ')||'—'} |`);
  }
  lines.push('');
  for(const b of [...register.buildings].sort((a,b)=>a.key.localeCompare(b.key))){
    const m=b.measured,d=b.modelled;
    lines.push(`## ${b.names.join(', ')}`,'',`<a id="${anchor(b)}"></a>Footprint ${b.footprint}${b.outline?` (“${b.outline}” on the map)`:''}. ${d.drawnBy.length?'Drawn by '+d.drawnBy.map(f=>'`'+f+'`').join(', '):'No module can be told from the build: it is drawn before the per-footprint loop or outside `buildCampus`'}; ${d.path}.`,'');
    const steepest=[...m.walls].sort((x,y)=>y.rise-x.rise)[0];
    lines.push(`- **Measured.** Eave ${fmt(m.eave.aboveGround)} m${m.eave.estimated?' (estimated, not surveyed)':''}. ${m.roof?`Surveyed roof up to ${r2(m.roof.highest-m.ground.meanAtCorners)} m, its rim at ${r2(m.roof.rimMedian-m.ground.meanAtCorners)} m.`:'No surveyed roof.'} Ground ${m.ground.lowest} to ${m.ground.highest} m under the outline; the steepest wall (${steepest.length} m) climbs ${steepest.rise} m.`);
    lines.push(`- **Modelled.** ${d.wallTop?`Walls top out at ${d.wallTop.aboveGround} m (${r2(d.wallTop.low-m.ground.meanAtCorners)} to ${r2(d.wallTop.high-m.ground.meanAtCorners)} m), over ${Math.round(d.wallTop.coverage*100)}% of the outline.`:'No upright wall found along the outline.'} Eave: ${d.eave.from}. ${d.panes?`${d.panes} panes in ${d.windowRows} rows on the fullest wall; the sill nearest the ground stands ${d.sillNearestGround.aboveGround} m over it; ${d.buriedSills} buried, ${d.headsAboveWall} heads over the wall.`:'No window panes can be told from the geometry.'}`);
    // Facts grouped by their source, one sentence per building and source.
    const facts=Object.entries(b.recorded).flatMap(([id,r])=>{
      const bySource=new Map();
      for(const [k,v] of Object.entries(r)){
        const key=v.source+(v.url?` [record](${v.url})`:''),others=(v.readings||[]).length-1;
        const text=k==='storeys'?`storeys ${v.value}${v.halfStorey?'½':''}${v.basement?' over a basement':''}${others>0?`; ${others} more stated reading${others>1?'s':''} in the register`:''}`:k==='formYear'?`built ${v.value} by the inventory form`:`${k} ${Array.isArray(v.value)?v.value.join('; '):v.value}`;
        (bySource.get(key)||bySource.set(key,[]).get(key)).push(text);
      }
      return [...bySource].map(([source,list])=>`${b.ids.length>1?b.names[b.ids.indexOf(id)]+': ':''}${list.join(', ')} (${source}).`);
    });
    lines.push(`- **Recorded.** ${facts.length?facts.join(' '):'Nothing recorded yet.'}${b.ids.some(id=>b.recorded[id]?.storeys)?'':' No storey count recorded yet.'}`);
    lines.push(`- **Assumed.**${b.assumptions.length?'':' Nothing listed.'}`);
    for(const a of b.assumptions)lines.push(`  - ${b.ids.length>1?b.names[b.ids.indexOf(a.building)]+': ':''}${a.what} ${a.why} Source: ${a.source}. Code: ${a.where.split('; ').map(w=>'`'+w+'`').join(', ')}.${a.stated?` [Stated](${a.stated}).`:''}`);
    const c=b.references.collection;
    lines.push(`- **References.** ${c?.folders.length?`Local: ${c.folders.map(f=>'`'+f+'`').join(', ')} (${Object.entries(c.files).map(([k,n])=>n+' '+k).join(', ')||'notes only'}); ${c.comparisonSheet?'comparison sheet `'+c.comparisonSheet+'`':'no comparison sheet'}; ${plural(c.sources.length,'source link')} in the register.`:'Nothing in the local collection.'} ${b.references.streetView.length?'Street View: '+b.references.streetView.map(v=>`[${v.label}](${v.url})`).join(' · ')+'.':''}`.trimEnd());
    if(b.disagreements.length)lines.push(`- **Disagreements.** ${b.disagreements.map(x=>x.note).join('; ')}.`);
    lines.push('');
  }
  return lines.join('\n');
}

// Merge storey readings gathered elsewhere into survey/building-records.json: only rows whose source states the
// number (confidence "stated"), or that were counted on a photograph printed on an MHC inventory form, and not a
// fire-insurance sheet drawn before the recorded construction year. A year an MHC form states is kept as formYear.
// node tools/build-building-register.mjs --import-storeys FILE
export function importStoreys(rows){
  const doc=readJson('survey/building-records.json'),ids=new Set(directory.map(d=>d.id)),taken=[],left=[];
  const byId=new Map(),formYears=new Map();
  for(const r of rows){
    const year=doc.buildings[r.building]?.year?.value,dated=parseInt(r.source?.date,10);
    const photo=r.confidence==='read from a photo on the form'&&/^MHC Form/.test(r.source?.form||'');
    if(Number.isFinite(r.builtYear)&&ids.has(r.building))
      formYears.set(r.building,{value:r.builtYear,source:`${r.source.form} (${r.source.date}), ${r.source.page}`,...(r.source.url?{url:r.source.url}:{})});
    if((r.confidence!=='stated'&&!photo)||!Number.isFinite(r.storeys)||!r.source?.form||!ids.has(r.building)){left.push(r.building+': not a stated count');continue;}
    if(year&&Number.isFinite(dated)&&dated<year){left.push(`${r.building}: ${r.source.form} (${r.source.date}) predates the ${year} building`);continue;}
    const reading={value:r.storeys,halfStorey:!!r.halfStorey,basement:/^yes/i.test(r.basement||''),...(r.parts&&Object.keys(r.parts).length?{parts:r.parts}:{}),
      ...(photo?{counted:'on a photograph printed on the form'}:{}),source:`${r.source.form} (${r.source.date})`,...(r.source.url?{url:r.source.url}:{})};
    (byId.get(r.building)||byId.set(r.building,[]).get(r.building)).push([String(r.source.date),reading]);taken.push(r.building);
  }
  for(const [id,list] of byId){
    // The most recent stated reading leads; every stated reading is kept.
    list.sort((a,b)=>b[0].localeCompare(a[0]));
    const [,lead]=list[0];
    doc.buildings[id]={...(doc.buildings[id]||{}),storeys:{...lead,readings:list.map(([,r])=>r)}};
  }
  for(const [id,formYear] of formYears)doc.buildings[id]={...(doc.buildings[id]||{}),formYear};
  doc.buildings=Object.fromEntries(Object.entries(doc.buildings).sort(([a],[b])=>a.localeCompare(b)));
  writeFileSync(file('survey/building-records.json'),JSON.stringify(doc,null,1)+'\n');
  return {taken,left};
}

// JSON with each short array or object on one line, so a wall or a source reads as one line in a diff.
export function printJson(value,indent=''){
  const flat=JSON.stringify(value);
  if(value===null||typeof value!=='object'||flat.length+indent.length<=118)return flat;
  const inner=indent+' ',items=Array.isArray(value)?value.map(v=>inner+printJson(v,inner)):Object.entries(value).map(([k,v])=>inner+JSON.stringify(k)+':'+printJson(v,inner));
  return (Array.isArray(value)?'[':'{')+'\n'+items.join(',\n')+'\n'+indent+(Array.isArray(value)?']':'}');
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const at=process.argv.indexOf('--import-storeys');
  if(at>0){
    const {taken,left}=importStoreys(JSON.parse(readFileSync(process.argv[at+1],'utf8')));
    console.log(`Merged ${taken.length} stated storey readings for ${new Set(taken).size} buildings. Left out: ${left.join('; ')||'none'}.`);
  }
  const started=performance.now(),previous=existsSync(file(registerFile))?readJson(registerFile):null;
  const register=buildRegister({previous});
  writeFileSync(file(registerFile),printJson(register)+'\n');
  writeFileSync(file(pageFile),renderPage(register));
  const kinds={};for(const b of register.buildings)for(const d of b.disagreements)kinds[d.kind]=(kinds[d.kind]||0)+1;
  console.log(`${register.buildings.length} College footprints in ${Math.round(performance.now()-started)} ms. Disagreements: ${JSON.stringify(kinds)}.${register.collection?'':' The local reference collection is absent; references kept from the last register.'}`);
}
