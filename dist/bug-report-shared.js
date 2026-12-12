import {geo} from './map-data.js';
import {roomBuildingById} from './room-buildings.js';

// Limits and the restore-link format shared by the in-game reporter and the report API.
// Keeping them in one module means the browser and the server cannot disagree about a bound.
export const REPORT_LIMITS=Object.freeze({
  descriptionMin:5,descriptionMax:2000,
  // Longest edge of the re-encoded screenshot, and the most JPEG bytes the server will accept.
  screenshotEdge:1280,screenshotBytes:1_000_000,
  // The chosen file is only decoded in the browser, so it can be larger than what is sent.
  screenshotInputBytes:25_000_000,
});
// base64 is 4 characters per 3 bytes. The body bound leaves room for the description and field names.
export const SCREENSHOT_BASE64_MAX=Math.ceil(REPORT_LIMITS.screenshotBytes/3)*4;
export const REPORT_BODY_MAX=SCREENSHOT_BASE64_MAX+64_000;
export const REPORT_ENDPOINT='/api/bug-report';
export const RECEIPT_PATTERN=/^WSB-[0-9A-HJKMNP-TV-Z]{4}(?:-[0-9A-HJKMNP-TV-Z]{4}){3}$/;

export function normalizeAngle(value){
  const turn=Math.PI*2;
  const wrapped=((value+Math.PI)%turn+turn)%turn-Math.PI;
  return wrapped===-Math.PI?Math.PI:wrapped;
}
const round=(value,places)=>Number(value.toFixed(places));

// These mapped College entrances lie outside the main outline. Accept just the arrival
// point and its immediate approach, never the intervening streets or the entire DEM.
const satelliteDoors=[
  'cedar-lodge','cheever-house','french-house','french-carriage-house','hallowell-house',
  'horton-house','nehoiden-golf-house','nehoiden-house','ridgeway-apartments','shepard-house','waban-house'
].map(id=>roomBuildingById.get(id).arrival);

// The playable map is smaller than its DEM and has a surveyed campus outline.
// Refuse arbitrary coordinates in the enclosing rectangle outside that outline.
export function onPlayableCampus(x,z){
  const [west,north,east,south]=geo.bounds;
  if(x<=west+4||x>=east-4||z<=north+4||z>=south-4)return false;
  let inside=false;
  const ring=geo.campus;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,az]=ring[i],[bx,bz]=ring[j];
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
  }
  return inside||satelliteDoors.some(([dx,dz])=>Math.hypot(dx-x,dz-z)<=3.4);
}

// The explorer's spot: campus x/z, camera yaw, avatar facing and optional 3D pitch.
export function cleanPosition(position){
  if(!position||typeof position!=='object')return null;
  const {x,z,yaw,facing,pitch}=position;
  for(const n of [x,z,yaw,facing])if(typeof n!=='number'||!Number.isFinite(n))return null;
  if(!onPlayableCampus(x,z)||!onPlayableCampus(round(x,2),round(z,2)))return null;
  if(pitch!==undefined&&(typeof pitch!=='number'||!Number.isFinite(pitch)||pitch<-.95||pitch>1.12))return null;
  return {x:round(x,2),z:round(z,2),yaw:round(normalizeAngle(yaw),3),facing:round(normalizeAngle(facing),3),
    ...(pitch===undefined?{}:{pitch:round(pitch,3)})};
}

export function formatReportLink(position){
  const spot=cleanPosition(position);
  if(!spot)return null;
  return '/?at='+[spot.x,spot.z,spot.yaw,spot.facing,...(spot.pitch===undefined?[]:[spot.pitch])].join(',');
}

// Strict on purpose: four plain decimals for 2D, five for 3D with camera pitch.
const NUMBER=/^-?\d{1,5}(?:\.\d{1,3})?$/;
export function parseReportLink(search){
  let raw;
  try{raw=new URLSearchParams(search).getAll('at');}catch{return null;}
  if(raw.length!==1)return null;
  const parts=raw[0].split(',');
  if((parts.length!==4&&parts.length!==5)||!parts.every(part=>NUMBER.test(part)))return null;
  const [x,z,yaw,facing,pitch]=parts.map(Number);
  if(Math.abs(yaw)>Math.PI+.001||Math.abs(facing)>Math.PI+.001)return null;
  return cleanPosition({x,z,yaw,facing,...(parts.length===5?{pitch}:{})});
}
