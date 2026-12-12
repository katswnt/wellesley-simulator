// Foot and head clearances shared by the walking map and 3D world. Geometry
// and walking queries use the same measured building coordinates in metres.
import {geo} from './map-data.js';
import {weaverEntryHeight} from './weaver-entry-site.js';
import {sampleGrid} from './swimming.js';
import {jewettPassagePlanter,planterFacePoint} from './jewett-planter-site.js';
// Kept local: the 2D walking map loads this module and must not pull in the 3D engine.
export const contains=(poly,x,z)=>{let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;};

// Jewett gallery bridge, on the axes of Paul Rudolph’s fifteen-foot bay grid.
const x0=-134.5,z0=-2.9,ux=.94886,uz=.31570;
export const jewettPoint=(u,y,v)=>[x0+u*ux-v*uz,y,z0+u*uz+v*ux];
const station=(x,z)=>[(x-x0)*ux+(z-z0)*uz,-(x-x0)*uz+(z-z0)*ux];
const inBounds=(x,z)=>x>-143&&x<-79&&z>-47&&z<-1;
export const passageTop=50.31,passageLeft=-34.25,passageRight=-24.08;
export const jewettLowWalls=[passageLeft-.22,passageRight+.22].flatMap(v=>
  [[1.5,8.77],[27.81,32.58]].map(([l,r])=>({v,l,r})));
export function jewettLowWallAt(x,z,margin=0){
  if(!inBounds(x,z))return false;
  const [u,d]=station(x,z);
  return jewettLowWalls.some(({v,l,r})=>u>=l-margin&&u<=r+margin&&Math.abs(d-v)<=.15+margin);
}
export function jewettPaving(x,z){
  if(!inBounds(x,z))return false;
  const [u,v]=station(x,z);
  return u>1.5&&u<32.6&&v>passageLeft&&v<passageRight;
}
export function jewettPassage(x,z,feet=-Infinity){
  if(!inBounds(x,z)||feet+1.45>passageTop)return false;
  const [u,v]=station(x,z);
  return u>6.2&&u<30.5&&v>passageLeft+.25&&v<passageRight-.25;
}

// Centreline fitted to the architects' College Road level plan. The approach
// climbs gently from the College Road path to the east entrance.
// Keep the two low stations just above the rise in the sampled ground so the
// approach stays paved across its full width from the College Road end.
export const wangRamp=[[-213.55,40.67,-126.02],[-222.9,41.03,-130.40],[-231.9,41.25,-134.55],
  [-239.0,41.64,-138.82],[-244.55,41.98,-143.00],[-247.95,42.20,-145.23],[-249.74,42.24,-145.47]];
export const wangRampHalfWidth=1.68;
export function wangApproachHeight(x,z){
  if(x< -250.15||x> -212.6||z< -147.3||z> -124.3)return null;
  let best=Infinity,height=null;
  for(let i=1;i<wangRamp.length;i++){
    const a=wangRamp[i-1],b=wangRamp[i],dx=b[0]-a[0],dz=b[2]-a[2],den=dx*dx+dz*dz;
    const along=((x-a[0])*dx+(z-a[2])*dz)/den;
    if((i===1&&along<0)||(i===wangRamp.length-1&&along>1))continue;
    // Keep the full walkable width continuous around each change of direction.
    const t=Math.max(0,Math.min(1,along));
    const d=(x-a[0]-t*dx)**2+(z-a[2]-t*dz)**2;
    if(d<best&&d<=wangRampHalfWidth*wangRampHalfWidth){best=d;height=a[1]+t*(b[1]-a[1]);}
  }
  return height;
}
// The deck as drawn: its [south,north] edge at each station of the centreline.
export const wangDeck=wangRamp.map((p,i)=>{
  const a=wangRamp[Math.max(i-1,0)],b=wangRamp[Math.min(i+1,wangRamp.length-1)];
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
  return [-1,1].map(side=>[p[0]-side*dz/len*wangRampHalfWidth,p[1],p[2]+side*dx/len*wangRampHalfWidth]);
});

