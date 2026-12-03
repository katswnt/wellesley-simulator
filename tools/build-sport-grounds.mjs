// Rebuilds dist/golf-course.js and dist/sport-grounds.js from OpenStreetMap.
//   node tools/build-sport-grounds.mjs              asks an Overpass server
//   node tools/build-sport-grounds.mjs reply.json   reads a saved Overpass reply
// The reply is never kept in the repository. Every feature carries its OSM id.
import {readFile,writeFile} from 'node:fs/promises';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance} from '../dist/landscape-kit.js';

const bbox='42.282,-71.318,42.299,-71.294';
const query=`[out:json][timeout:60];(nwr["golf"](${bbox});nwr["leisure"~"^(pitch|golf_course|track)$"](${bbox});nwr["barrier"="fence"]["landuse"="recreation_ground"](${bbox}););out body geom;`;
// Public Overpass instances, tried in turn. Any one of them may be busy or down.
const servers=['https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];

async function overpass() {
  for(const server of servers) {
    try {
      const reply=await fetch(server,{method:'POST',headers:{'User-Agent':'campus-survey-check','Content-Type':'application/x-www-form-urlencoded'},
        body:'data='+encodeURIComponent(query),signal:AbortSignal.timeout(90000)});
      if(reply.ok)return await reply.json();
    } catch {}
  }
  throw new Error('No Overpass server answered. Save a reply and pass its path.');
}

const [lon0,lat0]=geo.origin,[west,north,east,south]=geo.bounds;
const metresEast=111320*Math.cos(lat0*Math.PI/180);
const round=v=>Math.round(v*10)/10;
const point=({lon,lat})=>[(lon-lon0)*metresEast,(lat0-lat)*111132];
const rounded=ring=>ring.map(([x,z])=>[round(x),round(z)]).filter((p,i,all)=>!i||p[0]!==all[i-1][0]||p[1]!==all[i-1][1]);
// A closed way repeats its first node. The map's rings do not.
const ring=geometry=>geometry.slice(0,-1).map(point);

// Sutherland–Hodgman against the four edges of the map.
function clipRing(poly) {
  const edges=[[p=>p[0]>=west,(a,b)=>cut(a,b,0,west)],[p=>p[0]<=east,(a,b)=>cut(a,b,0,east)],
    [p=>p[1]>=north,(a,b)=>cut(a,b,1,north)],[p=>p[1]<=south,(a,b)=>cut(a,b,1,south)]];
  function cut(a,b,axis,value){const t=(value-a[axis])/(b[axis]-a[axis]);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
  let out=poly;
  for(const [inside,cross] of edges) {
    const next=[];
    for(let i=0;i<out.length;i++) {
      const a=out[i],b=out[(i+1)%out.length];
      if(inside(a)){next.push(a);if(!inside(b))next.push(cross(a,b));}
      else if(inside(b))next.push(cross(a,b));
    }
    out=next;
  }
  return out;
}
// The part of a play line that lies on the map.
function clipLine(line) {
  const inside=p=>p[0]>=west&&p[0]<=east&&p[1]>=north&&p[1]<=south,out=[];
  for(let i=0;i+1<line.length;i++) {
    const a=line[i],b=line[i+1];
    let t0=0,t1=1;
    for(const [p,q] of [[a[0]-b[0],a[0]-west],[b[0]-a[0],east-a[0]],[a[1]-b[1],a[1]-north],[b[1]-a[1],south-a[1]]]) {
      if(p===0){if(q<0)t0=2;continue;}
      const r=q/p;
      if(p<0)t0=Math.max(t0,r);else t1=Math.min(t1,r);
    }
    if(t0>t1)continue;
    const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    if(!out.length||!inside(a))out.push(at(t0));
    out.push(at(t1));
  }
  return out;
}
const centre=poly=>[poly.reduce((s,p)=>s+p[0],0)/poly.length,poly.reduce((s,p)=>s+p[1],0)/poly.length];

const reply=process.argv[2]?JSON.parse(await readFile(process.argv[2],'utf8')):await overpass();
const ways=reply.elements.filter(e=>e.type==='way'&&e.geometry);
const relations=reply.elements.filter(e=>e.type==='relation');
const id=e=>e.type+'/'+e.id;
const onMap=poly=>poly.length>=3;
const byId=(a,b)=>a.osm.localeCompare(b.osm,'en',{numeric:true});

// ---- Nehoiden golf course ----
const club=relations.find(e=>e.tags?.leisure==='golf_course');
const play=ways.filter(e=>e.tags?.golf==='hole').map(e=>({ref:Number(e.tags.ref),par:Number(e.tags.par),osm:id(e),
  full:e.geometry.map(point)})).sort((a,b)=>a.ref-b.ref);
const area=kind=>ways.filter(e=>e.tags?.golf===kind).map(e=>({osm:id(e),poly:rounded(clipRing(ring(e.geometry)))})).filter(f=>onMap(f.poly));

const greens=area('green').map(green=>{
  // The pin stands where a mapped play line ends on the green. OSM does not map the cup.
  const hole=play.find(h=>contains(green.poly,...h.full.at(-1)));
  return {...green,hole:hole?.ref??null,flag:hole?hole.full.at(-1).map(round):null};
}).sort(byId);
const greenIds=new Set(greens.map(g=>g.osm));

const fairways=area('fairway').map(f=>({...f,holes:[]}));
for(const relation of relations.filter(e=>e.tags?.golf==='fairway')) {
  const rings=role=>relation.members.filter(m=>m.role===role&&m.geometry).map(m=>({osm:'way/'+m.ref,poly:rounded(clipRing(ring(m.geometry)))})).filter(m=>onMap(m.poly));
  for(const outer of rings('outer'))fairways.push({osm:id(relation),poly:outer.poly,holes:rings('inner').map(m=>m.poly)});
}
fairways.sort(byId);

const tees=area('tee').map(tee=>{
  // OSM numbers one tee. The others take each hole whose play line starts in
  // the box, or else the hole whose first leg passes nearest, within 30 m.
  const starting=play.filter(h=>contains(tee.poly,...h.full[0])).map(h=>h.ref);
  if(starting.length)return {...tee,holes:starting};
  const c=centre(tee.poly);
  const [near]=play.map(h=>({ref:h.ref,d:edgeDistance([h.full[0],h.full[1]],...c)})).sort((a,b)=>a.d-b.d);
  return {...tee,holes:near&&near.d<30?[near.ref]:[]};
}).sort(byId);
const bunkers=area('bunker').sort(byId);
const holes=play.map(({ref,par,osm,full})=>({ref,par,osm,line:rounded(clipLine(full))}));

// ---- Courts, pitches and the track ----
const fences=ways.filter(e=>e.tags?.barrier==='fence'&&e.tags.landuse==='recreation_ground')
  .map(e=>({osm:id(e),poly:rounded(ring(e.geometry))})).sort(byId);
const mapped=ways.filter(e=>e.tags?.leisure==='pitch').map(e=>({osm:id(e),sport:e.tags.sport??null,poly:rounded(ring(e.geometry))}));
const courts=mapped.filter(p=>p.sport==='tennis').map(({osm,poly})=>({osm,poly})).sort(byId);
function line(a,b,c,d) {
  const det=(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]);
  const t=((c[0]-a[0])*(d[1]-c[1])-(c[1]-a[1])*(d[0]-c[0]))/det;
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
}
const pitches=mapped.filter(p=>p.sport&&p.sport!=='tennis').map(pitch=>{
  if(pitch.sport!=='baseball'&&pitch.sport!=='softball')return pitch;
  // The two longest edges of a diamond's outline are its foul lines. They meet at home plate.
  const n=pitch.poly.length,edges=pitch.poly.map((a,i)=>[a,pitch.poly[(i+1)%n]]);
  const [first,second]=edges.sort((p,q)=>Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])-Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]));
  const home=line(...first,...second);
  const far=([a,b])=>Math.hypot(a[0]-home[0],a[1]-home[1])>Math.hypot(b[0]-home[0],b[1]-home[1])?a:b;
  return {...pitch,home:home.map(round),foul:[far(first),far(second)]};
}).sort(byId);
const plain=mapped.filter(p=>!p.sport);
const tracks=ways.filter(e=>e.tags?.leisure==='track').map(e=>{
  const poly=rounded(ring(e.geometry));
  // A pitch mapped wholly inside the track is the ground the track runs round.
  const infield=plain.find(p=>p.poly.every(q=>contains(poly,...q)));
  return {osm:id(e),sport:e.tags.sport??null,poly,infield:infield?{osm:infield.osm,poly:infield.poly}:null};
}).sort(byId);

