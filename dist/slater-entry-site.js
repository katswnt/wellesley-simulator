import {geo} from './map-data.js';

// Slater's west front. The portico's columns and door are shown in the
// Historical Commission's Agora House profile. The Street View frames from the
// walk in front (July 2017) and a photosphere from the steps (August 2020) show
// a grey timber deck across the front. It runs from in front of the north
// window, under the portico, and on as a narrower walk past the south wing.
// Four risers, white with grey treads, come down to a brick patio across the
// north half. A black rail guards the deck's north end and follows the steps
// down; a black handrail on three posts closes the steps' south end. The walk
// runs south past the south wing and on past its corner to the side path, with a
// white fascia over the planting where the ground falls away from it.
const [a,b]=geo.buildings[63].poly;
const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
export const slaterPoint=(s,d)=>[a[0]+s*ux-d*uz,a[1]+s*uz+d*ux];
const local=(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,-(x-a[0])*uz+(z-a[1])*ux];
// Along the front from its north end (s) and out from the wall (d). The deck
// spans deckNorth to stairSouth out to deckFront; the walk south of it runs
// out to walkFront and ends at deckSouth, 2.4 m past the south corner, where
// the side path meets it. The steps fill deckNorth to stairSouth from deckFront to foot; the
// brick patio is pathHalfWidth either side of the door out to approachEnd.
export const slaterEntry={center:5.72,deckNorth:1.9,stairSouth:6.55,deckSouth:15.85,
  landingBack:-.025,deckFront:3.62,walkFront:2.4,foot:4.52,pathHalfWidth:4.4,approachEnd:9.55,
  board:.14,doorDepth:.132};
const {center,deckNorth,stairSouth,deckSouth,landingBack,deckFront,walkFront,foot,pathHalfWidth,approachEnd}=slaterEntry;
const treadDepth=(foot-deckFront)/3;
const nosings=[deckFront,deckFront+treadDepth,deckFront+2*treadDepth,foot];
// The north rail runs from the wall out along the deck's end and down the
// steps; the south handrail closes the steps from the walk's corner down.
export const slaterRails=[
  {s:deckNorth+.05,from:.25,to:foot-.05,posts:[.25,1.3,2.45,deckFront,deckFront+.45,foot-.05]},
  {s:stairSouth-.05,from:walkFront+.05,to:foot-.05,posts:[walkFront+.05,deckFront,foot-.05]}];
// Visiting uses the mapped wall plane. The rendered leaf projects forward as trim.
export const slaterDoor=slaterPoint(center,0);
export const slaterArrival=slaterPoint(center,3.2);
const panel=(left,right,near,far)=>[slaterPoint(left,near),slaterPoint(right,near),
  slaterPoint(right,far),slaterPoint(left,far)];
export const slaterPavingPlan=[panel(deckNorth,stairSouth,landingBack,foot),panel(stairSouth,deckSouth,landingBack,walkFront),
  panel(center-pathHalfWidth,center+pathHalfWidth,foot,approachEnd)];
// Four supports carry the pediment along the landing's front, as the College's
// campus-map photograph shows them: a round Ionic column either side of the
// door and a square anta at each outer corner. A square one is held as the
// circle round its shaft.
export const slaterColumns=[[1.63,.256,false],[2.50,.30,true]].flatMap(([offset,radius,square])=>
  [-1,1].map(side=>({s:center+side*offset,d:1.67,radius,square})));
