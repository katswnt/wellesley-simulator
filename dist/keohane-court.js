import {addKeohaneDoor} from './keohane-door.js';
import {triangles} from './landscape-kit.js';
import {outsidePaving} from './paving-junction.js';
import {createPavementSurface} from './path-surface.js';
import {keohaneBridges,keohaneHalfWidth,keohanePoint,keohaneStation,keohaneStair,keohaneStairSections,keohanePavingLift} from './keohane-walk.js';

// Keep the original measured roof, generic facades outside the courtyard, and
// all their UVs. Cut two rectangular passages in the four exterior wall planes
// which otherwise enclose the elevated links from their eaves to the terrain.
// www.usmodernist.org/AR/AR-1987-08.pdf#page=46
function split(poly,dist){
  const inner=[],outer=[];
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[j],b=poly[i],av=dist(a),bv=dist(b);
    if((av<0)!==(bv<0)){
      const t=av/(av-bv),p=a.map((v,k)=>v+(b[k]-v)*t);inner.push(p);outer.push(p);
    }
    (bv<0?outer:inner).push(b);
  }
  return [inner,outer];
}
function clipFace(face,zone){
  let remaining=face;const kept=[];
  for(const side of [v=>v[8]-zone.lo,v=>zone.hi-v[8],v=>v[9]+keohaneHalfWidth,v=>keohaneHalfWidth-v[9],v=>zone.ceiling-v[1]]){
    const [inside,outside]=split(remaining,side);
    if(inside.length<3)return [face];
    if(outside.length>2)kept.push(outside);
    remaining=inside;
  }
  return kept;
}
// Faces crossing a bridge are cut in place: the original triangle is left
// degenerate at its own index and its clipped parts are appended, so every
// triangle drawn earlier or later keeps its position in the batch.
function carve(batch,start,end){
  const {pos,col,uv}=batch;
  for(let i=start;i<end;i+=9){
    const vert=(j)=>[pos[i+j*3],pos[i+j*3+1],pos[i+j*3+2],col[i+j*3],col[i+j*3+1],col[i+j*3+2],uv[i*2/3+j*2],uv[i*2/3+j*2+1]];
    const face=[vert(0),vert(1),vert(2)];
    for(const v of face)v.push(...keohaneStation(v[0],v[2]));
    let parts=[face],cut=false;
    for(const z of keohaneBridges){
      if(face.every(v=>v[1]>=z.ceiling)||face.every(v=>v[8]<z.lo)||face.every(v=>v[8]>z.hi)||
        face.every(v=>v[9]<-keohaneHalfWidth)||face.every(v=>v[9]>keohaneHalfWidth))continue;
      parts=parts.flatMap(p=>clipFace(p,z));cut=true;
    }
    if(!cut||parts.length===1&&parts[0]===face)continue;
    for(let k=3;k<9;k+=3)for(let c=0;c<3;c++)pos[i+k+c]=pos[i+c];
    for(const p of parts)for(let j=1;j<p.length-1;j++){
      const [a,b,c]=[p[0],p[j],p[j+1]];
      batch.appendTriangle([a[0],a[1],a[2]],[b[0],b[1],b[2]],[c[0],c[1],c[2]],{r:a[3],g:a[4],b:a[5]},[a[6],a[7]],[b[6],b[7]],[c[6],c[7]]);
    }
  }
}

