// Hazard Quadrangle in plan: where the four halls stand, for drawing and for
// walking. Kept free of Three.js so the Canvas walk reads the same outlines.
// Turret centres and deck levels come from local class-6 USGS returns.
import {beebeBayFootprint} from './beebe-court-bay.js';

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
export function plan(building){
  const {centers,front,north,edge,zone}=pavilions[building.name],ring=building.poly;
  const courtX=front>0?centers[1][0]:centers[0][0],facadeX=courtX+front*1.74;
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
export function arcade(front){
  const start=front>0?-212.38:-185.70,end=front>0?-185.70:-157.37;
  return {start,end,n:4,span:(end-start)/4};
}
// Mapped corners p, turret centres c (north-west, north-east, south-east,
// south-west), facade plane f, a point on a mapped edge at a given x, and
// the facade's end e with the turret corner j its return runs to. A wing wall
// that runs into a shaft likewise turns in to the corner beside it.
const outlines={
  'Beebe Hall':(p,c,f,on,e,j)=>beebeBayFootprint([p[0],[f,p[1][1]],[f,e],j,c[1],c[2],c[3],[c[3][0]-flat,c[3][1]+cant],on(2,c[3][0]-flat),p[3],p[4],p[5]]),
  'Shafer Hall':(p,c,f,on,e,j)=>[p[0],on(0,c[2][0]),c[3],c[0],j,[f,e],[f,p[2][1]],p[3],p[4],c[1],[c[1][0]+flat,c[1][1]-cant],on(4,c[1][0]+flat),p[5]],
  'Cazenove Hall':(p,c,f,on)=>[p[0],[f,p[1][1]],[f,p[2][1]],...p.slice(3,9),c[1],c[2],on(10,c[2][0]),p[11]],
  'Pomeroy Hall':(p,c,f,on)=>[c[0],c[1],on(0,c[1][0]+2.12),...p.slice(1,7),[f,p[7][1]],[f,p[8][1]],p[9],p[10],on(10,c[3][0])]
};
// Collision follows the drawn walls. Each arcade bay stays open to the lawn as
// far as its recessed rear wall, less the walker's own 0.35 m clearance.
export function quadOutline(building){
  const draw=outlines[building.name];
  if(!draw)return building;
  const {centers,front,north}=pavilions[building.name],p=building.poly,{facadeX,end,jamb}=plan(building);
  const on=(i,x)=>{const a=p[i],b=p[(i+1)%p.length];return [x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])];};
  const {start,n,span}=arcade(front),r=span*.395-.35,at=(t,d)=>[t+.019*d,outer(t)+d];
  const bays=Array.from({length:n},(_,i)=>{const t=start+(i+.5)*span;return [at(t-r,.45),at(t+r,.45),at(t+r,-3.43),at(t-r,-3.43)];});
  return {...building,poly:draw(p,centers,facadeX,on,end,jamb),...(north?{holes:bays}:{})};
}
// The paved arcade floor stands a step above the lawn.
export function quadFloor(x,z){
  if(z>-278||z<-284||x<-212.4||x>-157.3)return null;
  const front=x<-185.7?1:-1,{start,span}=arcade(front),d=z-outer(x),t=((x-start)/span%1-.5)*span;
  return d<.12&&d>-3.85&&Math.abs(t)<span*.395?49.315:null;
}
// Turret shafts stand outside that outline, and so do the northern flues, which reach the ground.
export const quadBlocks=Object.entries(pavilions).flatMap(([hall,{centers,north}])=>{
  const stacks=north?[centers[0],centers[1]]:[centers[2],centers[3]];
  const x=(stacks[0][0]+stacks[1][0])/2,z=(stacks[0][1]+stacks[1][1])/2+(north?-1.10:1.03);
  const blocks=centers.map(([u,w])=>Array.from({length:8},(_,i)=>[u+Math.cos((i+.5)*Math.PI/4)*2.12,w+Math.sin((i+.5)*Math.PI/4)*2.12]));
  if(north)blocks.push([[x-.88,z-.46],[x+.88,z-.46],[x+.88,z+.46],[x-.88,z+.46]]);
  return blocks.map(poly=>({name:'',hall,poly}));
});
