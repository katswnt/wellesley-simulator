// The public north entrance. The five stone treads rise from the drive to the
// covered landing visible in the College's Weaver House photograph.
// The sill is five risers above the surveyed drive at the foot (42.65 m).
export const weaverEntry={sill:43.40,front:2.8,landingFront:.3,tread:.5,rise:.15,count:5,
  stairLeft:1.79,stairRight:5.25,landingLeft:1.65,landingRight:5.11,
  door:[263.56,283.10],arrival:[263.62,278.25]};

// The front stair occupies the centre of the porch. The mapped access pin is
// east of this aisle and continues to own its own separate visit target.
export function onWeaverFrontSteps(x,z){
  const dx=6.9,dz=.1,len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
  const t=(x-260.2)*ux+(z-281.4)*uz;
  const d=-(x-260.2)*uz+(z-281.4)*ux;
  return t>2.08&&t<4.68&&d> -3.25&&d<1.27;
}

// t runs east along the porch front; d runs south into the house.
export function weaverEntryHeight(t,d){
  const e=weaverEntry;
  if(t>=e.stairLeft&&t<=e.stairRight&&d>=-e.front&&d< -e.landingFront){
    const step=Math.min(e.count-1,Math.floor((e.front+d)/e.tread));
    return e.sill-(e.count-step)*e.rise;
  }
  if(t>=e.landingLeft&&t<=e.landingRight&&d>=-e.landingFront&&d<=2.92)return e.sill;
  return null;
}
