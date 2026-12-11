import {geo} from './map-data.js';
import {contains} from './landscape-kit.js';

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
const nearEdge=[[18.18,20.96],[30.4,20.75],[33,21.25],[41,25.85],[43.1,25.85]];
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
const pavingOutline=[...nearEdge.map(([v])=>davisPavingPoint(0,v)),davisPavingPoint(1,davisPavingEnd),davisPavingPoint(1,davisPavingStart)];
export const davisPlantingIsland=Array.from({length:20},(_,i)=>{
  const angle=i*Math.PI/10;
  return davisPlazaPoint(34.3+4.5*Math.cos(angle),39.75+2.55*Math.sin(angle));
});
export function davisPlazaPaving(x,z){
  return x>-151&&x< -122&&z> -55&&z< -22&&contains(pavingOutline,x,z)&&!contains(davisPlantingIsland,x,z);
}
// A visitor walks on the forecourt as drawn (davis-museum.js), not on the ground under it.
export const davisPlazaHeight=(x,z,ground)=>davisPlazaPaving(x,z)?ground(x,z)+davisPavingLift:null;

// Small deciduous crowns in the photographed planting island. Nearby
// laser-detected trees stay in place outside the island.
export const davisIslandTrees=[
  [31.65,39.8,5.1,1.76,1.42,26,1.48,.55,.16,.05],
  [34.15,40.57,5.8,1.88,1.49,67,1.65,.54,-.05,.09],
  [36.69,39.60,4.85,1.68,1.38,18,1.42,.56,-.13,.05]
].map(([u,v,...profile])=>[...davisPlazaPoint(u,v),...profile]);
