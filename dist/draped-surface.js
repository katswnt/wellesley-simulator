import * as T from './vendor/three.module.min.js';
import {contains,extent,triangles} from './landscape-kit.js';

// Thin sheets laid on the ground: a fairway, a green, a court, a painted line.
// The ground is read only through the height function handed in, so a sheet
// follows whatever terrain the campus is given. Nothing here knows its grid.
const cell=2.5,tolerance=.015,deepest=3;

// One triangle, split where its middle would stand off the ground.
function lay(batch,height,lift,color,a,b,c,depth=0) {
  if(depth<deepest) {
    const flat=(a[1]+b[1]+c[1])/3-lift,x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3;
    const edge=(p,q)=>Math.abs(height((p[0]+q[0])/2,(p[2]+q[2])/2)-(p[1]+q[1])/2+lift);
    if(Math.abs(height(x,z)-flat)>tolerance||edge(a,b)>tolerance||edge(b,c)>tolerance||edge(c,a)>tolerance) {
      const mid=(p,q)=>{const mx=(p[0]+q[0])/2,mz=(p[2]+q[2])/2;return [mx,height(mx,mz)+lift,mz];};
      const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
      lay(batch,height,lift,color,a,ab,ca,depth+1);lay(batch,height,lift,color,ab,b,bc,depth+1);
      lay(batch,height,lift,color,ca,bc,c,depth+1);lay(batch,height,lift,color,ab,bc,ca,depth+1);
      return;
    }
  }
  const tint=typeof color==='function'?color((a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3):color;
  batch.tri(a,b,c,tint);
}

// Flat points [x,z] in, faces that look up out.
function face(batch,height,lift,color,p,q,r) {
  const turn=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  if(Math.abs(turn)<1e-6)return;
  const up=([x,z])=>[x,height(x,z)+lift,z];
  if(turn>0)lay(batch,height,lift,color,up(p),up(r),up(q));
  else lay(batch,height,lift,color,up(p),up(q),up(r));
}

function clipToBox(polygon,[west,north,east,south]) {
  let out=polygon;
  for(const [axis,limit,keepAbove] of [[0,west,true],[0,east,false],[1,north,true],[1,south,false]]) {
    const inside=p=>keepAbove?p[axis]>=limit:p[axis]<=limit,next=[];
    for(let i=0;i<out.length;i++) {
      const a=out[i],b=out[(i+1)%out.length];
      const cross=()=>{const t=(limit-a[axis])/(b[axis]-a[axis]);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];};
      if(inside(a)){next.push(a);if(!inside(b))next.push(cross());}
      else if(inside(b))next.push(cross());
    }
    out=next;
    if(out.length<3)return [];
  }
  return out;
}

function crossesBox(a,b,[west,north,east,south]) {
  let t0=0,t1=1;
  for(const [p,q] of [[a[0]-b[0],a[0]-west],[b[0]-a[0],east-a[0]],[a[1]-b[1],a[1]-north],[b[1]-a[1],south-a[1]]]) {
    if(p===0){if(q<0)return false;continue;}
    const r=q/p;
    if(p<0)t0=Math.max(t0,r);else t1=Math.min(t1,r);
    if(t0>t1)return false;
  }
  return true;
}

