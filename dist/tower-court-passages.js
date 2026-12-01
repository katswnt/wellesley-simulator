// 2025 MassGIS orthophoto and OSM ways 516403407 (service drive) and
// 1205665101 (Claflin garden footway). Widths and arch profiles are estimates.
export const towerPassageLines=[
  [[-272.9,36.7],[-269.5,37.1],[-267,36.2]],
  [[-297.6,74.3],[-296.4,82.4]]
];
export const towerBasin=[-269.78,32.99];
const cs=.99960823,sn=.02798903;
export const towerPlan=(u,v)=>[-270+u*cs-v*sn,41+u*sn+v*cs];
// The screened door is recessed in the rear wall of the porte cochère. Its
// narrow approach starts after the 4.5 m paved vehicle crossing.
export const towerRearDoor={door:towerPlan(0,-1.27),arrival:towerPlan(0,-4.47),walkInDepth:.40};
const local=(x,z)=>[(x+270)*cs+(z-41)*sn,-(x+270)*sn+(z-41)*cs];
export function archRise(side,half,spring,rise){
  const u=Math.min(1,Math.abs(side)/half);
  return spring+rise*Math.sqrt(Math.max(0,1-u*u))*(1-.26*u);
}
export function makeTowerPassages(ground=()=>0){
  const points=towerPassageLines[1],half=1.47;
  const stations=points.map(([x,z])=>({x,z,base:ground(x,z)}));
  const [a,b]=stations,length=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
  const clearance=side=>archRise(side,half,2.21,1.14);
  const foot={half,stations,segments:[{a,b,length,dx,dz}],clearance};
  function canPass(x,z,feet=-Infinity){
    if(x< -301||x> -265||z<30.5||z>84)return false;
    if(x>-275&&x< -265&&z<42){
      const [u,v]=local(x,z),lane=v+4.21;
      if(Math.abs(u)<3.78&&Math.abs(lane)<2.47-.20&&feet+1.45<ground(x,z)+archRise(lane,2.47,2.39,1.26))return true;
      // Step from the covered drive to the doorway at the back of the porch.
      if(Math.abs(u)<1.07&&v>-4.45&&v< -1.38&&feet+1.45<ground(x,z)+3.45)return true;
      return false;
    }
    const along=(x-a.x)*dx+(z-a.z)*dz,side=(x-a.x)*dz-(z-a.z)*dx;
    if(along<-.61||along>length+.61||Math.abs(side)>half-.20)return false;
    const y=a.base+(b.base-a.base)*Math.max(0,Math.min(1,along/length));
    return feet+1.45<y+clearance(side);
  }
  return {foot,canPass};
}
