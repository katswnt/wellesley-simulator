export const walkingClearance=.35;

export function edgeDistance(poly,x,z) {
  let d=Infinity;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const a=poly[j],b=poly[i],dx=b[0]-a[0],dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
    d=Math.min(d,(x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2);
  }
  return Math.sqrt(d);
}
