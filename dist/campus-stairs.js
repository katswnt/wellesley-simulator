import {childrensCenterGuardTop} from './childrens-center-porch-site.js';
import {houghtonWestStair,chapelWestRailTop} from './houghton-west-stair.js';
import {quadForecourtHeight} from './quad-forecourts.js';
import {shaferStairWidth,shaferThreshold} from './shafer-quad-door.js';
import {shaferQuadEntrance,shaferWall} from './quad-plan.js';
import {jewettStair,jewettWall,jewettStairGuardTop,onJewettLanding,jewettLandingHeight} from './jewett-stair-site.js';
import {mungerCourtPaving} from './munger-court.js';
import {davisStair} from './arts-campus-walk.js';
import {contains} from './campus-passages.js';
import {addGreenQuadEntry,greenQuadEntryHeight,greenQuadGuardTop} from './green-quad-entry.js';

// Class-2 USGS 2021 ground medians in a small strip around the photographed
// stair (metres, campus x/z). The campus-wide DEM is 15 m per cell and blurs
// this steep bank. A local terrain patch uses the measured profile, fading
// back to that original DEM over a short perimeter beyond the sampled strip.
const foundersGroundX=[-7,-5,-3,-1,1,3,5],foundersGroundZ=[84,87,90,94,98,101,104];
const foundersGroundY=[
  [42.98,42.63,42.44,42.26,42.31,42.28,41.62],
  [42.66,42.55,42.28,42.22,42.22,41.67,40.90],
  [42.24,42.01,41.56,41.76,41.72,41.19,40.40],
  [41.21,40.81,40.48,40.61,40.35,39.99,39.37],
  [39.74,39.74,39.39,39.37,39.17,38.76,38.47],
  [38.79,38.66,38.42,38.33,38.48,38.36,38.24],
  [38.32,38.26,38.25,38.19,38.23,38.26,38.24]
];
export const foundersGroundPatchBounds=[-12,80,10,108];
export const foundersGroundPatchCut='{if(p.x>-12.0&&p.x<10.0&&p.y>80.0&&p.y<108.0)discard;}';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
function foundersMeasured(x,z){
  x=clamp(x,-7,5);z=clamp(z,84,104);
  const cell=(axis,n)=>{let i=0;while(i<axis.length-2&&n>axis[i+1])i++;return i;};
  const i=cell(foundersGroundX,x),j=cell(foundersGroundZ,z);
  const u=(x-foundersGroundX[i])/(foundersGroundX[i+1]-foundersGroundX[i]);
  const v=(z-foundersGroundZ[j])/(foundersGroundZ[j+1]-foundersGroundZ[j]);
  const a=foundersGroundY[j][i]*(1-u)+foundersGroundY[j][i+1]*u;
  const b=foundersGroundY[j+1][i]*(1-u)+foundersGroundY[j+1][i+1]*u;
  return a*(1-v)+b*v;
}
export function foundersTerrainHeight(ground,x,z){
  const raw=ground(x,z);
  if(x<=-12||x>=10||z<=80||z>=108)return raw;
  const weight=smooth(-12,-7,x)*(1-smooth(5,10,x))*smooth(80,84,z)*(1-smooth(104,108,z));
  return raw+(foundersMeasured(x,z)-raw)*weight;
}

