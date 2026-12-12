// The signed bridge from College Road enters the second level (Architectural
// Record, July 2006, plan 20). The 2017 ground panorama fixes its bearing
// relative to the surveyed north corner; dimensions are approximate.
const start=[-301.58,-184.25],door=[-297.91,-171.46];
const dx=door[0]-start[0],dz=door[1]-start[1],length=Math.hypot(dx,dz);
const fx=dx/length,fz=dz/length;
const west=-1.22,east=1.22,base=43.38,sill=43.24,ceiling=46.85;
const at=(u,d)=>[start[0]+u*fz+d*fx,start[1]-u*fx+d*fz];
const station=(x,z)=>[(x-start[0])*fz-(z-start[1])*fx,(x-start[0])*fx+(z-start[1])*fz];
const join=3.9,cover=7.5;
const elevation=d=>sill+(base-sill)*Math.max(0,1-d/join);
export const wangNorthEntry={door,arrival:at(0,length-3.2),sill,ceiling,at};
export const wangNorthDeck=[0,join,cover,length].map(d=>[west,east].map(u=>{
  const [x,z]=at(u,d);return [x,elevation(d),z];
}));
export const wangNorthCover=cover;
export const wangNorthDoorDistance=length;
const apronStart=-4.5;
const apronHalf=d=>east-d*.09;
export const wangNorthApronPlan=[at(-apronHalf(apronStart),apronStart),at(apronHalf(apronStart),apronStart),at(east,0),at(west,0)];
export const wangNorthApronRows=Array.from({length:16},(_,i)=>{
  const d=apronStart*(1-i/15);
  return Array.from({length:9},(_,j)=>at((j/4-1)*apronHalf(d),d));
});
export const wangNorthPlanting=[
  [2.55,-.6,.92,.83,2.15],[3.55,-2.2,1.35,1.15,1.9],[4.7,-.95,.86,.82,1.26],
  [3.28,1.4,.91,1.03,2.05],[5.15,2.2,1.4,1.27,2.3],[4.8,4.72,1.26,1.05,1.7],
  [5.75,6.9,1.45,1.16,2.4]
].map(([u,d,...shape])=>[...at(u,d),...shape]);

// Two rows of the 2 m survey straddle the break from the upper walk
// (43.0 m) to the lawn below the bridge (38.4 m). At (-302,-178) an
// isolated upper-level return rises 4.6 m above its western neighbour.
// Grade the bank along the lower diagonal and ease its western shoulder
// past the bend in the upper walk. These are modelled intermediate levels.
// Keep both landings and the upper apron intact.
const bankRows=[
  // [first x, z, successive levels from west to east]
  [-306,-180,[42.6,41.95,41.0,39.95]],
  [-316,-178,[42.1,41.9,41.5,41.1,40.6,40.2,40.05,40.0,39.25]],
];
export function gradeWangNorthBank({x,z,cols,rows,step,heights}){
  if(step!==2)return;
  for(const [left,south,levels] of bankRows){
    const row=(south-z)/step,col=(left-x)/step;
    if(!Number.isInteger(row)||!Number.isInteger(col)||row<0||row>=rows||col<0||col+levels.length>cols)continue;
    levels.forEach((y,i)=>{heights[row*cols+col+i]=y;});
  }
}

export function wangNorthHeight(x,z){
  if(x< -304||x> -295||z< -185||z> -170.8)return null;
  const [u,d]=station(x,z);
  return u>=west&&u<=east&&d>=0&&d<=length?elevation(d):null;
}

function apronDepth(x,z){
  if(x< -305||x> -298||z< -190||z> -183)return null;
  const [u,d]=station(x,z);
  return d>=apronStart-1e-8&&d<=1e-8&&Math.abs(u)<=apronHalf(d)+1e-8?d:null;
}
export function wangNorthApronHeight(x,z,ground){
  const d=apronDepth(x,z);
  if(d===null)return null;
  const start=ground(x,z)+.058,t=Math.max(0,1+d/1.2);
  return start+(base-start)*t;
}
export function wangNorthPaving(x,z){
  return wangNorthHeight(x,z)!==null||apronDepth(x,z)!==null;
}

// Collision is tested at deck height so the lower level can stay open.
// Canvas shares the same plan and has no stacked walking surfaces.
export function wangNorthGuardTop(x,z){
  if(x< -304||x> -294||z< -185||z> -170.8)return -Infinity;
  const [u,d]=station(x,z);
  if(d<.25||d>length)return -Infinity;
  if(Math.abs(u-west)<.42)return elevation(d)+(d>join ? .93 : .91);
  if(Math.abs(u-east)<.37)return elevation(d)+1.02;
  return -Infinity;
}
export function wangNorthGuard(x,z,feet){
  if(feet!==undefined&&feet<sill&&x>=-304&&x<=-295&&z>=-185&&z<=-170.8){
    const [u,d]=station(x,z);
    // The sloping approach rests on a concrete abutment. Past it the
    // lower level stays open wherever a walker fits below the soffit.
    const top=elevation(d);
    if(u>=west&&u<=east&&d>=0&&d<=length&&feet<top-.35&&
      (d<join||feet+1.6>=top-.30))return true;
  }
  const top=wangNorthGuardTop(x,z);
  if(top===-Infinity)return false;
  return feet===undefined||feet<top&&feet+1.6>=elevation(station(x,z)[1])-.30;
}

export function wangNorthPassage(x,z,feet){
  // The upper opening does not cut through the brick storey below.
  // Plan-only queries refer to the signed walk over the bridge.
  const deck=wangNorthHeight(x,z);
  return deck!==null&&(feet===undefined||feet>=deck-.35&&feet<ceiling-1.55);
}
