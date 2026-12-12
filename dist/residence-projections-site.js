// Parts of the residences that stand out from their walls on faces no photograph or 3D view
// reaches, read from the 2021 laser survey's building returns (class 6) beyond the wall.
// Drawing (residence-exteriors.js) and collision (world.js, walk-map.js) share these numbers.
// Each wall is kept as its two corners so the Canvas bundle need not import map data;
// t runs from the first corner, d outward from the wall (every footprint here winds the same way).
const wall=(a,b)=>{
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  return (t,d)=>[a[0]+t*ux+d*uz,a[1]+t*uz-d*ux];
};
// Lake House's south end (footprint 50, edge 2): an outside chimney stack, a gabled hood about
// 2 m deep over a door in the middle of the end, and a gabled dormer above it.
export const lakeSouth={wall:2,chimney:{from:1.5,to:3.8,depth:1.7,top:55.9},
  entry:{t:6.15,w:2.3,depth:2.0,eave:44.1,ridge:44.5},dormer:{t:6.15,w:2.2,set:2.3,eave:53.4,ridge:54.0}};
export const lakePoint=wall([-358.7,107.2],[-373.4,106.4]);
// French House (footprint 215). Edge 4, the drive side: the round stair bay of the College's
// 2017 photograph, its plan from the returns (a circle 1.4 m across the middle, standing 2.2 m
// out). Edge 2, the garden side: two flat porch roofs, 48.3 m over 3 m and, at the south-east
// end, 51.0 m over 3.5 m.
export const frenchStairBay={wall:4,t:10.0,d:.8,r:1.4,eave:51.2,apex:52.8};
export const frenchGardenPorches={wall:2,porches:[
  {from:.3,to:5.6,depth:3.5,top:51.0,posts:[.5,5.4],deck:47.72},
  {from:6.3,to:14.6,depth:3.0,top:48.3,posts:[6.5,10.45,14.4]}],post:.2};
export const frenchDrive=wall([676.1,556.6],[688.3,569.9]),frenchGarden=wall([687.8,579.5],[671.1,561.2]);
// Dower House (footprint 70), edge 2, the north end of the east wing: a lean-to porch roof
// 4 m wide falling from 42.8 m at the wall to 42.0 m 2 m out.
export const dowerNorthPorch={wall:2,from:.5,to:4.5,depth:2.0,high:42.8,low:42.0,post:.18};
export const dowerNorth=wall([374.3,204.7],[383.8,202.9]);

// The porch at Casa and the sill below Instead's window wall both
// project from a clockwise wall. Orient the frame out onto the lawn.
function projection(a,b,half,depth,rise){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  const x0=(a[0]+b[0])/2,z0=(a[1]+b[1])/2;
  const point=(u,d)=>[x0+u*ux-d*uz,z0+u*uz+d*ux];
  const local=(x,z)=>[(x-x0)*ux+(z-z0)*uz,(z-z0)*ux-(x-x0)*uz];
  const plan=[point(-half,0),point(half,0),point(half,depth),point(-half,depth)];
  function height(x,z,ground){
    if(Math.abs(x-x0)>6||Math.abs(z-z0)>6)return null;
    const [u,d]=local(x,z);
    return d>=0&&d<=depth&&Math.abs(u)<=half?ground(x0,z0)+rise:null;
  }
  return {height,point,plan,half,depth,rise,local};
}
export const casaPorch=projection([-363.8,-1.1],[-367.6,4.9],1.96,1.38,.23);
export const insteadSill=projection([431.5,334],[434.9,342.2],Math.hypot(3.4,8.2)/2-.09,.83,.41);
// The lawn rises to meet the door at the south end. Reconstruct a short
// stone return on that side, leaving the downhill foundation fully closed.
export const casaReturn={start:casaPorch.half,end:3.08,width:1.22,breakAt:.76};
export function casaReturnHeight(u,d,ground){
  const {start,end,width,breakAt}=casaReturn;
  // Split at the crown of the bank. Within each strip use the same diagonal
  // as the stone face, from the inner wall corner to the outer lawn corner.
  const [near,far]=d<breakAt?[0,breakAt]:[breakAt,width];
  const t=(u-start)/(end-start),v=(d-near)/(far-near);
  const y=ground(...casaPorch.point(0,0))+casaPorch.rise;
  const edge=k=>Math.min(y,ground(...casaPorch.point(end,k))+.07);
  return y*(1-t)+edge(near)*Math.max(0,t-v)+edge(far)*Math.min(t,v);
}
export function cottageHeight(x,z,ground){
  if(x> -371&&x< -363&&z>0&&z<7){
    const [u,d]=casaPorch.local(x,z);
    if(u>=casaReturn.start&&u<=casaReturn.end&&d>=0&&d<=casaReturn.width)return casaReturnHeight(u,d,ground);
  }
  return casaPorch.height(x,z,ground)??insteadSill.height(x,z,ground);
}
export function casaBarrier(x,z,feet,ground){
  const floor=casaPorch.height(x,z,ground);
  if(floor===null)return false;
  // The downhill side is well above a normal step. Test the approach
  // elevation, leaving the higher end and the space between the posts open.
  if(Number.isFinite(feet)&&feet<floor-.44)return true;
  return [-1,1].some(side=>{
    const [u,v]=casaPorch.point(side*(casaPorch.half-.15),1.36);
    return (u-x)**2+(v-z)**2<.40**2;
  });
}

const block=(name,hall,point,corners)=>({name,hall,poly:corners.map(([t,d])=>point(t,d))});
const post=(name,hall,point,t,d,s)=>block(name,hall,point,[[t-s/2,d-s/2],[t+s/2,d-s/2],[t+s/2,d+s/2],[t-s/2,d+s/2]]);
const {chimney}=lakeSouth,bay=frenchStairBay;
export const residenceProjectionBlocks=[
  block('Lake House chimney','Lake House',lakePoint,[[chimney.from,-.3],[chimney.to,-.3],[chimney.to,chimney.depth],[chimney.from,chimney.depth]]),
  // The bay's round outline from where it leaves the wall on one side to where it meets it on
  // the other, closed a little inside the wall.
  block('French House stair bay','French House',frenchDrive,[...Array.from({length:13},(_,k)=>{
    const a=-2.25+4.5*k/12;return [bay.t+bay.r*Math.sin(a),bay.d+bay.r*Math.cos(a)];
  }),[bay.t+bay.r*Math.sin(2.25),-.3],[bay.t-bay.r*Math.sin(2.25),-.3]]),
  ...frenchGardenPorches.porches.flatMap(p=>p.posts.map(t=>post('French House porch post','French House',frenchGarden,t,p.depth-.2,frenchGardenPorches.post))),
  ...[dowerNorthPorch.from+.15,dowerNorthPorch.to-.15].map(t=>post('Dower House porch post','Dower House',dowerNorth,t,dowerNorthPorch.depth-.15,dowerNorthPorch.post))
];
