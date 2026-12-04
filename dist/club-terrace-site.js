// A conservative core of the photographed lakeside terrace, against the
// central glazed wall. Tree cover obscures the full outside edge in 2025;
// this does not assert a door location or a connection to another path.
const origin=[329.9,375.3],edge=[6.2,27],length=Math.hypot(...edge);
const u=[edge[0]/length,edge[1]/length],out=[-u[1],u[0]];
export const clubTerracePoint=(s,d)=>[origin[0]+s*u[0]+d*out[0],origin[1]+s*u[1]+d*out[1]];
export const clubTerraceCore=[[5,0],[22,0],[22,4],[5,4]].map(p=>clubTerracePoint(...p));

// Fine cells follow the playable terrain; brick bands are visible in both
// ground photographs. Their precise spacing is an approximation.
export function addClubTerrace(batch,ground){
  const at=(s,d,lift)=>{const [x,z]=clubTerracePoint(s,d);return [x,ground(x,z)+lift,z];};
  const quad=(s,t,d,e,color,lift)=>batch.quad(at(s,d,lift),at(t,d,lift),at(t,e,lift),at(s,e,lift),color);
  for(let s=5;s<22;s+=1)for(let d=0;d<4;d+=1)quad(s,Math.min(s+1,22),d,Math.min(d+1,4),'#9a978b',.035);
  for(const s of [9,14,19])for(let d=0;d<4;d+=1)quad(s-.09,s+.09,d,Math.min(d+1,4),'#925b4e',.047);
}
