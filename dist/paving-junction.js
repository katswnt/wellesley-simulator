import {triangleFanHeight} from './walk-geometry.js';
import {Grid} from './landscape-kit.js';
import {kerb,roadLift,walkLift} from './path-surface.js';

// Clip at vertical planes in world space, preserving the slope of every visible triangle.
function splitPaving(points,ring){
  let inside=points;
  const visible=[];
  for(let k=0;k<ring.length&&inside.length>=3;k++){
    const [x,z]=ring[k],[xx,zz]=ring[(k+1)%ring.length];
    const side=p=>(xx-x)*(p[2]-z)-(zz-z)*(p[0]-x);
    const inner=[],outer=[];
    let a=inside.at(-1),da=side(a);
    for(const b of inside){
      const db=side(b);
      if((da>=0)!==(db>=0)){
        const t=da/(da-db),point=a.map((v,i)=>v+(b[i]-v)*t);
        inner.push(point);outer.push(point);
      }
      (db>=0?inner:outer).push(b);
      a=b;da=db;
    }
    if(outer.length>=3)visible.push(outer);
    inside=inner;
  }
  return {visible,inside};
}

export function outsidePaving(points,ring){
  return splitPaving(points,ring).visible;
}

// Intersect the stripe with each *finished* road triangle. Its new vertices
// inherit that triangle's slope, including across a bank or a clipped junction.
export function stripeOnPaving(paint,mark,a,b,c){
  const inside=splitPaving([a,b,c],mark.ring).inside;
  if(inside.length<3)return;
  const raised=inside.map(([x,y,z])=>[x,y+.009,z]);
  for(let i=1;i+1<raised.length;i++)paint.tri(raised[0],raised[i],raised[i+1],mark.color);
}

function maskFor(face){
  const ring=face.map(([x,,z])=>[x,z]);
  const winding=ring.reduce((sum,[x,z],i)=>{
    const [xx,zz]=ring[(i+1)%ring.length];
    return sum+x*zz-xx*z;
  },0);
  if(winding<0)ring.reverse();
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  return {ring,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};
}

function distanceToFace(x,z,face){
  const inside=triangleFanHeight(x,z,face);
  if(inside!==null)return {distance:0,height:inside,x,z};
  let distance=Infinity,height=0,bx=x,bz=z;
  for(let i=0;i<face.length;i++){
    const a=face[i],b=face[(i+1)%face.length],dx=b[0]-a[0],dz=b[2]-a[2];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1)));
    const xx=a[0]+t*dx,zz=a[2]+t*dz,d=Math.hypot(x-xx,z-zz);
    if(d<distance){distance=d;height=a[1]+t*(b[1]-a[1]);bx=xx;bz=zz;}
  }
  return {distance,height,x:bx,z:bz};
}

// Every clipped vertex uses the same terrain and edge profile, regardless
// of which road or path supplied it. This keeps the junction watertight.
function junctionVertex([x,,z],nearby,ground){
  let nearestApron=null,nearestRoad=1,nearestWalk=1;
  for(const m of nearby){
    if(x<m.minX-1||x>m.maxX+1||z<m.minZ-1||z>m.maxZ+1)continue;
    const sample=distanceToFace(x,z,m.face);
    if(!m.batch||m.apron){if(!nearestApron||sample.distance<nearestApron.distance)nearestApron=sample;}
    else if(m.priority>=2)nearestRoad=Math.min(nearestRoad,sample.distance);
    else nearestWalk=Math.min(nearestWalk,sample.distance);
  }
  const onWalk=Math.max(0,1-nearestWalk/kerb),onRoad=Math.max(0,1-nearestRoad/kerb);
  let lift=Math.max(onWalk,onRoad)*(roadLift+(walkLift-roadLift)*Math.min(1,nearestRoad));
  if(nearestApron&&nearestApron.distance<1){
    const p=nearestApron;
    lift=lift*p.distance+(p.height-ground(p.x,p.z))*(1-p.distance);
  }
  return [x,ground(x,z)+lift,z];
}

