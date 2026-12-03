// Surface car parks: asphalt laid over the ground from OpenStreetMap's mapped areas.
import {contains,extent,triangles} from './landscape-kit.js';
import {parkingSites} from './parking-sites.js';

// The lot lies just under a service road's ribbon and shares its tone, so an
// aisle crossing it reads as one sheet of asphalt. Walks cross on top.
export const parkingLift=.1,parkingColor='#aba999',parkingEdge='#b4afa0';
const longest=7,shortest=1.4,sag=.03,verge=.26;

const lots=parkingSites.map(site=>({...site,box:extent(site.poly)}));

export function parkingAt(x,z){
  for(const {box,poly,holes} of lots){
    if(x<box[0]||x>box[2]||z<box[1]||z>box[3]||!contains(poly,x,z))continue;
    if(!holes?.some(hole=>contains(hole,x,z)))return true;
  }
  return false;
}

// An edge needs cutting where the ground between its ends rises or falls away
// from the straight line, whatever the spacing of the terrain under it. A face
// with such an edge is halved across its longest side until none is left, so
// the pieces stay well shaped and the cutting ends.
function cut(a,b,height){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(length>longest)return true;
  if(length<shortest)return false;
  const mid=height((a[0]+b[0])/2,(a[1]+b[1])/2);
  return Math.abs(mid-(height(...a)+height(...b))/2)>sag;
}
function drape(a,b,c,height,emit){
  if(!cut(a,b,height)&&!cut(b,c,height)&&!cut(c,a,height))return emit(a,b,c);
  const span=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2,middle=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
  const ab=span(a,b),bc=span(b,c),ca=span(c,a);
  if(ab>=bc&&ab>=ca){const m=middle(a,b);drape(a,m,c,height,emit);drape(m,b,c,height,emit);}
  else if(bc>=ca){const m=middle(b,c);drape(b,m,a,height,emit);drape(m,c,a,height,emit);}
  else{const m=middle(c,a);drape(c,m,b,height,emit);drape(m,a,b,height,emit);}
}
function pieces(a,b,height){
  if(!cut(a,b,height))return [a,b];
  const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  return [...pieces(a,m,height).slice(0,-1),...pieces(m,b,height)];
}

// Faces of every lot at their height over the ground, with a low verge around
// each one where it meets the lawn. covered(x,z) leaves a face out, for ground
// that a court or a stair already paves.
export function parkingFaces(height,covered=()=>false){
  const faces=[],verges=[];
  const lifted=([x,z])=>[x,height(x,z)+parkingLift,z];
  for(const {poly,holes=[]} of lots){
    for(const face of triangles(poly,holes))drape(...face,height,(a,b,c)=>{
      if(!covered((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3))faces.push([lifted(a),lifted(b),lifted(c)]);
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
        verges.push([lifted(p),outer(p),outer(q),lifted(q)]);
      }
    }
  }
  return {faces,verges};
}
