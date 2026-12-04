import {geo} from './map-data.js';
import {contains} from './campus-passages.js';

// The north porte cochere is the five-bay enclosed portico in Ann Beha's
// finished project and July 2017 north Street View. The low roof edge and
// wings fix the span. The individual stone dimensions are photo estimates.
// https://www.architectmagazine.com/project-gallery/wellesley-college-diana-chapman-walsh-alumnae-hall/
export const alumnaeNorth={face:0,start:7.0,end:26.55,height:4.57};
const hall=geo.buildings[44];
const [a,b]=hall.poly,len=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
export const alumnaeNorthPlanting=[
  [3.05,.80,.55,.37,.68],[4.25,1.40,.72,.47,.76],[5.25,.70,.56,.44,.55],
  [27.45,.79,.54,.43,.46],[28.35,1.30,.67,.54,.68],[29.65,1.55,.85,.61,.93],[30.80,1.75,.62,.53,.72]
].map(([s,d,...form])=>[a[0]+ux*s+uz*d,a[1]+uz*s-ux*d,...form]);

// Between the north wall and the outer edge of the curving service drive.
const forecourt=[a,b,[-355.6,-185.6],[-369.0,-186.1],[-376.7,-189.2],
  [-379.4,-193.9],[-380.6,-202.3],[-385.2,-201.7]];
export function nearbyAlumnaeNorthDrive(x,z){
  if(x< -388||x> -355||z< -203||z> -176)return null;
  return contains(forecourt,x,z)?hall:null;
}