// Match the glass sides and the thicker northern parapet of the upper ramp.
// The slab hangs 23 cm below deck level. A walker can pass under with clear headroom.
export function wangApproachGuardTop(x,z,feet){
  if(x< -251||x> -212||z< -148||z> -123)return -Infinity;
  let top=-Infinity;
  for(let i=1;i<wangDeck.length;i++)for(let side=0;side<2;side++){
    const a=wangDeck[i-1][side],b=wangDeck[i][side],dx=b[0]-a[0],dz=b[2]-a[2];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz)));
    const y=a[1]+t*(b[1]-a[1]),parapet=side===1&&i>=3;
    if(feet!==undefined&&feet+1.6<y-.23)continue;
    const ex=x-a[0]-t*dx,ez=z-a[2]-t*dz;
    const radius=parapet&&dx*ez-dz*ex>0 ? .31+.28 : .28;
    if(ex*ex+ez*ez<radius*radius)top=Math.max(top,y+(parapet ? .94 : 1.04));
  }
  return top;
}
export function wangApproachGuard(x,z,feet){
  return (feet??-Infinity)<wangApproachGuardTop(x,z,feet);
}

// Wang's ground storey stands back under the upper floors, whose soffit is at
// 42.52 m, 2.7 m or more above the ground on every side. wang-campus-center.js
// draws each edge's wall this far inside the roof outline and returns it to
// the outline at both ends, and a walker steps under the soffit as far as that
// wall. The south prow has a deeper glazed recess.
const wangRing=geo.buildings.find(b=>b.name==='Lulu Chow Wang Campus Center').poly,wangTurn=Math.sign(wangRing.reduce((s,p,i)=>{const q=wangRing[(i+1)%wangRing.length];return s+p[0]*q[1]-q[0]*p[1];},0));
export const wangSoffit=42.52,wangProwSide=6.68;
export const wangSetback=i=>i>=17&&i<=23?1.65:i>=5&&i<=8?1.56:i>=9&&i<=16?1.27:1.05;
// Metres along edge i from its first corner, and out from the roof outline.
export function wangEdge(i){
  const a=wangRing[i],b=wangRing[(i+1)%wangRing.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,nx=uz*wangTurn,nz=-ux*wangTurn;
  return {a,b,l,ux,uz,nx,nz,at:(t,d=0)=>[a[0]+t*ux+d*nx,a[1]+t*uz+d*nz],
    station:(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,(x-a[0])*nx+(z-a[1])*nz],
    // Where the line from p along (dx,dz) meets this edge's line.
    meet:(p,dx,dz)=>{const s=((a[0]-p[0])*nx+(a[1]-p[1])*nz)/(dx*nx+dz*nz);return [p[0]+s*dx,p[1]+s*dz];}};
}
// The east entrance stands across the head of the ramp, 30 cm past the last
// walked station. The ramp enters through the first metres of edge 8 and under
// the open end of edge 7. s runs north along the door wall from the centreline.
export const wangEntrance=(()=>{
  const e7=wangEdge(7),e8=wangEdge(8),n=wangRamp.length,end=wangRamp[n-1],prev=wangRamp[n-2],len=Math.hypot(end[0]-prev[0],end[2]-prev[2]);
  const rx=(end[0]-prev[0])/len,rz=(end[2]-prev[2])/len,origin=[end[0]+rx*.30,end[2]+rz*.30],along=[-rz,rx];
  const north=e7.meet(origin,...along),south=[origin[0]-along[0]*wangRampHalfWidth,origin[1]-along[1]*wangRampHalfWidth];
  const [a,b]=[wangDeck[n-3][0],wangDeck[n-2][0]].map(p=>[p[0],p[2]]),jamb=e8.meet(a,b[0]-a[0],b[1]-a[1]);
  return {origin,along,inward:[rx,rz],sill:end[1],head:46.1,north,south,span:[-wangRampHalfWidth,Math.hypot(north[0]-origin[0],north[1]-origin[1])],
    stub:e7.station(...north)[0],jamb:e8.station(...jamb)[0],side:[jamb,b,south]};
})();
// The front glazing under the south wing turns onto two recessed side walls.
const prow=wangEdge(16);
export const wangProwDepth=5.15;
export const wangProwFront=[1.6,prow.l-2.65].map(t=>prow.at(t,-wangProwDepth));
export const wangProwFlanks=[
  [wangEdge(15).a,wangProwFront[0]],
  [wangProwFront[1],wangEdge(17).at(wangProwSide,-3.85)]
];
// Where two offset edge lines meet: edge i pushed out by d, edge j by e.
function offsetMeet(i,d,j,e){
  const p=wangEdge(i),q=wangEdge(j),[ax,az]=p.at(0,d),[bx,bz]=q.at(0,e);
  const s=((bx-ax)*q.uz-(bz-az)*q.ux)/(p.ux*q.uz-p.uz*q.ux);
  return [ax+s*p.ux,az+s*p.uz];
}
// The north-west box (edges 23 and 24) stands on round pilotis over an undercroft
// open from the west lawn through to the north side: the west lawn panorama
// (August 2020) sees planting through it. The enclosed ground storey stops on a
// line this far in from edge 24, between the wall under edge 23 and the wall
// under edge 0.
export const wangOpenDepth=6;
export const wangOpenCorners=[offsetMeet(23,-wangSetback(23),24,-wangOpenDepth),offsetMeet(24,-wangOpenDepth,0,-wangSetback(0))];
// The two north faces turn less than a degree under the bridge. Their
// recessed walls meet each other, without a return to the roof outline.
export const wangNorthJoint=offsetMeet(0,-wangSetback(0),1,-wangSetback(1));
// The covered plan of the open undercroft, from the outline of edge 24 to the inner line.
export const wangOpenCeiling=[offsetMeet(23,-wangSetback(23),24,0),wangOpenCorners[0],wangOpenCorners[1],offsetMeet(24,0,0,-wangSetback(0))];
// Slender piers stand 35 cm inside the outline of the longer glazed sides, and
// in two staggered rows under the north-west box.
export const wangPiers=[1,6,9,22].flatMap(i=>{
  const e=wangEdge(i),n=Math.max(2,Math.round(e.l/6.5));
  return Array.from({length:n},(_,k)=>[...e.at((k+.45)*e.l/n,-.35),.21,42.55]);
}).concat([.08,.91].map(k=>[...prow.at(prow.l*k,-.70),.24,49.42]),[[-285.72,-123.95,.135,45.32]],
  [[3.2,-.35],[10.2,-.35],[5.0,-3.6],[12.0,-3.6]].map(([t,d])=>[...wangEdge(24).at(t,d),.21,42.55]));
// The outline a walker meets: the drawn ground-storey walls and their returns.
// The roof outline stays on the map; the piers are collision blocks.
export const wangGroundStorey=wangRing.flatMap((_,i)=>{
  const e=wangEdge(i),d=-wangSetback(i);
  if(i===15)return wangProwFlanks[0];
  if(i===16)return [];
  if(i===7)return [wangEntrance.north,wangEntrance.south,wangEntrance.side[1],wangEntrance.side[0]];
  if(i===8)return [e.at(wangEntrance.jamb,d),e.at(e.l,d),e.b];
  if(i===17)return [...wangProwFlanks[1],e.at(wangProwSide,d),e.at(e.l,d),e.b];
  // The open undercroft: the wall under edge 23 runs on to the inner line, which
  // turns north to meet the wall under edge 0.
  if(i===23)return [e.at(0,d),wangOpenCorners[0]];
  if(i===24)return [wangOpenCorners[1]];
  if(i===0)return [wangNorthJoint];
  if(i===1)return [e.at(e.l,d),e.b];
  return [e.at(0,d),e.at(e.l,d),e.b];
});
// Jewett's white dock doors (jewett-arts.js) stand out from the surveyed west
// face. The walking outline steps out to the door leaves there, so a walker on
// the dock stops at the doors rather than reaching through them to the wall.
export const jewettDockDoors={face:-.88,n:-75.06,s:-72.54};
const jewettOutline=geo.buildings.find(b=>b.name==='Jewett Arts Center')?.poly;
const jewettDoorOutline=jewettOutline&&(()=>{
  const [a,b]=jewettOutline.map(([x,z])=>station(x,z)),{face,n,s}=jewettDockDoors;
  const wallAt=v=>a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]);
  const plan=([u,v])=>{const [x,,z]=jewettPoint(u,0,v);return [x,z];};
  return [jewettOutline[0],...[[wallAt(n),n],[face,n],[face,s],[wallAt(s),s]].map(plan),...jewettOutline.slice(1)];
})();
export const wangWalkingFootprint=b=>b.poly===wangRing?{...b,poly:wangGroundStorey}:b.poly===jewettOutline?{...b,poly:jewettDoorOutline}:b;
export const wangBlocks=wangPiers.map(([x,z,radius])=>({hall:'Lulu Chow Wang Campus Center',poly:Array.from({length:8},(_,k)=>[x+Math.cos(k*Math.PI/4)*radius,z+Math.sin(k*Math.PI/4)*radius])}));
export const wangPierAt=(x,z)=>x> -316&&x< -244&&z> -179&&z< -119&&wangPiers.some(([px,pz,radius])=>Math.hypot(x-px,z-pz)<radius+.35);
// The covered strip under the upper floors, where nothing is planted.
export const wangUndercroft=(x,z)=>x> -316&&x< -244&&z> -179&&z< -119&&contains(wangRing,x,z)&&!contains(wangGroundStorey,x,z);
export function wangApproachPassage(x,z,feet=-Infinity){
  return x< -246.10&&feet<45.82&&wangApproachHeight(x,z)!==null;
}

