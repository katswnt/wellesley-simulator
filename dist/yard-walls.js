// Retaining walls at the edges of two paved yards and a terrace. The 2 m survey grid cannot hold
// a vertical step: it ramps from the yard up the bank across the wall's line, so the
// yard tilts up into a lawn in front of the wall and the windows over it are buried.
// Each yard is graded to a plane fitted to the survey's own points inside it, the
// wall stands on its photographed line, the ramp left above the yard in front of the
// wall is not drawn, and the walker is stopped by the wall.
//
// Davis Museum / Jewett yard: the drive panorama 42.293899,-71.307037 (July 2017),
// headings 20, 60 and 115. A board-formed concrete wall with a pipe rail runs along
// the yard's north edge, about 0.45 m high at its west end, stepping up to 1.25 m and
// then to a 2 m block beside Jewett. A loading dock with black bumpers runs along
// Jewett's lower west wall, reached by six risers at its north end beside that block.
// Heading 72 shows the block is the west cheek of a second flight: its pipe rail falls
// from the bank to the dock along Jewett's wall, and a rail runs on west from its head
// along the bank behind the dumpster. Five risers of the dock's 0.175 m bring the dock
// to the bank's 43.6 m there.
// Shafer Hall's east court: the service-court panorama 42.2952217,-71.3069794
// (September 2012), headings 270 and 0. A dry fieldstone wall about 0.8 m high
// runs along the court's north side from the east wing and curves north round a
// planted bed to the drive. The two wide basement lights north of the wall stand
// over that bed, so the bed is held below their sills. At heading 268 the panorama
// shows the concrete loading platform at the wing's green double door: about 8.3 m
// along the wall, nine black bumpers on its face, a concrete step up to the door and
// four risers down to the court at its south end, with a pipe rail; a dumpster
// stands at its north end.
// Alumnae Hall's west terrace: the September 2012 panorama from the drive west of the
// hall (pano -IV3SdTECzKKTu-k1Aq_ww, heading 92) shows the three arched French doors
// opening onto a terrace held up by a brick retaining wall with a brownstone cap and a
// stone base course, a planted bed falling from its foot to the drive. The survey has the
// terrace flat at 38.2 m about 3 m out from the gable and the bed below it, but smooths
// the wall into a slope. Here the bed is the low side: it is graded to a plane fitted to
// the survey's points 2 to 5 m in front of the wall, and the wall stands on the line where
// the survey's terrace ends.
// Stone-Davis's north forecourt (dist/stone-davis-site.js): the July 2017 panorama from
// College Road (42.2914762,-71.3030235, headings 135, 180 and 225) shows the drive's asphalt
// running into a pocket between two dry fieldstone walls that hold the lawns up, the west
// one falling with the lawn from the beds' back corner to the asphalt, and low stone walls
// along the backs of the planted beds either side of the flight. The survey has the steps:
// 0.8-1.3 m at x 195 and at x 216-219, smoothed into ramps. Their low side is the
// forecourt's plane, and the beds' slope where they run along the beds.
// Founders Hall's south face east of the green-door flight (Green Hall footprint 49, edge 50):
// the 2021 class-2 returns hold a strip flat at 39.1 m from the wall out about 2 m, from the
// flight's east side to the oriel bays' east end, and grass from 2.5 m out, falling east from
// 42.0 m at the flight to the lower lawn; nothing returns between the two, so the strip's outer
// edge is a wall. The July 2017 panorama from the lower lawn (42.2924474,-71.3052435, heading
// 330) shows it: a stone retaining wall along the bank, its top falling with the grass, and steps
// at the strip's east end down to the lawn's path. The strip's west end is the flight's cheek.
import {contains,jewettPoint} from './campus-passages.js';
import {geo} from './map-data.js';
import {sampleGrid} from './swimming.js';
import {davisNorthYard,shaferEastCourt,stoneDavisForecourtLot} from './service-courts.js';
import {stoneDavisBedLevel,stoneDavisBedShader,stoneDavisEntryPoint,stoneDavisForecourtLevel,stoneDavisForecourtPart} from './stone-davis-site.js';

// Planes fitted by least squares to the survey's 2 m points inside each yard:
// 91 Davis points (all within 0.21 m) and 73 Shafer court points (within 0.13 m).
// North of z -231 the Shafer level climbs with the drive, 0.095 m a metre, as the
// survey does along x -114 to -112.
const davisLevel=(x,z)=>41.595+.0214*(x+120)+.0155*(z+75);
const shaferLevel=(x,z)=>45.019-.0267*(x+125)+.0041*(z+225)+.095*Math.max(0,-231-z);
// 15 survey points of the bed in front of Alumnae's west terrace wall (within 0.03 m).
const alumnaeBedLevel=(x,z)=>37.018+.0294*(x+405)-.0585*(z+170);
export const alumnaeTerraceTop=38.22;
const shaderLevel={
  alumnae:'37.018+.0294*(p.x+405.)-.0585*(p.y+170.)',
  davis:'41.595+.0214*(p.x+120.)+.0155*(p.y+75.)',
  shafer:'45.019-.0267*(p.x+125.)+.0041*(p.y+225.)+.095*max(0.,-231.-p.y)'
};

// Jewett's axes (dist/campus-passages.js): u east, out of the west wall at u -0.7; v south along it.
const jewett=(u,v)=>{const [x,,z]=jewettPoint(u,0,v);return [x,z];};
const jewettLocal=(x,z)=>[(x+134.5)*.94886+(z+2.9)*.3157,-(x+134.5)*.3157+(z+2.9)*.94886];
// The flight rises east from the yard to the dock; its north side is the tall block.
export const jewettDockStair={west:-3.3,east:-1.9,north:-80.9,south:-79.3,risers:6,rise:.175,run:.28};
export const jewettDock={west:-1.9,east:-.45,north:-80.9,south:-67.0};
// The upper flight climbs north from the dock's north end, between its cheek (the block,
// u -1.9 to -1.7) and Jewett's wall, to a landing at the bank's level.
export const jewettUpperStair={west:-1.7,cheek:-1.9,east:-.45,south:-80.9,north:-83.2,risers:5,rise:.175,run:.28};
const stairBase=davisLevel(...jewett(-3.3,-80.1));
export const jewettDockTop=stairBase+jewettDockStair.risers*jewettDockStair.rise;
const stepTop=u=>stairBase+jewettDockStair.rise*Math.min(jewettDockStair.risers-1,
  Math.max(1,Math.floor((u-jewettDockStair.west)/jewettDockStair.run)+1));
