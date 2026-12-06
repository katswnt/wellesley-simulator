// The President's House drive-front portico (footprint 282, edge 4). Google
// Earth from the east-south-east shows the centre door under a small portico,
// a pale green metal roof on two round columns, with steps down to the drive.
// Drawing and collision share these stations; kept local so the Canvas bundle
// need not import map data.
const a=[237.3,526.6],b=[229.9,537.2];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
// The house's ground floor; the door sits at the middle of the five bays.
// Depth is read from Google Earth to about 0.1 m. At 2.0 the exterior audit's
// walker, stepping 0.25 m at a time from a column's inner face, stopped 5 cm
// off the wall inside the door's 0.12 m trim and counted the trim as a wall
// standing in front of the column; at 2.1 it stops clear of the trim.
export const presidentFloor=40.42;
export const presidentPortico={center:length/2,depth:2.1,wide:1.55,radius:.13,stepHalf:1.1,tread:.3,riser:.19};
// d is measured outward, toward the drive.
export const presidentPorticoPoint=(t,d)=>[a[0]+t*ux+d*uz,a[1]+t*uz-d*ux];
const local=(x,z)=>{const dx=x-a[0],dz=z-a[1];return [dx*ux+dz*uz,dx*uz-dz*ux];};
const {center,depth,wide,stepHalf,tread,riser}=presidentPortico,half=.2;
export const presidentPorticoColumns=[-wide,wide].map(dx=>({name:'President’s House portico column',poly:[
  presidentPorticoPoint(center+dx-half,depth-half),presidentPorticoPoint(center+dx+half,depth-half),
  presidentPorticoPoint(center+dx+half,depth+half),presidentPorticoPoint(center+dx-half,depth+half)]}));
// Risers of about 0.19 m from the floor down to the drive, measured 0.6 m
// beyond the columns; the first tread is the landing at the door.
export function presidentPorticoSteps(ground){
  const grade=Math.min(ground(...presidentPorticoPoint(center-stepHalf,depth+.6)),ground(...presidentPorticoPoint(center+stepHalf,depth+.6)));
  const count=Math.max(1,Math.round((presidentFloor-grade)/riser));
  return {count,rise:(presidentFloor-grade)/count,reach:count*tread};
}
const near=(x,z)=>x>226&&x<240&&z>524&&z<540;
// The walker's footing on the steps; a tread at the ground is the ground.
export function presidentPorticoHeight(x,z,ground){
  if(!near(x,z))return null;
  const [t,d]=local(x,z);
  if(d<.05||Math.abs(t-center)>stepHalf)return null;
  const {count,rise,reach}=presidentPorticoSteps(ground);
  if(d>reach)return null;
  const y=presidentFloor-Math.min(count-1,Math.floor(d/tread))*rise;
  return y>ground(x,z)+.03?y:null;
}
// The steps and the paved floor under the portico roof out to the columns.
export function presidentPorticoPaving(x,z){
  if(!near(x,z))return false;
  const [t,d]=local(x,z);
  return d>=.05&&d<=depth&&Math.abs(t-center)<=stepHalf;
}
