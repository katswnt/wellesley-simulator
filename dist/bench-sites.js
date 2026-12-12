// Seat coordinates use the same frame as the furniture. +Z faces the open
// side, y is its base and y + height is the top face under the sitter.
import {batesCourtyardLevel,batesCourtyardTables,batesTablePoint} from './bates-courtyard-site.js';
import {porches,porchPoint} from './campus-passages.js';
import {harrisStoneSeat} from './harris-courtyard.js';
import {hayBench,hayPoint} from './hay-amphitheater-site.js';
import {spoonholderLayouts} from './lakeside-sites.js';
import {foot} from './walk-geometry.js';
import {wildlifeSites} from './wildlife-sites.js';

export function benchPoint({x,z,angle},along,forward){
  const c=Math.cos(angle),s=Math.sin(angle);
  return [x+c*along+s*forward,z-s*along+c*forward];
}

export const whitinBench={x:257.48,z:-163.24,angle:Math.PI+.45,height:.52};

// Metre-rounded field records need to clear the path and one another. Use
// the very same placement for the rendered fittings and the walking map.
export function gardenBenches(ground,segments,land){
  const seats=[];
  const heights={bench:.46,'stone-bench':.49,'stone-seat':.44,'log-seat':.35};
  for(const {x,z,name,kind} of wildlifeSites.benches){
    // The maximum search radius is 7 m for land, then 12 m for a walk.
    const nearby=segments.filter(({a,b})=>x>=Math.min(a[0],b[0])-20&&x<=Math.max(a[0],b[0])+20&&
      z>=Math.min(a[1],b[1])-20&&z<=Math.max(a[1],b[1])+20);
    for(let i=0;i<260;i++){
      const r=.45*Math.sqrt(i),t=i*2.399963,px=x+Math.cos(t)*r,pz=z+Math.sin(t)*r;
      if(r>7)break;
      if(!land(px,pz,.9)||seats.some(p=>Math.hypot(p.x-px,p.z-pz)<1.9))continue;
      let angle=null,best=12,clear=true;
      for(const s of nearby){
        const [qx,qz]=foot(px,pz,s.a,s.b),d=Math.hypot(qx-px,qz-pz);
        if(d<s.width/2+.9){clear=false;break;}
        if(d<best){best=d;angle=Math.atan2(qx-px,qz-pz);}
      }
      if(!clear)continue;
      // Face the nearest walk, or downhill where there is none.
      angle??=Math.atan2(ground(px-1,pz)-ground(px+1,pz),ground(px,pz-1)-ground(px,pz+1));
      seats.push({x:px,y:ground(px,pz),z:pz,angle,name,kind,height:heights[kind]});
      break;
    }
  }
  return seats;
}

export function campusBenches({paths,ground,garden,trail=[]}){
  const seats=trail.map(p=>({...p,name:'Path bench',kind:'path',height:.55}));
  seats.push(...garden);
  // The Harris stone seat faces the lawn, away from the shrubs.
  const h=harrisStoneSeat;
  seats.push({...h,y:ground(h.x,h.z),name:'Harris Courtyard',kind:'stone-bench',angle:h.angle+Math.PI,height:.4825});
  seats.push({...whitinBench,y:ground(whitinBench.x,whitinBench.z),name:'Whitin House garden',kind:'whitin'});
  // A seat inside an existing collision boundary has a fixed point of
  // access. The player always returns through that opening on standing.
  const {center,depth}=hayBench;
  const [x,z]=hayPoint(center,depth),[u,v]=hayPoint(center,depth+1);
  seats.push({x,z,y:ground(x,z)+.018,angle:Math.atan2(u-x,v-z),name:'Hay Amphitheater',kind:'hay',height:.5,offset:.18,access:[u,v]});
  const west=porches.find(p=>p.name==='Shakespeare House west porch');
  const [sx,sz]=porchPoint(west,3.32,1.09);
  seats.push({x:sx,z:sz,y:ground(sx,sz),angle:Math.atan2(west.uz,-west.ux),name:'Shakespeare House porch',
    kind:'porch',height:.48,access:porchPoint(west,2.23,.24)});
  for(const table of batesCourtyardTables)for(const side of [-1,1]){
    const [x,z]=batesTablePoint(table,0,.575*side);
    seats.push({x,z,y:batesCourtyardLevel,angle:table.angle+(side>0?Math.PI:0),height:.47,offset:0,
      name:'Bates picnic table',kind:'picnic',access:batesTablePoint(table,0,1.32*side)});
  }
  // Three sides of each U are seats. Side seats look across the water
  // when the camera turns, while their occupants face one another.
  for(const {length,half,point,a,b} of spoonholderLayouts(paths)){
    const angle=Math.atan2(b[0]-a[0],b[1]-a[1]),y=ground(...a)+.145;
    const add=(s,v,facing,access)=>{
      const [x,z]=point(s,v);
      seats.push({x,z,y,angle:facing,height:.46,offset:.095,name:'Lake Waban Spoonholder',kind:'spoonholder',access});
    };
    for(const side of [-1,1])add(length*.45,side*(half-.185),angle+side*Math.PI/2,point(length*.45,side*.52));
    add(length-.215,0,angle+Math.PI,point(length-1.04,0));
  }
  return seats;
}