// Local, metre-scale profiles. An interval with n risers has n equal treads.
// The heights on the two open Jewett flights and Wang's exposed stair come
// from USGS 2021 returns. Covered intervals and riser counts are approximate.
function flight(name,x,z,dx,dz,width,rows,{cut=false,surface='#b7b3a4',sides='#918979'}={}) {
  const length=Math.hypot(dx,dz);
  return {name,x,z,dx:dx/length,dz:dz/length,width,rows,cut,surface,sides};
}
export const campusStairs=[
  // The architect's gallery passage fixes the east/west axis and clear width.
  jewettStair,
  flight('East gate',565.8,-237.6,-6.4,9.2,2.2,[
    [-2.2,null,0],[0,44.18,0],[6.3,45.72,9],[7.7,45.96,2],
    [9.6,46.13,1],[11.21,46.50,2],[13.45,null,0]
  ],{cut:true,surface:'#858784',sides:'#676c68'}),
  // Axis fitted to the class 3/4 return band. The 46.17 m surface above
  // this door is the slate canopy in the architects' photograph.
  flight('Wang southwest entrance',-289.56,-129.76,-6.1,2.2,2.7,[
    [-2.0,41.23,0],[2.45,41.23,0],[6.60,39.25,12],[8.6,39.21,0]
  ],{surface:'#aba8a0',sides:'#787b76'}),
];
const wang=campusStairs[2];
// The lower plaza leads southwest to mapped valley footway 150. Its final
// interval meets the coarser campus terrain at the approaching path.
const bendX=wang.x+wang.dx*8.5,bendZ=wang.z+wang.dz*8.5;
const endX=-303.0,endZ=-120.1,approachLength=Math.hypot(endX-bendX,endZ-bendZ);
campusStairs.push(flight('Wang lower plaza',bendX,bendZ,endX-bendX,endZ-bendZ,2.7,[
  [-1.0,39.21,0],[2.1,39.18,0],[approachLength,null,0]
],{surface:'#aaa99d'}));
campusStairs.push(davisStair);
// Cedar's assessor photograph shows three shallow steps to the screened
// porch. The DEM at the door is 45.71 m; the former 45.68 m door was buried.
// 46.23 m is an estimated porch floor, not a surveyed threshold elevation.
export const cedarPorchStair=flight('Cedar Lodge porch',635.02993,285.62298,-.61527,-.78832,1.72,[
  [-.32,46.23,0],[.12,46.23,0],[1.18,45.80,3],[1.85,null,0]
],{cut:true,surface:'#aaa49a',sides:'#9d796d'});
campusStairs.push(cedarPorchStair);
// The 2017 panorama and registered College plan put the long flight at the
// east edge of Founders Terrace. Class-2 USGS ground returns measure 38.2 m
// on the lower path, 42.23 m at the stair head, and 42.29 m on its landing.
// The riser count and width are estimated from the ground photograph.
// Panorama: https://www.google.com/maps/@?api=1&map_action=pano&panoid=sfsClFtDHjymJMvGPe5ytw
// College terrace plan: https://www1.wellesley.edu/sites/default/files/assets/departments/facilities/files/1998_landscape_master_planpt2.pdf#page=15
export const foundersTerraceStair=flight('Founders Terrace south stair',-1.55,101,0,-1,2.15,[
  [-5,null,0],[-3,38.20,0],[0,38.33,0],[14,42.23,20],[17,42.29,0]
],{cut:true,surface:'#aba9a2',sides:'#84817b'});
campusStairs.push(foundersTerraceStair);
// A level turn reaches the short, rising approach to the recessed green door.
// The second-floor threshold follows the facade's 3.145 m window-row spacing:
// the lower sill is 41.48 m and the next is 44.62 m, placing the floor near
// 43.95 m. Lidar has no returns directly against this wall.
export const foundersTerraceTurn=flight('Founders Terrace upper turn',-1.55,84,1,0,2.35,[
  [-.25,42.29,0],[1.8,42.29,0]
],{cut:true,surface:'#aaa9a1'});
// The landing runs on 0.85 m past the flight's old end to Founders' south face, on the class-6
// line (footprint 49, edge 50), so its eastern corner meets the wall and no gap opens under the door.
// The flight runs up beside the building's south-east face (edge 49): its treads reach that wall, as a
// flight built against a wall does, where a 2.1 m flight left a trench of bare ground 1.1 to 1.5 m wide
// between the two. Its east side stays where it was, so the door keeps its place on the landing.
const doorRun=Math.hypot(3.5,8.5),doorLanding=.85;
export const foundersTerraceDoorStair=flight('Founders Terrace green door',-.6935,83.7144,3.5,-8.5,3.6,[
  [-.3,42.29,0],[doorRun-1.1,43.95,9],[doorRun+doorLanding,43.95,0]
],{cut:true,surface:'#aaa8a0'});
export const foundersTerraceEntrance={door:[3.5,74.8],arrival:[3.5,75.35],floor:43.95};
// The door flight is listed first: its foot and lowest tread overlap the turn's north edge, and there the
// tread a walker stands on is the flight's.
campusStairs.push(foundersTerraceDoorStair,foundersTerraceTurn);
// The flight's open east side is a laid stone cheek with a coping 0.3 m over the line of its nosings,
// level along the landing, and an iron rail like the south stair's on it. The bank falls away
// beside it, and by the landing the cheek is the west end wall of the sunken strip 4.8 m below
// (dist/yard-walls.js draws it). It runs from the flight's foot into the face.
export const foundersDoorCheek={thick:.45,rise:.3,rail:.95,from:-.3,to:doorRun+doorLanding+.2};
export function foundersDoorPitch(s){
  // The line through the treads' front edges, which stand at the middle of each rise.
  const [[s0,y0],[s1,y1,n]]=foundersTerraceDoorStair.rows;
  return Math.min(y1,y0+(y1-y0)*((s-s0)/(s1-s0)+.5/n));
}
// A point on the cheek: s along the flight, d out from the flight's east edge (0 inner face, thick outer).
export const foundersDoorCheekAt=(s,d)=>point(foundersTerraceDoorStair,s,foundersTerraceDoorStair.width/2+d);
function foundersDoorRailTop(x,z){
  const p=foundersTerraceDoorStair,a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,d=-a*p.dz+b*p.dx-p.width/2;
  const {thick,rail,from,to}=foundersDoorCheek;
  if(s<from-.05||s>to||d< -.02||d>thick+.05)return -Infinity;
  return foundersDoorPitch(s)+rail;
}
// Bluestone bands follow the south facade and its west lawn, preserving the
// uphill grade visible in the 1998 plan and the class-2 terrace returns.
const terraceStations=[[-1.55,84,42.29],[-4,86,42.33],[-15,80,43.60],[-23,77,43.63],[-39,71,43.62],[-50,67,43.60]];
export const foundersTerraceWalks=terraceStations.slice(1).map(([x,z,y],i)=>{
  const [sx,sz,sy]=terraceStations[i],length=Math.hypot(x-sx,z-sz);
  // Finish the western slab against the existing ground over its last two
  // metres. This is an edge transition, not a new route to the lower Dell.
  const rows=i===terraceStations.length-2
    ? [[-.42,sy,0],[length-1.58,sy+(y-sy)*(length-1.16)/(length+.84),0],[length+.42,null,0]]
    : [[-.42,sy,0],[length+.42,y,0]];
  return flight('Founders Terrace bluestone walk '+(i+1),sx,sz,x-sx,z-sz,2.7,rows,
    {cut:true,surface:'#a5a6a3',sides:'#858780'});
});
campusStairs.push(...foundersTerraceWalks);
// The 2017 south-stair panorama shows a stone wall with a level top running west from the stair
// head along the terrace edge, about 1.3 m over the bank by the stair; its top is level with the
// stair rails' upper ends, about 1 m over the stair head. It stands just outside the second
// bluestone walk, from the stair's west cheek to where the bank in front rises to its top; beyond,
// the walk's own retained edge carries the terrace on.
export const foundersTerraceWall={line:[[-2.95,88.59],[-9.54,85.0]],top:43.3,half:.23};
export function onFoundersTerraceWall(x,z,margin=0){
  const {line:[[ax,az],[bx,bz]],half}=foundersTerraceWall,dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
  const s=((x-ax)*dx+(z-az)*dz)/length,d=Math.abs((x-ax)*dz-(z-az)*dx)/length;
  return s>=-margin&&s<=length+margin&&d<=half+margin;
}
// The owner's paired winter photographs look from Tower Court toward Lake
// Waban and back from the lower turn. The 2025 MassGIS aerial places the
// straight flight between the mapped paths at x≈-264, z≈127–138. USGS 2021
// class-2 returns hold the court at 47.4 m, descend to 43.3 m, then level
// across the eastward landing. Width and the 22 risers are photo estimates.
export const towerLakeStair=flight('Tower Court lake stair',-264,124,0,1,7.0,[
  [-8,null,0],[-4,47.59,0],[2.6,47.40,0],[13.9,43.31,22],[14.8,43.28,0]
],{cut:true,surface:'#777874',sides:'#595b59'});
export const towerLakeLanding=flight('Tower Court lake landing',-273,140.85,1,0,4.3,[
  [0,43.28,0],[19,43.26,0],[22,null,0]
],{cut:true,surface:'#6d706e',sides:'#5e625f'});
// The reverse photograph also shows a narrower continuation below the turn.
// Class-2 returns fall from about 43.2 to 41.2 m over its next five metres.
export const towerLakeLowerStair=flight('Tower Court lower lake stair',-269,143,0,1,2.4,[
  [-.6,43.24,0],[0,43.20,0],[4.8,41.22,9],[6.1,null,0]
],{cut:true,surface:'#777874',sides:'#595b59'});
campusStairs.push(towerLakeStair,towerLakeLanding,towerLakeLowerStair);
export const towerLakePosts=[-272,-267.5,-263,-258.5,-254].map(x=>[x,143]);
// A small grass panel lies between the upper bluestone band and the wall.
// The plan fixes its outline approximately; class-2 returns keep it near
// 43.6 m, with a retained masonry edge along the downslope side.
export const foundersTerraceLawn=[[-15.2,77.7],[-23,74.3],[-38.5,68.5],[-39,71.3],[-23,77.2],[-15.2,80.3]];
export const foundersTerraceLawnHeight=(x,z)=>contains(foundersTerraceLawn,x,z)?43.64:null;
// The alumni photograph shows a short buff-stone stair between two handrails.
// The relative rise and tread lengths are estimated against the double door.
export const beebeQuadStair=flight('Beebe Quad doorway',-212.48,-211.7,1,0,2.78,[
  [-.1,48.89-.025,0],[.66,48.89-.025,0],[1.55,48.44,3],[1.90,null,0]
],{cut:true,surface:'#c6bba7',sides:'#a39784'});
campusStairs.push(beebeQuadStair);

