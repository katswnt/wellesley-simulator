// A seat is 1.95 m long with slats reaching 0.32 m in front of its centre.
// Test the complete footprint and a little space beside it after paving is built.
import {Grid,foot} from './landscape-kit.js';

import {benchPoint} from './bench-sites.js';
export {benchPoint};

export function fitBenches(candidates,{land,surface,isSolid,isWet,pavedAt,entries,obstacles}){
  const seats=[],busy=new Grid(6);
  const reserve=(x,z,r)=>busy.add({x,z,r},[x-r-2,z-r-2,x+r+2,z+r+2]);
  for(const row of obstacles)reserve(...row);
  function fit(p){
    const {x,z,angle}=p;
    if(x< -650||x>650||z>500||isSolid(x,z,1.1)||isWet(x,z))return false;
    if(surface.overlapsFootprint(x,z,angle,1.16,.51))return false;
    const co=Math.cos(angle),si=Math.sin(angle);
    for(const b of busy.at(x,z)){
      const dx=b.x-x,dz=b.z-z;
      const u=Math.max(0,Math.abs(dx*co-dz*si)-.975),v=Math.max(0,Math.abs(dx*si+dz*co)-.32);
      if(u*u+v*v<(b.r+.20)**2)return false;
    }
    for(const [a,b] of entries){
      const q=foot(x,z,a,b);
      if(Math.hypot(x-q[0],z-q[1])<3)return false;
    }
    // Hand-built stair runs and doors can have paving outside the road mesh.
    const levels=[];
    for(const dx of [-1,-.5,0,.5,1])for(const dz of [-.36,0,.36]){
      const [u,v]=benchPoint(p,dx,dz);
      if(isWet(u,v)||pavedAt(u,v))return false;
      levels.push(land(u,v));
    }
    const low=Math.min(...levels),high=Math.max(...levels);
    if(high-low>.18)return false;
    // Leave room for knees and feet. A back clear of a stair can still
    // put the sitter's legs through the handrail at its lower landing.
    for(const forward of [.25,.45,.65,.86]){
      if(isSolid(...benchPoint(p,0,forward),.025))return false;
    }
    p.y=(low+high)/2;
    seats.push(p);
    reserve(x,z,1.45);
    return true;
  }
  // The initial samples consume the original random sequence. A rejected
  // sample may move a few metres along its own segment, never across a turn.
  for(const candidate of candidates){
    const {angle,opposite,before,after}=candidate;
    if(candidate.x< -650||candidate.x>650||candidate.z>500)continue;
    search:for(const shift of [0,1.5,-1.5,3,-3,4.5,-4.5,6,-6]){
      if(shift< -before||shift>after)continue;
      for(const extra of [0,.4,.8])for(const other of [false,true]){
        const side=other?-1:1,origin=other?opposite:candidate;
        const [x,z]=benchPoint({...origin,angle},shift,-side*extra);
        if(fit({x,z,angle:angle+(other?Math.PI:0)}))break search;
      }
    }
  }
  return seats;
}

export function addPathBench(cube,p,land){
  const {y,angle}=p;
  for(const dx of [-.68,.68]){
    const [u,v]=benchPoint(p,dx,0);
    cube.add(u,y+.429,v,.105,.065,.56,'#454f4a',angle);
    for(const dz of [-.18,.18]){
      const [bx,bz]=benchPoint(p,dx,dz);
      const bottom=land(bx,bz)-.009,top=y+.45;
      cube.add(bx,(bottom+top)/2,bz,.11,top-bottom,.11,'#454f4a',angle);
      // Rear uprights overlap both back rails and the frame under the seat.
      if(dz<0)cube.add(bx,y+.69,bz,.092,.54,.095,'#454f4a',angle);
    }
  }
  for(const dz of [-.17,.04,.25]){
    const [bx,bz]=benchPoint(p,0,dz);cube.add(bx,y+.5,bz,1.95,.10,.14,'#865c3d',angle);
  }
  for(const yy of [.71,.9]){
    const [bx,bz]=benchPoint(p,0,-.25);cube.add(bx,y+yy,bz,1.95,.15,.08,'#9b7050',angle);
  }
}
