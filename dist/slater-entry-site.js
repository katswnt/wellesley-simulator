import {geo} from './map-data.js';

// Slater's west portico, shown in the Historical Commission's Agora House profile.
const [a,b]=geo.buildings[63].poly;
const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
export const slaterPoint=(s,d)=>[a[0]+s*ux-d*uz,a[1]+s*uz+d*ux];
const local=(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,-(x-a[0])*uz+(z-a[1])*ux];
export const slaterEntry={center:5.72,porchHalfWidth:3.08,pathHalfWidth:2.60,
  landingBack:-.025,landingFront:2.08,foot:3.18,approachEnd:9.55,
  railBack:.48,railFront:3.13,railOffset:2.99,doorDepth:.132};
const {center,porchHalfWidth,pathHalfWidth,landingBack,landingFront,foot,approachEnd,railBack,railFront,railOffset}=slaterEntry;
const treadDepth=(foot-landingFront)/3;
const nosings=[landingFront,landingFront+treadDepth,landingFront+2*treadDepth,foot];
// Visiting uses the mapped wall plane. The rendered leaf projects forward as trim.
export const slaterDoor=slaterPoint(center,0);
export const slaterArrival=slaterPoint(center,3.2);
const panel=(half,near,far)=>[slaterPoint(center-half,near),slaterPoint(center+half,near),
  slaterPoint(center+half,far),slaterPoint(center-half,far)];
export const slaterPavingPlan=[panel(porchHalfWidth,landingBack,foot),panel(pathHalfWidth,foot,approachEnd)];
const railSides=[center-railOffset,center+railOffset];
// Four supports carry the pediment along the landing's front, as the College's
// campus-map photograph shows them: a round Ionic column either side of the
// door and a square anta at each outer corner. A square one is held as the
// circle round its shaft.
export const slaterColumns=[[1.63,.256,false],[2.50,.30,true]].flatMap(([offset,radius,square])=>
  [-1,1].map(side=>({s:center+side*offset,d:1.67,radius,square})));
export const slaterColumnPlan=slaterColumns.map(c=>[...slaterPoint(c.s,c.d),c.radius]);
export const slaterTreadLines=nosings.map(d=>[slaterPoint(center-porchHalfWidth,d),slaterPoint(center+porchHalfWidth,d)]);
export const slaterRailLines=railSides.map(s=>[slaterPoint(s,railBack),slaterPoint(s,railFront)]);
const nearby=(x,z)=>x>-137&&x<-122&&z>282&&z<293;
const railAt=(s,d)=>d>=railBack-.10&&d<=railFront+.10&&railSides.some(side=>Math.abs(s-side)<.15);
// A walker's middle keeps a hand's width off the shaft, as it does off a rail.
const columnAt=(s,d)=>slaterColumns.some(c=>Math.hypot(s-c.s,d-c.d)<c.radius+.10);
export function slaterPaving(x,z){
  if(!nearby(x,z))return false;
  const [s,d]=local(x,z);
  return d>=landingBack&&d<=approachEnd&&Math.abs(s-center)<=(d<foot?porchHalfWidth:pathHalfWidth);
}

export function createSlaterEntry(ground){
  const grade=(s,d)=>ground(...slaterPoint(s,d));
  const across=d=>[-1,0,1].map(k=>grade(center+k*porchHalfWidth,d));
  const floor=Math.max(grade(length/2,0)+.24,Math.max(...across(landingBack))+.02);
  const toe=Math.min(floor-.4,Math.max(...across(foot))+.08);
  const rise=(floor-toe)/4;
  const treads=nosings.slice(1).map((front,i)=>({back:nosings[i],front,top:floor-(i+1)*rise}));
  const depths=[foot,3.8,4.45,5.1,5.85,6.55,7.25,8,8.65,9.06,approachEnd];
  const approach=depths.map(d=>{
    const blend=Math.min(1,(d-foot)/2.53),lift=d===approachEnd?.006:.105;
    const top=s=>toe+(grade(s,d)+lift-toe)*blend;
    return {d,left:top(center-pathHalfWidth),right:top(center+pathHalfWidth)};
  });
  const railTop=d=>floor+.84-(floor-toe)*(Math.max(landingFront,d)-landingFront)/(foot-landingFront);

  function height(x,z){
    if(!nearby(x,z))return null;
    const [s,d]=local(x,z);
    if(d<landingBack||d>approachEnd)return null;
    if(d<foot){
      if(Math.abs(s-center)>porchHalfWidth)return null;
      if(d<landingFront)return floor;
      return treads[Math.min(treads.length-1,Math.floor((d-landingFront)/treadDepth))].top;
    }
    if(Math.abs(s-center)>pathHalfWidth)return null;
    const index=Math.max(1,approach.findIndex(row=>d<=row.d));
    const prev=approach[index-1],next=approach[index];
    const u=(s-center+pathHalfWidth)/(2*pathHalfWidth),v=(d-prev.d)/(next.d-prev.d);
    // Use the same diagonal as the drawn path's quad.
    return u>v?prev.left*(1-u)+prev.right*(u-v)+next.right*v
      :prev.left*(1-v)+next.left*(v-u)+next.right*u;
  }
  function barrier(x,z,feet=-Infinity){
    if(!nearby(x,z))return false;
    const [s,d]=local(x,z);
    // The columns stood in the walk with nothing to stop a walker or a bicycle passing through them.
    return railAt(s,d)&&feet<railTop(d)||columnAt(s,d)&&feet<floor+5;
  }
  return {floor,toe,treads,approach,railTop,height,barrier};
}

export function onSlaterRail(x,z){
  if(!nearby(x,z))return false;
  return railAt(...local(x,z));
}
export function onSlaterColumn(x,z){
  if(!nearby(x,z))return false;
  return columnAt(...local(x,z));
}