// The College's west elevation shows three pale steps to the arched Shafer door.
export const shaferQuadStair=flight('Shafer Quad doorway',shaferWall,shaferQuadEntrance.door[1],-1,0,shaferStairWidth,[
  [-.15,shaferThreshold-.025,0],[.53,shaferThreshold-.025,0],[1.53,48.42,3],[2.10,null,0]
],{cut:true,surface:'#b8afa0',sides:'#8f8579'});
campusStairs.push(shaferQuadStair);

// The broad north landing joins the two ends of the mapped chapel walk.
// The 2025 state aerial locates the paving. Riser count and levels are estimated
// from the street photographs and DEM. Outer ends meet the existing paths.
// The levels use surveyed 2 m ground beside each entrance:
// each foot is the ground it stands on, and the east landing is the measured
// terrace before that door (39.9 to 40.0 m).
export const houghtonApproaches={
  2:houghtonWestStair,
  8:flight('Houghton east entrance',93.85,198.95,14.7,5.1,4.4,[[-.1,39.98,0],[2.8,39.98,0],[13.5,null,0]],{cut:true}),
  // North: the July 2017 panorama from Tupelo Lane (42.2918996,-71.3043177, heading 200)
  // shows the porch steps between two lamp pedestals, about 3.4 m wide (read from the
  // panorama against the 2.4 m door), landing on a level paved terrace between the beds.
  11:flight('Houghton north entrance',84.5,171.45,5.5,-15.8,3.4,[[-.1,39.85,0],[2.9,39.85,0],[5.5,39.13,5],[5.6,null,0]])
};
// From the terrace a wide flight runs down to the brick walk at the lane, 7.0 m wide and
// centred on the door (its foot reads 6.7 m and its head 7.2 m in the same panorama). The
// survey has the terrace at 39.1 m to 7.2 m out and the bank falling 1.25 m to 37.85 m by
// 11 m out: eight risers.
export const houghtonNorthTerrace=flight('Houghton north terrace',86.28,166.35,5.5,-15.8,7.0,[[0,39.13,0],[1.8,39.1,0],[5.6,37.85,8],[6.4,null,0]]);
const houghtonFlights=[...Object.values(houghtonApproaches),houghtonNorthTerrace];
campusStairs.push(...houghtonFlights);
// Operator approach photos: six broad white steps lead to a level covered
// porch. Approximate datum fitted to local terrain, not a surveyed threshold.
export const childrensCenterStair=flight('Children’s Center porch',532.35,-197.35,0,-1,6.0,[
  [0,51.53,0],[4.05,51.53,0],[6.75,50.47,6],[7.15,null,0]
],{cut:true,surface:'#e3e2d8',sides:'#cbcabe'});
campusStairs.push(childrensCenterStair);

