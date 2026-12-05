// A small set of inks for the walking map. Seasonal timing and the ice margin
// come from the same date model the 3D campus uses.
import {foliageAt,groundSeason} from './season.js';
import {evergreenAt} from './evergreen-mask.js';
import {surveyTreeAppearance} from './survey-trees.js';

function mix(a,b,amount){
  if(amount<=0)return a;
  const rgb=[1,3,5].map(i=>{
    const start=parseInt(a.slice(i,i+2),16),end=parseInt(b.slice(i,i+2),16);
    return Math.round(start+(end-start)*amount).toString(16).padStart(2,'0');
  });
  return '#'+rgb.join('');
}

export function walkingSeason(base,progress,weather){
  const ground=groundSeason(progress),{leaf,turn,fresh}=foliageAt(progress);
  const cover=weather?.ground??weather?.kind;
  const snowy=cover==='snow'||cover==='after-snow',wet=cover==='rain'||cover==='freezing-rain';
  const dormant=Math.min(1,Math.max(0,(ground.lawn[0]-1)/.34));
  const snowInk=mix(base.wave,base.paper,.67);
  const surface=(color,amount)=>snowy?mix(color,snowInk,amount):color;
  const lawn=color=>surface(mix(color,base.road,dormant*.71),.80);
  const wood=mix(mix(base.woods,base.edge,(1-leaf)*.76),base.roof,turn*leaf*.58);
  const deciduous=mix(mix(base.woods,base.green,fresh*.65),base.roof,leaf*turn*.84);
  return {...base,land:lawn(base.land),campus:lawn(base.campus),green:lawn(base.green),
    woods:surface(wood,.52),deciduous:surface(deciduous,.28),leaf,evergreen:mix(base.woods,base.ink,.31),
    road:mix(base.road,base.text,snowy?.42:wet?.21:0),path:mix(base.path,base.text,snowy?.5:wet?.21:0),
    ice:ground.lakeIced?mix(base.water,snowInk,.74):null};
}

// Register the surveyed crowns once, then paint only visible 100 m squares.
// Moving a stem to clear a footpath in 3D does not move its measured crown.
const crownOutline=Array.from({length:8},(_,k)=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)]);
export function mapCanopy(geo,extraDeciduous=[]){
  const tiles=new Map(),surveyed=geo.trees??[];
  for(const [i,row] of [...surveyed,...extraDeciduous].entries()){
    const [stemX,stemZ,,major,minor,degrees,,,dx,dz]=row,x=stemX+dx,z=stemZ+dz;
    const observation=geo.treeInventory?.[i],taxon=observation?geo.treeTaxa[observation[2]]:'';
    const group=surveyTreeAppearance(row,taxon,i<surveyed.length&&evergreenAt(x,z)).evergreen?'evergreen':'deciduous';
    const left=100*Math.floor(x/100),top=100*Math.floor(z/100),key=left+','+top;
    let tile=tiles.get(key);
    if(!tile){tile={left,top,right:left+100,bottom:top+100,evergreen:new Path2D(),deciduous:new Path2D()};tiles.set(key,tile);}
    const path=tile[group],angle=-degrees*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle);
    for(let j=0;j<crownOutline.length;j++){
      const [u,v]=crownOutline[j],px=x+major*u*co-minor*v*si,pz=z+major*u*si+minor*v*co;
      if(j===0)path.moveTo(px,pz);else path.lineTo(px,pz);
    }
    path.closePath();
  }
  return [...tiles.values()];
}
