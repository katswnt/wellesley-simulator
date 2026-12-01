// Exterior Keohane entry court, from Alumnae parking to the field-house walk.
// OSM 1233235760 (covered footway) and its east continuation 1233235761.
// The two short roofed sections are separated by an open-air courtyard.
// Architectural Record, August 1987, photographs on printed pages 92–93.
const westX=-477.2,westZ=-238.4,length=Math.hypot(37,-1.3),dx=37/length,dz=-1.3/length;
export const keohaneBridges=[
  {lo:.2,hi:11.0,ceiling:51.55,outer:2.15,inner:8.71},
  {lo:32.0,hi:40.7,ceiling:49.62,outer:38.89,inner:34.36},
];
// The visible court steps reconcile the terrain survey with the clearly
// stepped public entry shown in the architectural photographs. Tread count
// and rail placement are illustrative rather than measured.
export const keohaneStair={start:12.2,end:30.4,count:10,left:-2.02,right:.70};
const tread=(keohaneStair.end-keohaneStair.start)/keohaneStair.count;
export function keohaneCourtPaving(x,z){
  if(x< -471||x> -441||z< -244||z> -235)return false;
  const [s,v]=keohaneStation(x,z);
  return s>=8.8&&s<=34.3&&v>=-1.45&&v<=1.45;
}
export function keohaneStairHeight(ground,x,z){
  if(x< -466||x> -445||z< -243||z> -237)return null;
  const [s,v]=keohaneStation(x,z),a=keohaneStair;
  if(s<a.start||s>a.end||v<a.left||v>a.right)return null;
  return keohaneTreadHeight(ground,Math.min(a.count-1,Math.floor((s-a.start)/tread)),v);
}
export function keohaneTreadHeight(ground,i,v){
  const {start,left,right}=keohaneStair,station=start+i*tread;
  const a=keohanePoint(station,0,left),b=keohanePoint(station,0,right);
  const low=ground(a[0],a[2]),high=ground(b[0],b[2]);
  return low+(high-low)*(v-left)/(right-left)+.14;
}
export const keohaneHalfWidth=1.76;
export const keohaneCoveredTraces=keohaneBridges.map(b=>[b.outer,b.inner].map(s=>{
  const [x,,z]=keohanePoint(s,0,0);return [x,z];
}));
export function keohanePoint(s,y,v){return [westX+s*dx-v*dz,y,westZ+s*dz+v*dx];}
export function keohaneStation(x,z){return [(x-westX)*dx+(z-westZ)*dz,-(x-westX)*dz+(z-westZ)*dx];}
export function keohanePassage(x,z,feet=-Infinity){
  if(x< -478||x> -435.9||z< -242.8||z> -235.7)return false;
  const [s,v]=keohaneStation(x,z);
  if(Math.abs(v)>keohaneHalfWidth-.34)return false;
  return keohaneBridges.some(b=>s>b.lo&&s<b.hi&&feet<=b.ceiling-1.73);
}
