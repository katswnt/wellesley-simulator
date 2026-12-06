// Dower Hall's west gable porch, located from the surveyed building outline.
// The 2017 College residence photo shows the balcony, lower landing and short
// front stairs; the small rises are visual estimates rather than surveyed grades.
import {geo} from './map-data.js';

const poly=geo.buildings[70].poly,a=poly[7],b=poly[0];
const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
const nx=uz,nz=-ux;
// The 2017 photograph puts the door and its stair under the gable peak,
// which the October 2025 survey places half way along the wall. The porch
// and balcony stop about 2.2 m south of the door and run on to the north
// corner (photo estimate). center is the door; from/to bound the deck.
const center=len*.50,from=center-2.2,to=len-.25;
export const dowerPorch={center,from,to,width:to-from,depth:2.35,stairWidth:2.4,stairFront:3.23,rise:.24};
export function dowerPorchPoint(t,d){return [a[0]+t*ux+d*nx,a[1]+t*uz+d*nz];}
export function dowerPorchLocal(x,z){
  const dx=x-a[0],dz=z-a[1];return [dx*ux+dz*uz,dx*nx+dz*nz];
}
// Anchor the lowest tread to the approach, where the coarse terrain rises
// slightly toward the walk; otherwise the terrain hides the lower step.
export function dowerPorchBase(ground){return ground(...dowerPorchPoint(dowerPorch.center,dowerPorch.stairFront))+.01;}
function band(t,d){
  const {center,from,to,depth,stairWidth,stairFront,rise}=dowerPorch;
  if(t>=from&&t<=to&&d>=0&&d<=depth)return rise;
  if(t<center-stairWidth/2||t>center+stairWidth/2||d<depth||d>stairFront)return null;
  return d<depth+.44?rise*.5:0;
}
export function dowerPorchHeight(x,z,ground){
  const amount=band(...dowerPorchLocal(x,z));
  return amount===null?null:dowerPorchBase(ground)+amount;
}
export function dowerPorchPaving(x,z){return band(...dowerPorchLocal(x,z))!==null;}
export function dowerPorchBarrier(x,z,feet=-Infinity,ground){
  const [t,d]=dowerPorchLocal(x,z),{center,from,to,depth,stairWidth,rise}=dowerPorch;
  const side=d>=.12&&d<=depth+.10&&(Math.abs(t-from)<.16||Math.abs(t-to)<.16);
  const front=d>=depth-.15&&d<=depth+.10&&Math.abs(t-center)>stairWidth/2&&t>from-.15&&t<to+.15;
  return (side||front)&&(!ground||feet<dowerPorchBase(ground)+rise+.80);
}
const rect=(l,r,a,b)=>[dowerPorchPoint(l,a),dowerPorchPoint(r,a),dowerPorchPoint(r,b),dowerPorchPoint(l,b)];
export const dowerPorchMap=[
  rect(dowerPorch.from,dowerPorch.to,0,dowerPorch.depth),
  rect(dowerPorch.center-dowerPorch.stairWidth/2,dowerPorch.center+dowerPorch.stairWidth/2,dowerPorch.depth,dowerPorch.stairFront)
];
export const dowerPorchTreads=[dowerPorch.depth,dowerPorch.depth+.44].map(d=>[
  dowerPorchPoint(dowerPorch.center-dowerPorch.stairWidth/2,d),dowerPorchPoint(dowerPorch.center+dowerPorch.stairWidth/2,d)
]);
