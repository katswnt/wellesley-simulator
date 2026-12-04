import * as T from './vendor/three.module.min.js';
import {Batch,contains} from './landscape-kit.js';
import {band,block,drape,lettering} from './draped-surface.js';
import {golfCourse} from './golf-course.js';
import {tintTurf} from './season-tint.js';

// The Nehoiden course as OpenStreetMap maps it: fairways, greens, tees and
// bunkers laid on the ground as thin sheets. The walking ground is unchanged.
// Lifts are metres above the ground and stay under the walks, which lie at 0.105 and above.
export const golfLifts={fairway:.04,tee:.07,green:.07,collar:.055,sand:.06,lip:.18};
// A flagstick is at least seven feet tall. The cup is 108 mm across.
export const flagstick={height:2.13,cup:.108};
const flagSize=[.5,.34],breeze=[Math.cos(.5),Math.sin(.5)];

const centre=poly=>[poly.reduce((s,p)=>s+p[0],0)/poly.length,poly.reduce((s,p)=>s+p[1],0)/poly.length];
// The same slow drift of tone as the meadow, so mown ground sits in it.
const drift=(x,z)=>T.MathUtils.clamp(.53+.19*Math.sin(x*.022+z*.013)+.16*Math.sin(x*.032-z*.036)+.105*Math.cos((x+z)*.061),0,1);
function turf(low,high) {
  const a=new T.Color(low),b=new T.Color(high),out=new T.Color();
  return (x,z)=>out.copy(a).lerp(b,drift(x,z));
}

function flag(batch,[x,z],y,hole) {
  const [across,down]=flagSize,top=y+flagstick.height;
  block(batch,[x,y,z],[.03,flagstick.height,.03],'#efe6cf');
  block(batch,[x,y+.001,z],[flagstick.cup,.004,flagstick.cup],'#3b3a30');
  const [bx,bz]=breeze,far=[x+bx*across,z+bz*across];
  batch.quad([x,top,z],[far[0],top,far[1]],[far[0],top-down,far[1]],[x,top-down,z],'#c9503c');
  // The numeral reads from both sides of the cloth.
  const size=down*.62,inset=(across-size*4/6)/2,nx=-bz*.015,nz=bx*.015,foot=top-down+(down-size)/2;
  lettering(batch,hole,[x+bx*inset+nx,foot,z+bz*inset+nz],[bx,bz],size,'#fbf3dc');
  lettering(batch,hole,[far[0]-bx*inset-nx,foot,far[1]-bz*inset-nz],[-bx,-bz],size,'#fbf3dc');
}

// A post and a board beside the tee: the hole's number over its par, both from OSM.
function teeSign(batch,[x,z],y,hole,[px,pz]) {
  const wide=.46,tall=.36,foot=y+.62;
  block(batch,[x,y,z],[.07,foot-y+tall,.07],'#5d4a3a',Math.atan2(pz,px));
  // The board lies across the line of play and reads from both ends of the hole.
  for(const side of [1,-1]) {
    const ox=x+px*.05*side,oz=z+pz*.05*side,ux=pz*side,uz=-px*side;
    const corner=(u,v)=>[ox+ux*u,foot+v,oz+uz*u];
    batch.quad(corner(-wide/2,0),corner(wide/2,0),corner(wide/2,tall),corner(-wide/2,tall),'#efe6cf');
    const ink=(u,v)=>[ox+px*.012*side+ux*u,foot+v,oz+pz*.012*side+uz*u];
    lettering(batch,hole.ref,ink(-.055,.15),[ux,uz],.17,'#2f4a35');
    lettering(batch,'PAR',ink(-.17,.05),[ux,uz],.062,'#2f4a35');
    lettering(batch,hole.par,ink(.1,.05),[ux,uz],.062,'#2f4a35');
  }
}

export function addGolfCourse(scene,height,course=golfCourse) {
  const batch=new Batch(),flags=[],signs=[];
  const raised=[...course.greens,...course.tees,...course.bunkers].map(f=>f.poly);
  const covered=(x,z)=>raised.some(poly=>contains(poly,x,z));
  const fairway=turf('#93b25c','#a6bf6a'),teeTone=turf('#9cb964','#acc572'),green=turf('#b1c97a','#bfd387');
  const sand=turf('#d9c493','#e4d2a6');
  for(const f of course.fairways)drape(batch,f.poly,height,golfLifts.fairway,fairway,f.holes,covered);
  for(const bunker of course.bunkers) {
    drape(batch,bunker.poly,height,golfLifts.sand,sand);
    // A low turf lip stands round the sand, so the bunker reads as sunk.
    band(batch,bunker.poly,height,[0,golfLifts.sand],[.3,golfLifts.lip],'#7f9852');
    band(batch,bunker.poly,height,[.3,golfLifts.lip],[1,golfLifts.fairway-.02],'#93ab5c');
  }
  for(const g of course.greens) {
    band(batch,g.poly,height,[0,golfLifts.green],[1.1,golfLifts.collar],'#a4bd6c');
    drape(batch,g.poly,height,golfLifts.green,green);
    if(!g.flag)continue;
    const y=height(...g.flag)+golfLifts.green;
    flag(batch,g.flag,y,g.hole);flags.push({hole:g.hole,x:g.flag[0],y,z:g.flag[1]});
  }
  const holes=new Map(course.holes.map(h=>[h.ref,h]));
  for(const tee of course.tees) {
    drape(batch,tee.poly,height,golfLifts.tee,teeTone);
    const [cx,cz]=centre(tee.poly),first=holes.get(tee.holes[0]);
    // Markers stand across the line of play, or across the box where no hole is known.
    let px=tee.poly[1][0]-tee.poly[0][0],pz=tee.poly[1][1]-tee.poly[0][1];
    if(first){px=first.line[1][0]-first.line[0][0];pz=first.line[1][1]-first.line[0][1];}
    const length=Math.hypot(px,pz)||1;px/=length;pz/=length;
    const span=tee.poly.map(p=>(p[0]-cx)*-pz+(p[1]-cz)*px),reach=Math.min(4,.35*Math.max(...span.map(Math.abs)));
    for(const side of [-1,1]) {
      const x=cx-pz*reach*side,z=cz+px*reach*side;
      block(batch,[x,height(x,z)+golfLifts.tee,z],[.16,.11,.16],'#efe6cf',Math.atan2(pz,px));
    }
    for(const ref of tee.holes) {
      const hole=holes.get(ref),[sx,sz]=hole.line[0];
      if(!contains(tee.poly,sx,sz))continue;
      const dx=hole.line[1][0]-sx,dz=hole.line[1][1]-sz,l=Math.hypot(dx,dz);
      // The sign stands just off the box, to the right of the line of play.
      let reachOut=0;
      while(reachOut<12&&contains(tee.poly,sx-dz/l*reachOut,sz+dx/l*reachOut))reachOut+=.2;
      reachOut+=1.2;
      const x=sx-dz/l*reachOut,z=sz+dx/l*reachOut;
      teeSign(batch,[x,z],height(x,z),hole,[dx/l,dz/l]);signs.push({hole:ref,x,z});
    }
  }
  const mesh=batch.mesh(scene);
  if(mesh) {
    mesh.name='Nehoiden golf course';
    // The sheets lie a few centimetres over the ground. This keeps them from flickering far off.
    Object.assign(mesh.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    // Fairways, greens and tees sleep and wake with the lawn. Sand, flags and signs keep their colours.
    tintTurf(mesh.material);
  }
  return {mesh,flags,signs};
}
