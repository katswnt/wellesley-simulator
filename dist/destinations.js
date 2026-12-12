import {landscapeStops} from './landscape-sites.js';
import {aliases} from './destination-aliases.js';
import {hoopCourse} from './hoop-activity.js';
import {roomBuildings} from './room-buildings.js';
import {places} from './places.js';
import {westLobbyEntrance} from './pendleton-front-site.js';
import {beebeQuadEntrance} from './quad-plan.js';
import {acornsStairPoint,acornsTerrace} from './acorns-lakeside-site.js';
import {foundersPortal} from './green-side-steps.js';
import {stoneDavisEntryPoint,stoneDavisSteps} from './stone-davis-site.js';
import {slaterEntry,slaterPoint} from './slater-entry-site.js';

// Places a visitor can ask the way to: every named building with a mapped door, and the
// landmarks that are not buildings (the lake shore, the greens, the gardens, the tower walk).
// A building's directions end at its door; a landmark's at the spot where a visit there begins.
const categoryNames={academic:'Academic building',residence:'Residence hall',society:'Society house',campus:'Campus building'};
const fold=text=>text.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[’'.]/g,'').replace(/[^a-z0-9]+/g,' ').trim();

// Optional activity for the place finder. The door and landmark directory
// stays stable for other consumers such as building lists and map pins.
export function campusDestinations(geo,{activities=false}={}){
  const list=[];
  for(const b of roomBuildings){
    if(b.id.startsWith('structure-'))continue;
    // Walking directions use the visible Academic Quad portal. Preserve
    // the College's separate access pin and other room entrances.
    let {arrival:target,door}=b,bikeTarget=null;
    if(b.id==='founders-hall'){
      target=foundersPortal.point(0,3.2);
      door=foundersPortal.point(0,0);
    }else if(b.id==='pendleton-west'){
      ({arrival:target,door}=westLobbyEntrance);
    }else if(b.id==='beebe-hall'){
      ({arrival:target,door}=beebeQuadEntrance);
    }else if(b.id==='slater-international-center'){
      // Ride to the brick patio. The final four steps are on foot.
      bikeTarget=slaterPoint(slaterEntry.center,slaterEntry.foot+.5);
    }else if(b.id==='stone-davis-hall'){
      // The directory arrival lies on a tread. Walk up to the landing,
      // or stop a bicycle on the concrete apron below the flight.
      target=stoneDavisEntryPoint(0,stoneDavisSteps.landing-.5);
      bikeTarget=stoneDavisEntryPoint(0,stoneDavisSteps.front+.55);
    }else if(b.id==='acorns-house'){
      target=acornsStairPoint(acornsTerrace.front-.6);
      bikeTarget=acornsStairPoint(acornsTerrace.stairEnd+.55);
    }
    list.push({id:b.id,name:b.name,kind:categoryNames[b.category]??'Campus building',
      target,bikeTarget,door,center:b.center,footprint:geo.buildings[b.footprint]?.poly??null,aliases:aliases[b.id]??[]});
  }
  for(const l of geo.landmarks){
    if(list.some(d=>d.id===l.id))continue;
    const place=places.find(p=>p.id===l.id);
    list.push({id:l.id,name:l.name,kind:place?.category??'Landmark',target:l.arrival??[l.x,l.z],door:null,
      center:[l.x,l.z],footprint:null,aliases:aliases[l.id]??[]});
  }
  for(const l of landscapeStops)list.push({id:l.id,name:l.name,kind:l.kind,target:l.arrival,
    center:l.arrival,footprint:null,door:null,aliases:l.aliases});
  const race=activities&&hoopCourse(geo);
  if(race){
    const {x,z}=race.start;
    list.push({id:'tupelo-start',name:'Tupelo Lane hoop start',kind:'Activity',target:[x,z],center:[x,z],
      footprint:null,door:null,aliases:aliases['tupelo-start']});
  }
  for(const d of list)d.words=fold([d.name,...d.aliases].join(' '));
  return list.sort((a,b)=>a.name.localeCompare(b.name,'en'));
}

// The places matching what has been typed, best first: a name that begins with it, then a word
// of the name, then a name people use for it, then another word of an alias. Ties go to the nearer.
export function searchDestinations(list,query,from=null){
  const q=fold(query);
  const distance=d=>from?Math.hypot(d.target[0]-from[0],d.target[1]-from[1]):0;
  const rank=d=>{
    if(!q)return 0;
    const name=fold(d.name);
    if(name.startsWith(q))return 0;
    if((' '+name).includes(' '+q))return 1;
    if(d.aliases.some(a=>fold(a).startsWith(q)))return 2;
    if((' '+d.words).includes(' '+q))return 3;
    return Infinity;
  };
  return list.map(d=>({d,r:rank(d),m:distance(d)})).filter(x=>x.r<Infinity)
    .sort((a,b)=>a.r-b.r||a.m-b.m||a.d.name.localeCompare(b.d.name,'en')).map(x=>x.d);
}

const inside=(poly,x,z)=>{
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [xi,zi]=poly[i],[xj,zj]=poly[j];
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)hit=!hit;
  }
  return hit;
};
// The place a tap on the map means: the building under it, or a door or landmark close by.
export function destinationAt(list,x,z,reach=18){
  const under=list.find(d=>d.footprint&&inside(d.footprint,x,z));
  if(under)return under;
  let best=null,bestD=reach;
  for(const d of list){
    for(const p of [d.target,d.door,d.center]){
      if(!p)continue;
      const m=Math.hypot(p[0]-x,p[1]-z);
      if(m<bestD){bestD=m;best=d;}
    }
  }
  return best;
}
