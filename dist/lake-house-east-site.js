import {geo} from './map-data.js';

// The east-road doorway in the July 2017 panorama (281° from
// 42.2924866,-71.3097493). The College's separate access pin stays where mapped.
export const lakeHouseEastWall=1;
const [a,b]=geo.buildings[50].poly.slice(lakeHouseEastWall,lakeHouseEastWall+2);
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
export const lakeHouseEastStation=(77.48-a[1])/uz;
const x0=a[0]+lakeHouseEastStation*ux,z0=a[1]+lakeHouseEastStation*uz;
export const lakeHouseEastPoint=(s,d=0)=>[x0+s*ux+d*uz,z0+s*uz-d*ux];
const local=(x,z)=>[(x-x0)*ux+(z-z0)*uz,(x-x0)*uz-(z-z0)*ux];

const half=1.24,covered=2.42,lengthToRoad=7.16;
const widthAt=d=>half+Math.max(0,d-covered)*.072;
const portalDoor=lakeHouseEastPoint(0),arrival=lakeHouseEastPoint(0,3.2);
export const lakeHouseEastPortal={door:portalDoor,arrival,walkInDepth:.92};
export const lakeHouseEastPorch={half,covered};
export const lakeHouseEastRails=[-1,1].map(dir=>[.11,covered-.10].map(d=>lakeHouseEastPoint(dir*(half-.10),d)));
// Low leaf masses on both sides of the east apron. Keep the nearest leaves
// outside the paving and likewise leave the existing mature trees in place.
export const lakeHouseEastPlanting=[
  [-2.08,.78,.63,.74,.36],[-2.63,1.54,.81,.72,.42],[-2.36,2.51,.74,.62,.31],
  [-2.52,3.36,.64,.69,.32],[-3.02,2.89,.79,.91,.44],[2.59,1.57,.72,.74,.38],
  [2.24,2.65,.63,.62,.44],[2.62,3.43,.75,.69,.33],[2.87,4.15,.72,.72,.40],
  [3.05,.92,.91,.67,.57],[3.52,2.11,.86,.65,.44]
].map(([s,d,...shape])=>[...lakeHouseEastPoint(s,d),...shape]);
export const lakeHouseEastPlan=[
  lakeHouseEastPoint(-half),lakeHouseEastPoint(half),
  lakeHouseEastPoint(half,covered),lakeHouseEastPoint(widthAt(lengthToRoad),lengthToRoad),
  lakeHouseEastPoint(-widthAt(lengthToRoad),lengthToRoad),lakeHouseEastPoint(-half,covered)
];
const near=(x,z)=>x>-357.4&&x< -349.3&&z>75.6&&z<79.9;
function pavingDepth(x,z){
  if(!near(x,z))return null;
  const [s,d]=local(x,z);
  return d>=-1e-8&&d<=lengthToRoad+1e-8&&Math.abs(s)<=widthAt(d)+1e-8?Math.max(0,d):null;
}
export function lakeHouseEastPaving(x,z){return pavingDepth(x,z)!==null;}

export function lakeHouseEastGuard(x,z,feet=-Infinity){
  if(!near(x,z))return false;
  const [s,d]=local(x,z);
  return feet<45.74&&d>=.02&&d<=covered+.15&&Math.abs(Math.abs(s)-(half-.10))<.32;
}

export function createLakeHouseEastApproach(ground){
  const sill=ground(...lakeHouseEastPoint(0,covered+.30))+.045;
  function height(x,z){
    const d=pavingDepth(x,z);
    if(d===null)return null;
    if(d<=covered)return sill;
    const blend=Math.min(1,(d-covered)/1.65),road=ground(x,z)+.058;
    return sill+(road-sill)*blend;
  }
  function rows(){
    const depths=[0,covered,...Array.from({length:13},(_,i)=>covered+(lengthToRoad-covered)*(i+1)/13)];
    return depths.map(d=>Array.from({length:9},(_,i)=>{
      const [x,z]=lakeHouseEastPoint((i/4-1)*widthAt(d),d);
      return [x,height(x,z),z];
    }));
  }
  return {sill,height,rows};
}
