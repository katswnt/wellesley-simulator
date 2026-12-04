import {geo} from './map-data.js';

// The west recess in the College's October 18, 2017 photograph. The footprint
// fixes the wall plane. Step dimensions and the end of the visible walk are
// modeled estimates. The separate directory arrival stays at the north wing.
export const insteadWall=5;
const [a,b]=geo.buildings[68].poly.slice(insteadWall,insteadWall+2);
const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
export const insteadStation=.67*length;
const x0=a[0]+insteadStation*ux,z0=a[1]+insteadStation*uz;
export const insteadPoint=(s,d=0)=>[x0+s*ux-d*uz,z0+s*uz+d*ux];
const local=(x,z)=>[(x-x0)*ux+(z-z0)*uz,-(x-x0)*uz+(z-z0)*ux];

export const insteadPorch={landing:1.06,run:.30,rise:.14,half:.96,end:5.9};
const {landing,run,rise,half,end}=insteadPorch;
export const insteadStairFoot=landing+3*run;
export const insteadTreadBands=Array.from({length:4},(_,i)=>({
  start:i===0?0:landing+(i-1)*run,end:landing+i*run,rises:4-i
}));
const toler=.00001;
const nearby=(x,z)=>x>433&&x<443&&z>343&&z<350;
const walkCenter=d=>-.49*((d-insteadStairFoot)/(end-insteadStairFoot))**2;
const walkHalf=d=>half+.07*(d-insteadStairFoot);
export const insteadWalkRow=d=>[walkCenter(d)-walkHalf(d),walkCenter(d)+walkHalf(d)];
function surface(x,z){
  if(!nearby(x,z))return null;
  const [s,d]=local(x,z);
  if(d<-toler||d>end+toler)return null;
  if(d<insteadStairFoot-toler)return Math.abs(s)<=half+toler?d:null;
  const [l,r]=insteadWalkRow(d);
  return s>=l-toler&&s<=r+toler?d:null;
}
export const insteadPaving=(x,z)=>surface(x,z)!==null;
export const insteadRailOffset=half-.035;

export function createInsteadPorch(ground){
  const base=ground(...insteadPoint(0,insteadStairFoot))+.029;
  function footway(x,z,d){
    const t=Math.min(1,Math.max(0,(d-insteadStairFoot)/.78));
    return base+(ground(x,z)+.023-base)*t;
  }
  function height(x,z){
    const d=surface(x,z);
    if(d===null)return null;
    if(d>=insteadStairFoot-toler)return footway(x,z,d);
    return base+rise*insteadTreadBands.find(t=>d<t.end-toler).rises;
  }
  function guard(x,z,feet=-Infinity){
    if(!nearby(x,z)||feet>=base+4*rise+.94)return false;
    const [s,d]=local(x,z);
    return d>=.10&&d<=insteadStairFoot+.12&&Math.abs(Math.abs(s)-insteadRailOffset)<.26;
  }
  return {base,threshold:base+4*rise,height,guard,footway};
}

export const insteadStairPlan=[insteadPoint(-half),insteadPoint(half),
  insteadPoint(half,insteadStairFoot),insteadPoint(-half,insteadStairFoot)];
export const insteadTreads=insteadTreadBands.map(({end:d})=>[insteadPoint(-half,d),insteadPoint(half,d)]);
export const insteadRails=[-1,1].map(side=>[.10,insteadStairFoot+.06].map(d=>insteadPoint(side*insteadRailOffset,d)));
export const insteadWalkDepths=Array.from({length:17},(_,i)=>insteadStairFoot+(end-insteadStairFoot)*i/16);
export const insteadWalkPlan=[
  ...insteadWalkDepths.map(d=>insteadPoint(insteadWalkRow(d)[0],d)),
  ...insteadWalkDepths.slice().reverse().map(d=>insteadPoint(insteadWalkRow(d)[1],d))
];


// Two low foundation beds frame the short paved approach.
export const insteadPlanting=[
  [-2.30,1.24,.90,.62,1.22],[-2.90,1.82,1.11,.69,1.20],[-2.33,2.68,.89,.69,1.06],
  [-3.26,2.80,1.24,.78,1.38],[-2.98,3.50,1.05,.66,.98],[2.44,2.45,1.09,.78,1.18],
  [3.16,2.55,1.06,.71,1.36],[2.28,3.34,.86,.67,1.00],[3.13,3.62,1.18,.76,1.08],
  [3.84,3.07,1.13,.71,1.21],
].map(([s,d,...shape])=>[...insteadPoint(s,d),...shape]);
