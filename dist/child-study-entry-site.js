// Approximate entrance dimensions from the College's undated ground photo.
// The photo does not resolve surveyed riser heights or the route to the footway.
const a=[556,-260.8], len=Math.hypot(-8.3,1.4), ux=-8.3/len,uz=1.4/len;
export const studyPoint=(t,d)=>[a[0]+ux*t-uz*d,a[1]+uz*t+ux*d];
export const studyMid=len/2;
export const studyBase=ground=>ground(...studyPoint(studyMid,2.2));
export const studyRise=.72;
export const studyBands=Array.from({length:4},(_,i)=>({front:2.2-i*.4,back:2.6-i*.4,rise:(i+1)*.18}));
studyBands.push({front:-.65,back:1.0,rise:studyRise});
const local=(x,z)=>{const dx=x-a[0],dz=z-a[1];return [dx*ux+dz*uz,-dx*uz+dz*ux];};
export function studyHeight(x,z,ground){
  if(x<545||x>558||z< -265||z> -258)return null;
  const [t,d]=local(x,z);if(t<.75||t>len-.75)return null;
  const band=studyBands.find(b=>d>=b.front&&d<b.back);
  return band?studyBase(ground)+band.rise:null;
}
export function studyPaving(x,z){
  if(x<545||x>558||z< -265||z> -258)return false;
  const [t,d]=local(x,z);return t>=.45&&t<=len-.45&&d>=-.65&&d<=3.15;
}

export const studyPavingPlan=[[.27,3.15],[2*studyMid-.27,3.15],[2*studyMid-.27,-.65],[.27,-.65]].map(([t,d])=>studyPoint(t,d));
export const studyTreadPlan=studyBands.slice(0,4).map(b=>[studyPoint(.75,b.back),studyPoint(2*studyMid-.75,b.back)]);
