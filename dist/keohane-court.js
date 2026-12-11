import {addKeohaneDoor} from './keohane-door.js';
import {addKeohaneInner} from './keohane-inner.js';
import {nearKeohaneTower} from './keohane-inner-site.js';
import {triangles,seatedSill} from './landscape-kit.js';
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
// That wall, edge 14, is drawn from Google Earth's 3D mesh (imagery July 2014,
// heading 77, tilt 80, from the west lawn): pale cladding over a brick base
// about 3.4 m high, three wall gables, each with a small square light in its
// apex over one big window, and four pairs of doors in the base. The survey's
// laser points put the three gables' ridges at 62.8 m over a 58.6 m eave, at
// the stations the mesh gives.
export const keohaneBlindWalls=new Set([4,14,19,20,21,22]);
export const keohaneCourtWall={edge:14,gables:[13.5,24.1,34.7],doors:[6.9,18.9,24.2,41.5],base:3.4};

// The 1985 metal cladding is a pale warm grey over a low brick base on
// every photographed wall. Survey wall segments along those four edges are
// drawn here in the cladding colour; the rest keep the generic colour.
export const keohaneCladdingColor='#c6c5bd';
const cladding=keohaneCladdingColor,claddingCap='#a9a69d',cladEdges=[14,19,20,21,22];
function nearestEdge(poly,x,z){
  let best=-1,dist=Infinity;
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1;
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l2)),d=Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
    if(d<dist){dist=d;best=i;}
  }
  return dist<2?best:-1;
}
// The skip hook of addSurveyWalls: returns true when it has drawn the segment.
export function keohaneCladding(p,q,{wall,trim},base,poly){
  // The court outline's arc round the stair tower is the tower's own drawn faces.
  if(nearKeohaneTower((p[0]+q[0])/2,(p[2]+q[2])/2))return true;
  if(!cladEdges.includes(nearestEdge(poly,(p[0]+q[0])/2,(p[2]+q[2])/2)))return false;
  const dx=q[0]-p[0],dz=q[2]-p[2],len=Math.hypot(dx,dz);
  wall.quad([p[0],base,p[2]],[q[0],base,q[2]],q,p,cladding,[[0,0],[len/3.5,0],[len/3.5,(q[1]-base)/3.5],[0,(p[1]-base)/3.5]]);
  const a=[p[0],p[1]-.15,p[2]],b=[q[0],q[1]-.15,q[2]];
  for(const side of [-1,1]){
    const ox=side*dz/len*.055,oz=-side*dx/len*.055;
    trim.quad([a[0]+ox,a[1],a[2]+oz],[b[0]+ox,b[1],b[2]+oz],[q[0]+ox,q[1]+.02,q[2]+oz],[p[0]+ox,p[1]+.02,p[2]+oz],claddingCap);
  }
  return true;
}
// The south lawn panorama (August 2020) shows the long south front: one
// central entrance in a pale portal, a low standing-seam pent roof on each
// side of it, and a square louvre in each of the two gables. The west gable
// and the north side show the same brick base. Stations run from the east end.
export function addKeohaneFront(i,{vert,len,groundAt,ground},{trim,bricks,roofs,doors,plainWindows}){
  if(!cladEdges.includes(i))return;
  const rise=i===keohaneCourtWall.edge?keohaneCourtWall.base:.9;
  for(let t=0;t<len-.01;t+=4){
    const r=Math.min(len,t+4),a=groundAt(t),b=groundAt(r);
    // Proud of the outline by enough to clear the surveyed wall where it bows out.
    bricks.quad(vert(t,a-.3,.3),vert(r,b-.3,.3),vert(r,b+rise,.3),vert(t,a+rise,.3),'#8f5a4a',
      [[t/3.5,0],[r/3.5,0],[r/3.5,(rise+.3)/3.5],[t/3.5,(rise+.3)/3.5]]);
    trim.quad(vert(t,a+rise,-.2),vert(r,b+rise,-.2),vert(r,b+rise,.32),vert(t,a+rise,.32),'#9e9a90');
  }
  const rect=(batch,l,r,y0,y1,color,d,uv)=>batch.quad(vert(l,y0,d),vert(r,y0,d),vert(r,y1,d),vert(l,y1,d),color,uv);
  if(i===keohaneCourtWall.edge){
    // Stations run from the south end. Each big window is three lights in a
    // red frame from 3.3 to 7.5 m up; the apex light is 1.3 m square, just
    // over the eave in a cladding gable that rises to the surveyed ridge.
    const pane=(l,r,y0,y1,d)=>{
      const sill=seatedSill(ground,y0,y1,vert(l,y0,d),vert(r,y0,d));
      if(sill!==null)rect(plainWindows,l,r,sill,y1,0xffffff,d,[[0,0],[1,0],[1,1],[0,1]]);
    };
    const g=Math.min(...keohaneCourtWall.gables.map(groundAt));
    for(const c of keohaneCourtWall.gables){
      const lo=g+3.3,hi=g+7.5;
      rect(trim,c-2.4,c+2.4,lo-.15,hi+.15,'#a5373a',.33);
      for(let k=0;k<3;k++)pane(c-2.25+k*1.5+.04,c-2.25+(k+1)*1.5-.04,lo,hi,.36);
      // The wall gable, in cladding, from the eave to the surveyed ridge.
      trim.tri(vert(c-3.6,58.2,.3),vert(c+3.6,58.2,.3),vert(c,62.8,.3),cladding);
      for(const side of [-1,1])trim.quad(vert(c+side*3.75,58.1,.3),vert(c,62.95,.3),vert(c,62.95,.36),vert(c+side*3.75,58.1,.36),claddingCap);
      rect(trim,c-.75,c+.75,57.9,59.4,'#a5373a',.33);
      pane(c-.65,c+.65,58.0,59.3,.36);
    }
    // Pairs of pale steel doors in the brick base.
    for(const t of keohaneCourtWall.doors){
      const y=groundAt(t);
      rect(trim,t-1.1,t+1.1,y-.05,y+2.25,'#b9b5aa',.34);
      for(const [l,r] of [[t-1.0,t-.03],[t+.03,t+1.0]])rect(trim,l,r,y,y+2.15,'#d4d2c9',.37);
      rect(trim,t-.85,t-.55,y+1.0,y+1.06,'#8f8d86',.38);rect(trim,t+.55,t+.85,y+1.0,y+1.06,'#8f8d86',.38);
    }
    return;
  }
  if(i!==19)return;
  // Central entrance: a pale portal 6.6 m wide and 5.4 m high round a
  // red-framed pair of glazed doors.
  const door=len/2,g=groundAt(door);
  rect(trim,door-3.3,door+3.3,g-.1,g+5.4,'#d6d2c6',.3);
  for(const x of [door-3.3,door+3.3])trim.quad(vert(x,g-.1,0),vert(x,g-.1,.3),vert(x,g+5.4,.3),vert(x,g+5.4,0),'#b9b5aa');
  trim.quad(vert(door-3.3,g+5.4,0),vert(door+3.3,g+5.4,0),vert(door+3.3,g+5.4,.3),vert(door-3.3,g+5.4,.3),'#cfcbc0');
  rect(trim,door-2.35,door+2.35,g-.05,g+2.95,'#a5373a',.33);
  for(const [l,r] of [[door-2.2,door-.04],[door+.04,door+2.2]])rect(doors,l,r,g,g+2.8,0xffffff,.36);
  // Pent roofs: from just beside the portal to the east end, and to the
  // west of the second gable. Their tops meet the wall 4.2 m up.
  for(const [l,r] of [[1.0,door-4.3],[door+4.4,door+30]]){
    const gl=groundAt(l),gr=groundAt(r),top=Math.max(gl,gr)+4.2,eave=top-1.2,out=2.2;
    roofs.quad(vert(l,top,0),vert(r,top,0),vert(r,eave,out),vert(l,eave,out),'#a3a6a3');
    trim.quad(vert(l,eave-.18,out),vert(r,eave-.18,out),vert(r,eave,out),vert(l,eave,out),'#8f9290');
    roofs.quad(vert(l,eave-.18,out),vert(r,eave-.18,out),vert(r,top-.18,0),vert(l,top-.18,0),'#8a8c89');
    for(const x of [l,r])trim.tri(vert(x,top,0),vert(x,eave,out),vert(x,eave-.18,out),'#9a9d9a');
  }
  // Gable louvres, square, centred under each apex and set over the eave.
  for(const c of [door-21.5,door+21.5]){
    const lo=55.5,hi=58.6,d=.06,back=-.8;
    rect(trim,c-1.6,c+1.6,lo,hi,'#8d8a82',d);
    for(let y=lo+.2;y<hi-.1;y+=.26)rect(trim,c-1.45,c+1.45,y,y+.09,'#6f6c66',d+.03);
    for(const x of [c-1.6,c+1.6])trim.quad(vert(x,lo,back),vert(x,lo,d),vert(x,hi,d),vert(x,hi,back),'#b2ada2');
    trim.quad(vert(c-1.6,hi,back),vert(c+1.6,hi,back),vert(c+1.6,hi,d),vert(c-1.6,hi,d),'#b2ada2');
  }
}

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
    batch.part('pavement').quad(a,b,c,d,color);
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

