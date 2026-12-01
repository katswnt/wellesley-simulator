import {wangRamp} from './campus-passages.js';

// Wellesley's Art Department marks the stair beneath the Davis–Collins link
// on its visitor map. OSM way 543827740 fixes its axis. USGS 2021 ground
// returns locate the east landing at 42.65 m and the west landing at 40.12 m.
// The covered stair's riser count and soffit thickness are reconstructed.
const x=-146.1,z=-37.5,length=Math.hypot(22.9,7.2),dx=-22.9/length,dz=-7.2/length;
export const davisStair={
  name:'Davis–Collins passage',x,z,dx,dz,width:4.74,cut:true,surface:'#b4b1a7',sides:'#929085',
  rows:[[-8,null,0],[-3,42.64,0],[6.6,42.65,0],[9.0,42.65,0],
    [15.0,40.12,15],[23.3,40.12,0],[27,40.01,0],[30,null,0]]
};
export const davisSoffit=45.62;
export function davisPassagePoint(s,v){return [x+dx*s-dz*v,z+dz*s+dx*v];}
export function davisPassageOffset(px,pz){return -(px-x)*dz+(pz-z)*dx;}
export function davisStairPassage(px,pz,feet=-Infinity){
  if(px< -171||px> -145||pz< -49||pz> -35||feet+1.65>davisSoffit)return false;
  const s=(px-x)*dx+(pz-z)*dz;
  return s>1.0&&s<23.3&&Math.abs(davisPassageOffset(px,pz))<davisStair.width/2-.25;
}

// Two short paved connections are visible in the spring 2025 orthoimage.
// They join the mapped west stair exit to the museum drive, and the College
// Road sidewalk to the physical east entrance bridge of the Wang Center.
export const artsApproaches=[
  {kind:'footway',width:2.7,aerialWalk:true,points:[[-169,-44.7],[-172.25,-45.74],[-175.7,-46.4]]},
  {kind:'footway',width:2.6,aerialWalk:true,points:[[-208.8,-129.52],[-211.8,-127.82],[-213.55,-126.02]]}
];
export const davisWangWalk=[
  [-133.1,-33.1],[-146.1,-37.5],...artsApproaches[0].points,[-175.6,-49.3],
  [-167.6,-71.8],[-164.3,-87.8],[-162.1,-98.3],[-167.9,-100.7],
  [-189,-109.5],[-198.6,-116],[-206.1,-125.2],...artsApproaches[1].points,
  ...wangRamp.slice(1,-2).map(([x,,z])=>[x,z]),[-247.20,-144.74]
];
