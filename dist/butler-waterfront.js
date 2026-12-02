// Local shore and deck edges read from the spring 2025 MassGIS orthophoto.
// Shorelines under the pontoons are interpolated; deck locations reflect that
// season. These are launching surfaces, not bridges across the shell openings.
// https://tiles.arcgis.com/tiles/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Aerial_Imagery_2025/MapServer
export const butlerDocks=[
  {name:'North boat floats',poly:[[-421.8,35.95],[-415.03,45.90],[-416.39,47.0],[-416.52,47.60],[-420.35,49.80],[-423.3,45.14],[-422.02,44.21],[-425.31,39.18],[-423.99,38.16],[-424.12,37.55]]},
  {name:'North launch deck',poly:[[-421.30,51.70],[-419.54,51.44],[-419.69,50.21],[-415.70,49.69],[-415.52,50.97],[-415.35,50.94],[-413.55,64.91],[-419.47,65.69]]},
  {name:'South rowing dock',poly:[[-416.32,81.62],[-411.04,80.95],[-409.61,90.77],[-408.69,90.62],[-408.58,94.68],[-426.88,97.24],[-427.53,94.14],[-411.60,91.98],[-411.79,90.67],[-415.25,91.13]]}
];
// Short connections at the landward edges, between the planks and the pale
// landing on shore. Their width follows the visible abutments; heights blend
// into the rendered bank (the DEM contains no individual gangplank levels).
const landings=[
  [[-419.85,41.55],[-416.75,39.94],1.95],
  [[-415.88,51.81],[-412.13,51.30],1.84],
  [[-409.08,93.50],[-405.60,93.02],2.25]
];
export const butlerApproaches=landings.map(([a,b,width])=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
  const side=(p,sign)=>[p[0]-uz*width*.5*sign,p[1]+ux*width*.5*sign];
  return {a,b,len,ux,uz,width,poly:[side(a,-1),side(a,1),side(b,1),side(b,-1)]};
});
export function butlerLandingAt(x,z){
  if(x< -421||x> -405||z<38||z>96)return null;
  for(const a of butlerApproaches){
    const dx=x-a.a[0],dz=z-a.a[1],along=dx*a.ux+dz*a.uz;
    if(along>=0&&along<=a.len&&Math.abs(dz*a.ux-dx*a.uz)<=a.width/2)return a;
  }
  return null;
}
export function butlerLandingHeight(a,x,z,deck,ground){
  const t=Math.max(0,Math.min(1,((x-a.a[0])*a.ux+(z-a.a[1])*a.uz-.48)/(a.len-.48)));
  const px=x+a.ux*(1-t)*(a.len-.48),pz=z+a.uz*(1-t)*(a.len-.48);
  return deck+t*(ground(px,pz)+.025-deck);
}
const shore=[[-456.0,25.8],[-448.7,24.4],[-443.1,26.8],[-439.5,24.25],[-436.5,21.1],
  [-431.65,16.6],[-428.8,11.25],[-427.05,8.10],[-424.92,7.0],[-424.72,4.1],[-422.10,4.95],
  [-420.38,5.70],[-419.85,8.12],[-420.9,14.2],[-423.05,20.0],[-424.85,24.46],
  [-424.95,29.67],[-423.49,33.08],[-421.82,35.92],[-414.93,46.04],[-415.86,49.13],
  [-414.41,54.60],[-410.03,87.71],[-409.35,92.18],[-410.25,98.8]];
const shoreCache=new WeakMap();
export function butlerShoreline(body){
  if(body.name!=='Lake Waban')return body.poly;
  const source=body.poly;
  let result=shoreCache.get(source);
  if(result)return result;
  const start=source.findIndex(([x,z])=>x===-463.9&&z===27.5);
  const end=source.findIndex(([x,z])=>x===-413.2&&z===98.9);
  result=start>=0&&end>start?[...source.slice(0,start+1),...shore,...source.slice(end+1)]:source;
  shoreCache.set(source,result);
  return result;
}
export function butlerDockAt(x,z){
  if(x< -427.54||x> -408.57||z<35.94||z>97.25)return null;
  for(const dock of butlerDocks)if(within(dock.poly,x,z))return dock;
  return null;
}
export function butlerDockHeight(surface){return surface+.27;}
// Away from the three landings the bank lies 0.5 to 0.8 m below the boards,
// more than a walker's step, so a visitor walked in under the planks and waded.
// Within reach of a deck edge the bank is made up to the boards. Returns how
// far up (0 at the foot, 1 at the planks), or null off the bank or in the lake.
export const butlerBankReach=1.5;
const lakeSide=[...shore,[-470,98.8],[-470,25.8]];
function within(p,x,z){
  let inside=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[c,d]=p[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}
// Squared distance to an outline, or to an open line.
function off2(p,x,z,closed=true){
  let best=Infinity;
  for(let i=closed?0:1;i<p.length;i++){
    const a=p[(i||p.length)-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    best=Math.min(best,(x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2);
  }
  return best;
}
// The bank also closes the slivers of water, up to 1.2 m wide, between the shoreline and a deck edge.
export function butlerBankAt(x,z){
  if(x< -425||x> -407||z<34.4||z>98.8||within(lakeSide,x,z)&&off2(shore,x,z,false)>1.44)return null;
  const d2=Math.min(...butlerDocks.map(dock=>off2(dock.poly,x,z)));
  return d2<butlerBankReach**2?1-Math.sqrt(d2)/butlerBankReach:null;
}
export function butlerBankHeight(up,x,z,deck,ground){
  const foot=ground(x,z)+.025;
  return foot+Math.max(0,deck-foot)*up;
}
