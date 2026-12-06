// South-facing corner entries from the owner's July 2017 Street View images.
// Positions and the depth of the recess are estimates within the mapped link;
// each stands behind the corner arch, at the centre of the end bay of the eight
// (see arcade() in quad-plan.js).
export const quadCornerPorches=[
  {buildingId:'cazenove-hall',station:-208.79},
  {buildingId:'pomeroy-hall',station:-159.43}
];
const outer=t=>-279.6+(t+185.7)*-.019;
export const cornerPoint=(t,d)=>[t+.019*d,outer(t)+d];
export function cornerLocal(x,z){const d=(z-outer(x))/(1+.019**2);return [x-.019*d,d];}
export function cornerHit(x,z){
  const [t,d]=cornerLocal(x,z);
  return quadCornerPorches.find(p=>Math.abs(t-p.station)<.88&&d>=-5.25&&d<=-2.65)??null;
}
export function cornerHeight(x,z,ground){
  const p=cornerHit(x,z);if(!p)return null;
  const [,d]=cornerLocal(x,z),base=ground(...cornerPoint(p.station,-2.65))+.025;
  return base+.16*Math.max(0,Math.min(3,Math.ceil((-d-2.65)/.56)));
}
export const cornerEntrances=quadCornerPorches.map(p=>({
  buildingId:p.buildingId,door:cornerPoint(p.station,-5.15),arrival:cornerPoint(p.station,-1.95),
  approachLabel:'Walk in through the Quad porch',approachOwns:(x,z)=>cornerHit(x,z)===p
}));
export const cornerStairPlans=quadCornerPorches.map(({station:t})=>[
  cornerPoint(t-.88,-2.65),cornerPoint(t+.88,-2.65),cornerPoint(t+.88,-5.25),cornerPoint(t-.88,-5.25)
]);
export const cornerTreads=quadCornerPorches.flatMap(({station:t})=>[-2.65,-3.21,-3.77].map(d=>[
  cornerPoint(t-.88,d),cornerPoint(t+.88,d)
]));
