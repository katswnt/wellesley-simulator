// A headless walker over the game's own collision: world.js's walking rules
// and parkour.js's occupancy and footing tests, as game.js calls them each
// frame. It walks straight and does not slide along walls.
import {geo} from '../../dist/map-data.js';
import {sampleGrid} from '../../dist/swimming.js';
import {cleanSurveys} from '../../dist/survey-clean.js';
import {campusCollision} from '../../dist/world.js';
import {createParkour} from '../../dist/parkour.js';
import {contains,edgeDistance} from '../../dist/landscape-kit.js';

// The surveyed ground, as the other walking tests sample it.
export const terrain=(x,z)=>sampleGrid(geo.dem,x,z);
cleanSurveys(geo.buildings,terrain);
export const rules=campusCollision(terrain);
export const world={geo:rules.walkingGeo,groundHeight:rules.hAt,passageAt:rules.passageAt,canTraverse:rules.canTraverse};
export const parkour=createParkour(world);

// What stands at a refused point: the footprint, or a rail, basin or stair edge.
export function obstacle(x,z,y){
  const b=rules.walkingGeo.buildings.find(b=>(contains(b.poly,x,z)||edgeDistance(b.poly,x,z)<.35)&&!(b.holes||[]).some(h=>contains(h,x,z)));
  if(b&&!rules.passageAt(x,z,y)){
    const inside=contains(b.poly,x,z);
    return (b.name||'unnamed building')+(inside?' footprint':' wall, '+edgeDistance(b.poly,x,z).toFixed(2)+' m');
  }
  return rules.solid(x,z,.35,y)?'rail or basin':'stair edge';
}

// Walk straight from point to point at a 6 cm stride, as a walker holding W
// would. Returns where it stopped and why, or {open:true}.
export function walk(points,stride=.06){
  let [x,z]=points[0],y=rules.hAt(x,z);
  if(!parkour.canOccupy(x,z,y))return {open:false,at:[x,z],y,by:'start: '+obstacle(x,z,y)};
  let rise=0;
  for(let i=1;i<points.length;i++){
    const [tx,tz]=points[i],length=Math.hypot(tx-x,tz-z),steps=Math.ceil(length/stride),sx=x,sz=z;
    for(let n=1;n<=steps;n++){
      const px=sx+(tx-sx)*n/steps,pz=sz+(tz-sz)*n/steps;
      if(!parkour.canOccupy(px,pz,y))return {open:false,at:[px,pz],y,by:obstacle(px,pz,y)};
      const floor=parkour.support(px,pz,y);
      rise=Math.max(rise,floor-y);x=px;z=pz;y=floor;
    }
  }
  return {open:true,rise};
}
export const reversed=points=>points.slice().reverse();
// Lengthen a line beyond both ends so a walk starts and finishes in the open.
export function extended(points,by=3){
  const out=points.map(p=>p.slice(0,2)),grow=(a,b)=>{const l=Math.hypot(a[0]-b[0],a[1]-b[1]);return [a[0]+(a[0]-b[0])*by/l,a[1]+(a[1]-b[1])*by/l];};
  return [grow(out[0],out[1]),...out,grow(out.at(-1),out.at(-2))];
}
