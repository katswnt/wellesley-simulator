import {geo} from './map-data.js';

// The glazing and side walls enclose the two bays shown at 668 Washington Street.
export const shepardBay={edges:[1,19],halfWidth:1.69,depth:1.02};

const roofOutline=geo.buildings[206].poly;
export const shepardGroundFloor=roofOutline.flatMap((a,i)=>{
  if(!shepardBay.edges.includes(i))return [a];
  const b=roofOutline[(i+1)%roofOutline.length],dx=b[0]-a[0],dz=b[1]-a[1];
  const len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
  const at=(s,n)=>[a[0]+ux*s+uz*n,a[1]+uz*s-ux*n];
  const left=len/2-shepardBay.halfWidth,right=len/2+shepardBay.halfWidth;
  return [a,at(left,0),at(left,shepardBay.depth),at(right,shepardBay.depth),at(right,0)];
});

export const shepardWalkingFootprint=b=>b.poly===roofOutline?{...b,poly:shepardGroundFloor}:b;

// Clipped shrubs in the College's drive-side photo. Lay the two runs out in
// the frame of the outer gables. Follow the bend of the 4.5 m service drive
// at station 13 and leave the visitor approach at station 19 open.
const [x0,z0]=roofOutline[15],[x1,z1]=roofOutline[8];
const length=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/length,uz=(z1-z0)/length;
const point=(s,n)=>[x0+ux*s+uz*n,z0+uz*s-ux*n];
export const shepardHedge=[];
for(const side of [-1,1])for(let s=19+side*2.5;s>3&&s<length-3;s+=side*.97){
  const n=2.40+.076*Math.min(s,13)+.019*Math.max(0,s-13);
  const [x,z]=point(s,n),width=.96,depth=width*.8,height=1.49+.12*Math.sin(s*.41);
  const poly=Array.from({length:8},(_,i)=>point(s+width*Math.cos(i*Math.PI/4),n+depth*Math.sin(i*Math.PI/4)));
  shepardHedge.push({s,n,x,z,width,depth,height,poly});
}

// A walker who jumps onto the hedge can stand on its clipped top and leave.
export function createShepardHedgeTop(ground){
  const crowns=shepardHedge.map(b=>({...b,top:ground(b.x,b.z)+b.height}));
  return (x,z,margin)=>{
    if(x<x0-margin||z<z0-3-margin||x>x1+4+margin||z>z1+margin)return -Infinity;
    const s=(x-x0)*ux+(z-z0)*uz,n=(x-x0)*uz-(z-z0)*ux;
    let top=-Infinity;
    for(const b of crowns){
      if(Math.abs(b.s-s)>=b.width+margin)continue;
      if(((b.s-s)/(b.width+margin))**2+((b.n-n)/(b.depth+margin))**2<1)top=Math.max(top,b.top);
    }
    return top;
  };
}
