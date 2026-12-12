import {triangleFanHeight} from './walk-geometry.js';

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
const halfWidth=3.56,landing=1.24,run=.40,rise=.157,steps=7,front=landing+run*steps;
// The forecourt at the foot of the flight, from College Road (July 2017 panorama
// 42.2914762,-71.3030235, headings 135, 180, 183 and 225): the drive's asphalt runs
// into a pocket between two dry fieldstone walls, west and east, that hold the
// lawns about a metre up. At the foot of the flight a concrete apron, with a band
// of granite setts on either side and a low black bike-rack rail at their backs,
// meets the asphalt along one kerb line. Behind the setts planted beds rise to low
// stone walls that hold the higher lawn along the building. In the entry frame
// (u east along the face, d out from it) the setts' back is at d 8 and the kerb at
// d 11, where the survey stops falling with the beds and runs on at the drive's
// slope; the low walls stand at d 3, where the survey's beds meet the lawn by the
// face. The fieldstone walls stand on the survey's two steps of 0.8-1.3 m at x 195
// and x 216-219.
const apronEnd=11,setts=8,lowWall=3,apronHalf=halfWidth+.15;
export function stoneDavisEntryPoint(u,d){
  return [portal[0]+ux*u+uz*d,portal[1]+uz*u-ux*d];
}
function local(x,z){
  if(x<192||x>216||z<201||z>218)return null;
  const dx=x-portal[0],dz=z-portal[1];
  return [dx*ux+dz*uz,dx*uz-dz*ux];
}
// The landing is level with the surveyed ground against the face (43.15-43.18 m out to the
// flight's head). The College Road panorama (July 2017) shows seven risers falling about 1.1 m
// to the apron, whose foot it puts near 42.1 m, a little over the forecourt at the setts; the
// stair light over the door, drawn at its surveyed height, then stands about 3.1 m over the sill
// as photographed.
export const stoneDavisThreshold=43.18;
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
export const stoneDavisApronHalfWidth=()=>apronHalf;
export function stoneDavisEntryPaving(x,z){
  const p=local(x,z);if(!p)return false;
  const [u,d]=p;
  if(d<-.08||d>apronEnd)return false;
  if(Math.abs(u)<=(d<front?halfWidth:apronHalf))return true;
  return d>=setts&&stoneDavisForecourtParts.setts.some(r=>inside(r,u,d));
}
export const stoneDavisSteps={halfWidth,landing,run,rise,steps,front,apronEnd,setts,lowWall,apronHalf};

// The forecourt's level: a plane fitted to the survey's 43 points in the pocket from
// the setts' back to the drive (all within 0.04 m). East of x 216, where the pocket opens
// onto the drive by the east wall's end, it falls 0.1 m a metre with the drive (the plane
// stood 0.2 m over the survey's drive at x 218), to meet the drive's level at the wall's
// corner (dist/yard-walls.js). The beds rise from the setts' back 0.16 m a metre to the
// low walls, as the survey's beds do.
export const stoneDavisForecourtLevel=(x,z)=>41.729-.0111*(x-205)+.0596*(z-204)-.1*Math.max(0,x-216);
export function stoneDavisEntryFrame(x,z){
  const dx=x-portal[0],dz=z-portal[1];
  return [dx*ux+dz*uz,dx*uz-dz*ux];
}
export function stoneDavisBedLevel(x,z){
  const d=stoneDavisEntryFrame(x,z)[1];
  return stoneDavisForecourtLevel(x,z)+.16*Math.max(0,setts-d);
}
export const stoneDavisBedShader=`41.729-.0111*(p.x-205.)+.0596*(p.y-204.)-.1*max(0.,p.x-216.)+.16*max(0.,${setts.toFixed(1)}-dot(p-vec2(${portal.join(',')}),vec2(${uz.toFixed(9)},${(-ux).toFixed(9)})))`;
// The faces of the two fieldstone walls across the frame: the west one stands at u -9.8
// along the beds and leans out to u -10.2 by the kerb; the east one runs from u 10.5 at
// the low wall to 11.46 at the setts' back. The setts stop at u 9.5 on the east, where
// the asphalt runs on to the wall.
export const stoneDavisWestFace=d=>-9.8-.13*Math.max(0,d-setts);
export const stoneDavisEastFace=d=>10.5+(d-lowWall)*.186;
const settsEast=9.5;
export const stoneDavisForecourtParts={
  beds:[[d=>stoneDavisWestFace(d),d=>-(d<front?halfWidth:apronHalf)],[d=>d<front?halfWidth:apronHalf,d=>stoneDavisEastFace(d)]],
  setts:[[d=>stoneDavisWestFace(d),()=>-apronHalf],[()=>apronHalf,()=>settsEast]]
};
const inside=([lo,hi],u,d)=>u>=lo(d)&&u<=hi(d);
// Where the forecourt replaces the drawn ground: the apron and setts (paved) and the beds.
export function stoneDavisForecourtPart(x,z){
  if(x<190||x>220||z<200||z>216)return null;
  const [u,d]=stoneDavisEntryFrame(x,z);
  if(d>=front&&d<=apronEnd&&Math.abs(u)<=apronHalf)return 'apron';
  if(d>=setts&&d<=apronEnd&&stoneDavisForecourtParts.setts.some(r=>inside(r,u,d)))return 'setts';
  if(d>=lowWall&&d<setts&&stoneDavisForecourtParts.beds.some(r=>inside(r,u,d)))return 'bed';
  return null;
}


