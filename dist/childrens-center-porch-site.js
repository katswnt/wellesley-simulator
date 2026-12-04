import {walkLift} from './pavement-dimensions.js';

// Estimated outer porch supports; the center remains open.
export const childrensCenterPorchPiers=[528.65,535.65].map(x=>({
 name:'Children’s Center porch post',
 poly:[[x-.22,-201.58],[x+.22,-201.58],[x+.22,-201.22],[x-.22,-201.22]]
}));
export const porchRailX=[529.43,535.27];
export const porchRailHeadZ=-201.50,porchRailFootZ=-204.10;
export function porchRailTop(z){
  const t=Math.max(0,Math.min(1,(z-porchRailHeadZ)/(porchRailFootZ-porchRailHeadZ)));
  return 52.50-1.02*t;
}
export function childrensCenterGuardTop(x,z){
  if(z<porchRailFootZ-.25||z>porchRailHeadZ+.25)return -Infinity;
  return porchRailX.some(rail=>Math.abs(x-rail)<.29)?porchRailTop(z):-Infinity;
}

// The operator’s photo shows asphalt across the foot of the entire stair.
// The first cross-section meets the bisector of the existing 2.2 m path
// at its last bend. Width and flare between the photographed ends are estimates.
export const childrensWalkRows=[
  [[530.327,-211.644],[532.473,-211.156]],
  [[530.00,-209.25],[532.63,-209.25]],
  [[529.60,-206.70],[534.05,-206.70]],
  [[529.35,-204.50],[535.35,-204.50]]
];
export const childrensWalkPlan=[
  ...childrensWalkRows.map(row=>row[0]),
  ...childrensWalkRows.map(row=>row[1]).reverse()
];
export function isChildrensWalkEnd(a,b){
  return a[0]===531.4&&a[1]===-211.4&&b[0]===530.7&&b[1]===-197.1;
}
export function addChildrensWalk(batch,surface,ground){
  const point=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  let previous;
  for(let row=0;row<childrensWalkRows.length-1;row++){
    const [left,right]=childrensWalkRows[row],[nextLeft,nextRight]=childrensWalkRows[row+1];
    const slices=Math.ceil(Math.max(nextLeft[1]-left[1],nextRight[1]-right[1])/.5);
    for(let i=row?1:0;i<=slices;i++){
      const a=point(left,nextLeft,i/slices),b=point(right,nextRight,i/slices);
      const edge=Math.min(1,(-204.50-a[1])/.8);
      const vertices=Array.from({length:7},(_,j)=>{
        const t=j/6,[x,z]=point(a,b,t);
        // At the toe use the very same plane as the last stair section.
        const seam=ground(...a)*(1-t)+ground(...b)*t+.025;
        const y=seam*(1-edge)+(ground(x,z)+walkLift)*edge;
        return [x,y,z];
      });
      if(previous)for(let j=0;j<6;j++){
        const face=[previous[j],previous[j+1],vertices[j+1],vertices[j]];
        batch.quad(...face,'#888680');surface.quad(...face);
      }
      previous=vertices;
    }
  }
}
export const childrensCenterTreeClearance=(x,z,margin=0)=>x>=529.35-margin&&x<=535.35+margin&&z>=-204.50-margin&&z<=-201.40+margin;
export function childrensCenterPierBarrier(x,z,margin=0){
 return childrensCenterPorchPiers.some(({poly})=>x>=poly[0][0]-margin&&x<=poly[1][0]+margin&&z>=poly[0][1]-margin&&z<=poly[2][1]+margin);
}
