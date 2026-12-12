import {pendletonFrontHeight,pendletonFrontBarrier} from './pendleton-front-site.js';
// The 2017 addition lies outside the older mapped Pendleton footprint.
// The two principal roof planes are from classified USGS 3DEP returns (2021).
// https://kierantimberlake.com/work/pendleton-west/
const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
export const pendletonTerraceLevel=44.47;
export const pendletonDeckBounds=[-73.08,-100.70,-52.24,-93.03];
// The north flight is cut into the hillside. Its step count is an estimate.
// The surveyed shoulder holds near 44.4 m until x = -62. Start the
// descent there so the two landings are joined above the bank.
export const pendletonFlight={north:-103.74,head:-61.95,toe:-57.45,count:18};
export const pendletonPavingBounds=[pendletonDeckBounds[0],pendletonFlight.north,...pendletonDeckBounds.slice(2)];
export const pendletonBlocks=[
  {name:'Pendleton West rehearsal hall',poly:rect(-92.45,-103.4,-79.95,-87.05),roofY:60.39},
  {name:'Pendleton West glazed circulation',poly:rect(-79.98,-101.9,-73.08,-86.98),roofY:56.65},
  {name:'Pendleton West south link',poly:rect(-73.1,-93.08,-68.86,-87),roofY:53.42},
  {name:'Pendleton West Arts Passage bridge',poly:[[-80.2,-87.1],[-73.1,-87.1],[-73.1,-84.65],[-68.78,-82.3],[-68.78,-79.42],[-76.25,-83.05],[-79.68,-76.38],[-82.55,-77.61],[-79.16,-83.92],[-80.2,-84.58]],roofY:52.92,soffit:49.18}
];
export const pendletonTerrace=rect(-73.08,-103.75,-52.26,-93.02);
export const pendletonBeds=[[-64.3,-100.48,-52.65,-96.64],[-72.86,-93.98,-67.9,-93.15]];
// Canvas keeps the same 35 cm standing clearance as the 3D collision grid.
export function pendletonFacadeClearance(x,z){
  if(x< -92.8||x> -68.51||z< -103.75||z> -86.63)return false;
  for(let i=0;i<3;i++){
    const [west,north]=pendletonBlocks[i].poly[0],[east,south]=pendletonBlocks[i].poly[2];
    const dx=Math.max(west-x,0,x-east),dz=Math.max(north-z,0,z-south);
    if(dx*dx+dz*dz<.35*.35)return true;
  }
  return false;
}
export function pendletonBridgePassage(x,z,feet=-Infinity){
  if(x< -82.95||x> -68.86||z< -87.46||z> -76.0||feet+1.6>pendletonBlocks[3].soffit)return false;
  // Only the detached upper volume has a clear ground storey.
  return !(x< -73.08&&z< -86.98)&&!(x>=-73.1&&z< -87.0);
}
export function pendletonHeight(x,z,ground){
  const quadSteps=pendletonFrontHeight(x,z,ground);
  if(quadSteps!==null)return quadSteps;
  if(x< -73.13||x> -52.22||z< -103.74||z> -93.0)return null;
  const {head,toe,count}=pendletonFlight;
  if(z<pendletonDeckBounds[1]&&x>head){
    // Use the highest side of the bottom tread, then fan the landing
    // back to driveway grade across the open pocket by the east wall.
    const low=ground(toe-(toe-head)/count,pendletonDeckBounds[1])+.025;
    if(x>=toe){
      const t=Math.min(1,(x-toe)/2.5);
      return low+(ground(x,z)+.025-low)*t;
    }
    const step=Math.ceil(count*(x-head)/(toe-head));
    return pendletonTerraceLevel+(low-pendletonTerraceLevel)*step/count;
  }
  return pendletonTerraceLevel;
}
export function pendletonGuard(x,z,feet=-Infinity,ground){
  if(pendletonFrontBarrier(x,z,feet,ground))return true;
  if(x< -73.2||x> -52.1||z< -103.92||z> -100.39||feet>pendletonTerraceLevel+1.05)return false;
  return (z< -103.58&&x<pendletonFlight.toe)||(Math.abs(z+100.63)<.13&&x>pendletonFlight.head);
}

// The low east wing and its arched Quad door appear in the College history,
// figure 6a. OSM footway 543827737 ends directly on the wall under the dormer.
export const pendletonQuadDoor={door:[30.1,-53.2],arrival:[28.35,-50.52]};
export const pendletonEastFootway=543827737;
export function isPendletonQuadDoor(x,z){
  return Math.hypot(x-pendletonQuadDoor.door[0],z-pendletonQuadDoor.door[1])<.1;
}

// Center of the former Quad door, fraction 0.53 along the south wall in the
// pre-renovation plan relative to its west corner and the angled east wing.
export const pendletonChemistryArch=[-38.5,-76.36];

// The 2 m survey holds the door's foot in a hollow: the lawn the footway crosses
// lies at 46.4 m from 1.5 m out, but the grid's nodes at the wall drop to 44.0 m
// under the door and to 43.3 m along the wall east of it, so the door stood 2 m
// down behind a crest the walker had to climb and descend. The wing's door opens
// onto the Quad lawn, as the footway does, so its threshold is that lawn's level
// and a landing is laid level in front of it, eased back into the survey around
// it. s runs along the wall (east is +), o out from its face, both from the door.
export const pendletonEastLanding={level:46.4,half:3,depth:3.2,ease:3.5};
const eastWall=(()=>{
  const [ax,az]=[20.1,-58.8],[bx,bz]=[42.7,-46.1],length=Math.hypot(bx-ax,bz-az);
  return {ux:(bx-ax)/length,uz:(bz-az)/length};
})();
export function pendletonEastLocal(x,z){
  const {ux,uz}=eastWall,dx=x-pendletonQuadDoor.door[0],dz=z-pendletonQuadDoor.door[1];
  return [dx*ux+dz*uz,-dx*uz+dz*ux];
}
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// How much of the landing's level a point takes: all of it on the landing and
// behind the wall (so the ground sampled at the threshold is the landing's), none
// beyond the easing.
export function pendletonEastLandingWeight(x,z){
  const {half,depth,ease:reach}=pendletonEastLanding,[s,o]=pendletonEastLocal(x,z);
  if(o< -4)return 0;
  return (1-ease((Math.abs(s)-half)/reach))*(1-ease((o-depth)/reach));
}
export function gradePendletonEastLanding(grid){
  const {x,z,step,cols,rows,heights}=grid,{level,half,depth,ease:reach}=pendletonEastLanding;
  const span=Math.max(half,depth)+reach+2,[cx,cz]=pendletonQuadDoor.door;
  for(let row=Math.max(0,Math.ceil((cz-span-z)/step));row<rows&&z+row*step<=cz+span;row++)
    for(let col=Math.max(0,Math.ceil((cx-span-x)/step));col<cols&&x+col*step<=cx+span;col++){
      const weight=pendletonEastLandingWeight(x+col*step,z+row*step),i=row*cols+col;
      if(weight>0)heights[i]+=(level-heights[i])*weight;
    }
}
