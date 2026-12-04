import {geo} from './map-data.js';

const [start,corner,end]=geo.buildings[46].poly.slice(4,7);
export function davisFacade(index){
  const [a,b]=index===4?[start,corner]:[corner,end];
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const tx=(b[0]-a[0])/length,tz=(b[1]-a[1])/length;
  return {length,point:(station,out=0)=>[a[0]+tx*station-tz*out,a[1]+tz*station+tx*out]};
}

export const davisDoorStation=4.60;
const signedFace=davisFacade(4);
export const davisPublicEntrance={
  door:signedFace.point(davisDoorStation),
  arrival:signedFace.point(davisDoorStation,3.20)
};

// Only the exterior floor under the projected gallery is walkable. Keep
// both the glass and the upper gallery above the soffit solid.
const tx=(corner[0]-start[0])/signedFace.length,tz=(corner[1]-start[1])/signedFace.length;
export function davisEntrancePassage(x,z,feet=-Infinity){
  if(x< -148.5||x> -140.40||z< -53||z> -39.0||feet>49.45)return false;
  const dx=x-start[0],dz=z-start[1];
  const along=dx*tx+dz*tz,out=-dx*tz+dz*tx;
  return along>=2.1&&along<=11.18&&out>=.39&&out<=3.65;
}
