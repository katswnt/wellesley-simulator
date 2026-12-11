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
// at the strip's east end down to the lawn's path. The strip's west end is the green-door flight's
// stone cheek (dist/campus-stairs.js), which this module draws with the strip's wall.
import {contains,jewettPoint,wangGroundStorey} from './campus-passages.js';
import {foundersTerraceWall,foundersTerraceDoorStair,foundersDoorCheek,foundersDoorCheekAt,foundersDoorPitch} from './campus-stairs.js';
import {geo} from './map-data.js';
import {sampleGrid} from './swimming.js';
import {davisNorthYard,shaferEastCourt,stoneDavisForecourtLot} from './service-courts.js';
import {stoneDavisBedLevel,stoneDavisBedShader,stoneDavisEntryPoint,stoneDavisForecourtLevel,stoneDavisForecourtPart,stoneDavisFrontCap} from './stone-davis-site.js';

// Planes fitted by least squares to the survey's 2 m points inside each yard:
// 91 Davis points (all within 0.21 m) and 73 Shafer court points (within 0.13 m).
// North of z -231 the Shafer level climbs with the drive, 0.095 m a metre, as the
// survey does along x -114 to -112.
const davisLevel=(x,z)=>41.595+.0214*(x+120)+.0155*(z+75);
const shaferLevel=(x,z)=>45.019-.0267*(x+125)+.0041*(z+225)+.095*Math.max(0,-231-z);
// 15 survey points of the bed in front of Alumnae's west terrace wall (within 0.03 m).
const alumnaeBedLevel=(x,z)=>37.018+.0294*(x+405)-.0585*(z+170);
// 117 survey points along College Road's drive past Stone-Davis's dining pavilions, from x 218 to
// 236, on its centre line and up to 2 m north of it (within 0.11 m, the step aside).
const stoneDavisDriveLevel=(x,z)=>40.3965-.0858*(x-225)+.075*(z-198);
// Stone-Davis's east wall stands on the forecourt and its beds west of x 219, on the drive east of it.
const stoneDavisEastLevel=(x,z)=>x<219?stoneDavisBedLevel(x,z):stoneDavisDriveLevel(x,z);
export const alumnaeTerraceTop=38.22;
const shaderLevel={
  alumnae:'37.018+.0294*(p.x+405.)-.0585*(p.y+170.)',
  davis:'41.595+.0214*(p.x+120.)+.0155*(p.y+75.)',
  shafer:'45.019-.0267*(p.x+125.)+.0041*(p.y+225.)+.095*max(0.,-231.-p.y)',
  stoneDavisEast:`(p.x<219.?${stoneDavisBedShader}:40.3965-.0858*(p.x-225.)+.075*(p.y-198.))`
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
  // Founders' bank, from the back of the strip's wall out to where the grid holds the grass, and
  // from the flight's cheek east to the strip's steps.
  const {wallOut,thick,east,bankOut}=foundersStrip,back=wallOut+thick,columns=11;
  const f=(u,o)=>{const w=foundersCheekS(o),s=w+(east-w)*u,[x,z]=foundersSouthAt(s,o);return [x,foundersBankLevel(s)+.012,z];};
  for(let i=0;i<columns;i++)batch.quad(f(i/columns,bankOut),f(i/columns,back),f((i+1)/columns,back),f((i+1)/columns,bankOut),color);
}
// Founders' strip, measured along the face from its west corner (s) and out from it (o).
const foundersFace={from:[1.3,74.2],to:[18.1,78.6]};
const [foundersUx,foundersUz]=(([[ax,az],[bx,bz]])=>{const l=Math.hypot(bx-ax,bz-az);return [(bx-ax)/l,(bz-az)/l];})([foundersFace.from,foundersFace.to]);
export const foundersSouthAt=(s,o)=>[1.3+foundersUx*s-foundersUz*o,74.2+foundersUz*s+foundersUx*o];
export const foundersSouthLocal=(x,z)=>[(x-1.3)*foundersUx+(z-74.2)*foundersUz,-(x-1.3)*foundersUz+(z-74.2)*foundersUx];
// Level at 39.1 m to 12 m along, then five steps of 0.16 m on 0.48 m treads down to the lawn's 38.3 m
// by 14.4 m: the lower-lawn panorama shows steps there, not a slope.
export const foundersSteps={from:12,run:.48,rise:.16,risers:5};
const foundersStepsDown=s=>Math.min(foundersSteps.risers,Math.max(0,Math.floor((s-foundersSteps.from)/foundersSteps.run)+1));
export const foundersStripLevel=(x,z)=>39.1-foundersSteps.rise*foundersStepsDown(foundersSouthLocal(x,z)[0]);
// The bank behind the wall, as the returns 2.5-7.5 m out read it in 2 m bins along the face: 42.0 m
// at 5 m along, 41.4 at 7, 40.6 at 9, 39.7 at 11 and 38.9 at 13, a fall of 0.385 m a metre. It is
// set 0.15 m over that fit, so the survey's own nodes behind the wall lie within 0.16 m of it.
export const foundersBankLevel=s=>Math.min(42.15,42.15-.385*(s-5));
// The outer face of the green-door flight's cheek, as s along the face at each o out from it. The strip
// and the bank both reach west to it.
const [foundersCheekA,foundersCheekB]=[foundersDoorCheek.from,foundersDoorCheek.to].map(s=>foundersSouthLocal(...foundersDoorCheekAt(s,foundersDoorCheek.thick)));
export const foundersCheekS=o=>foundersCheekA[0]+(foundersCheekB[0]-foundersCheekA[0])*(o-foundersCheekA[1])/(foundersCheekB[1]-foundersCheekA[1]);
// The cheek's coping stands over the landing, and the strip's wall runs on into the cheek a little.
export const foundersStrip={wallOut:2.1,thick:.45,west:foundersCheekS(2.1),east:14.4,bankOut:5,cheekTop:foundersDoorPitch(Infinity)+foundersDoorCheek.rise};
const foundersShader=`39.1-${foundersSteps.rise.toFixed(2)}*clamp(floor(((p.x-1.3)*${foundersUx.toFixed(5)}+(p.y-74.2)*${foundersUz.toFixed(5)}-${foundersSteps.from.toFixed(2)})/${foundersSteps.run.toFixed(2)})+1.,0.,${foundersSteps.risers.toFixed(1)})`;
const onFoundersBank=(x,z)=>{
  if(x<2||x>20||z<74||z>86)return false;
  const [s,o]=foundersSouthLocal(x,z),{wallOut,thick,east,bankOut}=foundersStrip;
  return s>=foundersCheekS(o)&&s<=east&&o>wallOut+thick&&o<=bankOut;
};
// The strip and its steps, from the face to the wall's face and from the cheek to the steps' foot.
const onFoundersStrip=(x,z,margin=0)=>{
  if(x<2||x>20||z<72||z>82)return false;
  const [s,o]=foundersSouthLocal(x,z);
  return o>=-margin&&o<=foundersStrip.wallOut+margin&&s>=foundersCheekS(o)-margin&&s<=foundersStrip.east+margin;
};
// A level that runs straight between the listed [x, level] points and holds its end values beyond
// them, in JavaScript and as the terrain shader's GLSL (p.x is plan x there).
const alongX=table=>x=>{
  if(x<=table[0][0])return table[0][1];
  for(let i=1;i<table.length;i++)if(x<=table[i][0]){const [x0,y0]=table[i-1],[x1,y1]=table[i];return y0+(y1-y0)*(x-x0)/(x1-x0);}
  return table[table.length-1][1];
};
const alongXShader=table=>'('+table[0][1].toFixed(4)+table.slice(1).map(([x1,y1],i)=>{const [x0,y0]=table[i];
  return `+${((y1-y0)/(x1-x0)).toFixed(5)}*clamp(p.x-(${x0.toFixed(2)}),0.,${(x1-x0).toFixed(2)})`;}).join('')+')';

