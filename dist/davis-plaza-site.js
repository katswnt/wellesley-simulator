import {geo} from './map-data.js';
import {contains} from './campus-passages.js';

const museum=geo.buildings[46], [origin,axis]=museum.volumes[0].poly;
const axisLength=Math.hypot(axis[0]-origin[0],axis[1]-origin[1]);
const ux=(axis[0]-origin[0])/axisLength,uz=(axis[1]-origin[1])/axisLength;
function davisPlazaPoint(u,v){
  return [origin[0]+ux*u-uz*v,origin[1]+uz*u+ux*v];
}

export const davisReturnGlass=10.65;
export const davisPavingLift=.175;

// The courtyard follows the existing terrain. Extend only its inner edges
// to the glass and the return, where the paving used to stop short.
// The last two stations follow the actual Collins glass line. Carry the
// café end of the court out under both tables, shy of the diagonal footway.
const nearEdge=[[18.18,20.96],[30.4,20.75],[33,21.25],[35.86,21.40],[43.1,21.34]];
const davisPavingEnd=43.1;
const davisPavingStart=nearEdge[0][0];
export const davisPavingRows=[...new Set([
  ...nearEdge.map(([station])=>station),
  ...Array.from({length:7},(_,i)=>davisPavingStart+(davisPavingEnd-davisPavingStart)*(i+1)/8)
])].sort((a,b)=>a-b);
export function davisPavingPoint(fraction,row){
  const station=nearEdge.findIndex(([v])=>v>=row);
  let u=nearEdge[0][1];
  if(station>0){
    const [a,x]=nearEdge[station-1],[b,y]=nearEdge[station];
    u=x+(y-x)*(row-a)/(b-a);
  }
  const across=u+(44-u)*fraction;
  // Follow the slight skew of the perpendicular return above the first row.
  const skew=.30*Math.max(0,1-(row-davisPavingStart)/4)*(across-20.96)/23.04;
  return davisPlazaPoint(across,row+skew);
}
const cafeEnd=davisPlazaPoint(35.36,davisPavingEnd);
export const davisCafe=[davisPavingPoint(0,davisPavingEnd),cafeEnd,davisPlazaPoint(35.36,47.58),davisPlazaPoint(21.30,47.58)];
export const davisPavingOutline=[...nearEdge.map(([v])=>davisPavingPoint(0,v)),davisCafe[3],davisCafe[2],cafeEnd,
  davisPavingPoint(1,davisPavingEnd),davisPavingPoint(1,davisPavingStart)];

// The 2025 MassGIS cut-out from the Collins study replaces a second,
// offset ellipse. Use this same boundary for soil, aggregate and tree roots.
export const collinsBed={x:-139.69,z:-29.19,r:4.46,lift:.203};
export const davisPlantingIsland=Array.from({length:32},(_,i)=>{
  const a=i*Math.PI/16;
  return [collinsBed.x+collinsBed.r*Math.cos(a),collinsBed.z+collinsBed.r*Math.sin(a)];
});
export const davisBedRoot=(x,z,spread)=>Math.hypot(x-collinsBed.x,z-collinsBed.z)+spread<collinsBed.r-.09;
const plaza=(x,z)=>x>-154&&x< -122&&z> -55&&z< -19&&contains(davisPavingOutline,x,z);
export function davisPlazaPaving(x,z){
  return plaza(x,z)&&!contains(davisPlantingIsland,x,z);
}
export function davisPlazaHeight(x,z,ground){
  if(!plaza(x,z))return null;
  return ground(x,z)+(contains(davisPlantingIsland,x,z)?collinsBed.lift:davisPavingLift);
}

// Leave room for the north–south walk beside the café.
export const collinsTables=[[-144.35,-24],[-140.8,-22.8]];
export const collinsSeats=[[-.68,0],[.68,0],[0,.68]];
export const collinsFurniturePlan=collinsTables.flatMap(([x,z])=>[[x,z,.36],...collinsSeats.map(([u,v])=>[x+u,z+v,.195])]);
export function collinsFurniture(x,z,margin=0){
  if(x< -146-margin||x> -139+margin||z< -25-margin||z> -21+margin)return false;
  return collinsFurniturePlan.some(([u,v,r])=>Math.abs(x-u)<r+margin&&Math.abs(z-v)<r+margin);
}

// Small deciduous crowns in the photographed planting island. Nearby
// laser-detected trees stay in place outside the island.
export const davisIslandTrees=[
  [31.65,39.8,5.1,1.76,1.42,26,1.48,.55,.16,.05],
  [34.15,40.57,5.8,1.88,1.49,67,1.65,.54,-.05,.09],
  [36.69,39.60,4.85,1.68,1.38,18,1.42,.56,-.13,.05]
].map(([u,v,...profile])=>[...davisPlazaPoint(u,v),...profile]);
