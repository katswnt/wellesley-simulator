import {geo} from './map-data.js';

// The northwest notch in the surveyed footprint opens toward Norfolk Terrace.
// The game door is on the back wall of the open porch, centered on its stair.
const [, , a,b]=geo.buildings[159].poly;
const width=Math.hypot(b[0]-a[0],b[1]-a[1]),center=width/2;
const ux=(b[0]-a[0])/width,uz=(b[1]-a[1])/width;
export const ridgewayPoint=(s,d)=>[a[0]+s*ux+d*uz,a[1]+s*uz-d*ux];
const local=(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,(x-a[0])*uz-(z-a[1])*ux];

export const ridgewayEntry={width,center,floor:47.62,porchBack:-.035,porchFront:4.72,
  stairFoot:6.36,walkEnd:11.5,stairHalf:1.06,pathHalf:1.13,pierWidth:.31,pierDepth:.32};
const {floor,porchBack,porchFront,stairFoot,walkEnd,stairHalf,pathHalf,pierWidth,pierDepth}=ridgewayEntry;
export const ridgewayDoor=ridgewayPoint(center,0);
export const ridgewayArrival=ridgewayPoint(center,3.2);
const treadDepth=(stairFoot-porchFront)/4;
const nosings=Array.from({length:5},(_,i)=>porchFront+i*treadDepth);
export const ridgewayPiers=[.23,width/3,width*2/3,width-.23];
const panel=(left,right,near,far)=>[
  ridgewayPoint(left,near),ridgewayPoint(right,near),ridgewayPoint(right,far),ridgewayPoint(left,far)
];
export const ridgewayPavingPlan=[panel(.07,width-.07,porchBack,porchFront),
  panel(center-stairHalf,center+stairHalf,porchFront,stairFoot),panel(center-pathHalf,center+pathHalf,stairFoot,walkEnd)];
export const ridgewayTreads=nosings.map(d=>[ridgewayPoint(center-stairHalf,d),ridgewayPoint(center+stairHalf,d)]);
// The July 2022 Norfolk Terrace view shows a single iron rail, on the
// stair's right as one walks up (the low-s side of the notch wall).
const railOffsets=[center-stairHalf+.035];
export const ridgewayRails=railOffsets.map(s=>[ridgewayPoint(s,porchFront-.09),ridgewayPoint(s,stairFoot-.04)]);
const nearby=(x,z)=>x>736&&x<755&&z>-34&&z<-18;
const isRail=(s,d)=>d>=porchFront-.17&&d<=stairFoot+.07&&railOffsets.some(p=>Math.abs(s-p)<.14);
const atPorchFront=(s,d)=>s>=.04&&s<=width-.04&&Math.abs(d-porchFront)<.16;
const atPier=s=>ridgewayPiers.some(p=>Math.abs(s-p)<pierWidth/2+.14);
export function ridgewayPaving(x,z){
  if(!nearby(x,z))return false;
  const [s,d]=local(x,z);
  if(d<porchBack||d>walkEnd)return false;
  if(d<porchFront)return s>=.07&&s<=width-.07;
  return Math.abs(s-center)<=(d<stairFoot?stairHalf:pathHalf);
}

export function createRidgewayEntry(ground){
  const base=Math.max(...[-pathHalf,0,pathHalf].map(offset=>ground(...ridgewayPoint(center+offset,stairFoot))))+.09;
  const rise=(floor-base)/5;
  const treads=nosings.slice(1).map((d,i)=>({near:nosings[i],far:d,y:floor-(i+1)*rise}));
  const approach=[stairFoot,6.98,7.64,8.3,8.95,9.60,10.35,11.0,walkEnd].map(d=>{
    const blend=Math.min(1,(d-stairFoot)/1.6);
    const edge=s=>base+(ground(...ridgewayPoint(s,d))+(d===walkEnd?.016:.105)-base)*blend;
    return {d,l:edge(center-pathHalf),r:edge(center+pathHalf)};
  });
  const railTop=d=>floor+.88-(floor-base)*(Math.max(porchFront,d)-porchFront)/(stairFoot-porchFront);
  function height(x,z){
    if(!ridgewayPaving(x,z))return null;
    const [s,d]=local(x,z);
    if(d<porchFront)return floor;
    if(d<stairFoot)return treads[Math.min(treads.length-1,Math.floor((d-porchFront)/treadDepth))].y;
    const i=Math.max(1,approach.findIndex(row=>d<=row.d)),a=approach[i-1],b=approach[i];
    const u=(s-center+pathHalf)/(2*pathHalf),v=(d-a.d)/(b.d-a.d);
    return u>v?a.l*(1-u)+a.r*(u-v)+b.r*v:a.l*(1-v)+b.l*(v-u)+b.r*u;
  }
  return {base,approach,treads,railTop,height};
}

const front=geo.buildings[159].poly[7],end=geo.buildings[159].poly[0];
const span=Math.hypot(end[0]-front[0],end[1]-front[1]);
const tx=(end[0]-front[0])/span,tz=(end[1]-front[1])/span;
export const ridgewayWall={from:span*.08,to:span*.91,depth:3,top:48.06};
export function ridgewayEntryBarrier(x,z,feet=-Infinity){
  const dx=x-front[0],dz=z-front[1];
  if(Math.abs(dx)<span+4&&Math.abs(dz)<span+4&&feet<ridgewayWall.top){
    const s=dx*tx+dz*tz,n=dx*tz-dz*tx;
    if(s>ridgewayWall.from-.25&&s<ridgewayWall.to+.25&&Math.abs(n-ridgewayWall.depth)<.44)return true;
  }
  if(!nearby(x,z))return false;
  const [s,d]=local(x,z);
  if(isRail(s,d)&&feet<floor+.9)return true;
  if(d>=porchFront-pierDepth-.08&&d<=porchFront+.12&&atPier(s))return true;
  if(!atPorchFront(s,d))return false;
  // Below the porch, the stair is the only way up. Once on the landing
  // the open bays stay open, with only their masonry piers blocking passage.
  return feet<floor-.22&&Math.abs(s-center)>stairHalf;
}