// Jewett art wing. The upper storey overhangs the ground floor on all four
// sides (jewett-arts.js): glazing 1.62 m behind each long face, brick 1.53 m
// behind each end, and cross columns 53 cm inside the long faces on the bays.
const artLength=58,artDepth=17.02,artSoffit=52.97,artBay=4.572;
export const jewettColumns=[-.53,.53-artDepth].flatMap(v=>Array.from({length:13},(_,k)=>[1.70+k*artBay,v]));
// Jewett music wing, west side: beside and under the Davis link the lower
// wall stands 1.8 m back under the upper storey (September 2012 Street View),
// and the upper storey rests on two thin round columns (jewett-arts.js).
export const jewettRecess={n:-66.94,s:-53.22,front:-.78,back:1.02,soffit:48.2,columnU:.1,columns:[-62.37,-57.80],radius:.15};
// The passage planter's mulched bed (dist/jewett-planter-site.js) runs on back under
// the slab to the set-back wall, round both columns (July 2017 view from the Davis
// plaza), from the planter's north end at the loading dock to the recess's south end.
// `from` is the planter's back line, which is where the outside bed ends; the bed's
// level is the planter's: the ground at the kerb face, plus the mulch.
const [planterBack,planterNorth]=station(...jewettPassagePlanter.poly[0]);
export const jewettRecessBed={n:planterNorth,from:planterBack,height:jewettPassagePlanter.height,mulch:jewettPassagePlanter.mulch};
export const jewettRecessBedGround=v=>{
  const [x,,z]=jewettPoint(0,0,v);
  return sampleGrid(geo.dem,...planterFacePoint(x,z));
};
const inRecessBed=(u,v,grow=0)=>u>jewettRecessBed.from-.05-grow&&u<jewettRecess.back+grow&&v>jewettRecessBed.n-grow&&v<jewettRecess.s+grow;
export function jewettRecessBedHeight(x,z){
  if(x< -126||x> -104||z< -76||z> -48)return null;
  const [u,v]=station(x,z);
  return inRecessBed(u,v)?jewettRecessBedGround(v)+jewettRecessBed.mulch:null;
}
export function jewettRecessPassage(x,z,feet=-Infinity){
  if(x< -126||x> -104||z< -76||z> -48||feet+1.45>jewettRecess.soffit)return false;
  const [u,v]=station(x,z),{n,s,front,back,columnU,columns,radius}=jewettRecess;
  // Open from just outside the outline to the walker's radius off the back
  // wall; the two short returns are let a little closer, so the walk meets
  // the drawn brick at the recess ends rather than an unseen line.
  if(u<front-.36||u>back-.36||v<n+.25||v>s-.25)return false;
  // The columns stand under the overhang about 0.9 m behind the outline;
  // the walker is held off each one at the usual clearance.
  return !columns.some(cv=>Math.hypot(u-columnU,v-cv)<radius+.35);
}
export function jewettColonnade(x,z,feet=-Infinity){
  if(jewettRecessPassage(x,z,feet))return true;
  if(x< -136||x> -73||z< -20||z>16.5||feet+1.45>artSoffit)return false;
  const [u,v]=station(x,z);
  // The surveyed north-west corner lies 8 cm beyond the modeled face.
  if(u< -.36||u>artLength+.36||v>.36||v< -artDepth-.45)return false;
  // Keep the walker's normal radius at the set-back walls and at the brick
  // pier of the gallery bridge, which meets the north face.
  if(u>1.18&&u<artLength-1.18&&v< -1.27&&v>1.27-artDepth)return false;
  if(u>8.51&&u<28.09&&v<.39-artDepth)return false;
  return !jewettColumns.some(([cu,cv])=>Math.abs(u-cu)<.40&&Math.abs(v-cv)<.40);
}