const point=(p,s,v)=>[p.x+p.dx*s-p.dz*v,p.z+p.dz*s+p.dx*v];
export const childrensCenterPlan=[point(childrensCenterStair,0,-3),point(childrensCenterStair,7.15,-3),point(childrensCenterStair,7.15,3),point(childrensCenterStair,0,3)];
export const childrensCenterTreads=Array.from({length:7},(_,i)=>[point(childrensCenterStair,4.05+i*.45,-3),point(childrensCenterStair,4.05+i*.45,3)]);
export const cedarPorchPlan=[point(cedarPorchStair,-.32,-.86),point(cedarPorchStair,1.85,-.86),
  point(cedarPorchStair,1.85,.86),point(cedarPorchStair,-.32,.86)];
export const cedarPorchTreads=Array.from({length:4},(_,i)=>{
  const s=.12+i*(1.06/3);return [point(cedarPorchStair,s,-.86),point(cedarPorchStair,s,.86)];
});
export function onHoughtonPaving(x,z,margin=0){
  if(x<50-margin||x>110+margin||z<158-margin||z>206+margin)return false;
  return houghtonFlights.some(p=>{
    const a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,v=-a*p.dz+b*p.dx;
    return s>=p.rows[0][0]-margin&&s<=p.rows.at(-1)[0]+margin&&Math.abs(v)<=p.width/2+margin;
  });
}
export const houghtonPaving=houghtonFlights.map(p=>{
  const near=p.rows[0][0],far=p.rows.at(-1)[0],w=p.width/2;
  return [point(p,near,-w),point(p,far,-w),point(p,far,w),point(p,near,w)];
});
const shaferPlanPoint=(distance,side)=>point(shaferQuadStair,distance,side*shaferStairWidth/2);
export const shaferStairPlan=[shaferPlanPoint(0,-1),shaferPlanPoint(2.1,-1),shaferPlanPoint(2.1,1),shaferPlanPoint(0,1)];
const beebePlanPoint=(s,side)=>point(beebeQuadStair,s,side*beebeQuadStair.width/2);
export const beebeStairPlan=[beebePlanPoint(-.1,-1),beebePlanPoint(1.9,-1),beebePlanPoint(1.9,1),beebePlanPoint(-.1,1)];
const [,[beebeHead],[beebeFoot,,beebeRises]]=beebeQuadStair.rows;
export const beebeTreadLines=Array.from({length:beebeRises+1},(_,i)=>{
  const d=beebeHead+(beebeFoot-beebeHead)*i/beebeRises;
  return [beebePlanPoint(d,-1),beebePlanPoint(d,1)];
});
export const shaferTreadLines=[.53,.53+1/3,.53+2/3,1.53].map(d=>[shaferPlanPoint(d,-1),shaferPlanPoint(d,1)]);
export const foundersTerraceStairPlan=(()=>{
  const p=foundersTerraceStair,w=p.width/2,near=p.rows[0][0],far=p.rows.at(-1)[0];
  return [point(p,near,-w),point(p,near,w),point(p,far,w),point(p,far,-w)];
})();
export const foundersTerraceUpperPlans=[foundersTerraceTurn,foundersTerraceDoorStair,...foundersTerraceWalks].map(p=>{
  const w=p.width/2,near=p.rows[0][0],far=p.rows.at(-1)[0];
  return [point(p,near,-w),point(p,near,w),point(p,far,w),point(p,far,-w)];
});
export const foundersTerraceTreads=Array.from({length:20},(_,i)=>{
  const p=foundersTerraceStair,s=i*14/20,w=p.width/2;
  return [point(p,s,-w),point(p,s,w)];
}).concat(Array.from({length:9},(_,i)=>{
  const p=foundersTerraceDoorStair,s=i*(doorRun-1.1)/9,w=p.width/2;
  return [point(p,s,-w),point(p,s,w)];
}));
const foundersRailRise=.93,foundersRailCap=.03;
export const foundersTerraceRails=[-1,1].map(side=>{
  const p=foundersTerraceStair,w=side*p.width/2;
  return [point(p,0,w),point(p,14.4,w)];
});
const flightPlan=p=>{
  const w=p.width/2,near=p.rows[0][0],far=p.rows.at(-1)[0];
  return [point(p,near,-w),point(p,near,w),point(p,far,w),point(p,far,-w)];
};
export const towerLakePlans=[towerLakeStair,towerLakeLanding,towerLakeLowerStair].map(flightPlan);
// These flights interrupt paths diagonally. Keep the remaining tread all
// the way to the edge of the flight even when its centre is on a stair.
export const stairWalkCuts=[towerLakeStair,towerLakeLanding,towerLakeLowerStair,jewettStair,foundersTerraceStair,shaferQuadStair].map(p=>{
  // Only a join at the foot of a flight or the open end of a landing
  // shares elevation with the walk. Retaining walls separate two levels.
  function joinHeight(ground,x,z){
    const s=(x-p.x)*p.dx+(z-p.z)*p.dz;
    const atFoot=(p===towerLakeStair||p===foundersTerraceStair)&&s<=p.rows[1][0];
    const atEnd=(p===towerLakeLanding||p===shaferQuadStair)&&s>=p.rows.at(-2)[0];
    if(!atFoot&&!atEnd)return null;
    // Sample just inside the stair to resolve rounding along a cut edge.
    const mid=(p.rows[0][0]+p.rows.at(-1)[0])/2;
    return campusStairHeight(ground,x+(p.x+p.dx*mid-x)*1e-6,z+(p.z+p.dz*mid-z)*1e-6);
  }
  return {ring:flightPlan(p),joinHeight};
});
export const towerLakeTreads=Array.from({length:22},(_,i)=>{
  const p=towerLakeStair,s=2.6+i*(13.9-2.6)/22,w=p.width/2;
  return [point(p,s,-w),point(p,s,w)];
});
const towerRailOffsets=[-3.18,0,3.18],towerRailRise=.94,towerRailCap=.026;
export const towerLakeRails=towerRailOffsets.map(v=>[point(towerLakeStair,2.6,v),point(towerLakeStair,13.9,v)]);
const towerLakeIncline=s=>47.40+(43.31-47.40)*clamp((s-2.6)/(13.9-2.6),0,1);
function towerLakeRailTopAt(x,z,margin=.25){
  const p=towerLakeStair,a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,v=-a*p.dz+b*p.dx;
  if(s>=2.5&&s<=14.1&&towerRailOffsets.some(line=>Math.abs(v-line)<.055+margin))
    return towerLakeIncline(s)+towerRailRise+towerRailCap;
  return -Infinity;
}
export function towerLakeLandingBarrier(x,z,feet=-Infinity,margin=.25){
  if(Math.abs(x+273)<.2+margin&&z>=138.6-margin&&z<=143.1+margin&&feet<43.72)return true;
  return towerLakePosts.some(([px,pz])=>Math.abs(x-px)<.18+margin&&Math.abs(z-pz)<.18+margin&&feet<44.76);
}
function foundersRailHeight(ground,s,v){
  return campusStairHeight(ground,...point(foundersTerraceStair,s,v));
}
function foundersRailTopAt(ground,x,z){
  const p=foundersTerraceStair,a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,v=-a*p.dz+b*p.dx;
  if(s<0||s>14.4||Math.abs(Math.abs(v)-p.width/2)>.24)return -Infinity;
  const rail=clamp(s,0,14),start=Math.floor(rail),t=rail-start;
  const railV=Math.sign(v)*(p.width/2-.08);
  return (1-t)*foundersRailHeight(ground,start,railV)+t*foundersRailHeight(ground,start+1,railV)+foundersRailRise+foundersRailCap;
}
// A player descending onto a rail or coping can land at its top. A walker
// approaching its side still has to clear the full height before entering.
export function stairGuardTop(ground,x,z){
  if(x>528&&x<537&&z>-205&&z<-201)return childrensCenterGuardTop(x,z);
  if(x>-6&&x<1&&z>19&&z<27)return greenQuadGuardTop(x,z);
  if(x>50&&x<60&&z>183&&z<188)return chapelWestRailTop(x,z);
  if(x>-16.4&&x<-2.4&&z>81&&z<89.2&&onFoundersTerraceWall(x,z,.2))return foundersTerraceWall.top+.05;
  if(x>-1&&x<6.5&&z>73&&z<86){const top=foundersDoorRailTop(x,z);if(top>-Infinity)return top;}
  if(x>-4&&x<1&&z>86&&z<102)return foundersRailTopAt(ground,x,z);
  if(x>-269&&x<-259&&z>126&&z<139)return towerLakeRailTopAt(x,z);
  return jewettStairGuardTop(x,z);
}
function at(x,z) {
  for(const p of campusStairs){
    const a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,v=-a*p.dz+b*p.dx;
    if(s>=p.rows[0][0]&&s<=p.rows.at(-1)[0]&&Math.abs(v)<=p.width/2)return {p,s,v};
  }
  return null;
}
export const campusStairPaving=(x,z)=>mungerCourtPaving(x,z)||at(x,z)!==null;
// Farther down the Jewett cut the high bank is also a wall when approached
// from above. Sample the bank just outside the cut on both approaches.
export function jewettSideBarrier(ground,x,z,feet=-Infinity){
  if(x< -135||x> -79||z< -39||z> -10)return false;
  const p=jewettStair,a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,v=-a*p.dz+b*p.dx;
  if(s<12||s>p.rows.at(-1)[0]-.25||Math.abs(Math.abs(v)-p.width/2)>.24)return false;
  const edge=Math.sign(v)*p.width/2,bank=ground(...point(p,s,edge*1.05));
  return feet<bank+.45&&bank-campusStairHeight(ground,...point(p,s,edge*.99))>.48;
}
export function stairBarrier(ground,x,z,feet=-Infinity) {
  if(jewettSideBarrier(ground,x,z,feet))return true;
  if(feet<stairGuardTop(ground,x,z)||towerLakeLandingBarrier(x,z,feet))return true;
  for(const p of campusStairs){
    if(p===towerLakeLanding&&x>-270.4&&x<-267.6&&z>142.45)continue;
    const a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,v=-a*p.dz+b*p.dx;
    if(s<p.rows[0][0]+.25||s>p.rows.at(-1)[0]-.25||Math.abs(Math.abs(v)-p.width/2)>.24)continue;
    const q=point(p,s,Math.sign(v)*(p.width/2-.02));
    const walked=campusStairHeight(ground,...q),land=ground(x,z);
    if(p===wang && s<6.6 && feet<walked+.88)return true;
    if(p.cut && Math.abs(walked-land)>.48 && feet<Math.max(walked,land)-.15)return true;
  }
  return false;
}
const elevation=(p,row,v,ground)=>row[1]??ground(...point(p,row[0],v));
const sectionCount=(a,b)=>b[2]||Math.max(1,Math.ceil((b[0]-a[0])/2));
function surfaceLevel(p,a,b,v,t,ground){
  const lo=elevation(p,a,v,ground);
  return lo+(elevation(p,b,v,ground)-lo)*t+.025;
}