// Wang Campus Center's south-east patio. The September 2012 panorama from the lawn below the east
// bridge (42.2943339,-71.308332, heading 290) and the July 2017 one from the bridge (42.2944444,
// -71.3083444, heading 255) show a paved walk falling west along the south face under the cantilever,
// held from the lawn by a concrete cheek that stands higher over it as it sinks, to a lower door in the
// notch under the south-west prow, with a concrete parapet at the west end where the ground outside
// drops away. The 2021 class-2 returns read the walk at about 39.3 m at x -250, 39.12 m at x -255 and
// 38.9 m in the notch, the lawn beside it 39.35-39.7 m, and 37.4-38.2 m outside the parapet; the walk
// starts from the lawn's 39.6 m at the building's south-east corner.
const wangPatioLevels=[[-268,38.85],[-264,38.9],[-260,39.0],[-255,39.12],[-251,39.28],[-247,39.6]];
export const wangPatioLevel=alongX(wangPatioLevels);
// The open notch between the south face and the prow (footprint 43, edges 10 to 13), out to its
// ground-storey walls, 1.27 m in from the roof outline.
export const wangNotch=[[-267.95,-130.9],[-253.2,-130.9],[-256.1,-135.62],[-267.95,-135.62]];
// The cheek stands where the returns step down from the lawn to the walk: 0.35 m out from the roof outline
// of edge 9 at its east end, a metre out where the outline turns into the notch at x -255 (the lawn reads
// 39.35 m at z -130, the walk 39.12 m at z -131.5), then along the notch's open side to the prow's
// ground-storey wall. The building's south-east corner stands down to the ground at x -247.25, so the
// walk's mouth, past the first pier, is the first 4.2 m of the line, open to the lawn; the cheek begins west
// of it, a few centimetres over the lawn, and stands higher over the walk as it falls.
export const wangCheek=[[-246.3,-129.65],[-250.5,-130.15],[-255.0,-130.35],[-258.0,-130.25],[-260.5,-130.0],[-263.46,-129.8]];

// Pendleton West's two dry fieldstone walls along College Road, below Jewett and west of Pendleton West. The
// March 2025 panorama from the road (Google places it about 65 m off; the camera stood near x -114, z -117.5,
// looking south-south-east) shows a lower wall along the lawn by the road and an upper one under the bank, the walk running on a
// grass terrace between them, the bank rising behind to the building. The 2021 class-2 returns hold the
// two steps: each is a wall's line here, read where the ground jumps between neighbouring 0.5 m returns.
// The lawn in front of the lower wall: a plane fitted to the survey's 37 grid points 1.9-6 m north of it
// (within 0.044 m), the road's edge included.
const pendletonLawnLevel=(x,z)=>38.3698-.0163*(x+120)+.028*(z+112);
const pendletonLawnShader='(38.3698-.0163*(p.x+120.)+.028*(p.y+112.))';
// The terrace between the walls, as the returns read it in 3 m bins along it.
const pendletonWestTerraceLevels=[[-142,39.90],[-135,39.98],[-129,39.85],[-120,39.40],[-104,38.55],[-100,38.42]];
export const pendletonWestTerraceLevel=alongX(pendletonWestTerraceLevels);
// The bank just behind the upper wall, from the same returns, at each of its vertices. East of x -105.5 the
// upper wall turns south-east, its step falling from 0.9 m at x -103 to half a metre at x -100, where it ends.
const pendletonUpperLine=[[-100.2,-112.0],[-101.5,-111.6],[-103.5,-110.9],[-105.5,-110.25],[-107.5,-109.75],[-110.5,-109.4],[-112.5,-108.4],[-115.5,-107.75],[-118.5,-107.25],
  [-122.5,-105.6],[-126.5,-104.75],[-130.5,-104.0],[-133.5,-103.5],[-136.5,-102.5],[-139.5,-100.6],[-142.5,-99.3]];