const stamp=reply.osm3s?.timestamp_osm_base?.slice(0,10)??'unknown';
const rows=list=>'[\n'+list.map(item=>'    '+JSON.stringify(item)).join(',\n')+'\n  ]';
const header=name=>`// Generated by tools/build-sport-grounds.mjs. Do not edit by hand.
// ${name} as mapped in OpenStreetMap on ${stamp}. © OpenStreetMap contributors, Open Database License 1.0.
// Coordinates are map metres, x east and z south, rounded to the decimetre and clipped to the map.
`;
await writeFile(new URL('../dist/golf-course.js',import.meta.url),header('The Nehoiden golf course')+`export const golfCourse={
  name:${JSON.stringify(club?.tags.name??'')},osm:${JSON.stringify(club?id(club):'')},par:${Number(club?.tags['golf:par'])||null},
  holes:${rows(holes)},
  fairways:${rows(fairways)},
  greens:${rows(greens)},
  tees:${rows(tees)},
  bunkers:${rows(bunkers)}
};
`);
await writeFile(new URL('../dist/sport-grounds.js',import.meta.url),header('Tennis courts, their fences, the pitches with a sport tag, and the running track')+`export const sportGrounds={
  courts:${rows(courts)},
  fences:${rows(fences)},
  pitches:${rows(pitches)},
  tracks:${rows(tracks)}
};
`);
console.log({stamp,holes:holes.length,fairways:fairways.length,greens:greens.length,tees:tees.length,bunkers:bunkers.length,
  courts:courts.length,fences:fences.length,pitches:pitches.map(p=>p.sport),tracks:tracks.length,
  left:plain.filter(p=>!tracks.some(t=>t.infield?.osm===p.osm)).map(p=>p.osm),greenRings:[...greenIds].length});
