// The College campus-map photograph shows two ground-level vehicle bays on
// the road-facing north edge. OSM's service drive ends at this facade; neither
// source documents an outside exit on the opposite edge of the garage.
import {geo} from './map-data.js';

const poly=geo.buildings[38].poly,a=poly[2],b=poly[3];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
const nx=uz,nz=-ux;
export const garageEntry={face:2,start:12,end:30,divider:21,depth:8,lintel:46.9};
export const garageEntryPoint=(t,d=0)=>[a[0]+ux*t+nx*d,a[1]+uz*t+nz*d];
export const garageEntryLocal=(x,z)=>{
  const dx=x-a[0],dz=z-a[1];return [dx*ux+dz*uz,dx*nx+dz*nz];
};
const inMouth=(t,d)=>t>=garageEntry.start+.32&&t<=garageEntry.end-.32&&d>=-garageEntry.depth&&d<=.65;
export function garageEntryBarrier(x,z,feet=-Infinity){
  const [t,d]=garageEntryLocal(x,z);
  const divider=inMouth(t,d)&&Math.abs(t-garageEntry.divider)<.30;
  const leftArm=t>garageEntry.divider+.3&&t<garageEntry.end-.32&&d>.45&&d<.65&&feet<45.0;
  return divider||leftArm;
}
export function garageEntryPocket(x,z,feet=-Infinity){
  const [t,d]=garageEntryLocal(x,z);
  return inMouth(t,d)&&feet+1.60<garageEntry.lintel&&!garageEntryBarrier(x,z,feet);
}
export function garageEntryPaving(x,z){
  const [t,d]=garageEntryLocal(x,z);
  if(inMouth(t,d))return true;
  if(d<0||d>3.5)return false;
  const u=d/3.5,left=garageEntry.start+.28+u*(garageEntry.divider-5-garageEntry.start-.28);
  const right=garageEntry.end-.28+u*(garageEntry.divider+5-garageEntry.end+.28);
  return t>=left&&t<=right;
}
export function garageFloorHeight(ground,x,z,d){
  return ground(x,z)+.06+.25*Math.min(1,Math.max(0,-d/1.5));
}
export function garageEntryHeight(x,z,ground){
  if(!garageEntryPaving(x,z))return null;
  return garageFloorHeight(ground,x,z,garageEntryLocal(x,z)[1]);
}
const rect=(l,r,front,back)=>[garageEntryPoint(l,front),garageEntryPoint(r,front),garageEntryPoint(r,back),garageEntryPoint(l,back)];
export const garageEntryMap=[
  rect(garageEntry.start+.32,garageEntry.divider-.30,.55,-garageEntry.depth),
  rect(garageEntry.divider+.30,garageEntry.end-.32,.55,-garageEntry.depth)
];
export const garageEntryApron=[
  garageEntryPoint(garageEntry.start+.28,0),garageEntryPoint(garageEntry.end-.28,0),
  garageEntryPoint(garageEntry.divider+5,3.5),garageEntryPoint(garageEntry.divider-5,3.5)
];
const corners=[garageEntryPoint(garageEntry.start,-garageEntry.depth),garageEntryPoint(garageEntry.end,-garageEntry.depth),
  garageEntryPoint(garageEntry.start,.55),garageEntryPoint(garageEntry.end,.55)];
export const garageTerrainBounds=[Math.min(...corners.map(p=>p[0])),Math.min(...corners.map(p=>p[1])),
  Math.max(...corners.map(p=>p[0])),Math.max(...corners.map(p=>p[1]))];
export const garageTerrainCut=`{vec2 g=p-vec2(${a[0].toFixed(4)},${a[1].toFixed(4)});
  float t=dot(g,vec2(${ux.toFixed(7)},${uz.toFixed(7)}));
  float d=dot(g,vec2(${nx.toFixed(7)},${nz.toFixed(7)}));
  if(((t>=${(garageEntry.start+.34).toFixed(2)}&&t<=${(garageEntry.divider-.32).toFixed(2)})||
      (t>=${(garageEntry.divider+.32).toFixed(2)}&&t<=${(garageEntry.end-.34).toFixed(2)}))&&
      d>=-${(garageEntry.depth-.04).toFixed(2)}&&d<=.38)discard;}`;
