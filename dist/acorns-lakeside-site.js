// Acorns' lake-facing terrace, located on the mapped northwestern wall.
// The College campus photograph shows a screened porch, rail and short stair;
// Studio Luz's photograph confirms the paved terrace and cable guard.
import {geo} from './map-data.js';

const poly=geo.buildings[58].poly,a=poly[11],b=poly[12];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
const nx=uz,nz=-ux;
export const acornsTerrace={length,front:2.55,screenEnd:4.35,stairLeft:4.72,stairRight:6.75,stairEnd:4.25,rise:.56};
export const acornsPoint=(s,d)=>[a[0]+s*ux+d*nx,a[1]+s*uz+d*nz];
export const acornsLocal=(x,z)=>{const dx=x-a[0],dz=z-a[1];return [dx*ux+dz*uz,dx*nx+dz*nz];};
export const acornsStairPoint=d=>acornsPoint((acornsTerrace.stairLeft+acornsTerrace.stairRight)/2,d);
// The turn facing the stair and its tie-in on the lakeside path. Keep
// the last few metres of this lawn crossing clear of the porch beds.
export const acornsLawnApproach=[acornsStairPoint(acornsTerrace.stairEnd+1.1),[-166.1,212.7]];
export const acornsFloor=ground=>ground(...acornsPoint(length/2,0))+acornsTerrace.rise;

const smooth=(min,max,value)=>{
  const t=Math.max(0,Math.min(1,(value-min)/(max-min)));
  return t*t*(3-2*t);
};

// Fit the lawn to the photographed four-tread stair. Change only existing
// grid nodes so the visible triangles and player footing use the same grade.
export function gradeAcornsApproach(grid,ground){
  const {stairLeft,stairRight,stairEnd,rise}=acornsTerrace;
  // Leave the lowest tread's stone face a little above the lawn.
  const base=acornsFloor(ground)-rise-.022;
  const inner=2,outer=stairEnd+9.5,left=stairLeft-4.5,right=stairRight+4.5;
  // Let the added fill run out towards the north bend of the lake path.
  // The old 3 m lateral blend left a much steeper bank than the hillside.
  // At 1 in 5 the taper meets the survey before reaching the path.
  const taperStart=stairRight+.75;
  const bounds=panel(left,taperStart+16,inner,outer);
  const xs=bounds.map(([x])=>x),zs=bounds.map(([,z])=>z);
  const {x,z,step,cols,rows,heights}=grid;
  const firstCol=Math.max(0,Math.ceil((Math.min(...xs)-x)/step));
  const lastCol=Math.min(cols-1,Math.floor((Math.max(...xs)-x)/step));
  const firstRow=Math.max(0,Math.ceil((Math.min(...zs)-z)/step));
  const lastRow=Math.min(rows-1,Math.floor((Math.max(...zs)-z)/step));
  for(let row=firstRow;row<=lastRow;row++)for(let col=firstCol;col<=lastCol;col++){
    const [s,d]=acornsLocal(x+col*step,z+row*step);
    const lateral=smooth(left,stairLeft-1.5,s)*(1-smooth(stairRight+1.5,right,s));
    const depth=smooth(inner,3,d)*(1-smooth(stairEnd+1.5,outer,d));
    const i=row*cols+col;
    const lawn=Math.max(0,base-heights[i])*lateral*depth;
    const slope=base-Math.max(0,s-taperStart)/5;
    const side=s<stairRight?0:smooth(inner,3,d)*(1-smooth(stairEnd+1.5,stairEnd+7.5,d));
    heights[i]+=Math.max(lawn,(slope-heights[i])*side);
  }
}

function stairRise(d){
  const {front,stairEnd,rise}=acornsTerrace;
  if(d<front||d>stairEnd)return null;
  const step=(stairEnd-front)/4;
  return Math.max(0,rise*(3-Math.floor((d-front)/step))/4);
}
export function acornsTerraceHeight(x,z,ground){
  const [s,d]=acornsLocal(x,z),c=acornsTerrace;
  if(s>=.02&&s<=c.length-.02&&d>=.03&&d<c.front)return acornsFloor(ground);
  if(s>=c.stairLeft&&s<=c.stairRight){const r=stairRise(d);if(r!==null)return acornsFloor(ground)-c.rise+r;}
  return null;
}
export const acornsTerracePaving=(x,z)=>{
  const [s,d]=acornsLocal(x,z),c=acornsTerrace;
  return s>=0&&s<=c.length&&d>=0&&d<=c.front||
    s>=c.stairLeft&&s<=c.stairRight&&d>=c.front&&d<=c.stairEnd;
};
export function acornsTerraceBarrier(x,z,feet=-Infinity,ground){
  const [s,d]=acornsLocal(x,z),c=acornsTerrace;
  const atFront=Math.abs(d-c.front)<.16&&s>=0&&s<=c.length&&
    !(s>=c.stairLeft+.08&&s<=c.stairRight-.08);
  const atEnds=(Math.abs(s)<.15||Math.abs(s-c.length)<.15)&&d>=0&&d<=c.front;
  const atStairSide=d>=c.front&&d<=c.stairEnd&&
    (Math.abs(s-c.stairLeft)<.15||Math.abs(s-c.stairRight)<.15);
  if(!atFront&&!atEnds&&!atStairSide)return false;
  const railTop=atStairSide?.8-(d-c.front)*c.rise/(c.stairEnd-c.front):.8;
  return !ground||feet<acornsFloor(ground)+railTop;
}

const panel=(l,r,a,b)=>[acornsPoint(l,a),acornsPoint(r,a),acornsPoint(r,b),acornsPoint(l,b)];
export const acornsTerraceMap=[
  panel(.02,acornsTerrace.length-.02,.03,acornsTerrace.front),
  panel(acornsTerrace.stairLeft,acornsTerrace.stairRight,acornsTerrace.front,acornsTerrace.stairEnd)
];
export const acornsTerraceTreads=Array.from({length:4},(_,i)=>{
  const d=acornsTerrace.front+i*(acornsTerrace.stairEnd-acornsTerrace.front)/4;
  return [acornsPoint(acornsTerrace.stairLeft,d),acornsPoint(acornsTerrace.stairRight,d)];
});
export const acornsTerraceRails=[
  [acornsPoint(acornsTerrace.screenEnd,acornsTerrace.front),acornsPoint(acornsTerrace.stairLeft,acornsTerrace.front)],
  [acornsPoint(acornsTerrace.stairRight,acornsTerrace.front),acornsPoint(acornsTerrace.length-.08,acornsTerrace.front)],
  ...[acornsTerrace.stairLeft,acornsTerrace.stairRight].map(s=>[acornsPoint(s,acornsTerrace.front),acornsPoint(s,acornsTerrace.stairEnd)])
];
export const acornsScreenLine=[acornsPoint(.22,2.26),acornsPoint(acornsTerrace.screenEnd,2.26)];
