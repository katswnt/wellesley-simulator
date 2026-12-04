import {clubBridgeWay,clubDeckAt,clubShoreline} from './college-club-site.js';
import {butlerBankAt,butlerBankHeight,butlerDockAt,butlerDockHeight,butlerLandingAt,butlerLandingHeight,butlerShoreline} from './butler-waterfront.js';
import {lakeDepth} from './lake-bed.js';
// The topographic and 3D views use the same shoreline, high-water surface, bed
// and bridge clearances. Lake Waban's bed follows the 2012 depth survey where it
// has soundings. Everywhere else the bed is a gently graded model, not a survey.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const floatDepth=1.17;
// The ground mesh and the swimmer share this one bed. `lake` is a record from
// waterBody(), and shoreDistance is metres to the nearest mapped shore.
export function waterBed(lake,x,z,shoreDistance){
  const skirt=.30,model=skirt+Math.min(shoreDistance,15)*.14;
  const sounded=lake.body.name==='Lake Waban'?lakeDepth(x,z):null;
  // A sounded depth keeps the model's shallow skirt at the waterline and a bank no steeper than 0.6.
  return lake.surface-(sounded===null?model:clamp(sounded,skirt,skirt+shoreDistance*.6));
}
export function sampleGrid(grid,x,z){
  if(!grid)return 0;
  const {cols,rows,step,heights}=grid;
  const fx=clamp((x-grid.x)/step,0,cols-1),fz=clamp((z-grid.z)/step,0,rows-1);
  const ix=Math.min(Math.floor(fx),cols-2),iz=Math.min(Math.floor(fz),rows-2);
  const u=fx-ix,v=fz-iz,a=iz*cols+ix,nw=heights[a],se=heights[a+cols+1];
  return u>v?nw*(1-u)+heights[a+1]*(u-v)+se*v:nw*(1-v)+heights[a+cols]*(v-u)+se*u;
}

function segment(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  return {x:a[0],z:a[1],dx,dz,length2:dx*dx+dz*dz};
}
function fraction(s,x,z){return clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.length2||1),0,1);}
function distance2(s,x,z,t){return (x-s.x-t*s.dx)**2+(z-s.z-t*s.dz)**2;}

export function waterShoreline(body){
  return clubShoreline(body.name,butlerShoreline(body));
}

