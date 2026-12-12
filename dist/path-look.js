import {tupeloTrail} from './landscape-sites.js';
// How a mapped path is drawn: its width, its tone and its edge.
// The width and surface of a walk are measured facts where a survey gives them
// (path-facts.js); the walks modelled from their own evidence keep their own look.
import {schneiderEntryWalks,schneiderWalkLift} from './schneider-entry-site.js';
import {continuingEducationWalk} from './continuing-education-site.js';
import {roadProfile} from './road-widths.js';
import {pathFacts} from './path-facts.js';
import {harrisCourtyardWalk} from './harris-courtyard.js';
import {isPaintshopBoardwalk,isSpoonholder,spoonholderWidth} from './lakeside-sites.js';

export const roadKinds=new Set(['primary','secondary','tertiary','secondary_link','residential','unclassified','service']);
export const driveColor='#88847d';
export const boardwalkPlanks=['#a68e70','#9b8467','#ad9476','#9a8368','#a28b6e'];
const defaultWalk={color:'#d7cbb1',edge:'#baad93'};

// One tone for each surface class, taken from the pavements already on the map:
// the service-road asphalt, the Harris courtyard concrete, the lake trail's earth,
// the farm-track gravel and the boardwalk's timber. A hard surface keeps the
// kerb. Earth, gravel, mulch and mown grass run out into the lawn through a
// wider verge without a lip. Where two walks cross, the harder surface lies on top.
export const surfaceLooks={
  asphalt:{color:'#868b98',edge:'#959aa3',lift:.008},
  concrete:{color:'#c3bdb0',edge:'#aaa395',lift:.016},
  pavers:{color:'#c3bdb0',edge:'#aaa395',lift:.016},
  paved:{...defaultWalk,lift:0},
  boardwalk:{color:boardwalkPlanks[0],edge:'#786a54',lift:.016},
  permeable:{color:'#bbad8c',edge:'#a9aa78',soft:true,lift:-.008},
  gravel:{color:'#bbad8c',edge:'#a9aa78',soft:true,lift:-.008},
  unpaved:{color:'#bbab86',edge:'#a9a975',soft:true,lift:-.008},
  mulch:{color:'#a68e70',edge:'#9e9b6a',soft:true,lift:-.016},
  grass:{color:'#a9ae72',edge:'#9fab6a',soft:true,lift:-.024}
};
export const softVerge=.5;

// A fact belongs to a path only while the map still has that path at that index.
export function pathFactsFor(paths){
  const facts=new Map();
  for(const [index,x,z,width,surface] of pathFacts){
    const path=paths[index];
    if(path&&path.points[0][0]===x&&path.points[0][1]===z)facts.set(path,{width,surface});
  }
  return facts;
}

export function pathLook(p,fact){
  const spoonholder=isSpoonholder(p),boardwalk=isPaintshopBoardwalk(p);
  const road=roadKinds.has(p.kind),collegeRoad=p.name==='College Road';
  const quadWalk=p.osmWay===543827734||p.points.some(([x,z])=>x===-62.6&&z===-5.7);
  const gardenWalk=harrisCourtyardWalk(p);
  const profile=road?roadProfile(p):null;
  const mapped=profile?.width??(p.width||2.3);
  // The courtyard walk, the boardwalk, the Spoonholder, the traced pavements and
  // the bridge decks were built to their own widths.
  const own=road||gardenWalk||boardwalk||spoonholder||p.aerialWalk||p.bridge;
  const measured=!own&&fact?.width||0;
  const width=spoonholder?spoonholderWidth:measured||mapped;
  // Keep the source road class for the material, kerb and roadside props.
  // A pavement correction cannot promote a service drive to a main street.
  const carriage=road&&p.width>4.5;
  const base={width,profile,mapped:spoonholder?width:mapped,road,carriage,collegeRoad,quadWalk,gardenWalk,boardwalk,spoonholder,soft:false,lift:0};
  // The College's garden map marks the path west of the Ephemeral
  // Pool as a mown trail. Keep the same narrow wear as its north loop.
  if(p.kind==='path'&&p.points[0][0]===360.8&&p.points[0][1]===-205.4&&p.points.at(-1)[0]===348)
    return {...base,...surfaceLooks.grass,surface:'grass'};
  if(p===tupeloTrail)return {...base,...surfaceLooks.unpaved,surface:'unpaved'};
  if(quadWalk)return {...base,color:'#898782',edge:'#908f87'};
  if(gardenWalk)return {...base,color:'#c3bdb0',edge:'#aaa395'};
  if(p.greenDrive&&road)return {...base,color:driveColor,edge:'#a7a197'};
  if(collegeRoad)return {...base,color:'#686969',edge:carriage?'#959aa3':defaultWalk.edge};
  if(carriage)return {...base,color:'#888a88',edge:'#959aa3'};
  if(road)return {...base,color:'#868b98',edge:defaultWalk.edge};
  if(p.aerialWalk)return {...base,color:'#b5b1a5',edge:defaultWalk.edge};
  if(schneiderEntryWalks.includes(p))return {...base,...surfaceLooks.asphalt,lift:schneiderWalkLift,color:'#767873',edge:'#888981',surface:'asphalt'};
  if(p===continuingEducationWalk)return {...base,...surfaceLooks.asphalt,color:'#797971',edge:'#908e83',surface:'asphalt'};
  const surface=!boardwalk&&!spoonholder&&surfaceLooks[fact?.surface];
  if(surface)return {...base,...surface,soft:Boolean(surface.soft),surface:fact.surface};
  if(p.kind==='track')return {...base,color:'#bbad8c',edge:defaultWalk.edge};
  if(p.name?.includes('Waban'))return {...base,color:'#bbab86',edge:defaultWalk.edge};
  return {...base,...defaultWalk};
}

// A walk drawn wider than it was mapped can run into a stair, a doorstep or a
// wall that the mapped ribbon cleared. It narrows to the mapped width there.
export function clearHalfWidth(x,z,tx,tz,mapped,width,margin,blocked){
  if(width<=mapped)return width/2;
  for(const along of [0,-1,1,-2,2])for(const side of [-1,1])
    for(const offset of [mapped/2+margin+.05,(mapped+width)/4+margin,width/2+margin]){
      if(blocked(x+tx*along-tz*side*offset,z+tz*along+tx*side*offset))return mapped/2;
    }
  return width/2;
}

// True when a post stands in the pavement a wider ribbon would add.
export function postInWalk(points,width,posts,clearance=.12){
  return posts.some(([x,z])=>{
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1];
      const t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
      if(Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z)<width/2+clearance)return true;
    }
    return false;
  });
}