export const jewettUpperLanding=jewettDockTop+jewettUpperStair.risers*jewettUpperStair.rise;
// Shafer's loading platform (campus x/z): the wing's east wall is at x -135.6. Scaled from
// the door (1.5 m wide in quad-exteriors.js, at z -221.1): 1.95 m south of it to 6.35 m
// north, steps 1.1 m long south of that. Its top is held one door step (0.2 m) under the
// door sill, 46.6 m, about 1.3 m over the court as photographed (quad-exteriors.js shaferDoorSill);
// the photograph shows six risers up to the deck.
export const shaferDock={west:-135.6,east:-133.2,north:-227.45,south:-219.15,top:46.4};
export const shaferDockStair={north:-219.15,south:-217.65,risers:6,run:.3};
const shaferDockFoot=shaferLevel(-134.4,-218.6);
const shaferStepTop=z=>{const {north,run,risers}=shaferDockStair,rise=(shaferDock.top-shaferDockFoot)/risers;
  return shaferDock.top-rise*Math.min(risers,Math.floor((z-north)/run)+1);};
const onShaferDock=(x,z,e=0)=>x>shaferDock.west-.2&&x<shaferDock.east-e&&z>shaferDock.north+e&&z<shaferDockStair.south-e;
// Riser k of the upper flight stands (k-1) runs north of the dock's edge.
const upperStepTop=v=>{const {south,run,rise,risers}=jewettUpperStair;
  return jewettDockTop+rise*Math.min(risers,Math.max(1,Math.floor((south-v)/run)+1));};

// Each wall is a polyline along its yard face; the yard lies to the left of travel
// as plan x runs east and z south (normal -dz, dx). Runs share the line and set
// the height above the yard plane at each of their vertices.
const alumnaeGable={north:[-400.8,-180.0],south:[-406.4,-158.1]};
const alumnaeAt=(s,o)=>{const [ax,az]=alumnaeGable.north,[bx,bz]=alumnaeGable.south,l=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/l,dz=(bz-az)/l;
  return [ax+dx*s-dz*o,az+dz*s+dx*o];};
const alumnaeWallLine=[alumnaeAt(0,3.3),alumnaeAt(18.5,3.3)];
const alumnaeLocal=(x,z)=>{const [ax,az]=alumnaeGable.north,[bx,bz]=alumnaeGable.south,l=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/l,dz=(bz-az)/l;
  return [(x-ax)*dx+(z-az)*dz,-(x-ax)*dz+(z-az)*dx];};
