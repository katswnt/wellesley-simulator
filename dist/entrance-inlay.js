import {thresholdDepth} from './walk-in.js';

// Coordinates shared by the outdoor views. The narrow bar sits across the
// exterior of the active threshold. The two slashes meet toward the entrance.
export function entranceInlay(portal){
  if(!portal?.door||!portal.arrival)return null;
  const [x,z]=portal.door,dx=portal.arrival[0]-x,dz=portal.arrival[1]-z;
  const length=Math.hypot(dx,dz);if(length<.01)return null;
  const nx=dx/length,nz=dz/length;
  const barDepth=Math.min(.92,thresholdDepth(portal)*.65);
  const point=(lateral,offset)=>[x+nx*(barDepth+offset)+nz*lateral,z+nz*(barDepth+offset)-nx*lateral];
  return [
    [point(-1.06,-.09),point(1.06,-.09),point(1.06,.09),point(-1.06,.09)],
    [point(-.64,.72),point(0,.24),point(.10,.39),point(-.54,.87)],
    [point(0,.24),point(.64,.72),point(.54,.87),point(-.10,.39)]
  ];
}
