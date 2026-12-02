// Foot and head clearances shared by the walking map and 3D world. Geometry
// and walking queries use the same measured building coordinates in metres.

// Jewett gallery bridge, on the axes of Paul Rudolph’s fifteen-foot bay grid.
const x0=-134.5,z0=-2.9,ux=.94886,uz=.31570;
export const jewettPoint=(u,y,v)=>[x0+u*ux-v*uz,y,z0+u*uz+v*ux];
const station=(x,z)=>[(x-x0)*ux+(z-z0)*uz,-(x-x0)*uz+(z-z0)*ux];
const inBounds=(x,z)=>x>-143&&x<-79&&z>-47&&z<-1;
export const passageTop=50.31,passageLeft=-34.25,passageRight=-24.08;
export function jewettPaving(x,z){
  if(!inBounds(x,z))return false;
  const [u,v]=station(x,z);
  return u>1.5&&u<32.6&&v>passageLeft&&v<passageRight;
}
export function jewettPassage(x,z,feet=-Infinity){
  if(!inBounds(x,z)||feet+1.45>passageTop)return false;
  const [u,v]=station(x,z);
  return u>6.2&&u<30.5&&v>passageLeft+.25&&v<passageRight-.25;
}

// Centreline fitted to the architects' College Road level plan. The approach
// climbs gently from the College Road path to the east entrance.
export const wangRamp=[[-213.55,40.48,-126.02],[-222.9,40.83,-130.40],[-231.9,41.25,-134.55],
  [-239.0,41.64,-138.82],[-244.55,41.98,-143.00],[-247.95,42.20,-145.23],[-249.74,42.24,-145.47]];
export const wangRampHalfWidth=1.68;
export function wangApproachHeight(x,z){
  if(x< -250.15||x> -212.6||z< -147.3||z> -124.3)return null;
  let best=Infinity,height=null;
  for(let i=1;i<wangRamp.length;i++){
    const a=wangRamp[i-1],b=wangRamp[i],dx=b[0]-a[0],dz=b[2]-a[2],den=dx*dx+dz*dz;
    const along=((x-a[0])*dx+(z-a[2])*dz)/den;
    if((i===1&&along<0)||(i===wangRamp.length-1&&along>1))continue;
    // Keep the full walkable width continuous around each change of direction.
    const t=Math.max(0,Math.min(1,along));
    const d=(x-a[0]-t*dx)**2+(z-a[2]-t*dz)**2;
    if(d<best&&d<=wangRampHalfWidth*wangRampHalfWidth){best=d;height=a[1]+t*(b[1]-a[1]);}
  }
  return height;
}
export function wangApproachPassage(x,z,feet=-Infinity){
  return x< -246.10&&feet<45.82&&wangApproachHeight(x,z)!==null;
}

// Jewett art wing. The upper storey overhangs the ground floor on all four
// sides (jewett-arts.js): glazing 1.62 m behind each long face, brick 1.53 m
// behind each end, and cross columns 53 cm inside the long faces on the bays.
const artLength=58,artDepth=17.02,artSoffit=52.97,artBay=4.572;
export const jewettColumns=[-.53,.53-artDepth].flatMap(v=>Array.from({length:13},(_,k)=>[1.70+k*artBay,v]));
export function jewettColonnade(x,z,feet=-Infinity){
  if(x< -136||x> -73||z< -20||z>16.5||feet+1.45>artSoffit)return false;
  const [u,v]=station(x,z);
  // The surveyed north-west corner lies 8 cm beyond the modeled face.
  if(u< -.36||u>artLength+.36||v>.36||v< -artDepth-.45)return false;
  // Keep the walker's normal radius at the set-back walls and at the brick
  // pier of the gallery bridge, which meets the north face.
  if(u>1.18&&u<artLength-1.18&&v< -1.27&&v>1.27-artDepth)return false;
  if(u>8.51&&u<28.09&&v<.39-artDepth)return false;
  return !jewettColumns.some(([cu,cv])=>Math.abs(u-cu)<.40&&Math.abs(v-cv)<.40);
}

// Porches and porticos drawn inside a footprint edge. a→b is the open front
// with the building on the left hand. l and r bound the clear width along it,
// depth is the clear floor behind it, less the walker's radius at the rear
// wall, and soffit the drawn ceiling. A drawn deck is [l,r,front,back,rise]
// above the ground at the middle of the front. posts are centres along a→b.
// The west Shakespeare porch stops short of its bench.
// campus-public-facades.js, campus-house-exteriors.js, society-exteriors.js.
export const porches=[
  {name:'Harambee House portico',a:[-95.1,263.4],b:[-101.8,260.8],l:.35,r:6.84,depth:.93,soffit:39.9,posts:[.50,2.57,4.63,6.69],post:.30},
  {name:'Weaver House porch',a:[260.2,281.4],b:[267.1,281.5],l:2.08,r:4.68,depth:1.27,soffit:45.8,deck:[1.65,5.11,-.22,2.92,.17]},
  {name:'Shakespeare House west porch',a:[-205.84,-16.32],b:[-209.52,-13.80],l:.45,r:2.45,depth:1.20,soffit:42.98,deck:[-.07,4.53,-.15,1.63,.21]},
  {name:'Shakespeare House east porch',a:[-196.37,-22.75],b:[-199.60,-20.54],l:.45,r:3.46,depth:1.25,soffit:43.01,deck:[-.07,3.98,-.15,1.68,.21]}
].map(p=>{
  const dx=p.b[0]-p.a[0],dz=p.b[1]-p.a[1],len=Math.hypot(dx,dz);
  return {...p,ux:dx/len,uz:dz/len,mid:[(p.a[0]+p.b[0])/2,(p.a[1]+p.b[1])/2],reach:len/2+3.5};
});
// Metres along the front, and in from it.
const porchStation=(p,x,z)=>[(x-p.a[0])*p.ux+(z-p.a[1])*p.uz,-(x-p.a[0])*p.uz+(z-p.a[1])*p.ux];
export const porchPoint=(p,t,d)=>[p.a[0]+t*p.ux-d*p.uz,p.a[1]+t*p.uz+d*p.ux];
const nearPorch=(p,x,z)=>Math.abs(x-p.mid[0])<p.reach&&Math.abs(z-p.mid[1])<p.reach;
export function porchPassage(x,z,feet=-Infinity){
  for(const p of porches){
    if(!nearPorch(p,x,z)||feet+1.45>p.soffit)continue;
    const [t,d]=porchStation(p,x,z);
    if(t>p.l&&t<p.r&&d> -.36&&d<p.depth&&!p.posts?.some(c=>Math.abs(t-c)<p.post&&Math.abs(d)<p.post))return true;
  }
  return false;
}
export function porchHeight(x,z,ground){
  for(const p of porches){
    if(!p.deck||!nearPorch(p,x,z))continue;
    const [t,d]=porchStation(p,x,z),[l,r,front,back,rise]=p.deck;
    if(t>=l&&t<=r&&d>=front&&d<=back)return ground(...p.mid)+rise;
  }
  return null;
}