export function buildWaterQuery(geo,groundHeight){
  const lakes=[],levels=new Map(),edgesByCell=new Map(),spans=[],edges=[];
  const cell=(x,z)=>Math.floor(x/32)+','+Math.floor(z/32);
  let butlerLevel=null;
  for(const body of geo.water??[]){
    const butler=butlerShoreline(body),boundary=clubShoreline(body.name,butler);
    const rings=[boundary,...body.holes??[]],bands=new Map();
    const readings=body.poly.map(([x,z])=>sampleGrid(geo.dem,x,z)).sort((a,b)=>a-b);
    const surface=body.surfaceElevation??((readings[Math.floor(readings.length*.24)]??0)+.05);
    if(butler!==body.poly)butlerLevel=butlerDockHeight(surface);
    const lake={body,surface,bands,left:Infinity,right:-Infinity};lakes.push(lake);levels.set(body,surface);
    for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[j],b=ring[i],edge=segment(a,b);
      if(!edge.length2)continue;
      const left=Math.min(a[0],b[0]),right=Math.max(a[0],b[0]);
      const top=Math.min(a[1],b[1]),bottom=Math.max(a[1],b[1]);
      lake.left=Math.min(lake.left,left);lake.right=Math.max(lake.right,right);
      for(let row=Math.floor(top/16);row<=Math.floor(bottom/16);row++){
        if(!bands.has(row))bands.set(row,[]);bands.get(row).push(edge);
      }
      edge.lake=lake;edges.push(edge);
      for(let col=Math.floor((left-24)/32);col<=Math.floor((right+24)/32);col++){
        for(let row=Math.floor((top-24)/32);row<=Math.floor((bottom+24)/32);row++){
          const k=col+','+row;if(!edgesByCell.has(k))edgesByCell.set(k,[]);edgesByCell.get(k).push(edge);
        }
      }
    }
  }
  function waterBody(x,z){
    for(const lake of lakes){
      if(x<lake.left||x>lake.right)continue;
      const bands=lake.bands.get(Math.floor(z/16));if(!bands)continue;
      let inside=false;
      for(const e of bands)if((e.z>z)!==(e.z+e.dz>z)&&x<e.x+(z-e.z)*e.dx/e.dz)inside=!inside;
      if(inside)return lake;
    }
    return null;
  }
  function shoreAt(x,z,body=null){
    let best=null,d2=Infinity;
    for(const e of edgesByCell.get(cell(x,z))??[]){
      if(body&&e.lake!==body)continue;
      const d=distance2(e,x,z,fraction(e,x,z));if(d<d2){best=e.lake;d2=d;}
    }
    return {lake:best,distance:Math.sqrt(d2)};
  }
  // A long mapped way can carry the bridge tag for one short crossing. Where no deck was
  // measured, keep the stretch over water and a short approach at each end, so the rest
  // of the way lies on the ground instead of on a straight line between its two ends.
  function crossing(points,approach=4){
    const along=[0];for(let i=1;i<points.length;i++)along.push(along[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
    const total=along.at(-1),at=d=>{
      let i=1;while(i<points.length-1&&along[i]<d)i++;
      const t=(d-along[i-1])/((along[i]-along[i-1])||1);
      return [points[i-1][0]+(points[i][0]-points[i-1][0])*t,points[i-1][1]+(points[i][1]-points[i-1][1])*t];
    };
    let from=Infinity,to=-Infinity;
    for(let d=0;d<=total;d+=.5)if(waterBody(...at(d))){from=Math.min(from,d);to=Math.max(to,d);}
    from=Math.max(0,from-approach);to=Math.min(total,to+approach);
    if(!(to>from)||total-(to-from)<15)return points;
    return [at(from),...points.filter((_,i)=>along[i]>from&&along[i]<to),at(to)];
  }
  const clubBridge=(geo.paths??[]).some(p=>p.osmWay===clubBridgeWay);
  for(const path of geo.paths??[]){
    if(!path.bridge||path.osmWay===clubBridgeWay)continue;
    const points=path.deckElevation==null?crossing(path.points):path.points;
    const segments=points.slice(1).map((p,i)=>segment(points[i],p));
    const first=points[0],last=points.at(-1),length=segments.reduce((n,e)=>n+Math.sqrt(e.length2),0);
    if(!length)continue;
    let distance=0;
    for(const e of segments){
      const len=Math.sqrt(e.length2);
      const shore=shoreAt(e.x+e.dx*.5,e.z+e.dz*.5).lake;
      const minY=shore?shore.surface+.7:-Infinity;
      spans.push({...e,len,distance,length,half:(path.width||2)/2,
        from:path.deckElevation??Math.max(minY,sampleGrid(geo.dem,...first)),to:path.deckElevation??Math.max(minY,sampleGrid(geo.dem,...last))});
      distance+=len;
    }
  }
  const dockGround=groundHeight??((x,z)=>sampleGrid(geo.dem,x,z));
  function dockAt(x,z){
    if(butlerLevel===null||x< -428||x> -405||z<35||z>98)return null;
    if(butlerDockAt(x,z))return butlerLevel;
    const landing=butlerLandingAt(x,z);
    if(landing)return butlerLandingHeight(landing,x,z,butlerLevel,dockGround);
    const up=butlerBankAt(x,z);
    return up===null?null:butlerBankHeight(up,x,z,butlerLevel,dockGround);
  }
  function deckAt(x,z,margin=0){
    const club=clubBridge?clubDeckAt(x,z,margin):null;
    if(club!==null)return club;
    const dock=dockAt(x,z);
    if(dock!==null)return dock;
    for(const e of spans){
      const t=fraction(e,x,z);
      if(distance2(e,x,z,t)>(e.half+margin)**2)continue;
      const u=(e.distance+t*e.len)/e.length;
      const top=e.from+(e.to-e.from)*u;
      const ramp=clamp(Math.min(e.length*u,e.length*(1-u))/3.7,0,1);
      if(ramp===1)return top;
      const foot=groundHeight?groundHeight(x,z):sampleGrid(geo.dem,x,z);
      return foot+Math.max(0,top-foot)*ramp;
    }
    return null;
  }
  function sample(x,z,feetY=Infinity,deckQuery=deckAt){
    const lake=waterBody(x,z);
    if(!lake)return null;
    const deck=deckQuery(x,z);if(deck!==null&&feetY>=deck-.55)return null;
    const bed=groundHeight?groundHeight(x,z):waterBed(lake,x,z,shoreAt(x,z,lake).distance);
    const depth=Math.max(0,lake.surface-bed);
    return {body:lake.body,surface:lake.surface,bed,depth,deep:depth>=floatDepth};
  }
  // lakes and edges list every water body and shoreline segment in the order waterBody and shoreAt test them.
  return Object.assign(sample,{waterBody,shoreAt,deckAt,dockAt,levels,lakes,edges,bed:waterBed});
}

// A small hysteresis band prevents swimming and walking from alternating on
// one wave or mesh seam. Entering from a fall retains a damped vertical speed.
// `under` is how far the swimmer has dived below the floating level, in metres.
// `sink` is the diver's wish: 1 swims down, -1 swims up, 0 holds the depth. There
// is no air to run out of. The head is under water once `under` passes headUnder.
export const headUnder=.6;
const sinkRate=1.5,riseRate=1.9,bedClearance=.08;
export function createWaterState(){
  const state={swimming:false,wading:false,water:null,vy:0,under:0};
  state.reset=()=>{state.swimming=state.wading=false;state.vy=state.under=0;state.water=null;};
  state.step=(water,pos,verticalSpeed,dt,sink=0)=>{
    const wasSwimming=state.swimming;
    const immersed=water&&pos.y<water.surface-.035;
    state.water=water;
    state.swimming=Boolean(immersed&&water.depth>=(wasSwimming?.97:floatDepth)&&(wasSwimming||pos.y<=water.surface-.72));
    state.wading=Boolean(immersed&&!state.swimming);
    if(state.swimming){
      if(!wasSwimming)state.vy=clamp(verticalSpeed*.42,-4,1);
      const room=Math.max(0,water.depth-floatDepth-bedClearance);
      state.under=clamp(state.under+sink*(sink>0?sinkRate:riseRate)*dt,0,room);
      const level=water.surface-floatDepth-state.under;
      // Substep the damped spring so frame throttling does not affect buoyancy.
      const steps=Math.max(1,Math.ceil(dt/.018)),h=dt/steps;
      for(let i=0;i<steps;i++){
        state.vy+=((level-pos.y)*25-6.1*state.vy)*h;
        pos.y=clamp(pos.y+state.vy*h,Math.max(water.bed,level-.35),level+.61);
      }
    }else state.vy=state.under=0;
    return state;
  };
  return state;
}
export function waterSpeed(state,sprint){
  if(state.swimming)return sprint?2.3:1.5;
  const amount=clamp((state.water?.depth??0)/floatDepth,0,1);
  return (sprint?5.6:3.5)*(1-.46*amount);
}
