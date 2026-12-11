import {roomBuildings} from './room-buildings.js';
import {places} from './places.js';

// Places a visitor can ask the way to: every named building with a mapped door, and the
// landmarks that are not buildings (the lake shore, the greens, the gardens, the tower walk).
// A building's directions end at its door; a landmark's at the spot where a visit there begins.
const categoryNames={academic:'Academic building',residence:'Residence hall',society:'Society house',campus:'Campus building'};
// Names people use on campus, so a search for them finds the place.
const aliases={
  'campus-center':['Lulu','Wang Center','Campus Center','dining'],
  'houghton-chapel':['chapel','Houghton'],
  'clapp-library':['library','Clapp'],
  'galen-stone-tower':['bell tower','carillon','Green Hall tower'],
  'green-hall':['Galen Stone Tower','tower','administration'],
  'science-center':['Sci Center','science'],
  'lake-waban':['lake','Waban','shore'],
  'keohane-sports-center':['gym','sports','pool','athletics'],
  'alumnae-hall':['Alumnae Hall','theater','ballroom'],
  'jewett-arts-center':['Jewett','art','music'],
  'davis-museum':['museum','Davis','art'],
  'botanic-gardens':['greenhouses','gardens','botanic'],
  'global-flora':['conservatory','greenhouse','botanic'],
  'whitin-observatory':['observatory','telescope'],
  'hazard-quadrangle':['Hazard Quad','quad','Beebe','Cazenove','Pomeroy','Shafer'],
  'severance-green':['green','lawn'],
  'tower-court':['Tower','Claflin','Severance'],
  'butler-boathouse':['boathouse','crew','rowing']
};

const fold=text=>text.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[’'.]/g,'').replace(/[^a-z0-9]+/g,' ').trim();

export function campusDestinations(geo){
  const list=[];
  for(const b of roomBuildings){
    if(b.id.startsWith('structure-'))continue;
    list.push({id:b.id,name:b.name,kind:categoryNames[b.category]??'Campus building',
      target:b.arrival,door:b.door,center:b.center,footprint:geo.buildings[b.footprint]?.poly??null,aliases:aliases[b.id]??[]});
  }
  for(const l of geo.landmarks){
    if(list.some(d=>d.id===l.id))continue;
    const place=places.find(p=>p.id===l.id);
    list.push({id:l.id,name:l.name,kind:place?.category??'Landmark',target:l.arrival??[l.x,l.z],door:null,
      center:[l.x,l.z],footprint:null,aliases:aliases[l.id]??[]});
  }
  for(const d of list)d.words=fold([d.name,...d.aliases].join(' '));
  return list.sort((a,b)=>a.name.localeCompare(b.name,'en'));
}

// The places matching what has been typed, best first: a name that begins with it, then a word
// of the name, then a name people use for it, then anything containing it. Ties go to the nearer.
export function searchDestinations(list,query,from=null){
  const q=fold(query);
  const distance=d=>from?Math.hypot(d.target[0]-from[0],d.target[1]-from[1]):0;
  const rank=d=>{
    if(!q)return 0;
    const name=fold(d.name);
    if(name.startsWith(q))return 0;
    if((' '+name).includes(' '+q))return 1;
    if(d.aliases.some(a=>fold(a).startsWith(q)))return 2;
    if(d.words.includes(q))return 3;
    return Infinity;
  };
  return list.map(d=>({d,r:rank(d),m:distance(d)})).filter(x=>x.r<Infinity)
    .sort((a,b)=>a.r-b.r||(q?a.m-b.m:0)||a.d.name.localeCompare(b.d.name,'en')).map(x=>x.d);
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
