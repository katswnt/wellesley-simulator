import {middleEntrance,upperEntrance} from './pendleton-front-site.js';
import {pendletonQuadDoor} from './pendleton-site.js';
import {kaoUpperEntrance} from './kao-site.js';
import {weaverEntry,onWeaverFrontSteps} from './weaver-entry-site.js';
import {dowerPorch,dowerPorchPoint,dowerPorchPaving} from './dower-porch-site.js';
import {foundersTerraceEntrance} from './campus-stairs.js';
import {cornerEntrances} from './quad-corner-porches.js';
import {lakeHousePortal} from './lake-house-entry-site.js';

// Walk-in targets taken from the visible, original meshes in green-hall.js,
// science-exteriors.js, wang-campus-center.js and davis-museum.js. Door and
// arrival are [east,south] metres in the shared map reference frame. College
// ramp pins remain separate entrances; one building can be entered from either.
export const modeledEntrances=[
  {buildingId:'dower-orchard',door:dowerPorchPoint(dowerPorch.center,0),arrival:dowerPorchPoint(dowerPorch.center,3.6),approachLabel:'Walk in by the front porch',approachOwns:dowerPorchPaving},
  cornerEntrances[1],
  {buildingId:'lake-house',...lakeHousePortal},
  // The photographed north porch has steps. Keep the College's separate
  // "Wheelchair access 1" map pin and its coordinates in additional-buildings.js.
  {buildingId:'weaver-house',door:weaverEntry.door,arrival:weaverEntry.arrival,approachLabel:'Walk in by the front steps',approachOwns:onWeaverFrontSteps},
  {buildingId:'health-services',...kaoUpperEntrance,roomId:'health-services-kao-upper-seating',view:'terrace',approachLabel:'Walk in from the terrace'},
  // Beebe's recessed green arch faces east onto the Quad, south of the ramp.
  {buildingId:'beebe-hall',door:[-212.485,-211.70],arrival:[-209.285,-211.70],cameraArrival:[-206.6,-211.70],pitch:-.208,roomId:'beebe-hall-bedroom-and-hall',view:'hallway',approachLabel:'Walk in through the Quad door'},
  {buildingId:'pendleton-east',...pendletonQuadDoor,approachLabel:'Walk in from the Academic Quad'},
  {buildingId:'pendleton-east',...middleEntrance,approachLabel:'Walk in through the middle Quad door'},
  {buildingId:'pendleton-east',...upperEntrance,approachLabel:'Walk in from the raised green door'},
  {buildingId:'founders-hall',...foundersTerraceEntrance,approachLabel:'Founders Hall second-floor entrance'},
  // The 2017 addition opens onto the east terrace. The game connects that
  // public entrance to the rehearsal-hall visit.
  {buildingId:'pendleton-west',door:[-72.95,-95.06],arrival:[-69.75,-95.06],roomId:'pendleton-west-rehearsal-hall',approachLabel:'Walk in from the east terrace'},
  // The south-facing timber door serves the original Fitz/Clark wing.
  {buildingId:'whitin-observatory',door:[226.90,-204.87],arrival:[226.93,-201.67],roomId:'whitin-observatory-fitz-clark-dome',approachLabel:'Walk through the marble wing’s door'},
  {buildingId:'green-hall',door:[18.08,-8.97],arrival:[15.26,-10.50]},
  {buildingId:'green-hall',door:[-1.37,23.80],arrival:[-4.19,22.28]},
  // The west glazed door is in a narrow recess. Its straight approach follows
  // the open mouth of the recess, clear of the adjoining pavilion wall.
  {buildingId:'science-center',door:[229.05,-92.85],arrival:[225.85,-92.85]},
  // The glazed door pair in each timber vestibule is off-centre within its
  // wider frame. These approach vectors are normal to the entrance glazing.
  {buildingId:'science-center',door:[249.17,-115.86],arrival:[251.32,-118.23]},
  {buildingId:'science-center',door:[276.97,-70.03],arrival:[279.20,-72.32]},
  {buildingId:'campus-center',door:[-249.88,-145.47],arrival:[-246.75,-144.52]},
  {buildingId:'davis-museum',door:[-146.70,-45.58],arrival:[-143.65,-44.61]},
  {buildingId:'davis-museum',door:[-145.79,-48.44],arrival:[-142.74,-47.47]},
];

// The lower entrance curtain wall runs from [-148.1,-41.2] to [-144.4,-52.8].
// The upper gallery projects over this part of the plaza, with its modeled
// soffit at 51.32 m. Release ONLY the open space outboard of the glazing and
// below the soffit; keep the player's normal radius at the wall and roof above.
const glassLength=Math.hypot(3.7,11.6),tx=3.7/glassLength,tz=-11.6/glassLength;
export function davisEntrancePassage(x,z,feet=-Infinity){
  if(x< -148.5||x> -140.40||z< -53||z> -39.0||feet>49.45)return false;
  const dx=x+148.1,dz=z+41.2;
  const along=dx*tx+dz*tz,out=-dx*tz+dz*tx;
  return along>=2.1&&along<=11.18&&out>=.39&&out<=3.65;
}