function pointsOnEdge(a,b,pointsByCell){
  const dx=b[0]-a[0],dz=b[2]-a[2],len=dx*dx+dz*dz;
  const extra=[];
  for(let x=Math.floor(Math.min(a[0],b[0])/4);x<=Math.floor(Math.max(a[0],b[0])/4);x++)
    for(let z=Math.floor(Math.min(a[2],b[2])/4);z<=Math.floor(Math.max(a[2],b[2])/4);z++)
      for(const p of pointsByCell.at(x*4,z*4)){
        const px=p[0]-a[0],pz=p[2]-a[2],t=(px*dx+pz*dz)/len;
        if(t>1e-7&&t<1-1e-7&&Math.abs(px*dz-pz*dx)<1e-7*Math.sqrt(len))extra.push([t,p]);
      }
  return extra.sort((l,r)=>l[0]-r[0]).map(entry=>entry[1]);
}

// A forecourt has priority over a road, a road over a footway, and all three
// over kerbs. Their original outlines determine exactly how much lawn survives.
export function joinPaving(faces,ground,emit){
  const masks=faces.map(item=>({...item,...maskFor(item.face)})).sort((a,b)=>b.priority-a.priority);
  const overlaps=(a,b,pad)=>a.minX<=b.maxX+pad&&a.maxX>=b.minX-pad&&a.minZ<=b.maxZ+pad&&a.maxZ>=b.minZ-pad;
  const pointsByCell=new Grid(4),vertices=new Map(),visible=[],byCell=new Grid(8);
  masks.forEach((m,index)=>{m.index=index;byCell.add(m,[m.minX-1,m.minZ-1,m.maxX+1,m.maxZ+1]);});
  const near=item=>{const found=new Set();for(let x=Math.floor((item.minX-1)/8);x<=Math.floor((item.maxX+1)/8);x++)for(let z=Math.floor((item.minZ-1)/8);z<=Math.floor((item.maxZ+1)/8);z++)for(const m of byCell.at(x*8,z*8))found.add(m);return [...found].sort((a,b)=>a.index-b.index);};
  for(const [index,item] of masks.entries()){
    if(!item.batch)continue; // The library draws its own apron.
    const {face}=item,around=near(item);
    let pieces=face.length===3?[face]:[[face[0],face[1],face[2]],[face[0],face[2],face[3]]];
    for(const m of around){
      if(m.index>=index||!pieces.length)break;
      // A closed service loop meets its own starting pavement at the turn.
      // Never let its curb run across that pavement.
      const sameRoadEdge=item.priority===0&&m.priority===2&&m.way===item.way;
      if((m.way!==item.way||sameRoadEdge)&&overlaps(m,item,0))pieces=pieces.flatMap(piece=>outsidePaving(piece,m.ring));
    }
    const nearby=around.filter(m=>m.priority>0&&overlaps(m,item,1));
    for(const piece of pieces){
      const points=piece.map(p=>{
        const key=p[0].toFixed(7)+','+p[2].toFixed(7);
        if(!vertices.has(key)){
          const q=junctionVertex(p,nearby,ground);
          vertices.set(key,q);pointsByCell.add(q,[q[0],q[2],q[0],q[2]]);
        }
        return vertices.get(key);
      }).filter((q,i,all)=>q!==all[(i+1)%all.length]);
      if(points.length>=3)visible.push({item,points,nearby});
    }
  }
  // A long triangle edge can meet several shorter fragments. Give both sides
  // every vertex along that edge, including where the footing changes slope.
  for(const {item,points,nearby} of visible){
    const boundary=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      boundary.push(a,...pointsOnEdge(a,b,pointsByCell));
    }
    // A piece no other piece touches mid-edge is convex: a fan from its first corner.
    if(boundary.length===points.length){for(let i=1;i+1<points.length;i++)emit(item,points[0],points[i],points[i+1]);continue;}
    const middle=[0,0,0];
    for(const p of points)for(let d=0;d<3;d++)middle[d]+=p[d]/points.length;
    // The fan's centre stands on the ground as its corners do. Their mean height sags under a
    // crowned road, and the ground shows through the middle of the piece.
    const center=junctionVertex(middle,nearby,ground);
    for(let i=0;i<boundary.length;i++)emit(item,center,boundary[i],boundary[(i+1)%boundary.length]);
  }
}