// The terrace runs level from the gable to the back of the wall: a pale stone strip about a
// metre wide along the doors, then grass. The grid ramps down across the wall's line, so
// the terrace is drawn over it (dist/terrain.js lays the grass with the lawn's own shading).
export const alumnaeTerrace={from:0,to:18.5,out:3.3-.35,stone:1.0};
const onAlumnaeTerrace=(x,z)=>{
  if(x< -411||x> -399||z< -182||z> -156)return false;
  const [s,o]=alumnaeLocal(x,z);
  return s>=alumnaeTerrace.from&&s<=alumnaeTerrace.to&&o>0&&o<=alumnaeTerrace.out;
};
export function alumnaeTerraceGrass(batch,color='#7d8a55'){
  const {from,to,out,stone}=alumnaeTerrace,y=alumnaeTerraceTop+.012,v=([x,z])=>[x,y,z];
  for(let s0=from;s0<to-1e-6;s0+=1){
    const s1=Math.min(to,s0+1);
    batch.quad(v(alumnaeAt(s0,stone)),v(alumnaeAt(s0,out)),v(alumnaeAt(s1,out)),v(alumnaeAt(s1,stone)),color);
  }
  // Founders' bank, from the back of the strip's wall out to where the grid holds the grass.
  const {wallOut,thick,east,bankWest,bankOut}=foundersStrip,back=wallOut+thick,f=(s,o)=>{const [x,z]=foundersSouthAt(s,o);return [x,foundersBankLevel(s)+.012,z];};
  for(let s0=bankWest;s0<east-1e-6;s0+=1){
    const s1=Math.min(east,s0+1);
    batch.quad(f(s0,bankOut),f(s0,back),f(s1,back),f(s1,bankOut),color);
  }
}
// Founders' strip, measured along the face from its west corner (s) and out from it (o).
const foundersFace={from:[1.3,74.2],to:[18.1,78.6]};
const [foundersUx,foundersUz]=(([[ax,az],[bx,bz]])=>{const l=Math.hypot(bx-ax,bz-az);return [(bx-ax)/l,(bz-az)/l];})([foundersFace.from,foundersFace.to]);
export const foundersSouthAt=(s,o)=>[1.3+foundersUx*s-foundersUz*o,74.2+foundersUz*s+foundersUx*o];
export const foundersSouthLocal=(x,z)=>[(x-1.3)*foundersUx+(z-74.2)*foundersUz,-(x-1.3)*foundersUz+(z-74.2)*foundersUx];
// Level at 39.1 m to 12 m along, then down 0.33 m a metre to the lawn's 38.3 m by 14.4 m.
export const foundersStripLevel=(x,z)=>39.1-.33*Math.min(2.4,Math.max(0,foundersSouthLocal(x,z)[0]-12));
// The bank behind the wall, as the returns 2.5-7.5 m out read it in 2 m bins along the face: 42.0 m
// at 5 m along, 41.4 at 7, 40.6 at 9, 39.7 at 11 and 38.9 at 13, a fall of 0.385 m a metre. It is
// set 0.15 m over that fit, so the survey's own nodes behind the wall lie within 0.16 m of it.
export const foundersBankLevel=s=>Math.min(42.15,42.15-.385*(s-5));
// The bank reaches west to the flight's east side (bankWest), past the wall's west end.
export const foundersStrip={wallOut:2.1,thick:.45,west:3.75,east:14.4,bankWest:3.4,bankOut:5,cheekTop:43.85};
const foundersShader=`39.1-.33*min(2.4,max(0.,(p.x-1.3)*${foundersUx.toFixed(5)}+(p.y-74.2)*${foundersUz.toFixed(5)}-12.))`;
const onFoundersBank=(x,z)=>{
  if(x<2||x>20||z<74||z>86)return false;
  const [s,o]=foundersSouthLocal(x,z),{wallOut,thick,east,bankWest,bankOut}=foundersStrip;
  return s>=bankWest&&s<=east&&o>wallOut+thick&&o<=bankOut;
};
const sites=[
  {name:'davis',level:davisLevel,shader:shaderLevel.davis,yard:davisNorthYard,
    line:[[-124.5,-87.0],[-120.0,-86.0],[-117.0,-84.3],[-114.6,-83.0],jewett(-3.8,-80.9),jewett(-1.9,-80.9)],
    runs:[{from:0,rise:[.45,.7]},{from:1,rise:[1.25,1.25,1.25]},{from:3,rise:[2.0,2.0,2.0]}],
    kind:'concrete',thick:.3,rail:1.0,
    // The dock and its flight, and the yard in front of them, in Jewett's axes.
    // The upper flight and its landing are cut into the bank.
    extra:[[jewett(-4.9,-80.95),jewett(-.45,-80.95),jewett(-.45,-67.0),jewett(-4.9,-67.0)],
      [jewett(-1.9,-83.2),jewett(-.45,-83.2),jewett(-.45,-80.9),jewett(-1.9,-80.9)]]},
  {name:'shafer',level:shaferLevel,shader:shaderLevel.shafer,yard:shaferEastCourt,
    line:[[-136.1,-230.9],[-127.0,-230.7],[-121.0,-230.5],[-118.6,-230.75],[-116.7,-231.45],
      [-115.5,-232.75],[-114.95,-234.55],[-114.75,-237.0]],
    runs:[{from:0,rise:Array(8).fill(.8)}],
    kind:'stone',thick:.45,rail:0,extra:[]},
  // 3.3 m out from the gable (footprint 44, edge 9), from its north end 18.5 m south to the
  // brick planter at the south-west wing; the bed lies west, to the left of travel.
  {name:'alumnae',level:alumnaeBedLevel,shader:shaderLevel.alumnae,yard:null,
    line:alumnaeWallLine,runs:[{from:0,rise:alumnaeWallLine.map(q=>alumnaeTerraceTop-alumnaeBedLevel(...q))}],
    kind:'brick',thick:.35,rail:0,extra:[],bed:'#5f4b3b'},
  // West: the low wall from the flight's west side along the beds' back (d 3), then the
  // fieldstone wall north along the beds and the pocket to where the lawn meets the asphalt.
  {name:'stoneDavisWest',level:stoneDavisBedLevel,shader:stoneDavisBedShader,yard:null,
    line:[stoneDavisEntryPoint(-3.62,3),stoneDavisEntryPoint(-9.8,3),stoneDavisEntryPoint(-9.8,8),[195.0,203.0],[195.2,200.6]],
    tops:[43.55,43.9,43.1,42.42,41.8],kind:'stone',thick:.45,rail:0,extra:[]},
  // East: the fieldstone wall from the pocket's north-east corner south along the pocket and
  // the east bed, then the low wall west along the bed's back to the flight's east side.
  {name:'stoneDavisEast',level:stoneDavisBedLevel,shader:stoneDavisBedShader,yard:null,
    line:[[219.0,202.0],[217.0,204.6],stoneDavisEntryPoint(11.46,8),stoneDavisEntryPoint(10.5,3),stoneDavisEntryPoint(3.62,3)],
    tops:[42.85,43.02,43.34,43.85,43.55],kind:'stone',thick:.45,rail:0,extra:[]},
  // Founders' strip: the bank's wall from the steps at the east end west to the flight, its top
  // 0.15 m over the grass to 7 m along, then rising to the flight's cheek, which runs back into
  // the face just under the landing. (A run shorter than the cut's 3 m reach would fold its band.)
  {name:'foundersSouth',level:foundersStripLevel,shader:foundersShader,yard:null,
    line:[foundersSouthAt(foundersStrip.east,foundersStrip.wallOut),foundersSouthAt(7,foundersStrip.wallOut),
      foundersSouthAt(foundersStrip.west,foundersStrip.wallOut),foundersSouthAt(foundersStrip.west,-1.5)],
    tops:[foundersBankLevel(foundersStrip.east)+.15,foundersBankLevel(7)+.15,foundersStrip.cheekTop,foundersStrip.cheekTop],
    kind:'stone',thick:foundersStrip.thick,rail:0,extra:[],bed:'#9a958a'}
].map(site=>site.tops?{...site,runs:[{from:0,rise:site.line.map((q,i)=>site.tops[i]-site.level(...q))}]}:site);
// How far in front of a wall the survey's ramp can reach: a grid triangle with a
// corner behind the wall spans at most 2.83 m.
const reach=3,behind=.12;
const unit=(x,z)=>{const l=Math.hypot(x,z);return [x/l,z/l];};
for(const site of sites){
  const p=site.line,n=p.length;
  site.normals=p.slice(1).map((q,i)=>unit(-(q[1]-p[i][1]),q[0]-p[i][0]));
  // Mitred normals at the vertices, so neighbouring faces and bands meet without a gap.
  site.miters=p.map((_,i)=>{
    const a=site.normals[Math.max(0,i-1)],b=site.normals[Math.min(n-2,i)];
    const [mx,mz]=unit(a[0]+b[0],a[1]+b[1]),k=mx*b[0]+mz*b[1];
    return [mx/k,mz/k];
  });
  site.bands=site.normals.map((_,i)=>{
    const at=(j,d)=>[p[j][0]+site.miters[j][0]*d,p[j][1]+site.miters[j][1]*d];
    return [at(i,-behind),at(i+1,-behind),at(i+1,reach),at(i,reach)];
  }).concat(site.extra);
  const xs=site.bands.flat().map(q=>q[0]),zs=site.bands.flat().map(q=>q[1]);
  site.box=[Math.min(...xs)-.5,Math.min(...zs)-.5,Math.max(...xs)+.5,Math.max(...zs)+.5];
  for(const run of site.runs)run.to=run.from+run.rise.length-1;
}
const inBox=([w,n,e,s],x,z)=>x>=w&&x<=e&&z>=n&&z<=s;

