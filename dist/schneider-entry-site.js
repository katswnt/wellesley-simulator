// The west entrance matches the 2014 renovation photo and the bright canopy
// and branching footway in the spring 2025 MassGIS orthoimage.
const x=-3.3,z=257.2,length=Math.hypot(10.2,-29.1),u=10.2/length,v=-29.1/length;
export function schneiderEntryPoint(station,outset){
  return [x+u*station+v*outset,z+v*station-u*outset];
}
export const schneiderEntryStation=18.25,schneiderLeafDepth=.10,schneiderWalkLift=.008;
export const schneiderDoor=schneiderEntryPoint(schneiderEntryStation,0);
export const schneiderArrival=schneiderEntryPoint(schneiderEntryStation,3.2);
const fork=[-4.25,240.3],neck=schneiderEntryPoint(17.75,4.75);
export const schneiderEntryWalks=[
  {kind:'footway',width:1.76,points:[[-14.05,249.1],[-11.15,245.6],[-7.70,242.35],fork,neck,schneiderArrival,schneiderDoor]},
  {kind:'footway',width:1.56,points:[[-10.4,225.85],[-8.15,231.9],[-7.0,236.75],[-5.86,238.95],fork]},
];

export const schneiderEntryPlanting=[
  [14.4,1.35,.84,.56,.68],[14.75,2.66,1.10,.76,.73],[13.55,4.05,.97,.85,.83],
  [13.45,5.60,1.04,.72,.68],[11.75,6.86,.98,.75,.58],[10.14,8.54,1.18,.86,.74],
  [12.85,6.12,1.10,.85,.65],[9.0,9.10,1.02,.81,.66],[15.7,3.75,.83,.65,.53],
  [21.35,1.28,.86,.63,.68],[22.55,1.67,1.0,.63,.71],[23.7,2.10,1.02,.77,.66],
  [24.25,3.47,.86,.60,.62],[20.60,6.72,.77,.61,.59],[22.15,7.31,.81,.61,.55],[26.58,2.69,1.18,.75,.60],
].map(([s,d,rx,rz,h])=>[...schneiderEntryPoint(s,d),rx,rz,h]);

export const schneiderEntryTrees=[
  [...schneiderEntryPoint(16.05,2.46),4.55,1.31,1.04,28,1.21,.82,.13,.07],
  [...schneiderEntryPoint(9.65,2.57),5.15,1.51,1.20,32,1.66,.77,-.05,.11],
];
