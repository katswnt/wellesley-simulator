import {butlerBankAt,butlerBankHeight,butlerDockAt,butlerDockHeight,butlerLandingAt,butlerLandingHeight,butlerShoreline} from './butler-waterfront.js';
// The topographic and 3D views use the same shoreline, high-water surface,
// gently graded model bed and bridge clearances. The bed is not a depth survey.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const floatDepth=1.17;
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

export function buildWaterQuery(geo,groundHeight){
  const lakes=[],levels=new Map(),edgesByCell=new Map(),spans=[];
  const cell=(x,z)=>Math.floor(x/32)+','+Math.floor(z/32);
  let butlerLevel=null;
  for(const body of geo.water??[]){
    const boundary=butlerShoreline(body);
    const rings=[boundary,...body.holes??[]],bands=new Map();
    const readings=body.poly.map(([x,z])=>sampleGrid(geo.dem,x,z)).sort((a,b)=>a-b);
    const surface=body.surfaceElevation??((readings[Math.floor(readings.length*.24)]??0)+.05);
    if(boundary!==body.poly)butlerLevel=butlerDockHeight(surface);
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
      edge.lake=lake;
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
  for(const path of geo.paths??[]){
    if(!path.bridge)continue;
    const segments=path.points.slice(1).map((p,i)=>segment(path.points[i],p));
    const first=path.points[0],last=path.points.at(-1),length=segments.reduce((n,e)=>n+Math.sqrt(e.length2),0);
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
  function deckAt(x,z,margin=0){
    if(butlerLevel!==null&&x>=-428&&x<=-405&&z>=35&&z<=98){
      if(butlerDockAt(x,z))return butlerLevel;
      const landing=butlerLandingAt(x,z);
      if(landing)return butlerLandingHeight(landing,x,z,butlerLevel,dockGround);
      const up=butlerBankAt(x,z);
      if(up!==null)return butlerBankHeight(up,x,z,butlerLevel,dockGround);
    }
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
  function sample(x,z,feetY=Infinity){
    const lake=waterBody(x,z);
    if(!lake)return null;
    const deck=deckAt(x,z);if(deck!==null&&feetY>=deck-.55)return null;
    const bed=groundHeight?groundHeight(x,z):lake.surface-.30-Math.min(shoreAt(x,z,lake).distance,15)*.14;
    const depth=Math.max(0,lake.surface-bed);
    return {body:lake.body,surface:lake.surface,bed,depth,deep:depth>=floatDepth};
  }
  return Object.assign(sample,{waterBody,shoreAt,deckAt,levels});
}

// A small hysteresis band prevents swimming and walking from alternating on
// one wave or mesh seam. Entering from a fall retains a damped vertical speed.
export function createWaterState(){
  const state={swimming:false,wading:false,water:null,vy:0};
  state.reset=()=>{state.swimming=state.wading=false;state.vy=0;state.water=null;};
  state.step=(water,pos,verticalSpeed,dt)=>{
    const wasSwimming=state.swimming;
    const immersed=water&&pos.y<water.surface-.035;
    state.water=water;
    state.swimming=Boolean(immersed&&water.depth>=(wasSwimming?.97:floatDepth)&&(wasSwimming||pos.y<=water.surface-.72));
    state.wading=Boolean(immersed&&!state.swimming);
    if(state.swimming){
      if(!wasSwimming)state.vy=clamp(verticalSpeed*.42,-4,1);
      const level=water.surface-floatDepth;
      // Substep the damped spring so frame throttling does not affect buoyancy.
      const steps=Math.max(1,Math.ceil(dt/.018)),h=dt/steps;
      for(let i=0;i<steps;i++){
        state.vy+=((level-pos.y)*25-6.1*state.vy)*h;
        pos.y=clamp(pos.y+state.vy*h,Math.max(water.bed,water.surface-1.52),water.surface-.56);
      }
    }else state.vy=0;
    return state;
  };
  return state;
}
export function waterSpeed(state,sprint){
  if(state.swimming)return sprint?2.3:1.5;
  const amount=clamp((state.water?.depth??0)/floatDepth,0,1);
  return (sprint?5.6:3.5)*(1-.46*amount);
}

// Pose the existing student rig after its walking clip. Each avatar owns one
// stroke clock, so remote and local swimmers can tread or crawl independently.
export function createWaterPose(){
  let phase=0,tread=0,crawl=0,wet=0;
  function pose(avatar,state,dt){
    if(!state.swimming&&!state.wading){wet=0;crawl=0;return;}
    const b=avatar.bones,body=avatar.body;
    if(!b||!body)return;
    const speed=state.speed??0;
    phase=(phase+dt*speed/1.9)%1;tread+=dt*1.3;
    wet=Math.min(1,wet+dt*6);
    if(!state.swimming){
      // High-knee strides and hands held away from the body in the shallows.
      const depth=clamp(state.depth??.55,0,1),stride=Math.sin(phase*Math.PI*2);
      for(const [side,sg] of [['L',1],['R',-1]]){
        b['thigh'+side].rotation.x-=Math.max(0,sg*stride)*depth*.40;
        b['shin'+side].rotation.x+=Math.max(0,sg*stride)*depth*.59;
        b['uArm'+side].rotation.z+=sg*depth*.16;
      }
      body.updateMatrixWorld(true);return;
    }
    crawl+=(clamp((speed-.28)/.88,0,1)-crawl)*(1-Math.exp(-4*dt));
    const tau=Math.PI*2,roll=Math.sin(phase*tau)*.22*crawl;
    const tilt=(.13+1.02*crawl)*wet;
    body.rotation.set(tilt,state.facing,roll,'YXZ');
    // Rotate about the chest, fixing its reference height at the waterline.
    const pivot=1.18,advance=Math.sin(tilt)*pivot;
    body.position.set(state.pos.x-Math.sin(state.facing)*advance,
      state.pos.y+pivot*(1-Math.cos(tilt))+.039*Math.sin(tread*tau*2),
      state.pos.z-Math.cos(state.facing)*advance);
    b.neck.rotation.x=-.27*crawl;b.head.rotation.x=-.46*crawl;
    for(const [side,sg,offset] of [['L',1,0],['R',-1,.5]]){
      const p=(phase+offset)%1,pull=p<.56,u=pull?p/.56:(p-.56)/.44;
      const reach=pull?-2.78+2.66*u:-.12+3.46*u*u*(3-2*u);
      const beat=Math.sin(tau*tread+offset*tau),kick=Math.sin(3*tau*phase+offset*tau);
      const sweep=sg*(.84+.18*beat)*(1-crawl)+sg*(pull?.15:.55)*Math.sin(Math.PI*u)*crawl;
      b['uArm'+side].rotation.set(-.59*(1-crawl)+reach*crawl,sg*.32*beat*(1-crawl),sweep,'ZYX');
      b['fArm'+side].rotation.set(-.95*(1-crawl)-(.36+.53*Math.sin(Math.PI*u))*crawl,0,0);
      b['thigh'+side].rotation.set((-.61+.26*beat)*(1-crawl)+(.08+.24*kick)*crawl,0,sg*.27*(1-crawl));
      b['shin'+side].rotation.set((1.1+.20*beat)*(1-crawl)+(.20+.31*Math.max(0,-kick))*crawl,0,0);
      b['foot'+side].rotation.x=.30+.40*crawl;
    }
    body.updateMatrixWorld(true);
  }
  pose.reset=()=>{phase=tread=crawl=wet=0;};
  return pose;
}
