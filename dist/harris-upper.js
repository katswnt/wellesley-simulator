// The garden turns through an almost square corner on its way down to the
// covered Harris stair. The survey drops 2.6 m here, but a cell is wider
// than the walk. The two flight lengths and a level, 1.8 m square landing
// determine these estimated treads, not the elevation of each DEM triangle.
const unit=1/Math.sqrt(5);
const at=(s,t)=>[45+(2*s-t)*unit,38.4+(s+2*t)*unit];
const incoming=s=>[at(s,.9),at(s,-.9)];
const outgoing=t=>[at(-.9,t),at(.9,t)];
const between=(a,b,i,n)=>a+(b-a)*i/n;
const upper=Array.from({length:5},(_,i)=>incoming(between(-1.94,-.9,i,4)));
const lower=Array.from({length:12},(_,i)=>outgoing(between(.9,3.66,i,11)));
export const harrisUpperTreadLines=[...upper.slice(0,-1),...lower.slice(0,-1)];
// Extend the upper landing through the centre of the adjoining walk.
const first=incoming(-3.12);
export function upperPlan(end){
  const ring=([a,b],[c,d])=>[a,b,d,c];
  return [ring(first,upper.at(-1)),ring(outgoing(-.9),outgoing(.9)),ring(lower[0],end)];
}

export function upperSlabs(top,bottom,end){
  const slabs=[];
  function slab([a,b],[c,d],step){
    const y=between(top,bottom,step,15);
    const face=[a,c,d,b].map(([x,z])=>[x,y,z]);
    slabs.push({face,i:-1});
  }
  slab(first,upper[0],0);
  for(let i=0;i<4;i++)slab(upper[i],upper[i+1],i+1);
  slab(outgoing(-.9),outgoing(.9),4);
  for(let i=0;i<11;i++)slab(lower[i],lower[i+1],i+5);
  slab(lower.at(-1),end,15);
  return slabs;
}

// Keep the upper garden at its surveyed level up to the first riser.
// The stair itself cuts away soil only within the slab outline.
export function gardenLevel(x,z,y){
  if(x<40||x>48||z<32||z>42)return y;
  const a=((x-45)*2+z-38.4)*unit,b=((z-38.4)*2-(x-45))*unit;
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const w=smooth((x-40)/1.25)*smooth((z-32)/2)*smooth((-a-.8)/1.12)*smooth((2.1-b)/1.05);
  return y+(43.79-y)*w;
}


// A continuous coping closes the exposed side of the two flights. A pair
// of short returns protects the inside corner above the lower drive.
const wallSections=[
  [-2.08,-1.04,-.9,-.9,0,4],[-.9,-1.04,1.04,-.9,4,4],
  [.9,-.9,1.04,.9,4,4],[.9,.9,1.04,3.66,4,15],
  [-1.04,1.04,-.9,3.66,4,15]
];
export const upperWalls=wallSections.map(([s,t,u,v])=>[at(s,t),at(s,v),at(u,v),at(u,t)]);
export function upperCoping(top,bottom){
  return upperWalls.map((poly,i)=>{
    const [s,t,u,v,a,b]=wallSections[i];
    const steps=u-s>v-t?[a,a,b,b]:[a,b,b,a];
    return poly.map(([x,z],j)=>[x,between(top,bottom,steps[j],15)+.76,z]);
  });
}
