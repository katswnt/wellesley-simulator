// The center of the recessed wall between the two front wings of footprint 60.
const origin=[-92.7,294.9],along=[-4.1,2.2],length=Math.hypot(...along);
const u=[along[0]/length,along[1]/length],out=[u[1],-u[0]];
export const continuingEducationPoint=(s,d)=>[origin[0]+u[0]*s+out[0]*d,origin[1]+u[1]*s+out[1]*d];
export const continuingEducationDoor=continuingEducationPoint(length/2,0);
export const continuingEducationArrival=continuingEducationPoint(length/2,3.2);
// The last station meets the existing footway across the front lawn.
export const continuingEducationWalk={kind:'footway',width:1.55,surface:'asphalt',
  points:[2.32,4.7,8.28].map(d=>continuingEducationPoint(length/2,d))};
// The asphalt ribbon meets a shallow brick step, then the porch slab.
export const continuingEducationFloorRise=.19,continuingEducationStepRise=.13;
export function continuingEducationHeight(ground,x,z){
  if(x< -98||x> -90||z<294||z>301)return null;
  const dx=x-origin[0],dz=z-origin[1];
  const s=dx*u[0]+dz*u[1],d=dx*out[0]+dz*out[1];
  if(d<0||d>2.32||s<.02||s>length-.02)return null;
  const step=d>1.86;
  if(step&&(s<.54||s>length-.54))return null;
  return ground(...continuingEducationDoor)+(step?continuingEducationStepRise:continuingEducationFloorRise);
}
export const continuingEducationStations=len=>[.34,len*.28,len*.72,len-.34];
export const continuingEducationColumns=continuingEducationStations(length).map((s,i)=>{
  const half=i===0||i===3?.15:.145,d=1.55;
  return {name:'Continuing Education porch column',poly:[continuingEducationPoint(s-half,d-half),continuingEducationPoint(s+half,d-half),continuingEducationPoint(s+half,d+half),continuingEducationPoint(s-half,d+half)]};
});
