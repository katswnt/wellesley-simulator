// Surface car parks: asphalt laid over the ground from OpenStreetMap's mapped areas.
import {drape,pieces} from './surface-fit.js';
import {contains,extent,triangles} from './landscape-kit.js';
import {serviceCourts} from './service-courts.js';
import {parkingSites} from './parking-sites.js';

// The lot lies just under a service road's ribbon and shares its tone, so an
// aisle crossing it reads as one sheet of asphalt. Walks cross on top.
export const parkingLift=.1,parkingColor='#868b98',parkingEdge='#959aa3';
const verge=.26;

const lots=[...parkingSites,...serviceCourts].map(site=>({...site,box:extent(site.poly)}));

export function parkingAt(x,z){
  for(const {box,poly,holes} of lots){
    if(x<box[0]||x>box[2]||z<box[1]||z>box[3]||!contains(poly,x,z))continue;
    if(!holes?.some(hole=>contains(hole,x,z)))return true;
  }
  return false;
}

// Faces of every lot at their height over the ground, with a low verge around
// each one where it meets the lawn. covered(x,z) leaves a face out, for ground
// that a court or a stair already paves.
export function parkingFaces(height,covered=()=>false){
  const faces=[],verges=[];
  const lifted=([x,z])=>[x,height(x,z)+parkingLift,z];
  // A lot paved in something other than asphalt carries its own colour and verge.
  for(const {poly,holes=[],color=parkingColor,edge=parkingEdge} of lots){
    for(const face of triangles(poly,holes))drape(...face,height,(a,b,c)=>{
      if(!covered((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3))faces.push(Object.assign([lifted(a),lifted(b),lifted(c)],{color}));
    });
    for(const ring of [poly,...holes])for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      if(length<.05)continue;
      // The side of the edge that is not parking, whichever way the ring was drawn.
      let nx=dz/length*verge,nz=-dx/length*verge;
      const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      if(parkingAt(mx+nx*.5,mz+nz*.5)){
        if(parkingAt(mx-nx*.5,mz-nz*.5))continue;
        nx=-nx;nz=-nz;
      }
      const line=pieces(a,b,height);
      for(let k=1;k<line.length;k++){
        const p=line[k-1],q=line[k];
        if(covered((p[0]+q[0])/2,(p[1]+q[1])/2))continue;
        const outer=([x,z])=>[x+nx,height(x+nx,z+nz),z+nz];
        verges.push(Object.assign([lifted(p),outer(p),outer(q),lifted(q)],{color:edge}));
      }
    }
  }
  return {faces,verges};
}