export function campusStairHeight(ground,x,z) {
  if(onJewettLanding(x,z))return jewettLandingHeight(ground,x,z);
  const hit=at(x,z);
  if(!hit)return ground(x,z);
  const {p,s,v}=hit;
  const i=Math.max(1,p.rows.findIndex(row=>row[0]>=s)),lo=p.rows[i-1],hi=p.rows[i];
  const h=elevation(p,lo,v,ground),fraction=(s-lo[0])/(hi[0]-lo[0]);
  if((p===jewettStair&&i===3)||houghtonFlights.includes(p)||p===shaferQuadStair||p===cedarPorchStair||p===childrensCenterStair||p===beebeQuadStair||p===foundersTerraceStair||p===foundersTerraceDoorStair||p===towerLakeStair||p===towerLakeLowerStair){
    // Use the precise section emitted by addCampusStairs, including the
    // diagonal on the apron triangles and the rise at each tread edge.
    const n=sectionCount(lo,hi);
    const section=Math.min(n-1,Math.floor(fraction*n)),f=fraction*n-section;
    const g=(v+p.width/2)/p.width;
    const near=hi[2]?(section+.5)/n:section/n;
    const far=hi[2]?near:(section+1)/n;
    const level=(side,t)=>surfaceLevel(p,lo,hi,side,t,ground);
    const a=level(-p.width/2,near),b=level(p.width/2,near);
    const c=level(p.width/2,far),d=level(-p.width/2,far);
    return g>=f?a*(1-g)+b*(g-f)+c*f:a*(1-f)+c*g+d*(f-g);
  }
  return h+(elevation(p,hi,v,ground)-h)*fraction;
}