// Return the longitudinal station where each real shell edge intersects a
// requested offset from the centreline. Do not build boxes in the open court.
function faceStation(a,b,offset){
  const [sa,va]=keohaneStation(...a),[sb,vb]=keohaneStation(...b);
  return sa+(sb-sa)*(offset-va)/(vb-va);
}
function furnishBridge(batch,zone,endFaces,ground){
  const half=keohaneHalfWidth,head=zone.ceiling,side0=zone.outer<zone.inner?-1:1;
  const pt=(face,v,y,delta=0)=>keohanePoint(faceStation(...face,v)+delta,y,v);
  const quad=(a,b,c,d,color)=>batch.quad(a,b,c,d,color);
  const floor=(face,v,delta=0)=>{const q=pt(face,v,0,delta);q[1]=ground(q[0],q[2])-.11;return q;};
  const [outer,inner]=endFaces;
  quad(pt(outer,-half,head),pt(inner,-half,head),pt(inner,half,head),pt(outer,half,head),'#cbc5b7');
  for(const v of [-half,half]){
    quad(floor(outer,v),floor(inner,v),pt(inner,v,head),pt(outer,v,head),'#956c56');
  }
  for(const [face,side] of [[outer,side0],[inner,-side0]]){
    const plane=(lo,hi,bot,top,d,color)=>quad(pt(face,lo,bot,d*side),pt(face,hi,bot,d*side),pt(face,hi,top,d*side),pt(face,lo,top,d*side),color);
    // The period photographs show brick spandrels, a narrow sill and an
    // enclosed, dark-framed strip of glass above the pedestrian openings.
    const beam='#916b57',sill='#d3c8b3',frame='#575b5b';
    // Extend the brick spandrel and upper ribbon along the actual link face,
    // stopping short of each end wall. Cover the procedural facade panels.
    const offsets=face.map(p=>keohaneStation(...p)[1]).sort((a,b)=>a-b);
    const left=offsets[0]+.18,right=offsets[1]-.18;
    plane(left,right,head-.015,head+.50,.15,'#a86f57');
    plane(left,right,head+.50,head+1.79,.15,'#9c6b55');
    plane(left+.12,right-.12,head+.62,head+1.6,.17,frame);
    const panes=Math.max(3,Math.round((right-left)/.74));
    for(let n=0;n<panes;n++){
      const l=left+.12+(right-left-.24)*n/panes,r=left+.12+(right-left-.24)*(n+1)/panes;
      plane(l+.025,r-.025,head+.66,head+1.56,.19,n%3?'#7f9094':'#6a7d86');
    }
    plane(-half-.20,half+.20,head,head+.47,.21,beam);
    plane(left,right,head+.45,head+.54,.21,sill);
    plane(left,right,head+1.65,head+1.73,.21,sill);
    for(const sign of [-1,1]){
      const l=sign<0?-half-.24:half,r=sign<0?-half:half+.24;
      const a=floor(face,l,.09*side),b=floor(face,r,.09*side);
      quad(a,b,pt(face,r,head,.09*side),pt(face,l,head,.09*side),beam);
    }
  }
}

const floors=new WeakMap();
// Street View shows the 1985 recladding without windows on the long south
// front (August 2020, two louvred gables, pent roofs and one central door),
// the west gable (July 2017), the north side along Central Street (2023,
// November 2024) and the old brick east gable (September 2012). Their walls
// draw no generic window grid. Faces inside the court and the other east
// faces are hidden by trees or not covered, and keep theirs; one of them
// (the west-facing court wall) has a large red-framed window in a 2012 view.
export const keohaneBlindWalls=new Set([4,19,20,21,22]);

export function createKeohaneFloor(ground,court){
  if(!court)return {height:()=>null};
  const cached=floors.get(ground);
  if(cached?.court===court)return cached;
  const {start,end,left,right}=keohaneStair;
  const ring=[[start,left],[end,left],[end,right],[start,right]].map(([s,v])=>{
    const [x,,z]=keohanePoint(s,0,v);return [x,z];
  });
  const paving=[],steps=keohaneStairSections(ground),surface=createPavementSurface();
  const point=([x,z])=>[x,ground(x,z)+keohanePavingLift,z];
  function tessellate(a,b,c){
    const corners=[a,b,c],ds=corners.map((q,i)=>Math.hypot(q[0]-corners[(i+1)%3][0],q[1]-corners[(i+1)%3][1]));
    const longest=Math.max(...ds);
    if(longest<=1.55){
      // Resample new edge points so the adjoining pavement meets the stair.
      for(const piece of outsidePaving(corners.map(([x,z])=>[x,0,z]),ring)){
        const poly=piece.map(([x,,z])=>point([x,z]));
        for(let i=1;i<poly.length-1;i++)paving.push([poly[0],poly[i],poly[i+1]]);
      }
      return;
    }
    const i=ds.indexOf(longest),l=corners[i],r=corners[(i+1)%3],k=corners[(i+2)%3];
    const mid=[(l[0]+r[0])/2,(l[1]+r[1])/2];tessellate(l,mid,k);tessellate(mid,r,k);
  }
  for(const tri of triangles(court))tessellate(...tri);
  for(const t of paving)surface.triangle(...t);
  for(const face of steps)surface.quad(...face);
  const height=(x,z)=>x> -471&&x< -441&&z> -249&&z< -229?surface.groundAt(x,z):null;
  const floor={court,paving,steps,height};
  floors.set(ground,floor);
  return floor;
}