const pendletonBank=[39.05,39.3,39.5,39.74,40.02,40.23,40.5,40.58,40.72,40.87,40.91,41.0,40.95,40.9,40.8,40.6];
export const pendletonLowerLine=[[-104.5,-115.2],[-111.5,-113.3],[-118.5,-111.3],[-121.5,-110.3],[-129.5,-107.9],[-134.5,-106.5],[-138.2,-105.3],[-141.0,-103.4]];
export const pendletonWalls={lower:pendletonLowerLine,upper:pendletonUpperLine};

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
    tops:[43.55,43.9,43.1,42.42,41.8],kind:'stone',thick:.45,rail:0,extra:[],lawn:2.4,coping:'#a59f91'},
  // East: the fieldstone wall from the pocket's north-east corner south along the pocket and
  // the east bed, then the low wall west along the bed's back to the flight's east side.
  // It begins on the drive: the survey's step runs on from the pocket's corner along the drive's
  // south edge past the dining pavilions, 1.3 m over the asphalt at first and over 2 m by x 234,
  // and the drive's ribbon climbed it. The wall is carried along the drive's edge from x 234.5,
  // its coping falling with the drive to 1.35 m over it (the height photographed at the pocket),
  // with the lawn rising behind it to the pavilions' terrace; the ground in front of it is graded
  // to the drive, as the pocket's is to its plane.
  {name:'stoneDavisEast',level:stoneDavisEastLevel,shader:shaderLevel.stoneDavisEast,yard:null,
    line:[[234.54,194.91],[229.44,196.94],[224.42,198.95],[220.6,199.9],
      [219.0,202.0],[217.0,204.6],stoneDavisEntryPoint(11.46,8),stoneDavisEntryPoint(10.5,3),stoneDavisEntryPoint(3.62,3)],
    tops:[40.70,41.29,41.87,42.27,42.85,43.02,43.34,43.85,43.55],kind:'stone',thick:.45,rail:0,extra:[],lawn:2.4,coping:'#a59f91',grade:true},
  // Founders' strip: the bank's wall from the steps at the east end west to the flight's cheek, its
  // top 0.15 m over the grass all the way, level where the bank is level. It runs 0.1 m into the cheek,
  // which closes the strip's west end. The strip's paving and steps are drawn below, not as a bed.
  {name:'foundersSouth',level:foundersStripLevel,shader:foundersShader,yard:null,
    line:[foundersStrip.east,7,5,foundersStrip.west-.1].map(s=>foundersSouthAt(s,foundersStrip.wallOut)),
    tops:[foundersStrip.east,7,5,foundersStrip.west-.1].map(s=>foundersBankLevel(s)+.15),
    kind:'stone',coping:true,thick:foundersStrip.thick,rail:0,extra:[]},
  // Wang's patio: the cheek's top just over the lawn at the east end, standing higher as the walk
  // falls, to the parapet over the drop at the west end. The walk is paved under the cantilever and
  // across the notch (drawn below, not as a bed).
  {name:'wangSouth',level:(x,z)=>wangPatioLevel(x),shader:alongXShader(wangPatioLevels),yard:null,
    line:wangCheek,wallFrom:1,tops:[39.5,39.55,39.7,39.95,39.95],kind:'concrete',thick:.3,rail:0,extra:[wangNotch],grade:true},
  // Pendleton West: the lower wall holds the terrace over the lawn by the road, its top just over the
  // terrace; the upper holds the bank over the terrace, its top just over the bank's grass. Each has a
  // lawn strip behind it. Their bands are drawn in grass (yardWallLawns).
  {name:'pendletonLower',level:pendletonLawnLevel,shader:pendletonLawnShader,yard:null,
    line:pendletonLowerLine,tops:pendletonLowerLine.map(([x])=>pendletonWestTerraceLevel(x)+.05),
    kind:'stone',thick:.45,rail:0,extra:[],lawn:2.4,lawnLevel:x=>pendletonWestTerraceLevel(x),coping:'#a59f91',grade:true,grass:true},
  {name:'pendletonUpper',level:(x,z)=>pendletonWestTerraceLevel(x),shader:alongXShader(pendletonWestTerraceLevels),yard:null,
    // In front of its two easternmost lengths the ground falls toward the road under the walk, 1.4 m out,
    // so the ground taken as the terrace stops short of it there.
    line:pendletonUpperLine,tops:pendletonBank.map(y=>y+.05),reach:[1.4,1.4],
    kind:'stone',thick:.45,rail:0,extra:[],lawn:2.4,coping:'#a59f91',grade:true,grass:true}
].map(site=>site.tops?{...site,runs:[{from:site.wallFrom??0,rise:site.line.slice(site.wallFrom??0).map((q,i)=>site.tops[i]-site.level(...q))}]}:site);
// How far in front of a wall the survey's ramp can reach: a grid triangle with a
// corner behind the wall spans at most 2.83 m. A site may hold some lengths' bands nearer (site.reach).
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
    const at=(j,d)=>[p[j][0]+site.miters[j][0]*d,p[j][1]+site.miters[j][1]*d],out=site.reach?.[i]??reach;
    return [at(i,-behind),at(i+1,-behind),at(i+1,out),at(i,out)];
  }).concat(site.extra);
  const xs=site.bands.flat().map(q=>q[0]),zs=site.bands.flat().map(q=>q[1]);
  site.box=[Math.min(...xs)-.5,Math.min(...zs)-.5,Math.max(...xs)+.5,Math.max(...zs)+.5];
  for(const run of site.runs)run.to=run.from+run.rise.length-1;
}
const inBox=([w,n,e,s],x,z)=>x>=w&&x<=e&&z>=n&&z<=s;
// How far a point stands in front of a wall's line (its low side, to the left of travel), measured to
// the nearest segment it lies alongside; null beside neither end.
function frontOf(line,x,z){
  let best=null;
  for(let i=0;i<line.length-1;i++){
    const [ax,az]=line[i],[bx,bz]=line[i+1],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),t=((x-ax)*dx+(z-az)*dz)/l;
    if(t< -.5||t>l+.5)continue;
    const d=((x-ax)*-dz+(z-az)*dx)/l;
    if(best===null||Math.abs(d)<Math.abs(best))best=d;
  }
  return best;
}