// Whole squares away from the outline, clipped ears of the outline along it.
// covered(x,z) is true where a higher sheet hides this one: squares wholly under it are left out.
export function drape(batch,poly,height,lift,color,holes=[],covered=null) {
  const [west,north,east,south]=extent(poly),rings=[poly,...holes];
  const edged=new Set(),key=(i,j)=>i+','+j;
  for(const ring of rings)for(let n=0;n<ring.length;n++) {
    const a=ring[n],b=ring[(n+1)%ring.length];
    for(let i=Math.floor(Math.min(a[0],b[0])/cell);i<=Math.floor(Math.max(a[0],b[0])/cell);i++)
      for(let j=Math.floor(Math.min(a[1],b[1])/cell);j<=Math.floor(Math.max(a[1],b[1])/cell);j++)
        if(crossesBox(a,b,[i*cell,j*cell,(i+1)*cell,(j+1)*cell]))edged.add(key(i,j));
  }
  const ears=triangles(poly,holes).map(ear=>({ear,box:extent(ear)}));
  for(let i=Math.floor(west/cell);i<=Math.floor(east/cell);i++)for(let j=Math.floor(north/cell);j<=Math.floor(south/cell);j++) {
    const box=[i*cell,j*cell,(i+1)*cell,(j+1)*cell];
    if(!edged.has(key(i,j))) {
      const x=box[0]+cell/2,z=box[1]+cell/2;
      if(!contains(poly,x,z)||holes.some(hole=>contains(hole,x,z)))continue;
      const nw=[box[0],box[1]],ne=[box[2],box[1]],se=[box[2],box[3]],sw=[box[0],box[3]];
      if(covered&&covered(x,z)&&[nw,ne,se,sw].every(p=>covered(...p)))continue;
      face(batch,height,lift,color,nw,ne,se);face(batch,height,lift,color,nw,se,sw);
      continue;
    }
    for(const {ear,box:reach} of ears) {
      if(reach[0]>box[2]||reach[2]<box[0]||reach[1]>box[3]||reach[3]<box[1])continue;
      const piece=clipToBox(ear,box);
      for(let k=1;k+1<piece.length;k++)face(batch,height,lift,color,piece[0],piece[k],piece[k+1]);
    }
  }
}

// A painted line or a narrow strip between two points, cut to follow the ground.
export function stripe(batch,a,b,width,height,lift,color) {
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(!length)return;
  const nx=-dz/length*width/2,nz=dx/length*width/2,steps=Math.max(1,Math.ceil(length/cell));
  for(let s=0;s<steps;s++) {
    const t=s/steps,u=(s+1)/steps;
    const px=a[0]+dx*t,pz=a[1]+dz*t,qx=a[0]+dx*u,qz=a[1]+dz*u;
    const p0=[px+nx,pz+nz],p1=[px-nx,pz-nz],q1=[qx-nx,qz-nz],q0=[qx+nx,qz+nz];
    face(batch,height,lift,color,p0,p1,q1);face(batch,height,lift,color,p0,q1,q0);
  }
}

// An arc of a painted circle, from one bearing to another in radians.
export function arc(batch,centre,radius,from,to,width,height,lift,color) {
  const steps=Math.max(3,Math.ceil(Math.abs(to-from)*radius/1.2));
  const at=angle=>[centre[0]+Math.cos(angle)*radius,centre[1]+Math.sin(angle)*radius];
  for(let s=0;s<steps;s++)stripe(batch,at(from+(to-from)*s/steps),at(from+(to-from)*(s+1)/steps),width,height,lift,color);
}

