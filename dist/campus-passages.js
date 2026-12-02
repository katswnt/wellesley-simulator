// Foot and head clearances shared by the walking map and 3D world. Geometry
// and walking queries use the same measured building coordinates in metres.
import {archRise,towerPlan} from './tower-court-passages.js';

// Jewett gallery bridge, on the axes of Paul Rudolph’s fifteen-foot bay grid.
const x0=-134.5,z0=-2.9,ux=.94886,uz=.31570;
export const jewettPoint=(u,y,v)=>[x0+u*ux-v*uz,y,z0+u*uz+v*ux];
const station=(x,z)=>[(x-x0)*ux+(z-z0)*uz,-(x-x0)*uz+(z-z0)*ux];
const inBounds=(x,z)=>x>-143&&x<-79&&z>-47&&z<-1;
export const passageTop=50.31,passageLeft=-34.25,passageRight=-24.08;
export function jewettPaving(x,z){
  if(!inBounds(x,z))return false;
  const [u,v]=station(x,z);
  return u>1.5&&u<32.6&&v>passageLeft&&v<passageRight;
}
export function jewettPassage(x,z,feet=-Infinity){
  if(!inBounds(x,z)||feet+1.45>passageTop)return false;
  const [u,v]=station(x,z);
  return u>6.2&&u<30.5&&v>passageLeft+.25&&v<passageRight-.25;
}

// Centreline fitted to the architects' College Road level plan. The approach
// climbs gently from the College Road path to the east entrance.
export const wangRamp=[[-213.55,40.48,-126.02],[-222.9,40.83,-130.40],[-231.9,41.25,-134.55],
  [-239.0,41.64,-138.82],[-244.55,41.98,-143.00],[-247.95,42.20,-145.23],[-249.74,42.24,-145.47]];
export const wangRampHalfWidth=1.68;
export function wangApproachHeight(x,z){
  if(x< -250.15||x> -212.6||z< -147.3||z> -124.3)return null;
  let best=Infinity,height=null;
  for(let i=1;i<wangRamp.length;i++){
    const a=wangRamp[i-1],b=wangRamp[i],dx=b[0]-a[0],dz=b[2]-a[2],den=dx*dx+dz*dz;
    const along=((x-a[0])*dx+(z-a[2])*dz)/den;
    if((i===1&&along<0)||(i===wangRamp.length-1&&along>1))continue;
    // Keep the full walkable width continuous around each change of direction.
    const t=Math.max(0,Math.min(1,along));
    const d=(x-a[0]-t*dx)**2+(z-a[2]-t*dz)**2;
    if(d<best&&d<=wangRampHalfWidth*wangRampHalfWidth){best=d;height=a[1]+t*(b[1]-a[1]);}
  }
  return height;
}
export function wangApproachPassage(x,z,feet=-Infinity){
  return x< -246.10&&feet<45.82&&wangApproachHeight(x,z)!==null;
}

// Jewett art wing. The upper storey overhangs the ground floor on all four
// sides (jewett-arts.js): glazing 1.62 m behind each long face, brick 1.53 m
// behind each end, and cross columns 53 cm inside the long faces on the bays.
const artLength=58,artDepth=17.02,artSoffit=52.97,artBay=4.572;
export const jewettColumns=[-.53,.53-artDepth].flatMap(v=>Array.from({length:13},(_,k)=>[1.70+k*artBay,v]));
export function jewettColonnade(x,z,feet=-Infinity){
  if(x< -136||x> -73||z< -20||z>16.5||feet+1.45>artSoffit)return false;
  const [u,v]=station(x,z);
  if(u< -.4||u>artLength+.4||v>.4||v< -artDepth-.4)return false;
  // Keep the walker's normal radius at the set-back walls and at the brick
  // pier of the gallery bridge, which meets the north face.
  if(u>1.18&&u<artLength-1.18&&v< -1.27&&v>1.27-artDepth)return false;
  if(u>8.51&&u<28.09&&v<.39-artDepth)return false;
  return !jewettColumns.some(([cu,cv])=>Math.abs(u-cu)<.40&&Math.abs(v-cv)<.40);
}

// Tower Court's porte cochère has a third arch, north to College Road
// (tower-court-drive.js). The drive rule in tower-court-passages.js covers
// the lane between the east and west arches. This is the throat between the
// north jambs and the bay behind it, inside the 42 cm walls.
const [towerX,towerZ]=towerPlan(0,0),towerU=[towerPlan(1,0)[0]-towerX,towerPlan(1,0)[1]-towerZ];
export const towerPorchBase=46.67;
export function towerNorthPortal(x,z,feet=-Infinity){
  if(x< -273.5||x> -266.5||z<31.9||z>35.1)return false;
  const dx=x-towerX,dz=z-towerZ,u=dx*towerU[0]+dz*towerU[1],v=-dx*towerU[1]+dz*towerU[0];
  if(v< -8.8||v> -6.2)return false;
  if(Math.abs(u)<1.62)return feet+1.45<towerPorchBase+archRise(u,1.82,2.26,1.24);
  return v> -7.37&&Math.abs(u-.035)<2.18&&feet+1.45<towerPorchBase+3.83;
}

// Openings recorded in this file that a building footprint would close.
export const coveredWalk=(x,z,feet)=>jewettColonnade(x,z,feet)||towerNorthPortal(x,z,feet);
