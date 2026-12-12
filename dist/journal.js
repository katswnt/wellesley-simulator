import {huntStops} from './hunt-routes.js';

const key='wellesley.journal.v1';
export const clues=[
  ['A path that floats','The ground turns soft where the paint shop left its name. Find a wooden walk over reeds.','On the west side of campus, past the athletic fields.'],
  ['A place for a spoon','Three wooden seats stretch out over the water. Sit at the end of any one of them.','Look along Lake Waban below Tower Court.'],
  ['A yellow hillside','In spring, thousands of little trumpets face the lake below two joined halls. The hill still counts in winter.','Search the slope below Stone–Davis.'],
  ['Inside the brick','Pass under an arch on the Academic Quad. A small garden and a long stone seat are waiting within.','Walk into the courtyard enclosed by Green Hall.'],
  ['Class without walls','No chalkboard here. My lessons grow in beds and my seats are made of stone.','Look for the outdoor classroom in the Edible Ecosystem Teaching Garden.'],
  ['A curtain over glass','My branches weep beside a pool that reflects the sky. They flower pink in spring.','Look beside Mirror Pond, near the Botanic Gardens.'],
  ['A named garden','One gardener’s name marks my beds. Each spring my perennials come back along the path.','Look for Molly’s garden just south of the former labyrinth.'],
  ['Five turns inward','Find the site of a winding path from the 2020 garden walk. Its five circuits live on in a picture.','The former labyrinth was just north of Molly’s Garden. Visit the site even if the path is gone.']
];
export const extras=[
  ['bench','Sit on a campus bench'],
  ['tree','Read a class tree plaque'],
  ['hoop','Finish Hoop Rolling'],
  ['hall','Visit College Hall circa 1890'],
  ['lake','Reach the Tupelo Point overlook']
];
const ids=huntStops.map(s=>s.id),bonus=extras.map(([id])=>id);
function validList(items,allowed){
  return Array.isArray(items)?[...new Set(items.filter(i=>allowed.includes(i)))]:[];
}

export function createJournal(storage){
  let data,saved=true;
  try{storage??=localStorage;data=JSON.parse(storage.getItem(key));}catch{saved=false;}
  const cards=new Set(validList(data?.cards,ids)),visits=new Set(validList(data?.visits,bonus));
  const notes=new Map();
  for(const id of ['campus',...ids]){
    const note=data?.notes?.[id];
    if(typeof note==='string')notes.set(id,note.slice(0,1200));
  }
  let started=data?.started===true;
  function save(){
    try{
      storage.setItem(key,JSON.stringify({started,cards:[...cards],visits:[...visits],notes:Object.fromEntries(notes)}));
      saved=true;
    }catch{saved=false;}
  }
  return {
    get started(){return started;},get saved(){return saved;},
    get count(){return cards.size;},get complete(){return cards.size===ids.length;},
    start(){started=true;save();},
    found:id=>cards.has(id),visited:id=>visits.has(id),
    collect(id){
      if(!started||!ids.includes(id)||cards.has(id))return false;
      cards.add(id);save();return true;
    },
    visit(id){if(bonus.includes(id)&&!visits.has(id)){visits.add(id);save();}},
    note:id=>notes.get(id)??'',
    write(id,text){
      if((id==='campus'||cards.has(id))&&typeof text==='string'){
        notes.set(id,text.slice(0,1200));save();
      }
    },
    restart(){started=true;cards.clear();save();},
    near({x,z,swimming,airborne,celebrating},activeId,historicalLabyrinth=false){
      if(!started||cards.size===ids.length||swimming||airborne||celebrating)return null;
      for(const s of huntStops){
        if(cards.has(s.id)||(activeId&&activeId!==s.id))continue;
        if(historicalLabyrinth&&s.id==='mollys-garden'&&activeId!==s.id)continue;
        const near=([u,v])=>Math.hypot(x-u,z-v)<=s.radius;
        if(near(s.target)||s.spots.some(near))return s;
      }
      return null;
    }
  };
}
