// Green Hall's smaller Quad portal is on face 32. Keep shrubs off the four
// steps, both side cheeks and projecting masonry in green-hall.js.
import {geo} from './map-data.js';

// Project perpendicular to the same surveyed walls used by addGreenHall.
function portal(face,fraction,width,front,count,run,rise,lip=0){
  const [a,b]=geo.buildings[49].poly.slice(face,face+2);
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  const x0=a[0]+(b[0]-a[0])*fraction,z0=a[1]+(b[1]-a[1])*fraction;
  const treads=Array.from({length:count},(_,i)=>({
    front:front-i*run,back:i+1===count?0:front-(i+1)*run,top:(i+1)*rise+lip
  }));
  const point=(u,d)=>[x0+u*ux-d*uz,z0+u*uz+d*ux];
  const local=(x,z)=>[(x-x0)*ux+(z-z0)*uz,(z-z0)*ux-(x-x0)*uz];
  function height(x,z,ground){
    if(Math.abs(x-x0)>5||Math.abs(z-z0)>5)return null;
    const [u,d]=local(x,z);
    if(d<0||d>front||Math.abs(u)>width/2)return null;
    return ground(x0,z0)+treads.findLast(step=>d<=step.front).top;
  }
  // Each stone reaches the soil. Stop at the next riser rather than
  // drawing hidden terraces inside one another.
  function draw(block,wall,t,ground,color){
    for(const {front,back,top} of treads)
      block(wall,t,ground-.48,width,top+.48,front,color,front-back);
  }
  return {face,fraction,width,front,treads,height,point,local,x0,z0,draw};
}
export const sidePortal={...portal(32,.16,3.34+1.15,2.29,4,.35,.085,.004),doorWidth:3.34};
export const foundersPortal=portal(40,.43,3.45,1.47,3,.30,.09);
export const foundersApronEnd=8.2;

// The survey puts nearly the whole drop from the Quad into one 2 m cell
// beside the bottom step. Spread that drop along the paved approach,
// keeping the door datum and the lawn beyond the shoulders unchanged.
export function gradeFoundersApproach(grid,ground){
  const {x,z,step,cols,rows,heights}=grid;
  const {x0,z0,front,point,local}=foundersPortal;
  const toe=ground(x0,z0)-.078,top=ground(...point(0,foundersApronEnd));
  const start=front+.75,end=foundersApronEnd-1,reach=10;
  const firstCol=Math.max(0,Math.ceil((x0-reach-x)/step)),lastCol=Math.min(cols-1,Math.floor((x0+reach-x)/step));
  const firstRow=Math.max(0,Math.ceil((z0-reach-z)/step)),lastRow=Math.min(rows-1,Math.floor((z0+reach-z)/step));
  for(let row=firstRow;row<=lastRow;row++)for(let col=firstCol;col<=lastCol;col++){
    const [u,d]=local(x+col*step,z+row*step);
    if(d<front||d>=end||Math.abs(u)>=5.15)continue;
    const t=Math.max(0,(d-start)/(end-start));
    const weight=Math.min(1,(5.15-Math.abs(u))/1.8),index=row*cols+col;
    heights[index]+=(toe+(top-toe)*t-heights[index])*weight;
  }
}

export function greenPortalHeight(x,z,ground){
  return sidePortal.height(x,z,ground)??foundersPortal.height(x,z,ground);
}
export function atGreenSideSteps(x,z,r=0){
  if(Math.abs(x-sidePortal.x0)>6+r||Math.abs(z-sidePortal.z0)>6+r)return false;
  const [along,out]=sidePortal.local(x,z);
  return Math.abs(along)<=sidePortal.doorWidth/2+.80+r&&out>=-r&&out<=sidePortal.front+r;
}
