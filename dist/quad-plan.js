// Hazard Quadrangle in plan: where the four halls stand, for drawing and for
// walking. Kept free of Three.js so the Canvas walk reads the same outlines.
// Turret centres and deck levels come from local class-6 USGS returns.
import {beebeBayFootprint,shaferBayFootprint} from './quad-court-bays.js';
import {shaferDoorDepth} from './shafer-quad-door.js';
import {quadCornerPorches,cornerHeight} from './quad-corner-porches.js';

export const pavilions={
  'Beebe Hall':{centers:[[-226.13,-206.93],[-214.22,-207.31],[-213.72,-196.72],[-225.79,-196.05]],deck:66.16,cap:69.23,front:1,north:false,gables:[-238.3,-230.3,-223.2,-216.0],door:-211.7,edge:1,zone:[-226.5,-210.77,-209.58,-193.98]},
  'Shafer Hall':{centers:[[-145.87,-210.18],[-133.88,-210.79],[-133.41,-199.98],[-145.45,-199.71]],deck:66.16,cap:69.32,front:-1,north:false,gables:[-240.8,-233.4,-226.1,-219.1],door:-214.4,edge:1,zone:[-152,-131.6,-211.5,-197.37]},
  'Cazenove Hall':{centers:[[-224.20,-302.77],[-212.17,-303.39],[-211.74,-292.68],[-223.8,-292.13]],deck:66.44,cap:69.66,front:1,north:true,gables:[-275,-267.9,-260.5],edge:1},
  'Pomeroy Hall':{centers:[[-156.04,-305.79],[-144.05,-306.21],[-143.52,-295.70],[-155.55,-295.16]],deck:66.36,cap:69.64,front:-1,north:true,gables:[-279.1,-272.1,-264.6],edge:7,zone:[-160,-143.3,-308.52,-294]}
};
// The mapped outlines stand up to 3.8 m off the surveyed pavilions and the
// court faces fitted to them. Walls, roof edge and collision share this plan:
// the court edge of each wing lies on its facade plane, and the outline gives
// way to the pavilion inside its zone (west, east, north, south limits).
export const outer=x=>-279.6+(x+185.7)*-.019;
// An octagonal shaft of 2.12 m radius: the distance to a flat side, and half that side's width.
export const flat=2.12*Math.cos(Math.PI/8),cant=2.12*Math.sin(Math.PI/8);
const shafer=pavilions['Shafer Hall'];
const courtFaceX=({centers,front})=>centers[front>0?1:0][0]+front*1.74;
const beebe=pavilions['Beebe Hall'],beebeLeaf=+(courtFaceX(beebe)-.005).toFixed(3);
export const beebeQuadEntrance={
  door:[beebeLeaf,beebe.door],
  arrival:[+(beebeLeaf+3.2).toFixed(3),beebe.door]
};
export const shaferWall=courtFaceX(shafer);
export const shaferQuadEntrance={
  door:[shaferWall+shaferDoorDepth*shafer.front,shafer.door],
  arrival:[shaferWall+(shaferDoorDepth+3.2)*shafer.front,shafer.door]
};
// The College photograph places the arch beside the turret. The spring 2025
// aerial shows the approach across the end of the Quad drive to this bay.
export const shaferQuadWalk={kind:'footway',width:2.5,aerialWalk:true,
  points:[[-164.5,-215.4],[-155.8,-214.4],[shaferWall,shafer.door]]};

// The first-floor plan shows a side exit from Pomeroy's southern stair.
const pomeroy=pavilions['Pomeroy Hall'];
const pomeroyWall=courtFaceX(pomeroy);
const pomeroyDoorZ=-259.12;
export const pomeroyWingEntrance={
  door:[pomeroyWall-.061,pomeroyDoorZ],
  arrival:[pomeroyWall-.061-3.2,pomeroyDoorZ]
};
export const pomeroyWingWalk={kind:'footway',width:1.65,aerialWalk:true,
  points:[[-165,-258.7],pomeroyWingEntrance.arrival,[pomeroyWall,pomeroyDoorZ]]};
export const quadResidenceWalks=[shaferQuadWalk,pomeroyWingWalk];

