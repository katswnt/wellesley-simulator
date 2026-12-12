// The President's House drive-front portico (footprint 282, edge 4). Google
// Earth from the east-south-east shows the centre door under a small portico,
// a pale green metal roof on two round columns, with steps down to the drive.
// Drawing and collision share these stations; kept local so the Canvas bundle
// need not import map data.
const a=[237.3,526.6],b=[229.9,537.2];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
// The house's ground floor; the door sits at the middle of the five bays.
// The depth, 2.0 m, is the houses pass's reading of Google Earth's 3D view.
export const presidentFloor=40.42;
export const presidentPortico={center:length/2,depth:2.0,wide:1.55,radius:.13,stepHalf:1.1,tread:.3,riser:.19};
// d is measured outward, toward the drive.
export const presidentPorticoPoint=(t,d)=>[a[0]+t*ux+d*uz,a[1]+t*uz-d*ux];
const local=(x,z)=>{const dx=x-a[0],dz=z-a[1];return [dx*ux+dz*uz,dx*uz-dz*ux];};
const {center,depth,wide,stepHalf,tread,riser}=presidentPortico,half=.2;
export const presidentPorticoColumns=[-wide,wide].map(dx=>({name:'President’s House portico column',poly:[
  presidentPorticoPoint(center+dx-half,depth-half),presidentPorticoPoint(center+dx+half,depth-half),
  presidentPorticoPoint(center+dx+half,depth+half),presidentPorticoPoint(center+dx-half,depth+half)]}));
// Risers of about 0.19 m from the floor down to the drive, measured 0.6 m
// beyond the columns; the first tread is the landing at the door.
export function presidentPorticoSteps(ground){
  const grade=Math.min(ground(...presidentPorticoPoint(center-stepHalf,depth+.6)),ground(...presidentPorticoPoint(center+stepHalf,depth+.6)));
  const count=Math.max(1,Math.round((presidentFloor-grade)/riser));
  return {count,rise:(presidentFloor-grade)/count,reach:count*tread};
}
const near=(x,z)=>x>226&&x<240&&z>524&&z<540;
// The walker's footing on the steps; a tread at the ground is the ground.
export function presidentPorticoHeight(x,z,ground){
  if(!near(x,z))return null;
  const [t,d]=local(x,z);
  if(d<.05||Math.abs(t-center)>stepHalf)return null;
  const {count,rise,reach}=presidentPorticoSteps(ground);
  if(d>reach)return null;
  const y=presidentFloor-Math.min(count-1,Math.floor(d/tread))*rise;
  return y>ground(x,z)+.03?y:null;
}
// The steps and the paved floor under the portico roof out to the columns.
export function presidentPorticoPaving(x,z){
  if(!near(x,z))return false;
  const [t,d]=local(x,z);
  return d>=.05&&d<=depth&&Math.abs(t-center)<=stepHalf;
}

// Lake and sunroom elevations, footprint edges 8 and 7. Keep both stairs in
// the hedge plan. The narrow sunroom flight runs down ALONG the wall.
export function createPresidentGarden(ground,ring){
  const shrubs=[],steps=[];
  const wall=(edge)=>{
    const [x,z]=ring[edge],[u,v]=ring[edge+1],length=Math.hypot(u-x,v-z);
    const dx=(u-x)/length,dz=(v-z)/length;
    return {edge,length,point:(s,d)=>[x+s*dx+d*dz,z+s*dz-d*dx],
      local:(u,v)=>[(u-x)*dx+(v-z)*dz,(u-x)*dz-(v-z)*dx]};
  };
  const lake=wall(8),end=wall(7);
  const door=(4.85+17.8)/2,half=.8,run=.30;
  const grade=Math.min(...[-.75,.75].map(d=>ground(...lake.point(door+d,1.6))));
  const count=Math.max(1,Math.round((presidentFloor-grade)/.19)),rise=(presidentFloor-grade)/count;
  for(let k=0;k<count;k++)steps.push({wall:lake,l:door-half,r:door+half,n:k*run,f:(k+1)*run,y:presidentFloor-k*rise});
  const depth=.46,sunroom=5.14,start=sunroom-.54;
  steps.push({wall:end,l:start,r:sunroom+.54,n:0,f:depth,y:presidentFloor});
  let toe=start,y=presidentFloor;
  while(y-.17>ground(...end.point(toe-run,depth))+.04){
    y-=.17;
    steps.push({wall:end,l:toe-run,r:toe,n:0,f:depth,y});toe-=run;
  }
  for(const side of [lake,end])for(let s=.1;s<side.length;s+=.88){
    if(side===lake?Math.abs(s-door)<1.68:s>toe-1.55&&s<sunroom+1.4)continue;
    const d=1.05,r=.85,h=1.1+.13*Math.sin(s),[x,z]=side.point(s,d);
    shrubs.push({wall:side,s,d,r,h,x,z,top:ground(x,z)+h});
  }
  const near=(x,z,m)=>x>=214-m&&x<=232+m&&z>=512-m&&z<=541+m;
  function guardTop(x,z,margin=0){
    if(!near(x,z,margin))return -Infinity;
    let top=-Infinity;
    for(const b of shrubs){
      if(Math.abs(x-b.x)>b.r+margin||Math.abs(z-b.z)>b.r+margin)continue;
      const [s,d]=b.wall.local(x,z);
      if(((s-b.s)/(b.r+margin))**2+((d-b.d)/(.75*b.r+margin))**2<1)top=Math.max(top,b.top);
    }
    return top;
  }
  function height(x,z){
    if(!near(x,z,0))return null;
    for(const side of [lake,end]){
      const [s,d]=side.local(x,z);
      for(const t of steps)if(t.wall===side&&s>=t.l&&s<=t.r&&d>=t.n&&d<=t.f)return t.y;
    }
    return null;
  }
  return {lake,end,steps,shrubs,height,guardTop};
}