function furnishSteps(batch,steps,ground){
  const color='#b3a795',rail='#54534f',riser='#918675';
  const {left}=keohaneStair;
  function post(s,bot,top){
    const v=left+.11,w=.031;
    const a=keohanePoint(s-w,bot,v-w),b=keohanePoint(s+w,bot,v-w),c=keohanePoint(s+w,bot,v+w),d=keohanePoint(s-w,bot,v+w);
    const raised=q=>[q[0],top,q[2]];
    for(const [x,y] of [[a,b],[b,c],[c,d],[d,a]])batch.quad(x,y,raised(y),raised(x),rail);
  }
  const railPoints=[],base=([x,,z])=>[x,ground(x,z)-.10,z];
  steps.forEach(([a,b,c,d],i)=>{
    batch.quad(a,b,c,d,color);
    batch.quad(a,d,base(d),base(a),riser);
    batch.quad(c,b,base(b),base(c),riser);
    if(i<steps.length-1){
      const [e,f]=steps[i+1];
      batch.quad(d,c,f,e,riser);
    }
    if(i%3!==1&&i!==steps.length-2)return;
    const [s]=keohaneStation((a[0]+d[0])/2,(a[2]+d[2])/2);
    const bottom=(a[1]+d[1])/2,top=bottom+.94;
    post(s,bottom,top);railPoints.push([s,top]);
  });
  for(let i=1;i<railPoints.length;i++){
    const [a,y]=railPoints[i-1],[b,z]=railPoints[i],v=left+.11;
    const ring=(s,h)=>[[-.035,-.035],[.035,-.035],[.035,.035],[-.035,.035]].map(([dv,dy])=>keohanePoint(s,h+dy,v+dv));
    const p=ring(a,y),q=ring(b,z);
    for(let j=0;j<4;j++)batch.quad(p[j],q[j],q[(j+1)%4],p[(j+1)%4],rail);
  }
}

export function beginKeohaneCourt(building,ground,{modernWall,trim,plainWindows,doors,bricks,roofs}){
  if(building.name!=='Keohane Sports Center'||building.poly.length!==23||building.holes?.[0]?.length!==28)return null;
  const batches=[modernWall,trim,plainWindows,doors],offsets=batches.map(b=>b.pos.length);
  return ()=>{
    const ends=batches.map(b=>b.pos.length);
    batches.forEach((b,i)=>carve(b,offsets[i],ends[i]));
    const edge=(r,i)=>[r[i],r[(i+1)%r.length]],outside=building.poly,court=building.holes[0];
    furnishBridge(trim,keohaneBridges[0],[edge(outside,16),edge(court,10)],ground);
    furnishBridge(trim,keohaneBridges[1],[edge(outside,10),edge(court,16)],ground);
    const {paving,steps,height}=createKeohaneFloor(ground,court);
    for(const [a,b,c] of paving)trim.tri(a,b,c,'#aba398');
    furnishSteps(trim,steps,ground);
    addKeohaneDoor({bricks,trim,roofs,doors},(x,z)=>height(x,z)??ground(x,z));
  };
}
