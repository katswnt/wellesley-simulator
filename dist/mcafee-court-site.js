// Outer court edge of the low McAfee connector, along the slab-facing walk.
// The College's October 2017 photo shows an open covered walk on pale piers.
export const mcafeeCanopy={a:[452.6,126.9],b:[469.0,122.9],head:50.1,depth:2.75};
const {a,b}=mcafeeCanopy,length=Math.hypot(b[0]-a[0],b[1]-a[1]);
const tx=(b[0]-a[0])/length,tz=(b[1]-a[1])/length;
const nx=-tz,nz=tx; // recessed southward from the photographed court side
export const mcafeeCourtPoint=(u,d=0)=>[a[0]+u*tx+d*nx,a[1]+u*tz+d*nz];
export const mcafeeCourtStation=(x,z)=>[(x-a[0])*tx+(z-a[1])*tz,(x-a[0])*nx+(z-a[1])*nz];
export const mcafeePierStations=[.18,3.18,6.18,9.18,12.18,15.18,16.65];
export const mcafeeCourtPiers=mcafeePierStations.map(u=>{
  const [x,z]=mcafeeCourtPoint(u,.04),r=.13;
  return {name:'McAfee court canopy pier',poly:[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],height:mcafeeCanopy.head-47};
});
export function mcafeePierBarrier(x,z,margin=.35){
  return mcafeeCourtPiers.some(p=>Math.hypot(x-(p.poly[0][0]+.13),z-(p.poly[0][1]+.13))<.13+margin);
}
export function mcafeeCourtPassage(x,z,feet=-Infinity){
  if(feet+1.6>=mcafeeCanopy.head-.17)return false;
  const [u,d]=mcafeeCourtStation(x,z);
  return u>-.1&&u<length-.2&&d>-.88&&d<mcafeeCanopy.depth-.35;
}
export function mcafeeCanopyWall(p,q){
  const [u,d]=mcafeeCourtStation(p[0],p[2]),[v,e]=mcafeeCourtStation(q[0],q[2]);
  return u>-.08&&v>-.08&&u<length+.08&&v<length+.08&&Math.abs(d)<.12&&Math.abs(e)<.12;
}
