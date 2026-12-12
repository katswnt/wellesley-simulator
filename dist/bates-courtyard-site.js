import {roadLift} from './pavement-dimensions.js';
import {contains} from './campus-passages.js';

// The kitchen roof doubles as the Bates courtyard. The spring 2025 aerial
// locates the paving and furnishings. USGS 2021 returns establish the grades.
const northwest=[410.8,107.2], northeast=[430.5,106.8];
const southeast=[432.0,130.4], southwest=[411.4,131.1];
export const batesCourtyard=[northwest,northeast,southeast,southwest];
export const batesCourtyardLevel=47.56;
export const batesCourtyardParapets=[[southwest,northwest],[northwest,northeast]];
export const batesKitchenProjection=[[417.5,94.7],[423.2,94.7],[423.8,107.0],[417.8,107.1]];
export const batesKitchenRoofLevel=46.67;

// The turnaround connects to the deck along its east side. The west and north
// edges overlook the lower kitchen service level.
const approachWidth=14;
const approachEast=p=>[p[0]+approachWidth,p[1]];
export const batesCourtyardApproach=[northeast,approachEast(northeast),approachEast(southeast),southeast];
export const batesApproachCurb=[northeast,approachEast(northeast)];
export const batesCourtyardGuards=[...batesCourtyardParapets,batesApproachCurb];

export const batesCourtyardTables=[
  {x:420.5,z:111.1,angle:0},
  {x:416.9,z:115.6,angle:-.36},
  {x:426.8,z:117.5,angle:.15},
  {x:422.7,z:126.5,angle:Math.PI/2}
];
export const batesCourtyardPlanter=[[422.3,107.9],[425.6,107.9],[425.6,110.7],[422.3,110.7]];

export function batesTablePoint({x,z,angle},u,v){
  const c=Math.cos(angle),s=Math.sin(angle);
  return [x+c*u+s*v,z-s*u+c*v];
}

export const batesTableFootprints=batesCourtyardTables.map(table=>
  [[-1.08,-.80],[1.08,-.80],[1.08,.80],[-1.08,.80]].map(([u,v])=>batesTablePoint(table,u,v)));

const courtyardFixtures=[batesCourtyardPlanter,...batesTableFootprints];
function segmentDistance(x,z,[ax,az],[bx,bz]){
  const dx=bx-ax,dz=bz-az;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-ax-t*dx,z-az-t*dz);
}

function overlaps(poly,x,z,margin){
  return contains(poly,x,z)||poly.some((a,i)=>segmentDistance(x,z,a,poly[(i+1)%poly.length])<margin);
}

const nearCourtyard=(x,z)=>x>=409&&x<=447&&z>=94&&z<=132;
export function batesCourtyardPaving(x,z) {
  return nearCourtyard(x,z)&&(contains(batesCourtyard,x,z)||contains(batesCourtyardApproach,x,z));
}

export function batesApproachHeight(x,z,ground) {
  const station=(z-northeast[1])/(southeast[1]-northeast[1]);
  const eastEdge=northeast[0]+(southeast[0]-northeast[0])*station;
  const across=Math.max(0,Math.min(1,(x-eastEdge)/approachWidth));
  // Meet the existing turnaround at its far side while staying near the
  // measured parking grade immediately beside the courtyard.
  const height=batesCourtyardLevel-.42*across;
  const road=ground(x,z);
  return Math.max(road,height+(road-height)*across**6);
}

// Share one boundary with the service loop, including the raised north lip.
export function batesApproachPoint(u,v,ground){
  const x=northeast[0]+(southeast[0]-northeast[0])*v+approachWidth*u;
  const z=northeast[1]+(southeast[1]-northeast[1])*v;
  return [x,batesApproachHeight(x,z,ground)+roadLift*u,z];
}

export function batesCourtyardHeight(x,z,ground) {
  if(!nearCourtyard(x,z))return null;
  if(contains(batesCourtyard,x,z))return batesCourtyardLevel;
  if(contains(batesCourtyardApproach,x,z))return batesApproachHeight(x,z,ground);
  return null;
}

export function batesCourtyardBarrier(x,z,margin=.35,feet=batesCourtyardLevel) {
  if(!nearCourtyard(x,z))return false;
  if(contains(batesCourtyard,x,z)&&feet<batesCourtyardLevel-.35)return true;
  if(overlaps(batesKitchenProjection,x,z,margin))return true;
  if(batesCourtyardGuards.some(([a,b])=>segmentDistance(x,z,a,b)<.12+margin))return true;
  return courtyardFixtures.some(poly=>overlaps(poly,x,z,margin));
}
