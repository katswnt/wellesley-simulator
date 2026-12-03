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