// Porches and porticos drawn inside a footprint edge. a→b is the open front
// with the building on the left hand. l and r bound the clear width along it,
// depth is the clear floor behind it, less the walker's radius at the rear
// wall, and soffit the drawn ceiling. A drawn deck is [l,r,front,back,rise]
// above the ground at the middle of the front. posts are centres along a→b.
// The west Shakespeare porch stops short of its bench.
// campus-public-facades.js, campus-house-exteriors.js, society-exteriors.js.
export const porches=[
  {name:'Harambee House portico',a:[-95.1,263.4],b:[-101.8,260.8],l:.35,r:6.84,depth:.93,soffit:39.9,posts:[.50,2.57,4.63,6.69],post:.30},
  {name:'Weaver House porch',a:[260.2,281.4],b:[267.1,281.5],l:2.08,r:4.68,depth:1.27,soffit:45.8,deck:[1.65,5.11,-.22,2.92,.17]},
  {name:'Shakespeare House west porch',a:[-205.84,-16.32],b:[-209.52,-13.80],l:.45,r:2.45,depth:1.20,soffit:42.98,deck:[-.07,4.53,-.15,1.63,.21]},
  {name:'Shakespeare House east porch',a:[-196.37,-22.75],b:[-199.60,-20.54],l:.45,r:3.46,depth:1.25,soffit:43.01}
].map(p=>{
  const dx=p.b[0]-p.a[0],dz=p.b[1]-p.a[1],len=Math.hypot(dx,dz);
  return {...p,ux:dx/len,uz:dz/len,mid:[(p.a[0]+p.b[0])/2,(p.a[1]+p.b[1])/2],reach:len/2+3.5};
});
// Metres along the front, and in from it.
const porchStation=(p,x,z)=>[(x-p.a[0])*p.ux+(z-p.a[1])*p.uz,-(x-p.a[0])*p.uz+(z-p.a[1])*p.ux];
export const porchPoint=(p,t,d)=>[p.a[0]+t*p.ux-d*p.uz,p.a[1]+t*p.uz+d*p.ux];
const nearPorch=(p,x,z)=>Math.abs(x-p.mid[0])<p.reach&&Math.abs(z-p.mid[1])<p.reach;
export function porchPassage(x,z,feet=-Infinity){
  for(const p of porches){
    if(!nearPorch(p,x,z)||feet+1.45>p.soffit)continue;
    const [t,d]=porchStation(p,x,z);
    if(t>p.l&&t<p.r&&d> -.36&&d<p.depth&&!p.posts?.some(c=>Math.abs(t-c)<p.post&&Math.abs(d)<p.post))return true;
  }
  return false;
}
export function porchHeight(x,z,ground){
  // Jewett's planted bed under the slab is reached through this hook of the walk's heights.
  const bed=jewettRecessBedHeight(x,z);
  if(bed!==null)return bed;
  for(const p of porches){
    if(!p.deck||!nearPorch(p,x,z))continue;
    const [t,d]=porchStation(p,x,z),[l,r,front,back,rise]=p.deck;
    if(p.name==='Weaver House porch')return weaverEntryHeight(t,d);
    if(t>=l&&t<=r&&d>=front&&d<=back)return ground(...p.mid)+rise;
  }
  return null;
}