export function plan(building){
  const {centers,front,north,edge,zone}=pavilions[building.name],ring=building.poly;
  const courtX=front>0?centers[1][0]:centers[0][0],facadeX=courtFaceX(pavilions[building.name]);
  const [px,pz]=centers.reduce(([x,z],[u,v])=>[x+u/4,z+v/4],[0,0]);
  const [w,e,n,s]=zone||[px-9.2,px+9.2,pz-7.8,pz+7.8];
  const a=ring[edge],b=ring[edge+1],z0=Math.min(a[1],b[1]),z1=north?Math.max(a[1],b[1]):centers[front>0?1:0][1];
  const onCourt=(x,z)=>z>z0-.05&&z<z1+.05&&Math.abs(x-a[0]-(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))<.3;
  // Beside a Quad door the facade stops short of the turret, and a splayed
  // return closes it against the shaft's north corner: every court face of the octagon stays in view.
  const {gables,door}=pavilions[building.name],[tx,tz]=centers[front>0?1:0];
  const end=north?z1:Math.max(Math.max(...gables)+3.55,door+2),jamb=[tx+front*cant,tz-flat];
  return {courtX,facadeX,px,pz,z0,z1,end,jamb,onCourt,inZone:(x,z)=>x>w&&x<e&&z>n&&z<s};
}
// The link's lawn front runs from start to end on each hall's side of the seam.
// The MHC area form (p.4) counts eight arched bays each side of the tower: the
// sixteen bays share one width between the two wings' court faces, and each
// hall draws its eight from first.
export function arcade(front){
  const start=front>0?-212.38:-185.70,end=front>0?-185.70:-157.37,n=8;
  const west=courtFaceX(pavilions['Cazenove Hall']),east=courtFaceX(pavilions['Pomeroy Hall']),span=(east-west)/(2*n);
  return {start,end,n,span,first:front>0?west:west+n*span};
}
// Mapped corners p, turret centres c (north-west, north-east, south-east,
// south-west), facade plane f, a point on a mapped edge at a given x, and
// the facade's end e with the turret corner j its return runs to. A wing wall
// that runs into a shaft likewise turns in to the corner beside it.
const outlines={
  'Beebe Hall':(p,c,f,on,e,j)=>beebeBayFootprint([p[0],[f,p[1][1]],[f,e],j,c[1],c[2],c[3],[c[3][0]-flat,c[3][1]+cant],on(2,c[3][0]-flat),p[3],p[4],p[5]]),
  'Shafer Hall':(p,c,f,on,e,j)=>[p[0],on(0,c[2][0]),c[3],...shaferBayFootprint(c[3],c[0]),c[0],j,[f,e],[f,p[2][1]],p[3],p[4],c[1],[c[1][0]+flat,c[1][1]-cant],on(4,c[1][0]+flat),p[5]],
  'Cazenove Hall':(p,c,f,on)=>[[f,p[1][1]],[f,p[2][1]],...p.slice(3,9),c[1],c[2],on(10,c[2][0])],
  'Pomeroy Hall':(p,c,f,on,e,j,join)=>[c[0],c[1],on(0,c[1][0]+2.12),...p.slice(1,7),[f,p[7][1]],[f,join],on(10,c[3][0])]
};
export function quadOutline(building){
  const draw=outlines[building.name];
  if(!draw)return building;
  const {centers,gables}=pavilions[building.name],p=building.poly,{facadeX,end,jamb,z0}=plan(building);
  const join=Math.min(z0,Math.min(...gables)-3.55);
  const on=(i,x)=>{const a=p[i],b=p[(i+1)%p.length];return [x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])];};
  return {...building,poly:draw(p,centers,facadeX,on,end,jamb,join)};
}

// Stations run east along the slightly angled courtyard facade. Negative depth is north.
export const arcadeRear=-13.93,arcadePierDepth=.78,arcadeCeiling=53.42;
export const arcadeBackingDepth=-3.85;
export const arcadeGate={center:-183.65,half:2.35,passageCenter:-183.12,passageHalf:.68,head:51.19};
export const arcadePoint=(t,d)=>[t+.019*d,outer(t)+d];
const west=arcade(1).start,east=arcade(-1).end;
const rectangle=(l,r,d0,d1)=>[arcadePoint(l,d0),arcadePoint(r,d0),arcadePoint(r,d1),arcadePoint(l,d1)];
export const arcadePaving=rectangle(west,east,.12,arcadeRear-.12);
export const arcadeDeck={name:'Hazard Quad arcade',poly:arcadePaving,soffit:arcadeCeiling,roofY:53.51};
export const arcadeGateApproach=rectangle(arcadeGate.passageCenter-1.5,arcadeGate.passageCenter+1.5,arcadeRear-.12,-20.25);
export const arcadeGateHeader={name:'Hazard Quad gate',roofY:59.13,soffit:arcadeGate.head,
  poly:rectangle(arcadeGate.passageCenter-arcadeGate.passageHalf,arcadeGate.passageCenter+arcadeGate.passageHalf,arcadeBackingDepth,arcadeRear-.12)};