// The ground along the north front. The survey holds the foot of the west wing's face at about
// 43.6 m, then puts a bank of 44.6-45.2 m two to four metres out from it, and between the entrance
// and the dining pavilions it climbs to 44.8 m against the face. Those banks stand over the
// ground-floor sills (44.86 m on the road edges, 44.56 m on the others: dist/residence-exteriors.js)
// and hide them from College Road. The ground is held under a cap: a metre under the nearest edge's
// sill within 4 m of the face, a level strip along the building under the low walls' copings beside
// the flight, rising 0.12 m a metre beyond, so that it meets the survey again five to nine metres
// out. The grid's nodes just inside the face are held to the face's level too, or the ground rises
// toward the survey's 45 m inside the footprint before the wall meets it. Round the dining pavilions
// it is held 0.14 m under the glazing's foot within a metre of the piers, rising 0.2 m a metre.
// Footprint edges 0-5, east to west.
const northFront=[[227.3,225.9],[218.4,221.0],[209.0,217.3],[197.8,216.0],[184.5,216.7],[174.9,218.7],[167.6,222.6]];
const frontSills=[44.56,44.86,44.56,44.86,44.86,44.86];
export function stoneDavisFrontCap(x,z){
  if(x<158||x>252||z<194||z>232)return Infinity;
  let cap=Infinity;
  for(let i=0;i<frontSills.length;i++){
    const [ax,az]=northFront[i],[bx,bz]=northFront[i+1],dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    // Out from the face is to the right of travel, toward College Road.
    const t=((x-ax)*dx+(z-az)*dz)/length,o=(-(x-ax)*dz+(z-az)*dx)/length;
    if(o<=-2.5)continue;
    if(o<=0){if(t>=0&&t<=length)cap=Math.min(cap,frontSills[i]-1);continue;}
    const k=Math.min(length,Math.max(0,t)),distance=Math.hypot(x-ax-dx*k/length,z-az-dz*k/length);
    if(distance<12)cap=Math.min(cap,frontSills[i]-1+.12*Math.max(0,distance-4));
  }
  for(const {x:cx,z:cz,radius,base} of diningRotundas){
    const out=Math.hypot(x-cx,z-cz)-radius;
    if(out>0&&out<8)cap=Math.min(cap,base+.28-.14+.2*Math.max(0,out-1));
  }
  return cap;
}

