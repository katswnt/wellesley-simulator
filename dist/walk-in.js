export const thresholdDepth=portal=>portal.walkInDepth??1.42;

// Test movement in the doorway's local coordinates. A nearby walker can pass
// along the wall without being pulled inside, or stop on the path to read a sign.
export function crossesThreshold(portal,previous,current){
  if(!portal||portal.exteriorOnly||!previous||current.move!=='ground')return false;
  const dx=current.x-previous.x,dz=current.z-previous.z;
  if(dx*dx+dz*dz>16)return false;
  const [x,z]=portal.door,[ax,az]=portal.arrival;
  const distance=Math.hypot(ax-x,az-z);
  if(distance<.01)return false;
  const nx=(ax-x)/distance,nz=(az-z)/distance;
  const oldDepth=(previous.x-x)*nx+(previous.z-z)*nz;
  const depth=(current.x-x)*nx+(current.z-z)*nz;
  // Trigger just outside the collider, including a frame that ends at the wall.
  if(depth<-.25||depth>thresholdDepth(portal)||oldDepth-depth<.018)return false;
  return Math.abs((current.x-x)*nz-(current.z-z)*nx)<=1.22;
}
