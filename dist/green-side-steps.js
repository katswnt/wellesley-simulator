// Green Hall's smaller Quad portal is on face 32. Keep shrubs off the four
// steps, both side cheeks and projecting masonry in green-hall.js.
import {geo} from './map-data.js';

export const sidePortal={fraction:.16,width:3.34,front:2.29};
const [a,b]=geo.buildings[49].poly.slice(32,34);
const len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
const x0=a[0]+(b[0]-a[0])*sidePortal.fraction,z0=a[1]+(b[1]-a[1])*sidePortal.fraction;
export function atGreenSideSteps(x,z,r=0){
  const dx=x-x0,dz=z-z0;
  if(Math.abs(dx)>6+r||Math.abs(dz)>6+r)return false;
  const along=Math.abs(dx*ux+dz*uz),out=dz*ux-dx*uz;
  const half=sidePortal.width/2+.80;
  return along<=half+r&&out>=-r&&out<=sidePortal.front+r;
}