export function campusStairOrForecourtHeight(ground,x,z) {
  const forecourt=quadForecourtHeight(x,z);
  return greenQuadEntryHeight(ground,x,z)??(forecourt===null||campusStairPaving(x,z)?campusStairHeight(ground,x,z):forecourt);
}

// The 15 m terrain DEM bridges over the recessed Jewett court. The surveyed
// stair profiles cut narrow openings through the coarser terrain mesh.
const cutRoutes=campusStairs.filter(p=>p.cut);
const cutBounds=cutRoutes.map(p=>{
  const pts=[p.rows[0][0],p.rows.at(-1)[0]].flatMap(s=>[point(p,s,-p.width/2),point(p,s,p.width/2)]);
  return [Math.min(...pts.map(v=>v[0])),Math.min(...pts.map(v=>v[1])),
    Math.max(...pts.map(v=>v[0])),Math.max(...pts.map(v=>v[1]))];
});
export const terrainNeedsStairCut=(x0,z0,x1,z1)=>cutBounds.some(([l,n,r,s])=>l<=x1&&r>=x0&&n<=z1&&s>=z0);
const cutHalfWidth=p=>p===foundersTerraceStair?p.width/2-.10:p.width/2;
export const stairTerrainCut=cutRoutes.map(p=>{
  const f=n=>n.toFixed(7);
  return `{vec2 d=p-vec2(${f(p.x)},${f(p.z)});vec2 a=vec2(${f(p.dx)},${f(p.dz)});
    float s=dot(d,a);if(s>=${f(p.rows[0][0])}&&s<=${f(p.rows.at(-1)[0])}
    &&abs(dot(d,vec2(-a.y,a.x)))<=${f(cutHalfWidth(p))})discard;}`;
}).join('\n');
// The same openings, for checks made without a GPU.
export const inStairTerrainCut=(x,z)=>cutRoutes.some(p=>{
  const a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz;
  return s>=p.rows[0][0]&&s<=p.rows.at(-1)[0]&&Math.abs(-a*p.dz+b*p.dx)<=cutHalfWidth(p);
});