// A convex quad as four half-planes, the same in JavaScript and in the terrain shader.
function halfPlanes(quad){
  let area=0;
  for(let i=0;i<4;i++){const a=quad[i],b=quad[(i+1)%4];area+=a[0]*b[1]-b[0]*a[1];}
  const sign=Math.sign(area);
  return quad.map((a,i)=>{
    const b=quad[(i+1)%4],dx=b[0]-a[0],dz=b[1]-a[1];
    return [-dz*sign,dx*sign,(dx*a[1]-dz*a[0])*sign];
  });
}
for(const site of sites)site.cuts=site.bands.map(halfPlanes);
const inQuad=(planes,x,z)=>planes.every(([a,b,c])=>a*x+b*z>=c-1e-9);

// The ground in front of the walls, where the drawn terrain is removed above the yard.
export function yardWallGroundCut(x,z){
  return sites.some(site=>inBox(site.box,x,z)&&site.cuts.some(planes=>inQuad(planes,x,z)));
}
export const yardWallBounds=sites.map(site=>site.box);
const shaderValue=v=>v.toFixed(5);
export const yardWallTerrainCut=sites.map(({box:[w,n,e,s],shader,cuts})=>
  `if(p.x>${w.toFixed(2)}&&p.x<${e.toFixed(2)}&&p.y>${n.toFixed(2)}&&p.y<${s.toFixed(2)}&&vCampusPosition.y>${shader}+.03&&(${
    cuts.map(planes=>'('+planes.map(([a,b,c])=>`dot(vec2(${shaderValue(a)},${shaderValue(b)}),p)>=${shaderValue(c)}`).join('&&')+')').join('||')}))discard;`
).join('\n');

function forEachNode(grid,[w,n,e,s],visit){
  const {x,z,step,cols,rows}=grid;
  for(let r=Math.max(0,Math.ceil((n-z)/step));r<rows&&z+r*step<=s;r++)
    for(let c=Math.max(0,Math.ceil((w-x)/step));c<cols&&x+c*step<=e;c++)visit(x+c*step,z+r*step,r*cols+c);
}
// The yards are cut down to their planes where the survey stands above them (by 0.21 m at
// most); the few points under a plane are kept.
// West of x -131 the Davis polygon is the lot along the drive, left on the survey.
// Shafer's bed under the two wide basement lights (z -232.8 and -235.9) is held just
// under the wall's top beside the wing and rises 0.25 m a metre away from it: the
// panorama shows both lights whole over the bed, which the 2 m grid blurs up to the
// lawn behind. North of the second light it climbs toward that lawn.
export const shaferBedTop=shaferLevel(-135.7,-231)+.8-.05;
export function gradeYardWalls(grid){
  const {heights}=grid;
  forEachNode(grid,[-131,-90,-108,-60],(x,z,i)=>{if(contains(davisNorthYard,x,z))heights[i]=Math.min(heights[i],davisLevel(x,z));});
  forEachNode(grid,[-136,-238,-109,-212],(x,z,i)=>{if(contains(shaferEastCourt,x,z))heights[i]=Math.min(heights[i],shaferLevel(x,z));});
  // The court's west edge stands 0.4 m short of the wing's east wall, so the row of nodes
  // under the wall kept the survey's 45.8 m and the court ramped up 0.27 m over its last
  // metre and a half. The panorama shows the asphalt running flat to the wall on both
  // sides of the loading platform; that row takes the court's level too.
  forEachNode(grid,[-136.6,-230.9,-135.5,-212.7],(x,z,i)=>{heights[i]=Math.min(heights[i],shaferLevel(x,z));});
  // The bed in front of Alumnae's terrace wall, from the wall's line out to the drive, and
  // the terrace behind it held to the terrace's top so no survey point stands through it.
  forEachNode(grid,[-414,-184,-399,-156],(x,z,i)=>{
    const [s,o]=alumnaeLocal(x,z);
    if(s>=-.5&&s<=19&&o>=3.3&&o<=9)heights[i]=Math.min(heights[i],alumnaeBedLevel(x,z));
    if(s>=-.5&&s<=19&&o>0&&o<3.3)heights[i]=Math.min(heights[i],alumnaeTerraceTop);
  });
  // Stone-Davis's forecourt: the pocket's asphalt, the apron and the setts are cut down to
  // the plane; the beds, which are drawn, take their slope.
  forEachNode(grid,[190,186,224,216],(x,z,i)=>{
    const part=stoneDavisForecourtPart(x,z);
    if(part==='bed')heights[i]=stoneDavisBedLevel(x,z);
    else if(part||contains(stoneDavisForecourtLot,x,z))heights[i]=Math.min(heights[i],stoneDavisForecourtLevel(x,z));
  });
  // Founders' strip is cut down to its level. The bank behind its wall stands at the grass the
  // returns read out to 5 m, and no higher out to 8 m, so that every grid triangle under the drawn
  // bank lies under it: the ramp across the wall dips beneath it, and none stands through it.
  forEachNode(grid,[1,72,24,90],(x,z,i)=>{
    const [s,o]=foundersSouthLocal(x,z),{wallOut,west,east,bankWest,bankOut}=foundersStrip;
    if(s<bankWest||s>east+2.2||o< -1.5||o>bankOut+3)return;
    if(o<=wallOut){if(s>=west&&s<=east+.2)heights[i]=Math.min(heights[i],foundersStripLevel(x,z));}
    else if(o<=bankOut&&s<=east+.2)heights[i]=foundersBankLevel(s);
    else if(s>=2.2)heights[i]=Math.min(heights[i],foundersBankLevel(s));
  });
  forEachNode(grid,[-137,-238,-129,-231.5],(x,z,i)=>{
    heights[i]=Math.min(heights[i],shaferBedTop+.25*Math.max(0,x+134)+.2*Math.max(0,-237.5-z));
  });
}