// Keep just the single documented opening through the north link. The inset
// pedestrian leaf is on the east side of the large gate as seen from the road.
export function arcadeWallSpans(start,end,center,half){
  return [[start,Math.min(end,center-half)],[Math.max(start,center+half),end]].filter(([l,r])=>r>l);
}
// The 1922 courtyard photograph shows an open gallery in front of this wall.
// Its line follows the setback of the upper facade and shallow gallery roof.
export const arcadeBackings=[1,-1].flatMap(front=>{
  const {start,end}=arcade(front),hall=front>0?'Cazenove Hall':'Pomeroy Hall';
  const door=quadCornerPorches[front>0?0:1],left=door.station-.88,right=door.station+.88;
  return [[start,left,arcadeBackingDepth,arcadeRear-.12],[right,end,arcadeBackingDepth,arcadeRear-.12],
    [left,right,-5.25,arcadeRear-.12]].map(([l,r,a,b])=>({name:'',hall,roofY:59.13,poly:rectangle(l,r,a,b)}));
});
// The lawn arches stand on single round stone columns (College photographs,
// October 2017; the July 2017 walk into the Cazenove corner). The piers that
// frame the two bays in front of the tower are quoined brick. Supports are
// numbered k = 0…n along each hall's eight bays; the column at a wing face
// stands just clear of it, the rest are centred on the bay line.
export function arcadeSupports(front){
  const {first,n,span}=arcade(front),pier=span*.105;
  return Array.from({length:n+1},(_,k)=>{
    const e=first+k*span,brick=front>0?k>=n-1:k<=1;
    const center=front>0&&k===0?e+pier/2:front<0&&k===n?e-pier/2:e;
    return {k,e,brick,center,l:k===0?e:e-pier,r:k===n?e:e+pier};
  });
}
export const arcadeColumnRadius=.30;
export const arcadePiers=[];
for(const front of [1,-1]){
  const hall=front>0?'Cazenove Hall':'Pomeroy Hall';
  for(const {brick,center,l,r} of arcadeSupports(front)){
    const poly=brick?rectangle(l,r,.12,.12-arcadePierDepth):
      Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return arcadePoint(center+arcadeColumnRadius*Math.cos(a),-.27+arcadeColumnRadius*Math.sin(a));});
    arcadePiers.push({name:'',hall,poly,roofY:arcadeCeiling});
  }
}
// The owner confirms the arcade paving meets the adjoining path at grade.
export function arcadeLevel(x,z,d,ground){return cornerHeight(x,z,ground)??ground(x,z)+.025;}
// Door faces connect the arcade to Central Street without inventing a corridor.
export function nearbyArcadeDoor(x,z){
  const d=(z-outer(x))/(1+.019**2),t=x-.019*d;
  if(Math.abs(t-arcadeGate.passageCenter)>1.6)return null;
  if(d>arcadeBackingDepth&&d<arcadeBackingDepth+2.4)return 'street';
  if(d<arcadeRear-.12&&d>arcadeRear-2.6)return 'quad';
  return null;
}
export function arcadeDoorDestination(side){
  return side==='street'?{point:arcadePoint(arcadeGate.passageCenter,arcadeRear-1.2),yaw:Math.PI}:
    {point:arcadePoint(arcadeGate.passageCenter,arcadeBackingDepth+1.2),yaw:0};
}
export function quadFloor(x,z,ground){
  if(z> -278||z< -295||x<west-.3||x>east+.02)return null;
  const d=(z-outer(x))/(1+.019**2),t=x-.019*d;
  return t>=west&&t<=east&&d<=.12&&d>=arcadeRear-.12?arcadeLevel(x,z,d,ground):null;
}
// Turret shafts stand outside that outline, and so do the northern flues, which reach the ground.
export const quadBlocks=Object.entries(pavilions).flatMap(([hall,{centers,north}])=>{
  const stacks=north?[centers[0],centers[1]]:[centers[2],centers[3]];
  const x=(stacks[0][0]+stacks[1][0])/2,z=(stacks[0][1]+stacks[1][1])/2+(north?-1.10:1.03);
  const blocks=centers.map(([u,w])=>Array.from({length:8},(_,i)=>[u+Math.cos((i+.5)*Math.PI/4)*2.12,w+Math.sin((i+.5)*Math.PI/4)*2.12]));
  if(north)blocks.push([[x-.88,z-.46],[x+.88,z-.46],[x+.88,z+.46],[x-.88,z+.46]]);
  return blocks.map(poly=>({name:'',hall,poly}));
});
