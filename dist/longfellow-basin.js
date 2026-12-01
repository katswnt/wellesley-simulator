// Adam DeTour’s 2026 photograph: https://magazine.wellesley.edu/issues/summer-2026/reimagined
// Basin history and 1970s view: https://www1.wellesley.edu/sites/default/files/assets/departments/libraryandtechnology/files/folspring07.pdf#page=5
// Coordinates start at Clapp's north-west corner. U runs south along the
// measured 1975 west wall and V runs out across the water toward the lawn.
// The 2025 orthophoto and ground returns constrain the arc to about a metre.
const ax=-123.6,az=151.9,edge=Math.hypot(-11.8,33.4),ux=-11.8/edge,uz=33.4/edge;
const cu=19.3,cv=3.35,ru=14.0,rv=15.15,back=.04;
const first=Math.asin((back-cv)/rv),last=Math.PI-first,segments=44;
const world=(u,v)=>[ax+ux*u-uz*v,az+uz*u+ux*v];
const rim=(angle,offset=0)=>[cu+(ru+offset)*Math.cos(angle),cv+(rv+offset)*Math.sin(angle)];
const plan=Array.from({length:segments+1},(_,i)=>rim(first+(last-first)*i/segments));
export const longfellowBasinOutline=plan.map(([u,v])=>world(u,v));
export const longfellowFountainCenter=world(cu,8);
const fountain={name:'Longfellow Fountain',x:longfellowFountainCenter[0],z:longfellowFountainCenter[1]};

function insideWestArc(x,z,bank){
  if(x< -151-bank||x> -121+bank||z<150-bank||z>188+bank)return false;
  const dx=x-ax,dz=z-az,u=dx*ux+dz*uz,v=-dx*uz+dz*ux;
  return v>=0&&((u-cu)/(ru+bank))**2+((v-cv)/(rv+bank))**2<1;
}

export function longfellowBasinContains(x,z){
  return insideWestArc(x,z,0);
}

// Identify the pool from the lawn immediately beside its curved rim. The
// straight side of the pool is Clapp's wall; the label stops at that wall.
export function nearbyLongfellowFountain(x,z){
  return insideWestArc(x,z,5)?fountain:null;
}

export const longfellowBasinFrame={ax,az,ux,uz,cu,cv,back,first,last,segments,plan,world,rim};
