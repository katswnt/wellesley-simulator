export function foot(x,z,a,b) {
  const dx=b[0]-a[0], dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
  return [a[0]+t*dx,a[1]+t*dz];
}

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

export function triangleFanHeight(x,z,face){
  const [ax,ay,az]=face[0];
  for(let i=1;i+1<face.length;i++){
    const [bx,by,bz]=face[i],[cx,cy,cz]=face[i+1];
    const dx=x-ax,dz=z-az,den=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
    if(Math.abs(den)<1e-9)continue;
    const u=(dx*(cz-az)-dz*(cx-ax))/den,v=((bx-ax)*dz-(bz-az)*dx)/den;
    if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return ay+u*(by-ay)+v*(cy-ay);
  }
  return null;
}
