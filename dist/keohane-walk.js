// Exterior Keohane entry court, from Alumnae parking to the field-house walk.
// OSM 1233235760 (covered footway) and its east continuation 1233235761.
// The two short roofed sections are separated by an open-air courtyard.
// Architectural Record, August 1987, photographs on printed pages 92–93.
const westX=-477.2,westZ=-238.4,length=Math.hypot(37,-1.3),dx=37/length,dz=-1.3/length;
export const keohaneBridges=[
  {lo:.2,hi:11.0,ceiling:51.55,outer:2.15,inner:8.71},
  {lo:32.0,hi:40.7,ceiling:49.62,outer:38.89,inner:34.36},
];
// The ground photo shows a regular flight below a paved upper court. Fit
// its risers to the survey's falling section, leaving the level court open.
export const keohaneStair={start:23.1,end:30.60,left:-2.02,right:.70};
const risers=[23.78,24.66,25.20,25.72,26.24,26.94,27.62,28.12,28.62,29.14,30.20];
export const keohanePavingLift=.081;
export function keohaneCourtPaving(x,z){
  if(x< -471||x> -441||z< -244||z> -235)return false;
  const [s,v]=keohaneStation(x,z);
  return s>=8.8&&s<=34.3&&v>=-1.45&&v<=1.45;
}
export function keohaneStairSections(ground){
  const {start,end,left,right}=keohaneStair;
  const survey=(s,v)=>{const [x,,z]=keohanePoint(s,0,v);return ground(x,z);};
  const join=s=>[survey(s,left)+keohanePavingLift,survey(s,right)+keohanePavingLift];
  const level=s=>Math.max(...join(s),survey(s,0)+keohanePavingLift)+.022;
  const high=level(start),low=level(end),rise=(high-low)/risers.length;
  const spans=risers.map((s,i)=>[i===0?start+.25:risers[i-1],s,high-i*rise,high-i*rise]);
  spans.unshift([start,start+.25,join(start),high]);
  spans.push([risers.at(-1),end-.18,low,low],[end-.18,end,low,join(end)]);
  const heights=y=>Array.isArray(y)?y:[y,y];
  return spans.map(([a,b,ya,yb])=>{
    const [al,ar]=heights(ya),[bl,br]=heights(yb);
    return [keohanePoint(a,al,left),keohanePoint(a,ar,right),keohanePoint(b,br,right),keohanePoint(b,bl,left)];
  });
}

// The single handrail follows the left stringer. Use the same posts and
// interpolated top for drawing and collision, including at the two landings.
export function createKeohaneRail(steps){
  const v=keohaneStair.left+.11,half=.035,posts=[];
  steps.forEach(([a,,,d],i)=>{
    if(i%3!==1&&i!==steps.length-2)return;
    const [s]=keohaneStation((a[0]+d[0])/2,(a[2]+d[2])/2);
    const bottom=(a[1]+d[1])/2;
    posts.push({s,bottom,top:bottom+.94});
  });
  const trace=posts.map(({s})=>{
    const [x,,z]=keohanePoint(s,0,v);
    return [x,z];
  });
  function guardTop(x,z){
    if(x< -455||x> -446||z< -243||z> -239)return -Infinity;
    const [s,across]=keohaneStation(x,z);
    // Match the handrail clearance on the Stone–Davis flight.
    if(Math.abs(across-v)>.23||s<posts[0].s-.23||s>posts.at(-1).s+.23)return -Infinity;
    const i=posts.findIndex(p=>p.s>=s);
    if(i<=0)return (i===0?posts[0]:posts.at(-1)).top+half;
    const a=posts[i-1],b=posts[i];
    return a.top+(b.top-a.top)*(s-a.s)/(b.s-a.s)+half;
  }
  return {posts,trace,v,half,guardTop};
}
export const keohaneHalfWidth=1.76;
export const keohaneCoveredTraces=keohaneBridges.map(b=>[b.outer,b.inner].map(s=>{
  const [x,,z]=keohanePoint(s,0,0);return [x,z];
}));
export function keohanePoint(s,y,v){return [westX+s*dx-v*dz,y,westZ+s*dz+v*dx];}
export function keohaneStation(x,z){return [(x-westX)*dx+(z-westZ)*dz,-(x-westX)*dz+(z-westZ)*dx];}
export function keohanePassage(x,z,feet=-Infinity){
  if(x< -478||x> -435.9||z< -242.8||z> -235.7)return false;
  const [s,v]=keohaneStation(x,z);
  if(Math.abs(v)>keohaneHalfWidth-.34)return false;
  return keohaneBridges.some(b=>s>b.lo&&s<b.hi&&feet<=b.ceiling-1.73);
}