export function addCampusStairs(batch,ground) {
  addGreenQuadEntry(batch,ground);
  for(const p of campusStairs){
    const half=p.width/2;
    if(p.cut){
      for(const end of [p.rows[0][0],p.rows.at(-1)[0]]){
        const seam=v=>{const xy=point(p,end,v);return [xy[0],p===foundersTerraceStair?foundersTerrainHeight(ground,...xy):ground(...xy),xy[1]];};
        const [l,r]=[seam(-half),seam(half)],low=(v,t)=>[v[0],t,v[2]];
        for(let i=0;i<8;i++){
          const a=seam(-half+p.width*i/8),b=seam(-half+p.width*(i+1)/8);
          const h=l[1]+(r[1]-l[1])*i/8,k=l[1]+(r[1]-l[1])*(i+1)/8;
          batch.quad(low(a,h+.026),low(b,k+.026),low(b,b[1]-.15),low(a,a[1]-.15),p.sides);
        }
      }
    }
    for(let i=1;i<p.rows.length;i++){
      if(p===jewettStair&&i===1)continue; // The quad landing fills this end of the terrain cut.
      const a=p.rows[i-1],b=p.rows[i],steps=b[2];
      const upperJewett=p===jewettStair&&a[0]<12;
      const n=sectionCount(a,b);
      const vertex=(s,v,t)=>{
        const [x,z]=point(p,s,v);
        return [x,surfaceLevel(p,a,b,v,t,ground),z];
      };
      if(p===wang && i<=2){
        for(const side of [-1,1]){
          const nearV=side*half,outerV=side*(half+.15);
          const face=[vertex(a[0],nearV,0),vertex(b[0],nearV,1)];
          const cap=[vertex(a[0],outerV,0),vertex(b[0],outerV,1)];
          const top=([x,y,z])=>[x,y+.90,z];
          batch.quad(...face,top(face[1]),top(face[0]),'#9a9b90');
          batch.quad(...cap,top(cap[1]),top(cap[0]),'#767b77');
          batch.quad(top(face[0]),top(face[1]),top(cap[1]),top(cap[0]),'#bcbeb3');
          batch.quad(face[1],cap[1],top(cap[1]),top(face[1]),'#96998e');
        }
      }
      // A flight's two ends are closed like its sides. Wang's south-west landing stood 2.6 m over the
      // ground at its head with nothing under it. A cut flight's ends are closed by its seam above.
      if(!p.cut)for(const [s,t] of [...(i===1?[[a[0],0]]:[]),...(i===p.rows.length-1?[[b[0],1]]:[])]){
        const l=vertex(s,-half,t),r=vertex(s,half,t),under=q=>[q[0],ground(q[0],q[2])-.10,q[2]];
        if(Math.max(l[1]-ground(l[0],l[2]),r[1]-ground(r[0],r[2]))>.05)batch.quad(l,r,under(r),under(l),p.sides);
      }
      for(let j=0;j<n;j++){
        const t=j/n,u=(j+1)/n,s=a[0]+(b[0]-a[0])*t,end=a[0]+(b[0]-a[0])*u;
        const t0=steps?(t+u)/2:t,t1=steps?t0:u;
        const al=vertex(s,-half,t0),ar=vertex(s,half,t0),bl=vertex(end,-half,t1),br=vertex(end,half,t1);
        batch.quad(al,ar,br,bl,upperJewett?'#797873':p.surface);
        if(steps){
          // One riser joins neighbouring tread centres. Only the last tread
          // needs a second face where it meets the landing.
          const previous=j?(j-.5)/n:t;
          const lowL=vertex(s,-half,previous),lowR=vertex(s,half,previous);
          batch.quad(lowL,al,ar,lowR,upperJewett?'#62625e':p.sides);
          const highL=vertex(end,-half,u),highR=vertex(end,half,u);
          if(j===n-1)batch.quad(bl,highL,highR,br,upperJewett?'#62625e':p.sides);
          if(p===foundersTerraceStair||p===foundersTerraceDoorStair){
            // A shallow pale edge on the visible riser stays legible from
            // the south path, where the horizontal nosing is foreshortened.
            batch.quad([highL[0],highL[1]-.055,highL[2]],highL,highR,
              [highR[0],highR[1]-.055,highR[2]],'#c4c0b4');
          }
          // A narrow, lighter nosing remains visible when descending in shade.
          const founders=p===foundersTerraceStair||p===foundersTerraceDoorStair;
          const toe=Math.min(founders?.065:.027,(end-s)*(founders?.16:.09));
          batch.quad(al,ar,vertex(s+toe,half,t0),vertex(s+toe,-half,t0),
            founders?'#88867e':upperJewett?'#999991':p===towerLakeStair||p===towerLakeLowerStair?'#797871':p===campusStairs[1]?'#95968d':'#b9b6a8');
        }
        for(const [side,top,far] of [[-1,al,bl],[1,ar,br]]){
          // Jewett's brick cheek already closes this face. A second surface
          // at exactly that position flickered as the camera moved.
          if(p===jewettStair&&end>jewettWall.start&&s<jewettWall.end){
            if(s>=jewettWall.start&&end<=jewettWall.end)continue;
            const lo=s<jewettWall.start?s:jewettWall.end;
            const hi=end>jewettWall.end?end:jewettWall.start;
            const edge=d=>[0,1,2].map(k=>top[k]+(far[k]-top[k])*(d-s)/(end-s));
            const bottom=([x,,z])=>[x,ground(x,z)-.10,z];
            const left=edge(lo),right=edge(hi);
            batch.quad(left,right,bottom(right),bottom(left),p.sides);
            continue;
          }
          if(p===foundersTerraceStair){
            // Close the hairline cut against the measured terrain with a
            // narrow stone skirt, without adding a separate lawn bank.
            const belowTop=[top[0],ground(top[0],top[2])-.08,top[2]];
            const belowFar=[far[0],ground(far[0],far[2])-.08,far[2]];
            batch.quad(top,far,belowFar,belowTop,'#918d83');
            const [outerX,outerZ]=point(p,s,side*(half+.24));
            const [outerFarX,outerFarZ]=point(p,end,side*(half+.24));
            const outerTop=[outerX,ground(outerX,outerZ)+.025,outerZ];
            const outerFar=[outerFarX,ground(outerFarX,outerFarZ)+.025,outerFarZ];
            if(side<0)batch.quad(top,far,outerFar,outerTop,'#918d83');
            else batch.quad(outerTop,outerFar,far,top,'#918d83');
            // Where a tread meets the one below, the skirt's two slopes leave a triangle open at the riser.
            if(steps&&j)batch.tri(vertex(s,side*half,(j-.5)/n),top,outerTop,'#918d83');
            continue;
          }else if(foundersTerraceWalks.includes(p)&&side===-1){
            const low=[top[0],ground(top[0],top[2])-.10,top[2]];
            const lowEnd=[far[0],ground(far[0],far[2])-.10,far[2]];
            const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
            const courses=['#827f76','#a09c90','#8d8a80'];
            for(let k=0;k<3;k++)batch.quad(blend(low,top,k/3),blend(lowEnd,far,k/3),
              blend(lowEnd,far,(k+1)/3),blend(low,top,(k+1)/3),courses[(k+j)%3]);
            const capA=[top[0],top[1]+.025,top[2]],capB=[far[0],far[1]+.025,far[2]];
            const outA=point(p,s,-half-.19),outB=point(p,end,-half-.19);
            batch.quad(capA,capB,[outB[0],capB[1],outB[1]],
              [outA[0],capA[1],outA[1]],'#b9b4a6');
          }else if(p===foundersTerraceDoorStair&&side===1){
            // The east cheek is laid stone, drawn with the strip's wall (dist/yard-walls.js).
            continue;
          }else{
            const low=[top[0],ground(top[0],top[2])-.10,top[2]];
            const lowEnd=[far[0],ground(far[0],far[2])-.10,far[2]];
            batch.quad(top,far,lowEnd,low,p.sides);
          }
        }
      }
    }
    if(p===foundersTerraceStair){
      // Fine iron rails frame the photographed stone treads.
      const iron='#363d3a',sideOffsets=[-half+.08,half-.08];
      const location=(s,v,up=0)=>{
        const [x,z]=point(p,s,v);return [x,foundersRailHeight(ground,s,v)+up,z];
      };
      for(const v of sideOffsets){
        for(let s=0;s<=14;s+=2){
          const foot=location(s,v,.03),head=location(s,v,.92),dv=.032;
          batch.quad(location(s,v-dv,.03),location(s,v+dv,.03),location(s,v+dv,.92),location(s,v-dv,.92),iron);
          batch.quad([foot[0]-.027,foot[1],foot[2]],[foot[0]+.027,foot[1],foot[2]],[head[0]+.027,head[1],head[2]],[head[0]-.027,head[1],head[2]],iron);
        }
        for(const up of [.55,foundersRailRise])for(let s=0;s<14;s+=1){
          const a=location(s,v,up),b=location(s+1,v,up);
          batch.quad([a[0]-.03,a[1]-foundersRailCap,a[2]],[b[0]-.03,b[1]-foundersRailCap,b[2]],
            [b[0]+.03,b[1]+foundersRailCap,b[2]],[a[0]+.03,a[1]+foundersRailCap,a[2]],iron);
        }
      }
    }
    if(p===towerLakeStair){
      const iron='#343938',stone='#6c706b',cap='#959a91';
      const height=(s,v)=>{const xy=point(p,s,v);return campusStairHeight(ground,...xy);};
      const railPoint=(s,v,up)=>{const [x,z]=point(p,s,v);return [x,towerLakeIncline(s)+up,z];};
      // Three separate handrails make the broad photographed flight usable
      // from either side. The outer pair stands just inside the cheek walls.
      for(const v of towerRailOffsets){
        for(let s=2.6;s<=13.9;s+=1.5){
          const [x,z]=point(p,s,v),foot=[x,height(s,v)+.05,z],b=railPoint(s,v,towerRailRise);
          batch.quad([foot[0]-.028,foot[1],foot[2]],[foot[0]+.028,foot[1],foot[2]],
            [b[0]+.028,b[1],b[2]],[b[0]-.028,b[1],b[2]],iron);
        }
        for(let s=2.6;s<13.9;s+=.65){
          const e=Math.min(s+.65,13.9),a=railPoint(s,v,towerRailRise),b=railPoint(e,v,towerRailRise);
          batch.quad([a[0]-.034,a[1]-towerRailCap,a[2]],[b[0]-.034,b[1]-towerRailCap,b[2]],
            [b[0]+.034,b[1]+towerRailCap,b[2]],[a[0]+.034,a[1]+towerRailCap,a[2]],iron);
        }
      }
      // Low retained stone flanks the treads; its bottom follows the actual
      // local terrain while the cap follows the measured stair profile.
      for(const side of [-1,1])for(let s=2.6;s<13.9;s+=.5){
        const e=Math.min(s+.5,13.9),v=side*(half+.28),w=side*(half+.52);
        const [ax,az]=point(p,s,v),[bx,bz]=point(p,e,v);
        const [cx,cz]=point(p,s,w),[dx,dz]=point(p,e,w);
        const a=[ax,ground(ax,az)-.12,az],b=[bx,ground(bx,bz)-.12,bz];
        const ya=towerLakeIncline(s)+.50,yb=towerLakeIncline(e)+.50;
        batch.quad(a,b,[bx,yb,bz],[ax,ya,az],stone);
        batch.quad([ax,ya,az],[bx,yb,bz],[dx,yb, dz],[cx,ya,cz],cap);
      }
    }
  }
  // The lake-facing photograph resolves five slender capped columns rising
  // directly from the landing edge. The image does not establish the total
  // number beyond its frame. Retain the wall below the landing as a support.
  const box=(x,z,w,d,lo,hi,color)=>{
    const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
    batch.quad([l,lo,n],[r,lo,n],[r,hi,n],[l,hi,n],color);
    batch.quad([r,lo,s],[l,lo,s],[l,hi,s],[r,hi,s],color);
    batch.quad([l,lo,s],[l,lo,n],[l,hi,n],[l,hi,s],color);
    batch.quad([r,lo,n],[r,lo,s],[r,hi,s],[r,hi,n],color);
    batch.quad([l,hi,n],[r,hi,n],[r,hi,s],[l,hi,s],color);
  };
  for(const [cx,w] of [[-271.7,2.6],[-260.7,13.6]]){
    box(cx,143,w,.42,ground(cx,143)-.12,43.28,'#5e605b');
  }
  box(-273,140.9,.45,4.2,ground(-273,140.9)-.12,43.68,'#696960');
  for(const [x,z] of towerLakePosts){
    box(x,z,.46,.46,43.28,43.39,'#343a39');
    box(x,z,.29,.29,43.39,44.66,'#3e4544');
    box(x,z,.40,.40,44.66,44.76,'#555a58');
  }
  // The Founders terrace wall is laid stone, drawn with the other retaining walls (dist/yard-walls.js).
  const lawn=foundersTerraceLawn;
  // Two strips leave a clear panel of turf rather than paving the whole
  // retained court. The paved path occupies its south edge.
  for(const [a,b,c,d] of [[lawn[0],lawn[1],lawn[4],lawn[5]],
    [lawn[1],lawn[2],lawn[3],lawn[4]]])
    batch.quad([a[0],43.65,a[1]],[b[0],43.65,b[1]],
      [c[0],43.65,c[1]],[d[0],43.65,d[1]],'#93a874');
}