// The walker stands on the flight's treads, the dock and, in front of the walls where
// the ground is not drawn, the yard plane. Elsewhere in the yards the graded ground is that plane.
export function yardWallHeight(x,z){
  if(x> -117&&x< -108&&z> -84&&z< -64){
    // Strictly inside: the yard's paving runs along the dock face and the flight's foot, and
    // a point on that edge belongs to the yard.
    const [u,v]=jewettLocal(x,z),{west,east,north,south}=jewettDockStair,e=.02,up=jewettUpperStair;
    // The landing's north line belongs to the landing: the bank beyond it stands at the
    // landing's height, and the cut quad under the flight would otherwise claim the line.
    if(v>=up.north-e&&v<up.south&&u>up.cheek&&u<=up.east)return u>up.west?upperStepTop(Math.max(v,up.north)):jewettUpperLanding;
    if(v>=north&&v<jewettDock.south-e&&u>jewettDock.west+e&&u<=jewettDock.east)return jewettDockTop;
    if(v>=north&&v<south-e&&u>west+e&&u<=jewettDock.west+e)return stepTop(u);
  }
  if(onAlumnaeTerrace(x,z))return alumnaeTerraceTop;
  if(onFoundersBank(x,z))return foundersBankLevel(foundersSouthLocal(x,z)[0]);
  if(inPlanter(x,z))return planterGround(x,z)+jewettPassagePlanter.mulch;
  // Strictly inside, so the court's paving along the platform stays on the court.
  if(onShaferDock(x,z,.02))return z<shaferDock.south?shaferDock.top:shaferStepTop(z);
  for(const site of sites)if(inBox(site.box,x,z)&&site.cuts.some(planes=>inQuad(planes,x,z)))return site.level(x,z);
  return null;
}
// Trees, grass and props keep off the flight and the dock.
// The raised planter along Jewett's west wall in the passage south of the Davis yard: the
// July 2017 panorama from the Davis plaza (42.2936017,-71.3070099, heading 15) shows a
// plain concrete kerb wall about 0.45 m high, a metre out from the brick, holding a mulched
// bed from the gallery link to the plaza. Wall corner, face corner, face corner, wall corner.
// Its kerb stops a walker below its top; one who climbs it stands on the mulch.
export const jewettPassagePlanter={poly:[[-115.89,-61.18],[-116.84,-61.5],[-122.48,-44.72],[-121.53,-44.4]],height:.45,thick:.15,mulch:.39};
const planterFrame=(x,z)=>{
  const [w0,f0,f1]=jewettPassagePlanter.poly,ax=f1[0]-f0[0],az=f1[1]-f0[1],len=Math.hypot(ax,az);
  return [((x-f0[0])*ax+(z-f0[1])*az)/len,((x-f0[0])*(w0[0]-f0[0])+(z-f0[1])*(w0[1]-f0[1]))/Math.hypot(w0[0]-f0[0],w0[1]-f0[1]),len];
};
const inPlanter=(x,z,grow=0)=>{
  if(x< -123.2||x> -115||z< -62.2||z> -43.7)return false;
  const [t,o,len]=planterFrame(x,z);
  // A few centimetres past the back line, so no sliver of open ground is left against the brick.
  return t>-grow&&t<len+grow&&o>-grow&&o<1.05+grow;
};
// One level along the planter, the survey's at the kerb's face (the passage is not graded).
const planterGround=(x,z)=>{
  const [t,,len]=planterFrame(x,z),[,f0,f1]=jewettPassagePlanter.poly,k=Math.min(1,Math.max(0,t/len));
  return sampleGrid(geo.dem,f0[0]+(f1[0]-f0[0])*k,f0[1]+(f1[1]-f0[1])*k);
};
// On the kerb or the open ends: within reach of the planter's outline but not well inside it.
const onPlanterKerb=(x,z)=>{
  if(!inPlanter(x,z,.21))return false;
  const [t,o,len]=planterFrame(x,z);
  return o<.21||t<.21||t>len-.21;
};
export function yardWallPaving(x,z){
  if(onShaferDock(x,z,-.05))return true;
  if(inPlanter(x,z,.05))return true;
  // Alumnae's terrace and the bed under its wall, where the drawn ground is not the grid's.
  if(x> -414&&x< -399&&z> -184&&z< -156){
    const [s,o]=alumnaeLocal(x,z);
    if(s>=alumnaeTerrace.from-.1&&s<=alumnaeTerrace.to+.1&&o>0&&o<3.3+3)return true;
  }
  if(!(x> -117&&x< -108&&z> -84&&z< -64))return false;
  const [u,v]=jewettLocal(x,z);
  return v>=jewettUpperStair.north&&v<=jewettDock.south&&u>=(v<jewettDock.north?jewettUpperStair.cheek:jewettDockStair.west)&&u<=jewettDock.east;
}

const lerp=(a,b,t)=>a+(b-a)*t;
function wallTop(site,run,i,t){
  const [a,b]=[site.line[i],site.line[i+1]];
  return lerp(site.level(...a)+run.rise[i-run.from],site.level(...b)+run.rise[i+1-run.from],t);
}
// The walls stop a walker from either side below their top (and rail); the dock's
// face stops one in the yard, and the flight's open side carries a rail.
export function yardWallBarrier(x,z,feet=-Infinity){
  if(onPlanterKerb(x,z)&&feet<planterGround(x,z)+jewettPassagePlanter.height-.05)return true;
  for(const site of sites){
    if(!inBox(site.box,x,z))continue;
    for(const run of site.runs)for(let i=run.from;i<run.to;i++){
      const a=site.line[i],b=site.line[i+1],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      const t=((x-a[0])*dx+(z-a[1])*dz)/length,s=(-(x-a[0])*dz+(z-a[1])*dx)/length;
      if(t< -.21||t>length+.21||s>.21||s< -site.thick-.21)continue;
      if(feet<wallTop(site,run,i,Math.min(1,Math.max(0,t/length)))+site.rail)return true;
    }
  }
  if(x> -117&&x< -108&&z> -84&&z< -64){
    const [u,v]=jewettLocal(x,z),{west,east,south}=jewettDockStair,dock=jewettDock,up=jewettUpperStair;
    // The upper flight's cheek, with its rail, from either side.
    if(Math.abs(u-(up.cheek+up.west)/2)<.31&&v>up.north+.3&&v<up.south+.05)return feet<jewettUpperLanding+.9;
    if(Math.abs(v-south)<.21&&u>west-.21&&u<east)return feet<stepTop(Math.max(u,west))+.9;
    if(Math.abs(u-dock.west)<.21&&v>south&&v<dock.south+.21)return feet<jewettDockTop-.3;
    if(Math.abs(v-dock.south)<.21&&u>dock.west-.21&&u<dock.east)return feet<jewettDockTop-.3;
  }
  // Shafer's platform: its face and north end stop a walker in the court; its steps
  // carry a rail on their open east side.
  const sd=shaferDock,ss=shaferDockStair;
  if(x>sd.west-.3&&x<sd.east+.3&&z>sd.north-.3&&z<ss.south+.3){
    if(Math.abs(x-sd.east)<.21&&z>sd.north-.21&&z<sd.south)return feet<sd.top-.3;
    if(Math.abs(z-sd.north)<.21&&x<sd.east+.21)return feet<sd.top-.3;
    if(Math.abs(x-sd.east)<.21&&z>=sd.south&&z<ss.south)return feet<shaferStepTop(z)+.9;
  }
  return false;
}

