// Everyone who opens the same link arrives at the same point, so a second visitor would be drawn
// inside the first. If somebody already stands within `near` metres, this picks the nearest free
// spot on a few small rings around the arrival point: first a step to either side, then behind,
// then the diagonals, then a little further out. `free` is the game's own test of where an explorer
// may stand (walkable, dry, clear of walls). The order is fixed, so the same place gives the same answer.
export const nearVisitor=1.5;
const rings=[2,3,4.5];
const turns=[Math.PI/2,-Math.PI/2,Math.PI,3*Math.PI/4,-3*Math.PI/4,Math.PI/4,-Math.PI/4,0];

// {x, z} to step to, or null when nobody is in the way or there is nowhere free to go.
export function clearSpot({x,z,facing=0},others,free,near=nearVisitor){
  const crowded=(px,pz)=>others.some(o=>Math.hypot(o.x-px,o.z-pz)<near);
  if(!crowded(x,z))return null;
  for(const r of rings)for(const turn of turns){
    const a=facing+turn,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
    if(!crowded(px,pz)&&free(px,pz))return {x:px,z:pz};
  }
  return null;
}
