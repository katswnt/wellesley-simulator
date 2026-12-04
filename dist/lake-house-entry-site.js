import {geo} from './map-data.js';
import {roadLift} from './pavement-dimensions.js';

// The College's lakeside photograph shows the raised west door, a flight
// parallel to the facade on its north side, and the long guarded walk south.
const [a,b]=[geo.buildings[50].poly[3],geo.buildings[50].poly[0]];
const width=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/width,uz=(b[1]-a[1])/width;
const x0=a[0]+(b[0]-a[0])*.51,z0=a[1]+(b[1]-a[1])*.51;
export const lakeHousePoint=(s,d=0)=>[x0+s*ux+d*uz,z0+s*uz-d*ux];
function local(x,z){return [(x-x0)*ux+(z-z0)*uz,(x-x0)*uz-(z-z0)*ux];}

export const lakeHouseEntry={wall:3,center:width*.51,floor:40.81,inner:0,outer:1.80,
  stairTop:1.02,stairFoot:4.15,walkTop:-1.24,walkFoot:-12.50,southEnd:-14.10,northEnd:5.84,apronDepth:2.69};
const {floor,inner,outer,stairTop,stairFoot,walkTop,walkFoot,southEnd,northEnd,apronDepth}=lakeHouseEntry;
const archDepth=.105;
export const lakeHousePortal={
  door:lakeHousePoint(0,archDepth),arrival:lakeHousePoint(0,1.40),walkInDepth:.72,
  approachLabel:'Walk in by the lakeside steps',approachOwns:lakeHousePaving,
};
export const lakeHouseView={name:'Lake House lakeside steps',arrival:[-376.65,69.4],
  target:lakeHousePoint(-.8,.5),pitch:-.055};

const steps=8,going=(stairFoot-stairTop)/steps;
const nosings=Array.from({length:steps},(_,i)=>stairTop+going*i);
const rect=(s0,s1,d0,d1)=>[lakeHousePoint(s0,d0),lakeHousePoint(s0,d1),lakeHousePoint(s1,d1),lakeHousePoint(s1,d0)];
export const lakeHouseEntryPlan=[rect(southEnd,walkFoot,inner,apronDepth),rect(walkFoot,stairFoot,inner,outer),rect(stairFoot,northEnd,inner,apronDepth)];
const points=lakeHouseEntryPlan.flat();
export const lakeHouseEntryBounds=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),
  Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
export const lakeHouseTreadLines=nosings.map(s=>[lakeHousePoint(s,inner),lakeHousePoint(s,outer)]);

const railOffset=.075;
export const lakeHouseHandrails=[
  {start:walkFoot+.12,end:stairFoot-.06,d:outer-railOffset},
  {start:stairTop-.19,end:stairFoot-.06,d:inner+.10},
];
export const lakeHouseRailLines=lakeHouseHandrails.map(r=>[lakeHousePoint(r.start,r.d),lakeHousePoint(r.end,r.d)]);
const nearby=(x,z)=>x> -377&&x< -371&&z>77&&z<100;
const apron=s=>s<=walkFoot||s>=stairFoot;
export function lakeHousePaving(x,z){
  if(!nearby(x,z))return false;
  const [s,d]=local(x,z);
  return s>=southEnd&&s<=northEnd&&d>=inner&&d<=(apron(s)?apronDepth:outer);
}

export function lakeHouseRailBarrier(x,z,feet=-Infinity){
  if(!nearby(x,z)||feet>=floor+1.02)return false;
  const [s,d]=local(x,z);
  return lakeHouseHandrails.some(r=>s>r.start-.10&&s<r.end+.10&&Math.abs(d-r.d)<.13);
}

export function createLakeHouseEntry(ground){
  const roadGrade=(s,d)=>ground(...lakeHousePoint(s,d))+roadLift;
  const foot=roadGrade(stairFoot,outer);
  const south=roadGrade(walkFoot,outer);
  const drop=(floor-foot)/steps;
  const panels=[];
  // y values follow the same two triangles as the paved surface.
  const panel=(s0,s1,d0,d1,y0,y1,y2,y3)=>panels.push({s0,s1,d0,d1,y0,y1,y2,y3});
  const strip=(s0,s1,a,b)=>panel(s0,s1,inner,outer,a,a,b,b);
  strip(walkFoot,walkTop,south,floor);
  strip(walkTop,stairTop,floor,floor);
  for(const [i,s] of nosings.entries())strip(s,nosings[i+1]??stairFoot,floor-(i+1)*drop,floor-(i+1)*drop);
  function toe(runStart,runEnd,innerStart,innerEnd){
    const startRoad=roadGrade(runStart,apronDepth),endRoad=roadGrade(runEnd,apronDepth);
    // The lane meets the road at both ends of each short turning apron.
    strip(runStart,runEnd,innerStart,innerEnd);
    panel(runStart,runEnd,outer,apronDepth,innerStart,startRoad,endRoad,innerEnd);
  }
  toe(stairFoot,northEnd,foot,roadGrade(northEnd,outer));
  toe(southEnd,walkFoot,roadGrade(southEnd,outer),south);

  function height(x,z){
    if(!lakeHousePaving(x,z))return null;
    const [s,d]=local(x,z);
    const p=panels.find(p=>s>=p.s0-1e-8&&s<=p.s1+1e-8&&d>=p.d0-1e-8&&d<=p.d1+1e-8);
    if(!p)return null;
    const u=(s-p.s0)/(p.s1-p.s0),v=(d-p.d0)/(p.d1-p.d0);
    return v>u?p.y0*(1-v)+p.y1*(v-u)+p.y2*u:p.y0*(1-u)+p.y3*(u-v)+p.y2*v;
  }
  // A straight handrail runs above each rise, rather than stepping with the treads.
  const railTop=s=>{
    const y=s>stairTop?floor-(s-stairTop)/(stairFoot-stairTop)*(floor-foot)
      :s<walkTop?floor-(s-walkTop)/(walkFoot-walkTop)*(floor-south):floor;
    return y+.94;
  };
  return {panels,height,railTop};
}

// The slope next to the lake road otherwise cuts through the low stair toe.
// Only remove rendered soil inside the photographs' exterior paving footprint.
const fixed=n=>n.toFixed(8);
export const lakeHouseTerrainCut=`
  if(p.x>-377.&&p.x<-371.&&p.y>77.&&p.y<100.){
    vec2 q=p-vec2(${fixed(x0)},${fixed(z0)});
    float s=dot(q,vec2(${fixed(ux)},${fixed(uz)}));
    float d=dot(q,vec2(${fixed(uz)},${fixed(-ux)}));
    if(s>=${fixed(southEnd)}&&s<=${fixed(northEnd)}&&d>=0.&&
      d<=((s<=${fixed(walkFoot)}||s>=${fixed(stairFoot)})?${fixed(apronDepth)}:${fixed(outer)}))discard;
  }
`;
