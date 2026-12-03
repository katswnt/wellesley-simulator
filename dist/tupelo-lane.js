export const tupeloLaneName='Tupelo Lane';

// The College's printable campus map names the road past the society houses.
export const tupeloLane=geo=>geo.paths.find(way=>way.osmWay===9335489);

// The point of a polyline nearest (x,z): metres along it, and the gap to it.
export function nearestOn(points,x,z) {
  let best={s:0,gap:Infinity,x:points[0][0],z:points[0][1]},along=0;
  for(let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    if(!length)continue;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(length*length)));
    const px=ax+dx*t,pz=az+dz*t,gap=Math.hypot(x-px,z-pz);
    if(gap<best.gap)best={s:along+length*t,gap,x:px,z:pz};
    along+=length;
  }
  return best;
}

export function nearbyTupeloLane(geo,x,z) {
  const lane=tupeloLane(geo);
  if(!lane?.points.length)return null;
  const point=nearestOn(lane.points,x,z);
  return point.gap<=(lane.width||4)/2+2?{name:tupeloLaneName,x:point.x,z:point.z}:null;
}
