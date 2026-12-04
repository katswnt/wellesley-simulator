import {geo} from './map-data.js';
import {roadLift} from './pavement-dimensions.js';

// The recessed bay is visible left of the sash under the smaller refractor
// dome in the July 2017 view and the close Commons photograph. Fix its plane
// to the mapped marble wing. Station and tread dimensions are visual estimates.
export const whitinWestFace=64;
export const whitinWestStation=6.70;
const [a,b]=geo.buildings[73].poly.slice(whitinWestFace,whitinWestFace+2);
const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
const cx=a[0]+whitinWestStation*ux,cz=a[1]+whitinWestStation*uz;
export const whitinWestPoint=(s=0,d=0)=>[cx+s*ux+d*uz,cz+s*uz-d*ux];
const local=(x,z)=>[(x-cx)*ux+(z-cz)*uz,(x-cx)*uz-(z-cz)*ux];

export const whitinWestSteps={half:1.16,rail:1.04,recess:.56,landing:.62,run:.30,rise:.15,head:2.33};
const {half,rail,recess,landing,run,rise}=whitinWestSteps;
export const whitinWestFoot=landing+2*run;
export const whitinWestBands=[
  {start:-recess,end:landing,rises:3},
  {start:landing,end:landing+run,rises:2},
  {start:landing+run,end:whitinWestFoot,rises:1}
];
const apronEnd=s=>2.27+.27*s;
const onSite=(x,z)=>x>234&&x<239&&z>-195&&z<-191;
export function whitinWestPaving(x,z){
  if(!onSite(x,z))return false;
  const [s,d]=local(x,z);
  return Math.abs(s)<=half&&d>=-recess&&d<=apronEnd(s);
}

// The new doorstep is physical exterior only. Collision lets a visitor reach
// the leaf without passing through it or changing the directory portal.
export function whitinWestRecess(x,z){
  if(!onSite(x,z))return false;
  const [s,d]=local(x,z);
  return Math.abs(s)<.76&&d>-.32&&d<.39;
}

export function createWhitinWestEntry(ground){
  const base=ground(...whitinWestPoint(0,whitinWestFoot))+roadLift+.012;
  const sill=base+3*rise;
  const rightRun=apronEnd(half)-whitinWestFoot,leftRun=apronEnd(-half)-whitinWestFoot;
  const endHeight=s=>ground(...whitinWestPoint(s,apronEnd(s)))+roadLift+.012;
  const rightDelta=endHeight(half)-base,leftDelta=endHeight(-half)-base;
  function apronHeight(s,d=apronEnd(s)){
    // The two planes use the same diagonal as the rendered apron.
    const t=(s+half)/(2*half),depth=d-whitinWestFoot,diagonal=t*rightRun;
    if(depth<=diagonal)return base+rightDelta*depth/rightRun;
    return base+rightDelta*t+leftDelta*(depth-diagonal)/leftRun;
  }
  function height(x,z){
    if(!whitinWestPaving(x,z))return null;
    const [s,d]=local(x,z);
    if(d>=whitinWestFoot)return apronHeight(s,d);
    return base+rise*whitinWestBands.find(tread=>d<tread.end).rises;
  }
  function guard(x,z,feet=-Infinity){
    if(!onSite(x,z)||feet>=sill+.89)return false;
    const [s,d]=local(x,z);
    return d>=.035&&d<=whitinWestFoot+.09&&Math.abs(Math.abs(s)-rail)<.25;
  }
  const passage=(x,z,feet=-Infinity)=>feet<sill+whitinWestSteps.head-.40&&whitinWestRecess(x,z);
  return {base,sill,apronHeight,height,guard,passage};
}

const sidePlan=(near,far)=>[
  whitinWestPoint(-half,near),whitinWestPoint(half,near),
  whitinWestPoint(half,far(half)),whitinWestPoint(-half,far(-half))
];
export const whitinWestPlan=sidePlan(-recess,()=>whitinWestFoot);
export const whitinWestApron=sidePlan(whitinWestFoot,apronEnd);
export const whitinWestTreads=whitinWestBands.map(({end})=>[-half,half].map(s=>whitinWestPoint(s,end)));
export const whitinWestRails=[-rail,rail].map(s=>[.05,whitinWestFoot+.035].map(d=>whitinWestPoint(s,d)));
