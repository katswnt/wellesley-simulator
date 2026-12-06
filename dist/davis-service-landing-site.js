// The Davis Museum's white service door, beside the loading door under the
// flat canopy at the low east end of the north wall (footprint 46, edge 7).
// The July 2017 loading-dock panorama shows it on a raised concrete landing
// with a pipe rail, reached by steps that fall along the wall toward the east
// corner. Drawing and footing share these stations; t runs west along the
// wall from its east corner and d out from it, toward the drive.
const a=[-120.9,-64.8],b=[-158.9,-76.8];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
export const davisServicePoint=(t,d)=>[a[0]+ux*t-uz*d,a[1]+uz*t+ux*d];
const local=(x,z)=>{const dx=x-a[0],dz=z-a[1];return [dx*ux+dz*uz,-dx*uz+dz*ux];};
// Five risers: four treads 0.3 m deep, then the landing in front of the door. In the
// panorama the top step meets the landing under the canopy's east end (5.6 m in
// davis-museum.js), about two door widths east of the door.
const from=5.6,to=8.5,depth=1.5,run=.3,rise=.17,risers=5,foot=from-(risers-1)*run;
export const davisServiceLanding={from,to,depth,run,rise,risers,foot,door:[7.1,8.05],rail:.95};
// The steps start from the surveyed ground just east of the flight.
export const davisServiceBase=ground=>ground(...davisServicePoint(foot-.25,depth/2));
const near=(x,z)=>x> -131&&x< -121&&z> -70&&z< -64;
const step=t=>t>=from?risers:Math.max(0,Math.ceil((t-foot)/run-1e-9));
export function davisServiceHeight(x,z,ground){
  if(!near(x,z))return null;
  const [t,d]=local(x,z);
  if(d< -.05||d>depth||t<foot||t>to)return null;
  return davisServiceBase(ground)+rise*step(t);
}
// The pipe rail runs along the open front of the flight and landing and
// across the landing's west end, where it stands over the loading bay.
export function davisServiceBarrier(x,z,feet=-Infinity,ground){
  if(!near(x,z))return false;
  const [t,d]=local(x,z);
  const front=Math.abs(d-(depth-.06))<.2&&t>foot+.15&&t<to+.15;
  const end=Math.abs(t-(to-.06))<.2&&d>-.05&&d<depth+.15;
  if(!front&&!end)return false;
  return !ground||feet<davisServiceBase(ground)+rise*step(Math.min(t,to))+.9;
}
export function davisServicePaving(x,z){
  if(!near(x,z))return false;
  const [t,d]=local(x,z);
  return d>=-.05&&d<=depth+.05&&t>=foot-.05&&t<=to+.05;
}
// The map draws the landing and flight as paving with a line at each riser.
const rect=(l,r,p,q)=>[davisServicePoint(l,p),davisServicePoint(r,p),davisServicePoint(r,q),davisServicePoint(l,q)];
export const davisServiceMap=[rect(foot,to,0,depth)];
export const davisServiceTreads=Array.from({length:risers},(_,k)=>[davisServicePoint(foot+k*run,0),davisServicePoint(foot+k*run,depth)]);
export const davisServiceRails=[[davisServicePoint(foot+.15,depth-.06),davisServicePoint(to-.06,depth-.06),davisServicePoint(to-.06,.08)]];
