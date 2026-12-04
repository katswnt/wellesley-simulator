// The portico is measured from the street-facing edge of structure 215978_893380.
// Coordinates and tread levels are shared by the 3D walk and the canvas map.
const origin=[-56,277.87], along=[-7.73,3.68];
const length=Math.hypot(...along), ux=along[0]/length, uz=along[1]/length;
export const zetaPoint=(x,z)=>[origin[0]+ux*x-uz*z,origin[1]+uz*x+ux*z];
export const zetaLocal=(x,z)=>{
  const dx=x-origin[0],dz=z-origin[1];
  return [dx*ux+dz*uz,-dx*uz+dz*ux];
};
// The survey's ground returns on the landing itself read 38.6 to 38.7 m; the two
// risers below it are kept. On the 15 m grid the landing had been set at 38.27 m.
export const zetaTreads=[
  {front:-1.55,back:-.93,top:38.41},
  {front:-.93,back:-.32,top:38.55},
  {front:-.32,back:1.83,top:38.68}
];
export const zetaTreadLines=zetaTreads.map(({front})=>[zetaPoint(-.18,front),zetaPoint(8.74,front)]);
export const zetaPath=[zetaPoint(3.73,-7),zetaPoint(4.83,-7),zetaPoint(4.83,-1.55),zetaPoint(3.73,-1.55)];
export function zetaStepHeight(x,z){
  const [u,v]=zetaLocal(x,z);
  if(u<-.18||u>8.74)return null;
  return zetaTreads.find(t=>v>=t.front&&v<t.back)?.top??null;
}
export function zetaPorticoPassage(x,z){
  const [u,v]=zetaLocal(x,z);
  return u>=3.12&&u<=5.44&&v>=-1.62&&v<=1.85;
}
