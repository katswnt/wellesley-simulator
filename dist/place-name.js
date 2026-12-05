// The name on the location card. The card used to fall back on the nearest of the
// thirteen atlas landmarks within 120 m, so beside any other named building it read
// the landmark's name: "Clapp Library" at Slater's portico, 115 m from Clapp. A door
// only corrected it for a walker on foot, because doors were looked up for walking in.
// Now every building in the room directory is a place: the card names the building
// whose walls are nearest, and a landmark that is not a building only where its marker
// is nearer still. tools/audit-place-names.mjs walks every door and outline.
import {roomBuildings} from './room-buildings.js';
import {edgeDistance} from './walk-geometry.js';
import {nearbyLongfellowFountain} from './longfellow-basin.js';
import {nearbyTupeloLane} from './tupelo-lane.js';

// building: how far from its walls a building is still named. landmark: the same for an
// atlas landmark, from its marker, as before. spread: a green, a quad or the tower's foot
// is a place, not a point, so its marker counts as this much nearer than it measures.
// arrival: the same for the spot the atlas sets a visitor down at, as far as a door reaches.
export const placeReach={building:60,landmark:120,spread:20,arrival:14};
export const campusName='Wellesley College';

function inside(poly,x,z){
  let within=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [ax,az]=poly[i],[bx,bz]=poly[j];
    if((az>z)!==(bz>z)&&x<ax+(bx-ax)*(z-az)/(bz-az))within=!within;
  }
  return within;
}

// standing(id) is false for a building that is not drawn today (Whitin House).
export function createPlaceNames(geo,standing=()=>true){
  const sites=new Map();
  for(const b of roomBuildings){
    const poly=geo.buildings[b.footprint]?.poly;
    if(!poly)continue;
    if(!sites.has(b.footprint)){
      const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
      sites.set(b.footprint,{footprint:b.footprint,poly,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],wings:[],marker:null});
    }
    const site=sites.get(b.footprint),marker=geo.landmarks.find(l=>l.id===b.id);
    // A hall is where its middle and its door are, and where the atlas marks it and arrives at it.
    site.wings.push({building:b,points:[b.center,b.door,...(marker?[[marker.x,marker.z],marker.arrival??b.door]:[])]});
    // An atlas landmark that is this building keeps the building named out to the landmark's reach.
    site.marker??=marker??null;
  }
  const list=[...sites.values()],ids=new Set(roomBuildings.map(b=>b.id));
  const open=geo.landmarks.filter(l=>!ids.has(l.id));

  // The named building whose walls are nearest, and the wing of it the walker is beside.
  function building(x,z){
    let best=null,gap=placeReach.landmark;
    for(const site of list){
      const [w,n,e,s]=site.box;
      if(x<w-gap||x>e+gap||z<n-gap||z>s+gap)continue;
      const d=inside(site.poly,x,z)?0:edgeDistance(site.poly,x,z);
      if(d<gap&&site.wings.some(w=>standing(w.building.id))){gap=d;best=site;}
    }
    if(!best)return null;
    const {marker}=best;
    if(gap>placeReach.building&&!(marker&&Math.hypot(marker.x-x,marker.z-z)<placeReach.landmark))return null;
    // Halls that share a footprint: the one with a point of its own nearest the walker.
    let wing=null,near=Infinity;
    for(const {building,points} of best.wings){
      const d=Math.min(...points.map(p=>Math.hypot(p[0]-x,p[1]-z)));
      if(d<near&&standing(building.id)){near=d;wing=building;}
    }
    return {footprint:best.footprint,wing,gap};
  }
  function landmark(x,z){
    let best=null,gap=placeReach.landmark-placeReach.spread;
    for(const l of open){
      const d=Math.min(Math.hypot(l.x-x,l.z-z)-placeReach.spread,l.arrival?Math.hypot(l.arrival[0]-x,l.arrival[1]-z)-placeReach.arrival:Infinity);
      if(d<gap){gap=d;best=l;}
    }
    return best&&{landmark:best,gap:Math.max(0,gap)};
  }
  // door is the building whose entrance the walker is within reach of; garden and station
  // are names the page already holds (a botanic collection, a photo-comparison viewpoint);
  // approach is the building a mapped exterior approach walk leads to (room-directory.js).
  function at(x,z,{door=null,garden=null,station=null,approach=null}={}){
    const b=building(x,z);
    // An entrance reaches 14 m, far enough to stand at a neighbour's wall: there the wall wins.
    if(door&&(!b||b.footprint===door.footprint))return door.name;
    const near=()=>{
      const l=landmark(x,z);
      return b&&(!l||b.gap<=l.gap)?b.wing.name:l?.landmark.name;
    };
    return nearbyLongfellowFountain(x,z)?.name||garden||station||approach||nearbyTupeloLane(geo,x,z)?.name||near()||campusName;
  }
  return {at,building,landmark,sites:list};
}
