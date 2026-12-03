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
export const acornsFloor=ground=>ground(...acornsPoint(length/2,0))+acornsTerrace.rise;

function stairRise(d){
  const {front,stairEnd,rise}=acornsTerrace;
  if(d<front||d>stairEnd)return null;
  const step=(stairEnd-front)/4;
  return Math.max(0,rise*(3-Math.floor((d-front)/step))/4);
}
export function acornsTerraceHeight(x,z,ground){
  const [s,d]=acornsLocal(x,z),c=acornsTerrace;
  if(s>=.05&&s<=c.length-.05&&d>=.08&&d<c.front)return acornsFloor(ground);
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
  return (atFront||atEnds)&&(!ground||feet<acornsFloor(ground)+.8);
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