// Upright strokes for a numeral or a short word on a flag or a sign.
// Each glyph is drawn on a grid four wide and six tall.
const glyphs={
  1:[[[1,4.8],[2.2,6],[2.2,0]],[[1,0],[3.4,0]]],
  2:[[[0,5],[1,6],[3,6],[4,5],[4,3.8],[0,0],[4,0]]],
  3:[[[0,6],[4,6],[1.8,3.6],[3,3.6],[4,2.6],[4,1],[3,0],[1,0],[0,1]]],
  4:[[[3,0],[3,6],[0,2],[4,2]]],
  5:[[[4,6],[0,6],[0,3.6],[3,3.6],[4,2.6],[4,1],[3,0],[0,0]]],
  6:[[[4,6],[2,6],[0,4],[0,1],[1,0],[3,0],[4,1],[4,2.6],[3,3.6],[0,3.6]]],
  7:[[[0,6],[4,6],[1.5,0]]],
  8:[[[1,3.2],[0,4.2],[0,5],[1,6],[3,6],[4,5],[4,4.2],[3,3.2],[1,3.2],[0,2.2],[0,1],[1,0],[3,0],[4,1],[4,2.2],[3,3.2]]],
  9:[[[4,2.6],[1,2.6],[0,3.6],[0,5],[1,6],[3,6],[4,5],[4,2],[2,0],[0,0]]],
  P:[[[0,0],[0,6],[3,6],[4,5],[4,4],[3,3],[0,3]]],
  A:[[[0,0],[2,6],[4,0]],[[1,2],[3,2]]],
  R:[[[0,0],[0,6],[3,6],[4,5],[4,4],[3,3],[0,3]],[[2,3],[4,0]]]
};
// origin is the lower left corner; right is a level unit vector [x,z].
export function lettering(batch,text,origin,right,size,color) {
  const unit=size/6,weight=unit*.9,side=new T.Vector3(right[0],0,right[1]);
  const start=new T.Vector3(...origin),up=new T.Vector3(0,1,0);
  const at=(col,u,v)=>start.clone().addScaledVector(side,(col*5.4+u)*unit).addScaledVector(up,v*unit);
  [...String(text)].forEach((glyph,col)=>{
    for(const stroke of glyphs[glyph]??[])for(let i=0;i+1<stroke.length;i++) {
      const [u0,v0]=stroke[i],[u1,v1]=stroke[i+1],length=Math.hypot(u1-u0,v1-v0);
      const ou=-(v1-v0)/length*weight/unit/2,ov=(u1-u0)/length*weight/unit/2;
      // Square ends overlap at each corner of the stroke.
      const eu=(u1-u0)/length*weight/unit/2,ev=(v1-v0)/length*weight/unit/2;
      batch.quad(at(col,u0-eu+ou,v0-ev+ov).toArray(),at(col,u0-eu-ou,v0-ev-ov).toArray(),
        at(col,u1+eu-ou,v1+ev-ov).toArray(),at(col,u1+eu+ou,v1+ev+ov).toArray(),color);
    }
  });
  return String(text).length*5.4*unit-1.4*unit;
}

// A strip round a closed outline, between two distances outside it. Each edge is [distance out, lift].
export function band(batch,poly,height,[out0,lift0],[out1,lift1],color) {
  let area=0;
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=a[0]*b[1]-b[0]*a[1];}
  const sign=area>0?1:-1,n=poly.length;
  const normals=poly.map((p,i)=>{
    const a=poly[(i+n-1)%n],b=poly[(i+1)%n];
    const e0=[p[0]-a[0],p[1]-a[1]],e1=[b[0]-p[0],b[1]-p[1]];
    const l0=Math.hypot(...e0)||1,l1=Math.hypot(...e1)||1;
    const nx=sign*(e0[1]/l0+e1[1]/l1),nz=-sign*(e0[0]/l0+e1[0]/l1),l=Math.hypot(nx,nz)||1;
    return [nx/l,nz/l];
  });
  const at=(i,out,lift)=>{const x=poly[i][0]+normals[i][0]*out,z=poly[i][1]+normals[i][1]*out;return [x,height(x,z)+lift,z];};
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    batch.quad(at(i,out0,lift0),at(i,out1,lift1),at(j,out1,lift1),at(j,out0,lift0),color);
  }
}

// An upright block standing on y, turned by yaw about its centre.
export function block(batch,[x,y,z],[width,tall,depth],color,yaw=0) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const corner=(u,v,h)=>[x+u*c-v*s,y+h,z+u*s+v*c];
  const w=width/2,d=depth/2,base=[[-w,-d],[w,-d],[w,d],[-w,d]];
  for(let i=0;i<4;i++) {
    const [a,b]=[base[i],base[(i+1)%4]];
    batch.quad(corner(...a,0),corner(...b,0),corner(...b,tall),corner(...a,tall),color);
  }
  batch.quad(...base.map(p=>corner(...p,tall)),color);
}
