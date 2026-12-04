import {contains} from './campus-passages.js';
import {edgeDistance} from './walk-geometry.js';

// The canopy sits on Cedar's long street-facing wall. Its two brick supports
// share these local stations with the visible geometry; the centre stays open.
// Footprint edge 1→2; kept local so the Canvas bundle need not import map data.
const a=[619.3,301.2],b=[633.1,290.2];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
export const cedarGabledEntry={center:length/2,width:3.35,front:1.38,pierWidth:.36,pierDepth:.40};
export const cedarGabledPoint=(s,d)=>[a[0]+s*ux+d*uz,a[1]+s*uz-d*ux];
export const cedarGabledPiers=[-1,1].map(side=>{
  const {center,width,front,pierWidth,pierDepth}=cedarGabledEntry;
  const s=center+side*(width/2-.18),d=front-.15;
  return {name:'Cedar Lodge gabled canopy pier',poly:[
    cedarGabledPoint(s-pierWidth/2,d-pierDepth/2),cedarGabledPoint(s+pierWidth/2,d-pierDepth/2),
    cedarGabledPoint(s+pierWidth/2,d+pierDepth/2),cedarGabledPoint(s-pierWidth/2,d+pierDepth/2)]};
});
export function cedarGabledPierBarrier(x,z,margin=0){
  return cedarGabledPiers.some(({poly})=>contains(poly,x,z)||(margin>0&&edgeDistance(poly,x,z)<margin));
}
