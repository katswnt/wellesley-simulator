// Surface car parks: asphalt laid over the ground from OpenStreetMap's mapped areas.
import {contains,extent,triangles} from './landscape-kit.js';
import {parkingSites} from './parking-sites.js';

// The lot lies just under a service road's ribbon and shares its tone, so an
// aisle crossing it reads as one sheet of asphalt. Walks cross on top.
export const parkingLift=.1,parkingColor='#aba999',parkingEdge='#b4afa0';
const longest=7,shortest=1.4,sag=.03,deepest=12,verge=.26;

const lots=parkingSites.map(site=>({...site,box:extent(site.poly)}));

export function parkingAt(x,z){
  for(const {box,poly,holes} of lots){
    if(x<box[0]||x>box[2]||z<box[1]||z>box[3]||!contains(poly,x,z))continue;
    if(!holes?.some(hole=>contains(hole,x,z)))return true;
  }
  return false;
}

// An edge is cut in half where the ground along it rises or falls away from
// the straight line, whatever the spacing of the terrain under it. The test
// belongs to the edge alone, so the two faces that share an edge cut it alike
// and the sheet has no seams. A face is divided by whichever of its edges are cut.
function cut(a,b,height){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length>longest)return true;
  if(length<shortest)return false;
  const start=height(a[0],a[1]),rise=height(b[0],b[1])-start;
  for(const t of [.5,.25,.75])if(Math.abs(height(a[0]+dx*t,a[1]+dz*t)-start-rise*t)>sag)return true;
  return false;
}
const middle=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
const span=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2;
function drape(a,b,c,height,emit,depth=0){
  // The depth limit only ends the cutting at a wall of ground no face can follow.
  const ab=depth<deepest&&cut(a,b,height),bc=depth<deepest&&cut(b,c,height),ca=depth<deepest&&cut(c,a,height);
  const count=ab+bc+ca,next=(p,q,r)=>drape(p,q,r,height,emit,depth+1);
  if(!count)return emit(a,b,c);
  if(count===3){
    const p=middle(a,b),q=middle(b,c),r=middle(c,a);
    next(a,p,r);next(p,b,q);next(r,q,c);next(p,q,r);
  }else if(count===1){
    // Turn the face so its cut edge is the first.
    const [u,v,w]=ab?[a,b,c]:bc?[b,c,a]:[c,a,b],m=middle(u,v);
    next(u,m,w);next(m,v,w);
  }else{
    // Turn the face so its whole edge is the last, then close the four-sided remainder across its shorter diagonal.
    const [u,v,w]=!ca?[a,b,c]:!ab?[b,c,a]:[c,a,b],p=middle(u,v),q=middle(v,w);
    next(p,v,q);
    if(span(u,q)<=span(p,w)){next(u,p,q);next(u,q,w);}
    else{next(u,p,w);next(p,q,w);}
  }
}
function pieces(a,b,height,depth=0){
  if(depth>=deepest||!cut(a,b,height))return [a,b];
  const m=middle(a,b);
  return [...pieces(a,m,height,depth+1).slice(0,-1),...pieces(m,b,height,depth+1)];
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
