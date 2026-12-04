// Spring 2025 MassGIS orthophotography locates the two dining roofs and the
// low connecting volume. The mapped 2009 dormitory outline omits the 1964 addition.
const circle=(x,z,r,n)=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n;
  return [x+r*Math.cos(a),z+r*Math.sin(a)];
});
export const diningRotundas=[
  {x:229.65,z:209.25,radius:7.23,roofY:47.15,base:43.16},
  {x:242.05,z:217.78,radius:7.46,roofY:46.74,base:42.45},
];
export const diningLink={poly:[[225.0,213.9],[232.7,210.5],[239.1,211.7],[240.0,218.2],[238.7,223.4],[232.9,230.0],[222.0,222.3]],roofY:46.18};
export const stoneDavisDiningBlocks=[...diningRotundas.map(({x,z,radius,roofY})=>({
  poly:circle(x,z,radius-.45,72),roofY
})),diningLink].map(block=>({...block,hall:'Stone-Davis Hall'}));

// The original directory point lies on the curved brick face. The photo
// shows seven shallow treads, a deep top landing and a rail on either side.
const portal=[203.87,216.704],length=Math.hypot(11.2,1.3);
const ux=11.2/length,uz=1.3/length;
const halfWidth=3.56,landing=1.24,run=.40,rise=.144,steps=7,front=landing+run*steps,apronEnd=front+10;
export function stoneDavisEntryPoint(u,d){
  return [portal[0]+ux*u+uz*d,portal[1]+uz*u-ux*d];
}
function local(x,z){
  if(x<198||x>212||z<201||z>218)return null;
  const dx=x-portal[0],dz=z-portal[1];
  return [dx*ux+dz*uz,dx*uz-dz*ux];
}
// Seven risers above the surveyed ground at the foot of the flight (43.15 m).
export const stoneDavisThreshold=44.16;
const tread=d=>stoneDavisThreshold-rise*Math.min(steps,Math.max(0,Math.ceil((d-landing)/run-1e-9)));
export function stoneDavisEntryHeight(x,z){
  const p=local(x,z);if(!p)return null;
  const [u,d]=p;
  return Math.abs(u)<=halfWidth&&d>=-.08&&d<=front?tread(d):null;
}
export function stoneDavisEntryBarrier(x,z,feet=-Infinity){
  const p=local(x,z);if(!p)return false;
  const [u,d]=p;
  return Math.abs(Math.abs(u)-(halfWidth-.10))<.23&&d>.13&&d<front+.06&&feet<tread(d)+.96;
}
export const stoneDavisApronHalfWidth=d=>halfWidth+.15+(d-front)*.12;
export function stoneDavisEntryPaving(x,z){
  const p=local(x,z);if(!p)return false;
  const [u,d]=p;
  if(d<-.08||d>apronEnd)return false;
  return Math.abs(u)<=(d<front?halfWidth:stoneDavisApronHalfWidth(d));
}
export const stoneDavisSteps={halfWidth,landing,run,rise,steps,front,apronEnd};


// The map surfaces use the same entry frame and stair dimensions as the 3D approach.
const cross=(d,w)=>[stoneDavisEntryPoint(-w,d),stoneDavisEntryPoint(w,d)];
export const stoneDavisEntryPavingPolys=[
  [...cross(-.08,halfWidth),...cross(front,halfWidth).reverse()],
  [...cross(front,stoneDavisApronHalfWidth(front)),...cross(apronEnd,stoneDavisApronHalfWidth(apronEnd)).reverse()]
];
export const stoneDavisEntryBounds=[198,201,212,218];
// Leave a narrow overlap under the slabs to hide the terrain edge at every
// mesh resolution. The cut stops at the road end of the concrete.
export const stoneDavisTerrainCut=`
  vec2 stoneDelta=p-vec2(${portal.join(',')});
  float stoneU=dot(stoneDelta,vec2(${ux.toFixed(9)},${uz.toFixed(9)}));
  float stoneD=dot(stoneDelta,vec2(${uz.toFixed(9)},${(-ux).toFixed(9)}));
  if(stoneD>.01&&stoneD<${(apronEnd-.06).toFixed(3)}&&
    abs(stoneU)<(stoneD<${front}? ${halfWidth-.045}: ${halfWidth+.105}+(stoneD-${front})*.12))discard;
`;

export const stoneDavisTreadLines=Array.from({length:steps},(_,i)=>cross(landing+run*i,halfWidth));
export const stoneDavisRailLines=[-halfWidth+.10,halfWidth-.10].map(u=>[
  stoneDavisEntryPoint(u,.40),stoneDavisEntryPoint(u,front)
]);
