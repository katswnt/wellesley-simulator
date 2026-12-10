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