// The concrete apron runs from the lowest tread to the forecourt's kerb between the setts.
// From the tread it runs evenly to the forecourt's level at the setts' back and on with the
// forecourt to the kerb; the College Road panorama shows it all but level.
// Both render and walking use these quads.
const aprons=new WeakMap();
export function createStoneDavisApron(ground){
  if(aprons.has(ground))return aprons.get(ground);
  const {front,apronEnd,setts,apronHalf,rise,steps:treads}=stoneDavisSteps,foot=stoneDavisThreshold-rise*treads;
  const across=10;
  const ds=[];for(let d=front;d<setts-1e-6;d+=(setts-front)/8)ds.push(d);for(let d=setts;d<=apronEnd+1e-6;d+=(apronEnd-setts)/3)ds.push(d);
  const lift=.1,level=(x,z)=>stoneDavisForecourtLevel(x,z)+lift;
  const rows=ds.map(d=>Array.from({length:across+1},(_,j)=>{
    const [x,z]=stoneDavisEntryPoint(apronHalf*(2*j/across-1),d);
    const [sx,sz]=stoneDavisEntryPoint(apronHalf*(2*j/across-1),setts),t=Math.min(1,(d-front)/(setts-front));
    return [x,d<setts?foot+(level(sx,sz)-foot)*t:level(x,z),z];
  }));
  const faces=[];
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<across;j++){
    const face=[rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]];
    faces.push(face);
  }
  function height(x,z){
    if(x<=196||x>=213||z<=201||z>=218)return null;
    for(const face of faces){
      const y=triangleFanHeight(x,z,face);
      if(y!==null)return y;
    }
    return null;
  }
  const apron={height,faces,rows};
  aprons.set(ground,apron);
  return apron;
}

// The map surfaces use the same entry frame and stair dimensions as the 3D approach.
const cross=(d,w)=>[stoneDavisEntryPoint(-w,d),stoneDavisEntryPoint(w,d)];
const span=(lo,hi,d0,d1)=>[stoneDavisEntryPoint(lo(d0),d0),stoneDavisEntryPoint(hi(d0),d0),stoneDavisEntryPoint(hi(d1),d1),stoneDavisEntryPoint(lo(d1),d1)];
export const stoneDavisEntryPavingPolys=[
  [...cross(-.08,halfWidth),...cross(front,halfWidth).reverse()],
  [...cross(front,apronHalf),...cross(apronEnd,apronHalf).reverse()],
  ...stoneDavisForecourtParts.setts.map(([lo,hi])=>span(lo,hi,setts,apronEnd))
];
export const stoneDavisBedPolys=stoneDavisForecourtParts.beds.map(([lo,hi])=>
  [stoneDavisEntryPoint(lo(lowWall),lowWall),stoneDavisEntryPoint(lo(setts),setts),stoneDavisEntryPoint(hi(setts),setts),
    stoneDavisEntryPoint(hi(front),front),stoneDavisEntryPoint(hi(front-1e-6),front),stoneDavisEntryPoint(hi(lowWall),lowWall)]);
export const stoneDavisEntryBounds=[192,201,216,218];
// Leave a narrow overlap under the slabs to hide the terrain edge at every
// mesh resolution. The cut stops at the road end of the concrete.
// The beds, setts and apron are drawn, so the ground under them is not. The cut runs a
// little under the fieldstone walls and the low walls, which stand on its edges.
export const stoneDavisTerrainCut=`
  vec2 stoneDelta=p-vec2(${portal.join(',')});
  float stoneU=dot(stoneDelta,vec2(${ux.toFixed(9)},${uz.toFixed(9)}));
  float stoneD=dot(stoneDelta,vec2(${uz.toFixed(9)},${(-ux).toFixed(9)}));
  if(stoneD>.01&&stoneD<${(apronEnd-.06).toFixed(3)}&&(
    abs(stoneU)<(stoneD<${front}? ${halfWidth-.045}: ${apronHalf-.045})||
    stoneD>${lowWall-.1}&&stoneD<${setts}.&&stoneU>-9.9&&stoneU<${(10.5-lowWall*.186).toFixed(3)}+stoneD*.186+.1||
    stoneD>=${setts}.&&stoneU>-9.9-.13*(stoneD-${setts}.)&&stoneU<${settsEast-.02}))discard;
`;

export const stoneDavisTreadLines=Array.from({length:steps},(_,i)=>cross(landing+run*i,halfWidth));
export const stoneDavisRailLines=[-halfWidth+.10,halfWidth-.10].map(u=>[
  stoneDavisEntryPoint(u,.40),stoneDavisEntryPoint(u,front)
]);
