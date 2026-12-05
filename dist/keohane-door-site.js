// The 2009 College report and campus-map photo show door 2 above the east
// court stair. Its roof registers to the spring 2025 MassGIS aerial.
const x=-460.65,z=-245.04,angle=-.067,ux=Math.cos(angle),uz=Math.sin(angle);
export const keohaneDoorWidth=6.35,keohaneDoorFront=1.72;
export function keohaneDoorPoint(u,v){
  return [x+ux*u-uz*v,z+uz*u+ux*v];
}
const rect=(u,v,r,b)=>[[u,v],[r,v],[r,b],[u,b]].map(p=>keohaneDoorPoint(...p));
export const keohaneDoorPlan=rect(0,-.22,keohaneDoorWidth,keohaneDoorFront-.11);
export const keohanePlanter=rect(-4.25,-.96,-.42,.90);
export const keohaneDoorHull={name:'',poly:keohaneDoorPlan};
const center=3;
export const keohaneDoor2={
  door:keohaneDoorPoint(center,keohaneDoorFront-.10),
  arrival:keohaneDoorPoint(center,keohaneDoorFront+2.55),
  walkInDepth:.55,
  approachLabel:'Enter from the upper court at door 2',
};
export const keohaneDoorTree=[...keohaneDoorPoint(-2.30,.00),5.25,2.12,1.65,23,1.4,1.9,.17,.14];
export const keohanePlanterHeight=.42;
