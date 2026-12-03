// Ring edge 4 of mapped footprint 60, the College photograph's entrance side.
const origin=[-86.1,293.5],along=[-5.7,3.1],length=Math.hypot(...along);
const u=[along[0]/length,along[1]/length],out=[u[1],-u[0]];
export const continuingEducationPoint=(s,d)=>[origin[0]+u[0]*s+out[0]*d,origin[1]+u[1]*s+out[1]*d];
export const continuingEducationStations=len=>[.34,len*.28,len*.72,len-.34];
export const continuingEducationColumns=continuingEducationStations(length).map((s,i)=>{
  const half=i===0||i===3?.15:.145,d=1.55;
  return {name:'Continuing Education porch column',poly:[continuingEducationPoint(s-half,d-half),continuingEducationPoint(s+half,d-half),continuingEducationPoint(s+half,d+half),continuingEducationPoint(s-half,d+half)]};
});
