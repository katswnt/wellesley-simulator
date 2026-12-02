// How far the drawn pavement stands above the ground it is laid on. The path
// ribbons are lifted clear of the coarser terrain mesh, so whatever stands on
// a path (the walker, the bicycle, the hoop) stands on the ribbon, not on the
// ground beneath it.
export const walkLift=.145,roadLift=.105,kerb=.26;
// Beyond the kerb the lift eases to nothing, so stepping on or off is not a jolt.
const ease=.3;

// segments: [{a:[x,z],b:[x,z],width,road}] near the point.
export function pavementLift(segments,x,z){
  let lift=0;
  for(const s of segments){
    const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1];
    const t=Math.max(0,Math.min(1,((x-s.a[0])*dx+(z-s.a[1])*dz)/(dx*dx+dz*dz||1)));
    const beyond=Math.hypot(s.a[0]+dx*t-x,s.a[1]+dz*t-z)-s.width/2-kerb;
    if(beyond<ease)lift=Math.max(lift,(s.road?roadLift:walkLift)*Math.min(1,1-beyond/ease));
  }
  return lift;
}
