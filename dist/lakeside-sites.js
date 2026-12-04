import {dayOf} from './season.js';

// The mapped deck centerlines and the Paulson Initiative's exterior photographs
// place these three stops. Planting boundaries and individual timbers are schematic.
const paintshopWays=new Set([43840572,43840575]);
const spoonholderWays=new Set([1383060250,1383060251,1383060252]);
export const isPaintshopBoardwalk=path=>paintshopWays.has(path.osmWay);
export const isSpoonholder=path=>spoonholderWays.has(path.osmWay);
export const spoonholderWidth=3.05;
// The south edge of the planting follows the uphill verge of the shore
// footway. The lawn on the lake side is visible in the College spring photo.
export const daffodilHill=[
  [157,276],[171,261],[190,256],[213,260],[228,274],
  [232,287],[221,305],[210,320],[192,311.1],[176,301.3],[160,289]
];

// The College's spring photograph shows flowers on this slope. The August
// photograph shows grasses. Use the same display window in both renderers.
const bloomStart=(dayOf(4,1)-1)/365,bloomEnd=(dayOf(5,16)-1)/365;
export const daffodilsInBloom=progress=>progress>=bloomStart&&progress<bloomEnd;

export function spoonholderLayout(path){
  const [a,b]=path.points;
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;
  const half=spoonholderWidth/2;
  const point=(s,v)=>[a[0]+ux*s-uz*v,a[1]+uz*s+ux*v];
  const polygon=[point(0,-half),point(length,-half),point(length,half),point(0,half)];
  function railAt(x,z){
    const px=x-a[0],pz=z-a[1],s=px*ux+pz*uz,v=Math.abs(-px*uz+pz*ux);
    return s>.20&&s<length+.26&&v<half+.3&&
      (v>half-.44||s>length-.44);
  }
  return {a,b,length,half,point,polygon,railAt};
}

export function spoonholderLayouts(paths){
  return paths.filter(isSpoonholder).map(spoonholderLayout);
}