// Stone-Davis's walls hold lawn behind them, and the grid can only ramp across a wall's line: behind
// each one the lawn dipped from the coping to the nearest grid row, leaving the wall's raw back
// standing up to half a metre out of the grass in places and the coping at odd heights against it.
// Behind those walls a strip of lawn (site.lawn metres wide) is drawn from the wall's back, falling
// or rising evenly from just under the coping to the surveyed ground at its far edge, and the grid
// under it is held below it. i is the wall's segment, t runs along it (0-1), w out from its back.
const lawnDrop=.07,lawnUnder=.05;
const lawnPoint=(site,i,t,w)=>{
  const {line,miters,thick}=site,at=j=>[line[j][0]-miters[j][0]*(thick+w),line[j][1]-miters[j][1]*(thick+w)];
  const a=at(i),b=at(i+1);
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
};
// The far edge meets the graded grid (gradeYardWalls keeps it once the terrain is built), so the strip
// and the drawn ground beyond it are one surface; before that it meets the survey held under the cap.
let lawnGround=(x,z)=>Math.min(sampleGrid(geo.dem,x,z),stoneDavisFrontCap(x,z));
// A strip whose far edge meets a known level (Pendleton West's terrace, between two walls, where the grid
// still ramps up to the upper wall) runs to that level rather than to the grid.
function lawnHeight(site,i,t,w){
  const end=lawnPoint(site,i,t,site.lawn),top=wallTop(site,site.runs[0],i,t)-lawnDrop,far=(site.lawnLevel?site.lawnLevel(...end):lawnGround(...end))+.01;
  return top+(far-top)*Math.min(1,Math.max(0,w/site.lawn));
}
// The segment, place along it and distance behind the wall's back of a point on a lawn strip. The
// strip's ends are mitered, so t is measured along the strip's own line at that distance.
function onLawn(site,x,z,margin=0){
  if(!site.lawn||!inBox(site.lawnBox,x,z))return null;
  for(let i=0;i<site.line.length-1;i++){
    if(site.lawnSkip?.includes(i))continue;
    const a=site.line[i],[nx,nz]=site.normals[i],w=-((x-a[0])*nx+(z-a[1])*nz)-site.thick;
    if(w<-site.thick-margin||w>site.lawn+margin)continue;
    const p=lawnPoint(site,i,0,w),q=lawnPoint(site,i,1,w),dx=q[0]-p[0],dz=q[1]-p[1],length=Math.hypot(dx,dz);
    const t=((x-p[0])*dx+(z-p[1])*dz)/length**2;
    if(t>=-margin/length&&t<=1+margin/length)return {i,t:Math.min(1,Math.max(0,t)),w};
  }
  return null;
}
for(const site of sites)if(site.lawn){
  const corners=site.line.flatMap((_,i)=>i<site.line.length-1&&!site.lawnSkip?.includes(i)?[0,1].flatMap(t=>[lawnPoint(site,i,t,0),lawnPoint(site,i,t,site.lawn)]):[]);
  const xs=corners.map(q=>q[0]),zs=corners.map(q=>q[1]);
  site.lawnBox=[Math.min(...xs)-1,Math.min(...zs)-1,Math.max(...xs)+1,Math.max(...zs)+1];
}
// A plan quad laid in cells no longer than size, each corner at y(x,z); keep(x,z) may drop a cell by its middle.
function gridQuad(batch,[a,b,c,d],size,y,color,keep=()=>true){
  const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
  const n=Math.max(1,Math.ceil(Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(c[0]-d[0],c[1]-d[1]))/size));
  const m=Math.max(1,Math.ceil(Math.max(Math.hypot(d[0]-a[0],d[1]-a[1]),Math.hypot(c[0]-b[0],c[1]-b[1]))/size));
  const at=(i,j)=>{const p=mix(mix(a,b,i/n),mix(d,c,i/n),j/m);return [p[0],y(...p),p[1]];};
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const mid=mix(mix(a,b,(i+.5)/n),mix(d,c,(i+.5)/n),(j+.5)/m);
    if(keep(...mid))batch.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),color);
  }
}
// Where the ground beyond a band's open end stands over the level drawn in the band, the step between
// them is closed from the band's level (plus lift) up to that ground, so no gap shows under its edge.
function closeBandEnds(batch,site,ground,lift,color){
  const last=site.line.length-2,mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],steps=8;
  // A segment no wall stands on (Wang's mouth) is open to the ground behind its line, too.
  const open=site.normals.map((_,i)=>i).filter(i=>!site.runs.some(run=>i>=run.from&&i<run.to)).map(i=>[site.bands[i][1],site.bands[i][0]]);
  for(const [A,B] of [[site.bands[0][0],site.bands[0][3]],[site.bands[last][1],site.bands[last][2]],...open])for(let m=0;m<steps;m++){
    const p0=mix(A,B,m/steps),p1=mix(A,B,(m+1)/steps),l0=site.level(...p0)+lift,l1=site.level(...p1)+lift;
    const g0=Math.max(l0,ground(...p0)),g1=Math.max(l1,ground(...p1));
    if(g0>l0+.01||g1>l1+.01)batch.quad([p0[0],l0,p0[1]],[p1[0],l1,p1[1]],[p1[0],g1+.02,p1[1]],[p0[0],g0+.02,p0[1]],color);
  }
}
// The walker stands on the strip, a few centimetres over the grid beneath it. On Pendleton West's walls,
// whose strips carry a walk alongside, the wall itself reads as the strip's near edge, so a walk's verge
// laid over the coping stays with the terrace rather than dropping to the grid under the wall.
export function yardWallLawnHeight(x,z){
  for(const site of sites){
    const p=onLawn(site,x,z);
    if(p&&p.w>=0)return lawnHeight(site,p.i,p.t,p.w);
    if(p&&site.grass)return wallTop(site,site.runs[0],p.i,p.t)-lawnDrop;
  }
  return null;
}
// The strips take the lawn's own shading (dist/terrain.js), with a short skirt of grass across their
// open ends, where the grid beside them may lie lower; their far edge lies on the grid.
export function yardWallLawns(batch,color='#7d8a55'){
  // Pendleton West's walls stand in grass on both sides: the ground in front of each, where the grid's
  // ramp is not drawn, is laid at its level in the lawn's own shading.
  for(const site of sites)if(site.grass){
    for(const band of site.bands)gridQuad(batch,band,1.2,(x,z)=>site.level(x,z)+.015,color);
    closeBandEnds(batch,site,lawnGround,.015,color);
  }
  for(const site of sites)if(site.lawn){
    const across=4,n=site.line.length-1,last=Math.max(...Array.from({length:n},(_,i)=>i).filter(i=>!site.lawnSkip?.includes(i)));
    for(let i=0;i<n;i++){
      if(site.lawnSkip?.includes(i))continue;
      const [a,b]=[site.line[i],site.line[i+1]],along=Math.max(2,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.6));
      const v=(t,w,dy=0)=>{const [x,z]=lawnPoint(site,i,t,w);return [x,lawnHeight(site,i,t,w)+dy,z];};
      for(let k=0;k<along;k++)for(let m=0;m<across;m++){
        const t0=k/along,t1=(k+1)/along,w0=site.lawn*m/across,w1=site.lawn*(m+1)/across;
        batch.quad(v(t0,w0),v(t0,w1),v(t1,w1),v(t1,w0),color);
      }
      // The skirt reaches 0.35 m down, or to the ground beside the strip where that lies lower.
      const depth=(t,w)=>Math.max(.35,lawnHeight(site,i,t,w)-lawnGround(...lawnPoint(site,i,t,w))+.05);
      const skirt=(p,q)=>batch.quad(p(0),q(0),q(-1),p(-1),color);
      for(const [end,t] of [[0,0],[last,1]])if(i===end)for(let m=0;m<across;m++){
        const w0=site.lawn*m/across,w1=site.lawn*(m+1)/across;
        skirt(k=>v(t,w0,k*depth(t,w0)),k=>v(t,w1,k*depth(t,w1)));
      }
    }
  }
}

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
  // And the lawns along its north front are held under its ground-floor sills.
  forEachNode(grid,[158,194,252,232],(x,z,i)=>{heights[i]=Math.min(heights[i],stoneDavisFrontCap(x,z));});
  // The ground in front of Stone-Davis's east wall is the forecourt's and the drive's.
  for(const site of sites)if(site.grade)forEachNode(grid,site.box,(x,z,i)=>{
    if(site.cuts.some(planes=>inQuad(planes,x,z)))heights[i]=Math.min(heights[i],site.level(x,z));
  });
  // Pendleton West's terrace, from the back of the lower wall's band to the upper wall, is set to its
  // level: the survey's 2 m points there carry both steps' ramps. East of the lower wall's end the walk
  // runs off the terrace in front of the upper wall's last three lengths, where the ground falls a little
  // toward the road; the band there is set to the terrace's level too, so the walk crosses it level.
  const upperSite=sites.find(site=>site.name==='pendletonUpper');
  forEachNode(grid,[-141,-116,-99.5,-99],(x,z,i)=>{
    const lower=frontOf(pendletonLowerLine,x,z),upper=frontOf(pendletonUpperLine,x,z);
    if(lower!==null&&upper!==null&&lower< -behind-.05&&upper>0)heights[i]=pendletonWestTerraceLevel(x);
    else if(x> -104.6&&upperSite.cuts.slice(0,3).some(planes=>inQuad(planes,x,z)))heights[i]=pendletonWestTerraceLevel(x);
  });
  // The grid under the walls' lawn strips, and under the walls themselves, is held below them. The
  // strips' far edge follows the grid, which lowering a node under a strip can move, so this is
  // repeated until it settles (three passes move it under a millimetre).
  lawnGround=(x,z)=>sampleGrid(grid,x,z);
  for(let pass=0;pass<4;pass++)for(const site of sites)if(site.lawn)forEachNode(grid,site.lawnBox,(x,z,i)=>{
    const p=onLawn(site,x,z,.3);
    if(p)heights[i]=Math.min(heights[i],p.w<0?wallTop(site,site.runs[0],p.i,p.t)-lawnUnder:lawnHeight(site,p.i,p.t,p.w)-lawnUnder);
  });
  // Founders' strip is cut down to its level. The bank behind its wall stands at the grass the
  // returns read out to 5 m, and no higher out to 8 m, so that every grid triangle under the drawn
  // bank lies under it: the ramp across the wall dips beneath it, and none stands through it.
  forEachNode(grid,[1,72,24,90],(x,z,i)=>{
    const [s,o]=foundersSouthLocal(x,z),{wallOut,east,bankOut}=foundersStrip;
    if(s<foundersCheekS(o)||s>east+2.2||o< -1.5||o>bankOut+3)return;
    if(o<=wallOut){if(s<=east+.2)heights[i]=Math.min(heights[i],foundersStripLevel(x,z));}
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
  for(const site of sites)if(inBox(site.box,x,z)&&site.cuts.some(planes=>inQuad(planes,x,z))){
    // West of the cheek's outer face is the green-door flight, whose own height is read after this.
    if(site.name==='foundersSouth'){const [s,o]=foundersSouthLocal(x,z);if(s<foundersCheekS(o))continue;}
    return site.level(x,z);
  }
  return yardWallLawnHeight(x,z);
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
const wangSite=sites.find(site=>site.name==='wangSouth');
const onWangPatio=(x,z)=>inBox(wangSite.box,x,z)&&wangSite.cuts.some(planes=>inQuad(planes,x,z));
export function yardWallPaving(x,z){
  if(onShaferDock(x,z,-.05))return true;
  if(onWangPatio(x,z))return true;
  if(onFoundersStrip(x,z,.05))return true;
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
export function seeded(seed){return ()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};}
export const fieldstone={face:'#6f6a60',back:'#7a756a',cap:'#8b867a',stones:['#9a9488','#857f73','#a9a396','#7c766b','#b2ab9d','#918a7c']};
// Laid fieldstone: rough courses of rounded stones in grey and brown, on the face from a to b
// (plan points) whose outward normal is n, from its foot to its top at either end.
export function layFieldstone(batch,a,b,n,footA,footB,ta,tb,random){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const along=(t,d=0)=>[a[0]+(b[0]-a[0])*t/length+n[0]*d,a[1]+(b[1]-a[1])*t/length+n[1]*d];
  const height=t=>lerp(ta,tb,t/length),foot=t=>lerp(footA,footB,t/length);
  const upright=(p,q,lo,hi,color,lo2,hi2)=>batch.quad([p[0],lo,p[1]],[q[0],lo2,q[1]],[q[0],hi2,q[1]],[p[0],hi,p[1]],color);
  for(let y0=0;;){
    const h=.2+random()*.1;
    for(let t=random()*.3;t<length-.08;){
      const w=Math.min(length-t,.3+random()*.32),lo=foot(t)+y0+.02,hi=Math.min(height(t+w/2)-.05,foot(t)+y0+h-.02);
      if(hi-lo>.06)upright(along(t+.025,.015),along(t+w-.025,.015),lo,hi,fieldstone.stones[Math.floor(random()*fieldstone.stones.length)],lo+(random()-.5)*.04,hi+(random()-.5)*.04);
      t+=w;
    }
    y0+=h;if(foot(0)+y0>Math.max(ta,tb)-.08)break;
  }
}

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
// Founders' south side in laid fieldstone, as the strip's wall is: the terrace wall west of the south stair's
// head, which had been four plain grey lengths, and the green-door flight's east cheek, which had been a
// plain side over the bank; each under a pale coping that overhangs its faces. The cheek carries an iron
// rail like the south stair's. The strip is paved in slabs, with its five steps down to the lawn at the east end.
const copingStone='#aca699',copingEdge='#958f83',mortar='#6f6a60',iron='#363d3a';
function addFoundersSouth(batch,ground){
  const random=seeded(7741),v3=([x,z],y)=>[x,y,z];
  const upright=(a,b,lo,hi,color,lo2=lo,hi2=hi)=>batch.quad(v3(a,lo),v3(b,lo2),v3(b,hi2),v3(a,hi),color);
  const shift=(p,n,d)=>[p[0]+n[0]*d,p[1]+n[1]*d];
  // One face from a to b (plan), its stones standing 15 mm proud along n, between foot(t) and top(t):
  // a mortar backing, then rough courses that follow the foot.
  function face(a,b,n,foot,top){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),along=(t,d)=>shift([a[0]+(b[0]-a[0])*t/length,a[1]+(b[1]-a[1])*t/length],n,d);
    const pieces=Math.max(1,Math.ceil(length/.5));
    for(let k=0;k<pieces;k++){
      const t0=length*k/pieces,t1=length*(k+1)/pieces;
      upright(along(t0,0),along(t1,0),foot(t0),top(t0),mortar,foot(t1),top(t1));
    }
    let span=0;for(let k=0;k<=pieces;k++)span=Math.max(span,top(length*k/pieces)-foot(length*k/pieces));
    for(let y0=0;y0<span-.08;){
      const h=.2+random()*.1;
      for(let t=random()*.3;t<length-.08;){
        const w=Math.min(length-t,.3+random()*.32),lo=foot(t)+y0+.02,hi=Math.min(top(t)-.04,top(t+w)-.04,foot(t)+y0+h-.02);
        if(hi-lo>.06)upright(along(t+.025,.015),along(t+w-.025,.015),lo,hi,fieldstone.stones[Math.floor(random()*fieldstone.stones.length)],lo+(random()-.5)*.04,hi+(random()-.5)*.04);
        t+=w;
      }
      y0+=h;
    }
  }
  // A coping 0.1 m deep on the centre line a-b, its top at ya and yb, overhanging both faces by 5 cm.
  function coping(a,b,ya,yb,thick,ends=[true,true]){
    const [ux,uz]=unit(b[0]-a[0],b[1]-a[1]),n=[-uz,ux],w=thick/2+.05;
    batch.quad(v3(shift(a,n,-w),ya),v3(shift(b,n,-w),yb),v3(shift(b,n,w),yb),v3(shift(a,n,w),ya),copingStone);
    for(const d of [-w,w])upright(shift(a,n,d),shift(b,n,d),ya-.1,ya,copingEdge,yb-.1,yb);
    for(const [end,p,y] of [[ends[0],a,ya],[ends[1],b,yb]])if(end)upright(shift(p,n,-w),shift(p,n,w),y-.1,y,copingEdge);
  }
  // The terrace wall: both faces down to the ground, its coping's top at the wall's top.
  {
    const {line:[A,B],top,half}=foundersTerraceWall,[ux,uz]=unit(B[0]-A[0],B[1]-A[1]),n=[-uz,ux];
    const foot=p=>t=>{const [x,z]=shift(p,[ux,uz],t);return ground(x,z)-.12;},wall=()=>top-.06;
    for(const side of [-1,1]){
      const a=shift(A,n,side*half),b=shift(B,n,side*half);
      face(a,b,[n[0]*side,n[1]*side],foot(a),wall);
    }
    for(const [p,d] of [[A,-1],[B,1]])face(shift(p,n,-half),shift(p,n,half),[ux*d,uz*d],t=>{const [x,z]=shift(shift(p,n,-half),n,t);return ground(x,z)-.12;},wall);
    coping(A,B,top,top,2*half);
  }
  // The green-door flight's east cheek: the outer face goes down to the bank and, by the landing, to the
  // strip; the inner face shows over the treads.
  {
    const {thick,rise,rail,from,to}=foundersDoorCheek,top=s=>foundersDoorPitch(s)+rise;
    const inner=s=>foundersDoorCheekAt(s,0),outer=s=>foundersDoorCheekAt(s,thick),middle=s=>foundersDoorCheekAt(s,thick/2);
    const [a,b]=[outer(from),outer(to)],length=to-from,[ux,uz]=unit(b[0]-a[0],b[1]-a[1]),out=[-uz,ux];
    const sAt=t=>from+t,low=([x,z])=>{const [s,o]=foundersSouthLocal(x,z);return Math.min(ground(x,z),o<=foundersStrip.wallOut+.05&&s>=foundersStrip.west-.6?foundersStripLevel(x,z):Infinity)-.1;};
    face(a,b,out,t=>low(outer(sAt(t))),t=>top(sAt(t)));
    face(inner(from),inner(to),[-out[0],-out[1]],t=>foundersDoorPitch(sAt(t))-.3,t=>top(sAt(t)));
    // Under the treads the inner face is plain, down to the ground, so the hollow under the flight is closed.
    for(let k=0;k<Math.ceil(length/.5);k++){
      const s0=from+length*k/Math.ceil(length/.5),s1=Math.min(to,s0+length/Math.ceil(length/.5));
      upright(inner(s0),inner(s1),low(inner(s0)),foundersDoorPitch(s0)-.28,mortar,low(inner(s1)),foundersDoorPitch(s1)-.28);
    }
    face(inner(from),outer(from),[-ux,-uz],t=>low(foundersDoorCheekAt(from,t))+.05,()=>top(from));
    // The coping rises with the flight to the landing and runs level to the face.
    const level=foundersTerraceDoorStair.rows[1][0]-(foundersTerraceDoorStair.rows[1][0]-foundersTerraceDoorStair.rows[0][0])*.5/foundersTerraceDoorStair.rows[1][2];
    coping(middle(from),middle(level),top(from)+.06,top(level)+.06,thick,[true,false]);
    coping(middle(level),middle(to),top(level)+.06,top(to)+.06,thick,[false,false]);
    // The rail: posts on the coping about every 1.8 m from the foot to the door's pier, a handrail at the
    // south stair's height over the nosings and a bar between it and the coping.
    const posts=[],last=to-.75,count=Math.ceil((last-from-.2)/1.8);
    for(let k=0;k<=count;k++)posts.push(from+.2+(last-from-.2)*k/count);
    if(!posts.some(s=>Math.abs(s-level)<.4))posts.push(level),posts.sort((p,q)=>p-q);
    for(const s of posts){
      const [x,z]=middle(s),lo=top(s)+.06,hi=foundersDoorPitch(s)+rail;
      upright([x-.022*ux,z-.022*uz],[x+.022*ux,z+.022*uz],lo,hi,iron);
      upright([x-.022*out[0],z-.022*out[1]],[x+.022*out[0],z+.022*out[1]],lo,hi,iron);
    }
    for(const up of [rail,(rail+rise+.06)/2])for(let k=1;k<posts.length;k++){
      const s0=posts[k-1],s1=posts[k];
      for(const [p,q] of s0<level&&s1>level?[[s0,level],[level,s1]]:[[s0,s1]]){
        const A=middle(p),B=middle(q),ya=foundersDoorPitch(p)+up,yb=foundersDoorPitch(q)+up;
        upright(A,B,ya-.025,ya+.025,iron,yb-.025,yb+.025);
        batch.quad(v3(shift(A,out,-.025),ya+.025),v3(shift(B,out,-.025),yb+.025),v3(shift(B,out,.025),yb+.025),v3(shift(A,out,.025),ya+.025),iron);
      }
    }
  }
  // The strip's paving: two rows of slabs 0.9 m long from the cheek to the steps, over mortar joints. It
  // stands 4 cm over the walked level, clear of the grid's ramp that the cut leaves up to 3 cm over it.
  {
    const {wallOut,east}=foundersStrip,{from:stairs,run,rise,risers}=foundersSteps,y=39.1;
    const P=(s,o,h)=>{const [x,z]=foundersSouthAt(s,o);return [x,h,z];};
    const slab=['#a29e94','#9a968c','#a8a499'];
    for(const [o0,o1] of [[0,wallOut/2],[wallOut/2,wallOut]]){
      batch.quad(P(foundersCheekS(o0),o0,y+.035),P(stairs,o0,y+.035),P(stairs,o1,y+.035),P(foundersCheekS(o1),o1,y+.035),mortar);
      for(let k=0;3+.9*k<stairs;k++){
        const s0=3+.9*k,s1=Math.min(stairs,s0+.9),a=o=>Math.max(foundersCheekS(o),s0)+.012,b=s1-.012;
        if(b-Math.max(a(o0),a(o1))<.05)continue;
        batch.quad(P(a(o0+.012),o0+.012,y+.042),P(b,o0+.012,y+.042),P(b,o1-.012,y+.042),P(a(o1-.012),o1-.012,y+.042),slab[(k+(o0?1:0))%3]);
      }
    }
    // The steps down to the lawn: each tread with a pale nosing, each riser the full width of the strip.
    for(let k=1;k<=risers;k++){
      const s0=stairs+run*(k-1),s1=Math.min(east,s0+run),hi=y-rise*(k-1)+.042,lo=y-rise*k+.042;
      batch.quad(P(s0,0,lo),P(s0,wallOut,lo),P(s0,wallOut,hi),P(s0,0,hi),'#8e8a7f');
      batch.quad(P(s0,0,lo),P(s1,0,lo),P(s1,wallOut,lo),P(s0,wallOut,lo),'#a5a196');
      batch.quad(P(s0,0,lo+.004),P(s0+.05,0,lo+.004),P(s0+.05,wallOut,lo+.004),P(s0,wallOut,lo+.004),'#bdb9ad');
    }
  }
}
export function addYardWalls(batch,ground){
  addJewettPassagePlanter(batch,ground);
  addFoundersSouth(batch,ground);
  const concrete={face:'#a8a59b',stain:'#918e85',back:'#9b988e',cap:'#b9b6ab'};
  const brick={face:'#8b4c3c',back:'#7f493b',cap:'#7d6250',base:'#a59d8c'};
  const stone=fieldstone;
  const pipe='#8c928d';
  const v3=([x,z],y)=>[x,y,z];
  const upright=(a,b,lo,hi,color,lo2=lo,hi2=hi)=>batch.quad(v3(a,lo),v3(b,lo2),v3(b,hi2),v3(a,hi),color);
  const random=seeded(4519),endStones=seeded(7193);
  const coursed=(...face)=>layFieldstone(batch,...face);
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
        // A site's coping is either a colour for the cap itself (Stone-Davis's paler stone), or true
        // for a separate coping laid over the cap (Founders').
        batch.quad(v3(a,ta),v3(b,tb),v3(B,tb),v3(A,ta),typeof site.coping==='string'?site.coping:tone.cap);
        if(site.coping===true){
          // A pale coping 0.1 m deep over the cap, overhanging both faces by 5 cm.
          const [nx,nz]=normals[i],o=d=>p=>[p[0]+nx*d,p[1]+nz*d],f=o(.05),k=o(-.05);
          batch.quad(v3(f(a),ta+.06),v3(f(b),tb+.06),v3(k(B),tb+.06),v3(k(A),ta+.06),copingStone);
          upright(f(a),f(b),ta-.04,ta+.06,copingEdge,tb-.04,tb+.06);
          upright(k(A),k(B),ta-.04,ta+.06,copingEdge,tb-.04,tb+.06);
          if(i===run.from)upright(f(a),k(A),ta-.04,ta+.06,copingEdge);
        }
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
        }else coursed(a,b,n,foot(0),foot(length),ta,tb,random);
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
        // A free end of Stone-Davis's fieldstone is laid in the same stone as its face.
        if(site.lawn){
          const k=i===run.from?i+1:i-1,[ox,oz]=unit(line[i][0]-line[k][0],line[i][1]-line[k][1]),foot=site.level(...P);
          coursed(P,Q,[ox,oz],foot,foot,y,y,endStones);
        }
      }
    }
  }
  // Wang's patio walk: concrete under the cantilever and across the notch, running in under the ground
  // storey's walls (cells well inside them are left out); 3 cm over the walked level, clear of the grid
  // the cut leaves under it.
  for(const band of wangSite.bands)gridQuad(batch,band,.75,x=>wangPatioLevel(x)+.03,'#a9a69c',(x,z)=>![[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]].every(([dx,dz])=>contains(wangGroundStorey,x+dx,z+dz)));
  closeBandEnds(batch,wangSite,ground,.03,'#9b988e');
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
