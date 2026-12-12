import {triangles} from './landscape-kit.js';
import {outsidePaving} from './paving-junction.js';
import {createHarrisStair,harrisCheeks,harrisStairPlan} from './harris-stair.js';

const harrisLowerBeds=[
  [[39.18,51.65],[41.65,53.31],[44.08,54.18],[43.43,55.21],[40.19,54.14],[38.39,52.78]],
  [[42.98,49.68],[44.58,50.45],[45.8,51.83],[44.8,51.99],[43.3,51.27]]
];
export function addHarrisStair(walks,stone,surface,ground,covered=walks){
  const stair=createHarrisStair(ground);
  let end;
  for(const {face,i} of stair.slabs){
    const [a,b,c,d]=face;
    // The three segments of the mapped foot tunnel have a roof. Its upper
    // approach and the foreflight beyond the south jamb remain exposed.
    const tread=i>=0&&i<3?covered:walks;
    tread.quad(a,b,c,d,i===3?'#a6a39a':'#908d89');
    surface.quad(a,b,c,d);
    if(end&&Math.abs(end[0][1]-a[1])>.002)stone.quad(end[0],end[1],d,a,'#7a7670');
    for(const [u,v] of [[a,b],[c,d]]){
      const under=([x,y,z])=>[x,Math.min(y-.28,ground(x,z)-.20),z];
      stone.quad(u,v,under(v),under(u),'#79746b');
    }
    end=[b,c];
  }
  for(const cap of stair.coping){
    stone.quad(...cap,'#b9b3a9');
    // A sloping footing interpolated just between the two ends can
    // bridge a hollow beside the switchback. Sink the whole wall to
    // the lowest sampled point along either side.
    const baseY=Math.min(...cap.flatMap(([x,y,z],i)=>{
      const [u,,v]=cap[(i+1)%4];
      return [y-.95,...[0,.25,.5,.75].map(t=>ground(x+t*(u-x),z+t*(v-z))-.25)];
    }));
    for(let i=0;i<4;i++){
      const a=cap[i],b=cap[(i+1)%4];
      const lip=([x,y,z])=>[x,y-.09,z];
      const base=([x,,z])=>[x,baseY,z];
      stone.quad(a,b,lip(b),lip(a),'#ada79b');
      stone.quad(lip(a),lip(b),base(b),base(a),'#83796e');
    }
  }
  for(const poly of harrisCheeks){
    const top=poly.map(([x,z])=>[x,stair.cheekTop(x,z),z]);
    const at=([x,y,z],drop)=>[x,y-drop,z];
    stone.quad(...top,'#b1ada3');
    for(let i=0;i<top.length;i++){
      const a=top[i],b=top[(i+1)%top.length];
      stone.quad(a,b,at(b,.085),at(a,.085),'#a29e93');
      stone.quad(at(a,.085),at(b,.085),at(b,1.05),at(a,1.05),'#85817a');
      stone.quad(at(a,.28),at(b,.28),at(b,.30),at(a,.30),'#726e66');
    }
  }
  const stoneMasks=[...harrisStairPlan,...harrisCheeks].map(poly=>{
    const [a,b,c]=poly,det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    return det>0?poly:poly.slice().reverse();
  });
  for(const poly of harrisLowerBeds)for(const tri of triangles(poly)){
    const points=tri.map(([x,z])=>[x,ground(x,z)+.05,z]);
    const outside=stoneMasks.reduce(
      (pieces,ring)=>pieces.flatMap(piece=>outsidePaving(piece,ring)),[points]);
    for(const piece of outside)for(let i=1;i<piece.length-1;i++){
      stone.tri(piece[0],piece[i],piece[i+1],'#544839');
    }
  }
  for(const [x,z,reach] of [[43.85,50.76,.29],[44.55,51.14,.22],[45.04,51.65,.25]]){
    const y=ground(x,z)+.06;
    for(let i=0;i<9;i++){
      const angle=i*2.40,dx=Math.cos(angle),dz=Math.sin(angle),h=.17+(i%4)*.035;
      const stem=[x+dx*.052,y,z+dz*.052],top=[x+dx*reach,y+h,z+dz*reach];
      const joint=[x+dx*reach*.54,y+h*1.14,z+dz*reach*.54],edge=[joint[0]+dz*.021,joint[1],joint[2]-dx*.021];
      stone.tri(stem,joint,edge,'#697044');
      stone.tri(joint,top,edge,'#818461');
    }
  }
}
