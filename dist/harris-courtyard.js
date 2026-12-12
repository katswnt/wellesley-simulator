// Paved garden walks trace the spring 2025 MassGIS aerial. The drive and
// the separate footway through Green Hall have their own source records.
export function harrisCourtyardWalk({kind,points}) {
  if(kind!=='footway'||points.length<2)return false;
  const [x,z]=points[0], [endX,endZ]=points.at(-1);
  return (x===25.7&&z===27.4&&endX===42.3&&endZ===-4.4)
    || (x===33.5&&z===11.2&&endX===43.3&&endZ===41.8);
}

// The seat form comes from the College's garden photograph. Its position
// is approximate, on the lawn side of the east walk.
export const harrisStoneSeat={x:52.2,z:15.3,length:1.87,depth:.49,angle:Math.atan2(31.2,17.4)};

// Low shrub groups on planted edges visible in the aerial. Keep the middle
// of the lawn and the two service drives open.
export const harrisPlanting=[
  [61.0,8.5,.85,.76,.70], [60.0,10.3,.91,.91,.96], [59.2,12.4,.77,.84,.66],
  [57.7,15.2,.86,.75,.69], [56.6,17.5,.92,.88,.84], [55.3,19.8,.95,.95,.85],
  [54.2,22.2,.78,.85,.55], [53.6,24.0,.72,.74,.63], [52.4,26.4,.79,.79,.64],
  [51.6,28.3,.72,.81,.52], [50.5,30.2,.85,.73,.61],
  [31.1,26.7,.89,.85,.67], [32.3,28.2,.81,.77,.58], [34.6,30.1,.82,.76,.73],
  [46.2,-5.2,.70,.75,.63], [48.0,-4.0,.75,.70,.57], [50.7,-2.7,.78,.67,.70],
  [52.4,-1.9,.86,.79,.74], [54.4,-.7,.83,.82,.62]
];

// Plant the steep strip between the Harris walk and the lower drive in the
// local tangent plane. A horizontal crown sat halfway out of the bank.
// Each pair of lower sprays roots separately, following changes in grade.
export function harrisShrubs(row,ground){
  const [x,z,rx,rz,height]=row;
  function slope(u,v){
    const dx=ground(u+.3,v)-ground(u-.3,v),dz=ground(u,v+.3)-ground(u,v-.3);
    return [Math.atan2(-dz,dx),Math.atan(Math.hypot(dx,dz)/.6)];
  }
  const [angle,tilt]=slope(x,z);
  if(tilt<.48)return null;
  return [[0,0,1],[.4,.46,.72],[-.36,-.56,.82]].map(([d,t,size])=>{
    const u=x+rx*(Math.cos(angle)*d+Math.sin(angle)*t);
    const v=z+rz*(-Math.sin(angle)*d+Math.cos(angle)*t);
    const [yaw,pitch]=slope(u,v);
    const thickness=height*size*.66;
    return [u,ground(u,v)+thickness*.42,v,rx*size*1.14,thickness,rz*size,yaw,pitch];
  });
}