export const slaterColumnPlan=slaterColumns.map(c=>[...slaterPoint(c.s,c.d),c.radius]);
export const slaterTreadLines=nosings.map(d=>[slaterPoint(deckNorth,d),slaterPoint(stairSouth,d)]);
export const slaterRailLines=slaterRails.map(r=>[slaterPoint(r.s,r.from),slaterPoint(r.s,r.to)]);
const nearby=(x,z)=>x>-140&&x<-119&&z>279&&z<299;
const railAt=(s,d)=>slaterRails.some(r=>d>=r.from-.10&&d<=r.to+.10&&Math.abs(s-r.s)<.15);
// A walker's middle keeps a hand's width off the shaft, as it does off a rail.
const columnAt=(s,d)=>slaterColumns.some(c=>Math.hypot(s-c.s,d-c.d)<c.radius+.10);
const onDeck=(s,d)=>d>=landingBack&&(s>=deckNorth&&s<=stairSouth&&d<deckFront||s>stairSouth&&s<=deckSouth&&d<=walkFront);
const onStairs=(s,d)=>s>=deckNorth&&s<=stairSouth&&d>=deckFront&&d<foot-1e-6;
const onPatio=(s,d)=>d>=foot-1e-6&&d<=approachEnd&&Math.abs(s-center)<=pathHalfWidth;
export function slaterPaving(x,z){
  if(!nearby(x,z))return false;
  const [s,d]=local(x,z);
  return onDeck(s,d)||onStairs(s,d)||onPatio(s,d);
}

export function createSlaterEntry(ground){
  const grade=(s,d)=>ground(...slaterPoint(s,d));
  const across=d=>[deckNorth,center,stairSouth].map(s=>grade(s,d));
  const floor=Math.max(grade(length/2,0)+.24,Math.max(...across(landingBack))+.02);
  // Four risers of no more than 0.185 m; the patio is raised to meet the lowest.
  const toe=Math.max(floor-.74,Math.min(floor-.4,Math.max(...across(foot))+.08));
  const rise=(floor-toe)/4;
  const treads=nosings.slice(1).map((front,i)=>({back:nosings[i],front,top:floor-(i+1)*rise}));
  const depths=[foot,5.12,5.85,6.55,7.25,8,8.65,9.06,approachEnd];
  const approach=depths.map(d=>{
    const blend=Math.min(1,(d-foot)/2.53),lift=d===approachEnd?.006:.105;
    const top=s=>toe+(grade(s,d)+lift-toe)*blend;
    return {d,left:top(center-pathHalfWidth),right:top(center+pathHalfWidth)};
  });
  // The College's walk is level, but the game's lawn rises about 0.15 m a metre
  // along the front and falls away from the wall. The walk keeps the deck's
  // level until that lawn reaches it, then climbs as a ramp just clear of the
  // lawn at its highest across the walk, every station 0.75 m, to its end.
  const lawnAcross=s=>{
    let top=-Infinity;
    for(let d=landingBack-.1;d<=walkFront+.1;d+=.1)top=Math.max(top,grade(s,d));
    return top;
  };
  const count=Math.ceil((deckSouth-stairSouth)/.75),stations=[];
  for(let k=0;k<=count;k++){
    const s=stairSouth+(deckSouth-stairSouth)*k/count;
    let lawn=-Infinity;
    for(let o=-.4;o<=.4;o+=.1)lawn=Math.max(lawn,lawnAcross(s+o));
    stations.push({s,top:Math.max(floor,lawn+.03,stations.at(-1)?.top??floor)});
  }
  // One level run to the last station at the deck's level.
  const level=stations.findLastIndex(row=>row.top===floor);
  const ramp=[stations[0],...stations.slice(Math.max(1,level))];
  const walkTop=s=>{
    const j=Math.max(1,ramp.findIndex(row=>s<=row.s));
    const a=ramp[j-1],b=ramp[j]??a,u=b.s>a.s?Math.min(1,Math.max(0,(s-a.s)/(b.s-a.s))):0;
    return a.top+(b.top-a.top)*u;
  };
  const railTop=d=>floor+.84-(floor-toe)*(Math.max(deckFront,d)-deckFront)/(foot-deckFront);

  function height(x,z){
    if(!nearby(x,z))return null;
    const [s,d]=local(x,z);
    if(onDeck(s,d))return s>stairSouth?walkTop(s):floor;
    if(onStairs(s,d))return treads[Math.min(treads.length-1,Math.floor((d-deckFront)/treadDepth))].top;
    if(!onPatio(s,d))return null;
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
  return {floor,toe,treads,approach,ramp,walkTop,railTop,height,barrier};
}

export function onSlaterRail(x,z){
  if(!nearby(x,z))return false;
  return railAt(...local(x,z));
}
export function onSlaterColumn(x,z){
  if(!nearby(x,z))return false;
  return columnAt(...local(x,z));
}