// A small fixed sequence, so the stones fall the same way on every load.
function seeded(seed){return ()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};}

function addJewettPassagePlanter(batch,ground){
  const {poly:[w0,f0,f1,w1],height,thick,mulch:bed}=jewettPassagePlanter,face='#aba79c',cap='#bcb8ad',mulch='#4f3b2c';
  const steps=12,at=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const level=t=>planterGround(...at(f0,f1,t));
  const v=([x,z],y)=>[x,y,z];
  const inset=t=>{const p=at(f0,f1,t),q=at(w0,w1,t);return at(p,q,thick/Math.hypot(q[0]-p[0],q[1]-p[1]));};
  for(let i=0;i<steps;i++){
    const t0=i/steps,t1=(i+1)/steps,a=at(f0,f1,t0),b=at(f0,f1,t1),ya=level(t0),yb=level(t1);
    batch.quad(v(a,ya-.2),v(b,yb-.2),v(b,yb+height),v(a,ya+height),face);
    const A=inset(t0),B=inset(t1);
    batch.quad(v(a,ya+height),v(b,yb+height),v(B,yb+height),v(A,ya+height),cap);
    batch.quad(v(A,ya+bed),v(B,yb+bed),v(at(w0,w1,t1),yb+bed),v(at(w0,w1,t0),ya+bed),mulch);
    // The back, against the brick: where the music wing stands back under the slab the bed's
    // edge would otherwise show open air.
    const P=at(w0,w1,t0),Q=at(w0,w1,t1);
    batch.quad(v(P,ya-.2),v(Q,yb-.2),v(Q,yb+bed),v(P,ya+bed),face);
    batch.quad(v(Q,yb-.2),v(P,ya-.2),v(P,ya+bed),v(Q,yb+bed),face);
  }
  // The two ends, from the face back to the brick.
  for(const [t,p,q] of [[0,f0,w0],[1,f1,w1]]){
    const y=level(t);
    batch.quad(v(p,y-.2),v(q,y-.2),v(q,y+height),v(p,y+height),face);
  }
}
export function addYardWalls(batch,ground){
  addJewettPassagePlanter(batch,ground);
  const concrete={face:'#a8a59b',stain:'#918e85',back:'#9b988e',cap:'#b9b6ab'};
  const brick={face:'#8b4c3c',back:'#7f493b',cap:'#7d6250',base:'#a59d8c'};
  const stone={face:'#6f6a60',back:'#7a756a',cap:'#8b867a',stones:['#9a9488','#857f73','#a9a396','#7c766b','#b2ab9d','#918a7c']};
  const pipe='#8c928d';
  const v3=([x,z],y)=>[x,y,z];
  const upright=(a,b,lo,hi,color,lo2=lo,hi2=hi)=>batch.quad(v3(a,lo),v3(b,lo2),v3(b,hi2),v3(a,hi),color);
  const random=seeded(4519);
  // A pipe between two points: a thin vertical strip and a thin flat one, seen from any side.
  const bar=(a,ya,b,yb,color=pipe)=>{
    batch.quad(v3(a,ya-.024),v3(b,yb-.024),v3(b,yb+.024),v3(a,ya+.024),color);
    const [dx,dz]=unit(b[0]-a[0],b[1]-a[1]),o=[-dz*.024,dx*.024];
    batch.quad([a[0]-o[0],ya+.024,a[1]-o[1]],[b[0]-o[0],yb+.024,b[1]-o[1]],[b[0]+o[0],yb+.024,b[1]+o[1]],[a[0]+o[0],ya+.024,a[1]+o[1]],color);
  };
  const post=(p,lo,hi)=>{
    upright([p[0]-.024,p[1]],[p[0]+.024,p[1]],lo,hi,pipe);
    upright([p[0],p[1]-.024],[p[0],p[1]+.024],lo,hi,pipe);
  };
  for(const site of sites){
    const {line,miters,normals,thick}=site,tone=site.kind==='stone'?stone:site.kind==='brick'?brick:concrete;
    const backAt=i=>[line[i][0]-miters[i][0]*thick,line[i][1]-miters[i][1]*thick];
    for(const run of site.runs){
      const top=i=>site.level(...line[i])+run.rise[i-run.from];
      for(let i=run.from;i<run.to;i++){
        const a=line[i],b=line[i+1],A=backAt(i),B=backAt(i+1),ta=top(i),tb=top(i+1);
        const la=site.level(...a)-.25,lb=site.level(...b)-.25;
        upright(a,b,la,ta,tone.face,lb,tb);
        upright(A,B,Math.min(ground(...A),ta)-.4,ta,tone.back,Math.min(ground(...B),tb)-.4,tb);
        batch.quad(v3(a,ta),v3(b,tb),v3(B,tb),v3(A,ta),tone.cap);
        const length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=normals[i];
        const along=(t,d=0)=>[a[0]+(b[0]-a[0])*t/length+n[0]*d,a[1]+(b[1]-a[1])*t/length+n[1]*d];
        const height=t=>lerp(ta,tb,t/length),foot=t=>lerp(la,lb,t/length)+.25;
        if(site.kind==='brick'){
          // A pale stone base course at the foot, and the brownstone cap's lip over the face.
          upright(along(0,.012),along(length,.012),foot(0)-.1,foot(0)+.22,tone.base,foot(length)-.1,foot(length)+.22);
          upright(along(0,.03),along(length,.03),ta-.09,ta,tone.cap,tb-.09,tb);
        }else if(site.kind==='concrete'){
          // Weathering runs a darker band up from the yard.
          upright(along(0,.008),along(length,.008),foot(0)-.1,foot(0)+.32,tone.stain,foot(length)-.1,foot(length)+.32);
        }else{
          // Laid fieldstone: rough courses of rounded stones in grey and brown.
          for(let y0=0;;){
            const h=.2+random()*.1;
            for(let t=random()*.3;t<length-.08;){
              const w=Math.min(length-t,.3+random()*.32),lo=foot(t)+y0+.02,hi=Math.min(height(t+w/2)-.05,foot(t)+y0+h-.02);
              if(hi-lo>.06)upright(along(t+.025,.015),along(t+w-.025,.015),lo,hi,tone.stones[Math.floor(random()*tone.stones.length)],lo+(random()-.5)*.04,hi+(random()-.5)*.04);
              t+=w;
            }
            y0+=h;if(foot(0)+y0>Math.max(ta,tb)-.08)break;
          }
        }
        // The pipe rail stands on the cap: posts about every 1.9 m, a top rail and a middle one.
        if(site.rail){
          const posts=Math.max(1,Math.ceil(length/1.9));
          for(let k=0;k<=posts;k++){
            const t=length*k/posts;
            if(k<posts||i===run.to-1)post(along(t,-.12),height(t),height(t)+site.rail);
          }
          for(const h of [site.rail-.024,site.rail/2])bar(along(0,-.12),ta+h,along(length,-.12),tb+h);
        }
      }
      // Where no yard is paved in front of the wall, the bed is drawn over the cut band.
      if(site.bed)for(let i=run.from;i<run.to;i++){
        const band=site.bands[i].map(([x,z])=>v3([x,z],site.level(x,z)+.035));
        batch.quad(band[0],band[1],band[2],band[3],site.bed);
      }
      if(site.name==='alumnae'){
        const {from,to,stone}=alumnaeTerrace,y=alumnaeTerraceTop+.016;
        batch.quad(v3(alumnaeAt(from,.02),y),v3(alumnaeAt(from,stone),y),v3(alumnaeAt(to,stone),y),v3(alumnaeAt(to,.02),y),'#b3ab99');
      }
      // And the band's two ends are closed with soil up to the drawn ground beside them.
      if(site.bed)for(const [i,k] of [[run.from,[0,3]],[run.to-1,[1,2]]]){
        const [A,B]=k.map(j=>site.bands[i][j]),steps=8;
        for(let m=0;m<steps;m++){
          const p0=[lerp(A[0],B[0],m/steps),lerp(A[1],B[1],m/steps)],p1=[lerp(A[0],B[0],(m+1)/steps),lerp(A[1],B[1],(m+1)/steps)];
          const l0=site.level(...p0),l1=site.level(...p1),g0=Math.max(l0,ground(...p0)),g1=Math.max(l1,ground(...p1));
          if(g0>l0+.02||g1>l1+.02){upright(p0,p1,l0,g0+.02,site.bed,l1,g1+.02);upright(p1,p0,l1,g1+.02,site.bed,l0,g0+.02);}
        }
      }
      // The run's ends.
      for(const [i,j] of [[run.from,run.from],[run.to,run.to]]){
        const P=line[i],Q=backAt(j),y=top(i);
        upright(P,Q,site.level(...P)-.25,y,tone.face,Math.min(ground(...Q),y)-.4,y);
      }
    }
  }
  // Jewett's loading dock and the flight up to it at its north end.
  const {west,east,north,south,risers,rise,run}=jewettDockStair,dock=jewettDock;
  const j=(u,v)=>jewett(u,v),yard=(u,v)=>davisLevel(...jewett(u,v))-.25;
  const deck='#b3b0a5',side='#a19e94',tread='#b8b5aa',nosing='#c9c6bb';
  // The deck and treads stand a centimetre proud of the walked height, over the yard's paving verge.
  const proud=.012;
  batch.quad(v3(j(dock.west,dock.north),jewettDockTop+proud),v3(j(dock.east,dock.north),jewettDockTop+proud),
    v3(j(dock.east,dock.south),jewettDockTop+proud),v3(j(dock.west,dock.south),jewettDockTop+proud),deck);
  upright(j(dock.west,south),j(dock.west,dock.south),yard(dock.west,south),jewettDockTop+proud,side,yard(dock.west,dock.south),jewettDockTop+proud);
  upright(j(dock.west,dock.south),j(dock.east,dock.south),yard(dock.west,dock.south),jewettDockTop+proud,side);
  // A steel angle on the edge, and the black rubber bumpers below it.
  upright(j(dock.west-.006,south),j(dock.west-.006,dock.south),jewettDockTop-.08,jewettDockTop,'#6f716d');
  for(let k=0;k<7;k++){
    const v=-78.2+k*1.6,f=dock.west-.11,lo=jewettDockTop-.36,hi=jewettDockTop-.1;
    upright(j(f,v-.22),j(f,v+.22),lo,hi,'#2c2d2b');
    for(const s of [-.22,.22])upright(j(f,v+s),j(dock.west,v+s),lo,hi,'#252624');
    batch.quad(v3(j(f,v-.22),hi),v3(j(f,v+.22),hi),v3(j(dock.west,v+.22),hi),v3(j(dock.west,v-.22),hi),'#333431');
  }
  for(let k=1;k<=risers;k++){
    const u0=west+(k-1)*run,u1=Math.min(east,u0+run),y0=stairBase+(k-1)*rise+(k>1?proud:0),y1=stairBase+k*rise+proud;
    upright(j(u0,north),j(u0,south),k===1?yard(u0,north):y0,y1,side,k===1?yard(u0,south):y0,y1);
    if(k===risers)break;
    batch.quad(v3(j(u0,north),y1),v3(j(u0,south),y1),v3(j(u1,south),y1),v3(j(u1,north),y1),tread);
    batch.quad(v3(j(u0,north),y1+.004),v3(j(u0,south),y1+.004),v3(j(u0+.05,south),y1+.004),v3(j(u0+.05,north),y1+.004),nosing);
    // The open south side: a concrete cheek stepping with the treads.
    upright(j(u0,south),j(u1,south),yard(u0,south),y1,side,yard(u1,south),y1);
  }
  // Handrails on both sides, from the bottom nosing to the dock's edge.
  for(const v of [north+.07,south-.07]){
    const a=j(west+.12,v),b=j(east-.05,v),ya=stairBase+rise+.9,yb=jewettDockTop+.9;
    post(a,stairBase+rise,ya);post(b,jewettDockTop,yb);
    bar(a,ya,b,yb);bar(a,ya-.45,b,yb-.45);
  }
  // Shafer's loading platform: deck, face, nine bumpers, the step to the door and the
  // four risers down to the court at its south end, with a pipe rail beside them.
  {
    const sd=shaferDock,ss=shaferDockStair,p=(x,z)=>[x,z],court=(x,z)=>shaferLevel(x,z)-.25,top=sd.top+proud;
    batch.quad(v3(p(sd.west,sd.north),top),v3(p(sd.east,sd.north),top),v3(p(sd.east,sd.south),top),v3(p(sd.west,sd.south),top),deck);
    upright(p(sd.east,sd.north),p(sd.east,sd.south),court(sd.east,sd.north),top,side,court(sd.east,sd.south),top);
    upright(p(sd.west,sd.north),p(sd.east,sd.north),court(sd.west,sd.north),top,side,court(sd.east,sd.north),top);
    upright(p(sd.east+.006,sd.north),p(sd.east+.006,sd.south),sd.top-.08,sd.top,'#6f716d');
    for(let k=0;k<9;k++){
      const z=sd.north+.45+k*(sd.south-sd.north-.9)/8,f=sd.east+.11,lo=sd.top-.36,hi=sd.top-.1;
      upright(p(f,z-.3),p(f,z+.3),lo,hi,'#2c2d2b');
      for(const s of [-.3,.3])upright(p(f,z+s),p(sd.east,z+s),lo,hi,'#252624');
      batch.quad(v3(p(f,z-.3),hi),v3(p(f,z+.3),hi),v3(p(sd.east,z+.3),hi),v3(p(sd.east,z-.3),hi),'#333431');
    }
    // The step at the door, at z -221.1.
    const sx=sd.west+.45,y=sd.top+.2;
    batch.quad(v3(p(sd.west,-221.95),y),v3(p(sx,-221.95),y),v3(p(sx,-220.25),y),v3(p(sd.west,-220.25),y),nosing);
    upright(p(sx,-221.95),p(sx,-220.25),top,y,side);
    for(const z of [-221.95,-220.25])upright(p(sd.west,z),p(sx,z),top,y,side);
    const rise=(sd.top-shaferDockFoot)/ss.risers;
    for(let k=1;k<=ss.risers;k++){
      const z0=ss.north+(k-1)*ss.run,z1=k<ss.risers?z0+ss.run:ss.south,y0=sd.top-(k-1)*rise+proud,y1=sd.top-k*rise+proud;
      upright(p(sd.west,z0),p(sd.east,z0),y1,y0,side);
      if(k<ss.risers){
        batch.quad(v3(p(sd.west,z0),y1),v3(p(sd.east,z0),y1),v3(p(sd.east,z1),y1),v3(p(sd.west,z1),y1),tread);
        batch.quad(v3(p(sd.west,z1-.05),y1+.004),v3(p(sd.east,z1-.05),y1+.004),v3(p(sd.east,z1),y1+.004),v3(p(sd.west,z1),y1+.004),nosing);
        upright(p(sd.east,z0),p(sd.east,z1),court(sd.east,z0),y1,side,court(sd.east,z1),y1);
      }
    }
    // The rail: down the steps' open side from the platform's edge to a post in the court.
    const a=p(sd.east-.08,ss.north-.1),b=p(sd.east-.08,ss.south+.25),ya=sd.top+.9,yb=shaferDockFoot+.9;
    post(a,sd.top,ya);post(b,shaferDockFoot,yb);bar(a,ya,b,yb);bar(a,ya-.45,b,yb-.45);
    // A short rail across the platform's north end, by the dumpster.
    const c=p(sd.west+.3,sd.north+.08),d=p(sd.east-.08,sd.north+.08);
    post(c,sd.top,sd.top+.9);post(d,sd.top,sd.top+.9);bar(c,sd.top+.9,d,sd.top+.9);
  }
  // The upper flight north from the dock to the bank, and its concrete cheek: the block.
  const up=jewettUpperStair,top=jewettUpperLanding,face='#a8a59b';
  for(let k=1;k<=up.risers;k++){
    const v0=up.south-(k-1)*up.run,v1=k<up.risers?v0-up.run:up.north,y0=jewettDockTop+(k-1)*up.rise+proud,y1=jewettDockTop+k*up.rise+proud;
    upright(j(up.west,v0),j(up.east,v0),y0,y1,side);
    batch.quad(v3(j(up.west,v0),y1),v3(j(up.east,v0),y1),v3(j(up.east,v1),y1),v3(j(up.west,v1),y1),k<up.risers?tread:deck);
    batch.quad(v3(j(up.west,v0),y1+.004),v3(j(up.east,v0),y1+.004),v3(j(up.east,v0-.05),y1+.004),v3(j(up.west,v0-.05),y1+.004),nosing);
  }
  const cheekFoot=(u,v)=>Math.min(ground(...j(u,v)),yard(u,v)+.25)-.4;
  upright(j(up.cheek,up.south),j(up.cheek,up.north),cheekFoot(up.cheek-.3,up.south),top,face,cheekFoot(up.cheek-.3,up.north),top);
  upright(j(up.west,up.south),j(up.west,up.north),jewettDockTop,top,face);
  upright(j(up.cheek,up.south),j(up.west,up.south),yard(up.cheek,up.south),top,face);
  batch.quad(v3(j(up.cheek,up.south),top),v3(j(up.west,up.south),top),v3(j(up.west,up.north),top),v3(j(up.cheek,up.north),top),'#b9b6ab');
  // Its pipe rail falls with the flight from the landing to the dock's edge.
  {
    const u=(up.cheek+up.west)/2,a=j(u,up.north+.25),m=j(u,up.south-up.risers*up.run+up.run),b=j(u,up.south-.08);
    const ya=top+.9,yb=jewettDockTop+up.rise+.9;
    post(a,top,ya);post(m,top,ya);post(b,top,yb);
    bar(a,ya,m,ya);bar(m,ya,b,yb);bar(a,ya-.45,m,ya-.45);bar(m,ya-.45,b,Math.max(top+.1,yb-.45));
  }
}