export function beginKeohaneCourt(building,ground,{modernWall,trim,plainWindows,doors,bricks,roofs},survey=null){
  if(building.name!=='Keohane Sports Center'||building.poly.length!==23||building.holes?.[0]?.length!==28)return null;
  const batches=[modernWall,trim,plainWindows,doors],offsets=batches.map(b=>b.pos.length);
  return ()=>{
    const ends=batches.map(b=>b.pos.length);
    batches.forEach((b,i)=>carve(b,offsets[i],ends[i]));
    const edge=(r,i)=>[r[i],r[(i+1)%r.length]],outside=building.poly,court=building.holes[0];
    furnishBridge(trim,keohaneBridges[0],[edge(outside,16),edge(court,10)],ground);
    furnishBridge(trim,keohaneBridges[1],[edge(outside,10),edge(court,16)],ground);
    const {paving,steps,height}=createKeohaneFloor(ground,court);
    for(const [a,b,c] of paving)trim.part('pavement').tri(a,b,c,'#aba398');
    furnishSteps(trim,steps,ground);
    addKeohaneDoor({bricks,trim,roofs,doors},(x,z)=>height(x,z)??ground(x,z));
    // The stair tower, the old hall's high windows and the round-windowed gable, inside the outline.
    if(survey)addKeohaneInner({bricks,trim,plainWindows},(x,z)=>height(x,z)??ground(x,z),court,survey);
  };
}
