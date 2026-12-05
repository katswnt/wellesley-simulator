// The photographed fork by the Founders lot. Keep the surveyed path axes;
// the darker flagstones, concrete and asphalt are local to the junction.
export const chapelDellFork=[16.1,112.5];
export const chapelDellTree=[20.45,108.24,4.60,2.32,2.02,26,1.15,.49,-.20,.15];
export const chapelDellPlanting='Chapel Lawn–Dell fork';
export const chapelDellMulch=[
  [[14.97,110.5],[13.34,110.05],[10.54,108.94],[9.7,108.11],[9.9,106.83],
    [11.25,104.98],[13.15,103.95],[14.8,104.31],[15.59,105.98],[15.33,108.08]],
  [[18.18,110.45],[18.0,108.85],[18.23,106.87],[19.17,105.32],[21.48,104.95],
    [22.4,106.60],[22.25,108.15],[21.08,110.22],[19.42,111.41]]
];

const looks={
  flagstone:{flagstone:true,top:'#8f989b',edge:'#8b8e84'},
  concrete:{top:'#b8b8ae',edge:'#a09e90'},
  asphalt:{top:'#83888b',edge:'#b5b5aa'}
};

export function chapelDellPaving(path,a,b){
  if(Math.min(a[0],b[0])>37||Math.max(a[0],b[0])< -4||
     Math.min(a[1],b[1])>131||Math.max(a[1],b[1])<94)return null;
  if(path.osmWay===479430734)return looks.flagstone;
  if(path.osmWay===9335489||path.kind==='service'&&path.points[0][0]===21.7&&path.points[0][1]===121.7)return looks.asphalt;
  if(path.kind==='footway'&&path.points.some(([x,z])=>x===chapelDellFork[0]&&z===chapelDellFork[1]))return looks.concrete;
  return null;
}

export function chapelDellBlend(x,z){
  return Math.max(0,Math.min(1,(17-Math.hypot(x-chapelDellFork[0],z-chapelDellFork[1]))/6));
}
