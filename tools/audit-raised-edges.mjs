// Every edge of raised footing that shows open air: a flight, landing, terrace or deck a walker
// stands on, beside plain ground a rise or more below it, with nothing drawn between the two.
// Munger's court stair was this: treads and one-rise risers with no side walls, 2 m over the lawn.
// node tools/audit-raised-edges.mjs prints the edges by place; --json [file] writes each one.
// tests/raised-edges.test.mjs pins it: an edge must lie at a listed place, with its reason.
//
// The campus is built as the game builds it, without a browser, on the game's own carved ground:
// buildings, grounds (walks, the shared stair flights, bridges) and the Bates courtyard.
// On a 1 m lattice, a cell whose footing stands 0.3 m or more over the ground is raised. Where the
// next cell is plain walkable ground, two level rays are cast from it toward the raised cell: one
// at mid-height of the drop and one just over the grass. A ray that meets no drawn triangle is
// an open edge: mid, the side of the flight is hollow; low, it hangs off the ground.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {cleanSurveys} from '../dist/survey-clean.js';
import {campusCollision} from '../dist/world.js';
import {buildCampus} from '../dist/campus-buildings.js';
import {makeGrounds} from '../dist/campus-grounds.js';
import {addBatesCourtyard} from '../dist/bates-courtyard.js';
import {contains,edgeDistance,extent} from '../dist/landscape-kit.js';
import {triangleIndex} from './exterior-checks.mjs';

export const limits={rise:.3,lattice:1,flush:.03,low:.07,reach:.6};

export function raisedEdges(){
  // Texture paint calls go nowhere.
  const previous=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  const scene=new T.Scene();
  let land,rules;
  try{
    // The terrain's own scene holds the ground tiles; only the yard retaining walls drawn with it,
    // and the terrace grass laid level behind them over the grid's ramp, are solid, so they join
    // the rest of the campus.
    const landScene=new T.Scene();
    land=buildTerrain(landScene,geo);
    for(const walls of landScene.children.filter(o=>o.name==='Yard retaining walls'||o.name==='Retaining wall terrace grass'))scene.add(walls);
    cleanSurveys(geo.buildings,land.groundHeight);
    rules=campusCollision(land.groundHeight);
    buildCampus(scene,geo,land.groundHeight);
    makeGrounds(scene,geo,rules.hAt,rules.rooted,land.waterAt,land.bridgeHeight,()=>false,land.groundHeight);
    addBatesCourtyard(scene,land.groundHeight);
  }finally{globalThis.document=previous;}
  scene.updateMatrixWorld(true);
  const tris=triangleIndex({scene,made:[],shared:{}}),ground=land.groundHeight,step=limits.lattice,edges=[],rims=[];
  const [west,north,east,south]=geo.bounds;
  for(let x=Math.ceil(west+4);x<east-4;x+=step)for(let z=Math.ceil(north+4);z<south-4;z+=step){
    const g=ground(x,z),h=rules.hAt(x,z);
    if(h-g<limits.rise||rules.solid(x,z,0,h))continue;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx*step,nz=z+dz*step,gn=ground(nx,nz);
      if(Math.abs(rules.hAt(nx,nz)-gn)>limits.flush||rules.solid(nx,nz,0,gn))continue;
      const floor=Math.max(g,gn),drop=h-floor;
      if(drop<limits.rise)continue;
      rims.push([x,z]);
      const open=[['mid',floor+drop/2],['low',floor+limits.low]].filter(([,y])=>!tris.cast(nx,y,nz,-dx,-dz,step+limits.reach)).map(([name])=>name);
      if(open.length)edges.push({x,z,toward:[dx,dz],drop:+drop.toFixed(2),open:open.join('+')});
    }
  }
  // rims: every raised cell that was held to this, so a test can tell a closed flight from one never looked at.
  return {edges,rims};
}

// The named building an edge is at or nearest, within 60 m.
const named=geo.buildings.filter(b=>b.name).map(b=>({name:b.name,poly:b.poly,box:extent(b.poly)}));
export function nearest(x,z){
  let best=60,name='open ground';
  for(const b of named){
    if(x<b.box[0]-best||x>b.box[2]+best||z<b.box[1]-best||z>b.box[3]+best)continue;
    const d=contains(b.poly,x,z)?0:edgeDistance(b.poly,x,z);
    if(d<best){best=d;name=b.name;}
  }
  return name;
}

// Edges that touch, as one place: [{x,z,count,least,most,open}], largest first.
export function places(edges){
  const left=new Set(edges),out=[];
  while(left.size){
    const [first]=left,group=[first];left.delete(first);
    for(let i=0;i<group.length;i++)for(const e of left)if(Math.hypot(e.x-group[i].x,e.z-group[i].z)<4){left.delete(e);group.push(e);}
    const x=group.reduce((s,e)=>s+e.x,0)/group.length,z=group.reduce((s,e)=>s+e.z,0)/group.length;
    out.push({x:+x.toFixed(1),z:+z.toFixed(1),near:nearest(x,z),count:group.length,least:Math.min(...group.map(e=>e.drop)),most:Math.max(...group.map(e=>e.drop)),
      open:[...new Set(group.flatMap(e=>e.open.split('+')))].sort().join('+')});
  }
  return out.sort((a,b)=>b.count-a.count);
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const {edges,rims}=raisedEdges(),json=process.argv.indexOf('--json');
  if(json>0){
    const text=JSON.stringify(edges);
    if(process.argv[json+1])writeFileSync(process.argv[json+1],text);else console.log(text);
  }else{
    for(const p of places(edges))console.log(String(p.count).padStart(3),'open edges at',p.x,p.z,p.near+',','drop',p.least,'to',p.most,'m,',p.open);
    console.log(edges.length,'open edges of raised footing, of',rims.length,'looked at');
  }
}
