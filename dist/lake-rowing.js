// Rowing on Lake Waban, out of Butler Boathouse.
//
// The lake shows the team's racing eight and two coxed fours, with plain faceless crews. That is
// the owner's choice, not a claim about today: the varsity team has kept its eights and fours on
// the Charles River since 1998, and what rows on Lake Waban now is Class Crew and Dorm Crew, in
// colourful barges, each fall term (Wellesley magazine, spring 2023; Butler Boathouse page; see
// DATA-SOURCES.md, "Rowing on Lake Waban"). The barges are here too, as a second fleet, off.
// Practice hours are the team's dawn rows as the magazine tells them, and an afternoon one.
//
// A boat comes out of nowhere at its dock a few minutes before it pushes off, rows out to its
// own loop of open water, goes round it, comes back and lies at the dock again before it is
// gone. The loops do not touch one another, and every route keeps the hull and the oars clear
// of the shore and of the docks (tests/lake-rowing.test.mjs walks them all). Nobody is asked
// anything while it runs: where a boat is follows from the clock.
//
// The boats are one mesh and their wakes another. Each frame the boats in view are moved on
// the processor, a few hundred corners each, like the commuter train.
import * as T from './vendor/three.module.min.js';
import {campusDate} from './sound-plan.js';
import {dayOf,groundSeason} from './season.js';

const TAU=Math.PI*2;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const ease=t=>.5-.5*Math.cos(Math.PI*clamp(t,0,1));

// ---- the boats ----
// Lengths are metres. The sweep oar (3.7 m, a spread of about 0.85 m) is Concept2's rigging
// chart; the eight and the coxed four are inside Vespoli's published lengths. A barge is a
// wide, steady training boat; its size is an ordinary one for the type, not a measurement.
// seats count from the stern. `bluff` rounds the ends: near 0 a barge's full bow, 1 a shell's needle.
export const boatKinds=Object.freeze({
  barge:{name:'Rowing barge',length:13.6,beam:1.42,freeboard:.36,draught:.12,bluff:.32,seats:8,pitch:1.2,stroke:3,
    spread:.68,pinHigh:.5,inboard:1.12,outboard:2.58,blade:[.5,.2],rigger:false,cox:'stern'},
  eight:{name:'Racing eight',length:17.2,beam:.58,freeboard:.15,draught:.08,bluff:1,seats:8,pitch:1.34,stroke:3.6,
    spread:.85,pinHigh:.33,inboard:1.15,outboard:2.6,blade:[.5,.22],rigger:true,cox:'stern'},
  four:{name:'Coxed four',length:12.6,beam:.56,freeboard:.15,draught:.08,bluff:1,seats:4,pitch:1.36,stroke:2.6,
    spread:.86,pinHigh:.33,inboard:1.15,outboard:2.6,blade:[.5,.22],rigger:true,cox:'bow'}
});
// How far out an oar can reach from the middle of its boat, blade and all.
export const oarReach=kind=>kind.spread+kind.outboard+.06;

// Paces are metres a second and strokes a minute. The racing figures are a little under the
// 5 m/s a Division III eight races at (2025 national final); the rest are ordinary paces.
const paces={
  barge:{paddle:[2.1,17],steady:[2.7,21],piece:[3.3,27]},
  eight:{paddle:[3.1,18],steady:[4,21],piece:[4.7,30]},
  four:{paddle:[2.9,18],steady:[3.7,21],piece:[4.3,29]}
};
// A lap is steady rowing, then a hard piece, then easy paddling to get the breath back.
const lapPattern=[[.45,'steady'],[.75,'piece'],[1,'paddle']];

// ---- where they row ----
// Docks: the outer face of the south rowing dock's L, its inner (north) face and the west face
// of the north launch deck (butler-waterfront.js). A boat lies 4.4 to 6 m off the boards,
// so its oars, held square with their blades on the water, stay clear of them. heading is the
// way the bow points as a boat leaves; it comes back the other way round.
const docks={
  south:{x:-421.39,z:100.92,heading:[-.9904,.1385]},
  inner:{x:-424.62,z:89.10,heading:[-.9908,.1343]},
  launch:{x:-426.33,z:59.47,heading:[.1297,.9916]}
};
// Loops of open water, as control points of a closed curve, and the ways out to them and home.
// The first loop runs past the lakeside below Tower Court; the others are down the lake, one
// to the east of the middle and one along the west shore. Between them the open water is
// shared only on the way out and the way home, at times that keep the boats apart.
const loops={
  tower:[[-410,250],[-360,300],[-280,322],[-236,292],[-252,242],[-322,208],[-392,202]],
  middle:[[-352,470],[-318,522],[-200,565],[-40,552],[2,482],[-100,420],[-220,402],[-322,420]],
  west:[[-440,452],[-462,535],[-466,640],[-448,700],[-410,702],[-394,620],[-404,530],[-414,470]]
};
const ways={
  tower:{out:[[-440,104],[-458,126],[-462,168],[-442,218]],back:[[-428,190],[-452,160],[-454,128],[-444,108],[-432,102.3]]},
  middle:{out:[[-440,91],[-458,104],[-472,140],[-476,200],[-472,270],[-458,330],[-430,380],[-392,420]],
    back:[[-372,410],[-424,392],[-458,345],[-474,280],[-478,200],[-472,140],[-456,103],[-438,91.5]]},
  west:{out:[[-428,72],[-438,82],[-458,100],[-482,136],[-488,200],[-480,280],[-458,345],[-430,392],[-432,420]],
    back:[[-422,430],[-426,395],[-452,350],[-474,290],[-482,210],[-478,145],[-460,112],[-440,88],[-430,74]]}
};
// Which crews row, and when. A season is the days of the year it runs (1 January is day 1);
// days are the weekdays, 0 for Sunday; hours are sessions on the Wellesley clock. The team's
// dawn practice, six mornings a week in spring and fall, is the magazine's account of it; the
// weekday afternoon session is the owner's brief, not a record. The class rows on fall
// afternoons until the term's race.
export const rowingCrews=Object.freeze({
  team:{season:[[dayOf(3,9),dayOf(5,31)],[dayOf(9,8),dayOf(11,8)]],days:[1,2,3,4,5,6],hours:[[6,8],[15,17.5]],afternoons:[1,2,3,4,5]},
  class:{season:[[dayOf(9,8),dayOf(11,20)]],days:[1,2,3,4,5],hours:[[15,16.75]]}
});
// The boats. offset is seconds after the start of the session that a boat pushes off; the
// colours of the barges are the four class colours, which is a choice made here, not a record.
export const rowingFleets=Object.freeze({
  barges:[
    {id:'purple-barge',crew:'class',kind:'barge',dock:'south',loop:'tower',offset:300,hull:'#7d4fab',deck:'#efe8d8',blade:'#f2ede2'},
    {id:'yellow-barge',crew:'class',kind:'barge',dock:'launch',loop:'west',offset:420,hull:'#e4b43c',deck:'#f2ecdc',blade:'#f2ede2'},
    {id:'green-barge',crew:'class',kind:'barge',dock:'inner',loop:'middle',offset:600,hull:'#3f9a60',deck:'#efe8d8',blade:'#f2ede2'}
  ],
  shells:[
    {id:'first-eight',crew:'team',kind:'eight',dock:'south',loop:'tower',offset:300,hull:'#2f5d9e',deck:'#d9dde2',blade:'#2f5d9e'},
    {id:'four-west',crew:'team',kind:'four',dock:'launch',loop:'west',offset:420,hull:'#2f5d9e',deck:'#d9dde2',blade:'#2f5d9e'},
    {id:'four-middle',crew:'team',kind:'four',dock:'inner',loop:'middle',offset:600,hull:'#2f5d9e',deck:'#d9dde2',blade:'#2f5d9e'}
  ]
});

// A crew's session today, as {start,end} in hours, or null. day is the day of the year, and
// iced and phase are what the scene shows: nobody rows on ice or in the dark.
export function rowingSession(crew,{day,weekday,hour,phase='day',iced=false}){
  const rule=rowingCrews[crew];
  if(!rule||iced||phase==='night')return null;
  if(!rule.season.some(([a,b])=>day>=a&&day<=b)||!rule.days.includes(weekday))return null;
  for(const [start,end] of rule.hours){
    if(start>=12&&rule.afternoons&&!rule.afternoons.includes(weekday))continue;
    if(hour>=start&&hour<end)return {start,end};
  }
  return null;
}

// ---- courses ----
// A Catmull-Rom curve through points, walked at even one-metre steps. A closed curve comes
// back to its first point; an open one runs from its first point to its last.
function curve(points,closed){
  const n=points.length,P=i=>closed?points[(i%n+n)%n]:points[clamp(i,0,n-1)],dense=[];
  for(let i=0;i<(closed?n:n-1);i++){
    const a=P(i-1),b=P(i),c=P(i+1),d=P(i+2),steps=Math.max(4,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/.25));
    for(let j=0;j<steps;j++){
      const t=j/steps,t2=t*t,t3=t2*t,f=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(3*b[k]-a[k]-3*c[k]+d[k])*t3);
      dense.push([f(0),f(1)]);
    }
  }
  dense.push(closed?points[0]:points[n-1]);
  const along=[0];
  for(let i=1;i<dense.length;i++)along.push(along[i-1]+Math.hypot(dense[i][0]-dense[i-1][0],dense[i][1]-dense[i-1][1]));
  const length=along.at(-1),count=Math.max(2,Math.round(length)),x=new Float64Array(count+1),z=new Float64Array(count+1);
  for(let i=0,k=0;i<=count;i++){
    const want=i*length/count;
    while(k<along.length-2&&along[k+1]<want)k++;
    const t=(want-along[k])/((along[k+1]-along[k])||1);
    x[i]=dense[k][0]+(dense[k+1][0]-dense[k][0])*t;z[i]=dense[k][1]+(dense[k+1][1]-dense[k][1])*t;
  }
  return {x,z,length,step:length/count,closed};
}
// Where a course is `metres` along it, and which way it runs there, smoothed over a few metres
// so a joint between two courses turns the bow instead of snapping it.
function at(course,metres,out){
  const {x,z,length,step,closed}=course,last=x.length-1;
  const m=closed?((metres%length)+length)%length:clamp(metres,0,length);
  const f=m/step,i=Math.min(last-1,Math.floor(f)),t=f-i;
  out.x=x[i]+(x[i+1]-x[i])*t;out.z=z[i]+(z[i+1]-z[i])*t;
  const reach=Math.max(1,Math.round(3/step)),wrap=j=>closed?((j%last)+last)%last:clamp(j,0,last);
  const a=wrap(i-reach),b=wrap(i+1+reach),dx=x[b]-x[a],dz=z[b]-z[a],run=Math.hypot(dx,dz)||1;
  out.fx=dx/run;out.fz=dz/run;
  return out;
}

// How a boat goes round its loop: for each metre the time taken to reach it and the strokes
// rowed by then. The rate is trimmed so a lap is a whole number of strokes, and lap after lap
// the oars keep their rhythm.
function lapTable(loop,pace){
  const n=loop.x.length,time=new Float64Array(n),strokes=new Float64Array(n),speed=new Float64Array(n),rate=new Float64Array(n);
  for(let i=0;i<n;i++){
    const share=i/(n-1),[v,r]=pace[lapPattern.find(([until])=>share<until)?.[1]??'paddle'];
    speed[i]=v;rate[i]=r;
  }
  for(let i=1;i<n;i++){
    const dt=loop.step*2/(speed[i]+speed[i-1]);
    time[i]=time[i-1]+dt;strokes[i]=strokes[i-1]+dt*(rate[i]+rate[i-1])/120;
  }
  const trim=Math.max(1,Math.round(strokes[n-1]))/strokes[n-1];
  for(let i=0;i<n;i++){strokes[i]*=trim;rate[i]*=trim;}
  return {time,strokes,speed,rate,seconds:time[n-1],strokesPerLap:Math.round(strokes[n-1])};
}
// The same for a way out or home: paddling, from a standing start or down to a stop.
function wayTable(course,pace,{from=false,to=false}){
  const n=course.x.length,time=new Float64Array(n),strokes=new Float64Array(n),speed=new Float64Array(n),rate=new Float64Array(n);
  const [v,r]=pace.paddle;
  for(let i=0;i<n;i++){
    const m=i*course.step,left=course.length-m;
    const k=Math.min(from?.3+.7*clamp(m/14,0,1):1,to?.25+.75*clamp(left/18,0,1):1);
    speed[i]=v*k;rate[i]=r*Math.sqrt(k);
  }
  for(let i=1;i<n;i++){
    const dt=course.step*2/(speed[i]+speed[i-1]);
    time[i]=time[i-1]+dt;strokes[i]=strokes[i-1]+dt*(rate[i]+rate[i-1])/120;
  }
  // A whole number of strokes, so the stroke ends at the dock with the blades square on the water.
  const trim=Math.max(1,Math.round(strokes[n-1]))/strokes[n-1];
  for(let i=0;i<n;i++){strokes[i]*=trim;rate[i]*=trim;}
  return {time,strokes,speed,rate,seconds:time[n-1],count:Math.round(strokes[n-1])};
}
// Read a table at a time: metres along, strokes rowed, speed and rate.
function lookup(course,table,seconds,out){
  const {time}=table,n=time.length;
  let lo=0,hi=n-1;
  if(seconds<=0)hi=1;else if(seconds>=time[n-1])lo=n-2;
  else while(hi-lo>1){const mid=(lo+hi)>>1;if(time[mid]<=seconds)lo=mid;else hi=mid;}
  const t=clamp((seconds-time[lo])/((time[hi]-time[lo])||1),0,1);
  out.metres=(lo+t)*course.step;out.strokes=table.strokes[lo]+(table.strokes[hi]-table.strokes[lo])*t;
  out.speed=table.speed[lo]+(table.speed[hi]-table.speed[lo])*t;out.rate=table.rate[lo]+(table.rate[hi]-table.rate[lo])*t;
  return out;
}

// Everything about one boat's day that does not change: its courses and how long each takes.
export function planBoat(boat){
  const kind=boatKinds[boat.kind],pace=paces[boat.kind],dock=docks[boat.dock],loopPoints=loops[boat.loop],way=ways[boat.loop];
  const loop=curve(loopPoints,true);
  // The way out leaves the berth bow first and joins the loop at its first point; the way home
  // leaves the loop at its last point and comes alongside from the same side, bow the other way.
  const berth=[dock.x,dock.z],lead=[dock.x+dock.heading[0]*6,dock.z+dock.heading[1]*6];
  const out=curve([berth,lead,...way.out,loopPoints[0]],false);
  const home=curve([loopPoints.at(-1),...way.back,lead,berth],false);
  const lap=lapTable(loop,pace),outTable=wayTable(out,pace,{from:true}),homeTable=wayTable(home,pace,{to:true});
  // The loop from its first point to its last, rowed after the whole laps.
  const lastStart=loop.length*(1-1/loopPoints.length);
  let partIndex=0;while(partIndex<loop.x.length-1&&partIndex*loop.step<lastStart)partIndex++;
  const partSeconds=lap.time[partIndex];
  return {boat,kind,pace,dock,loop,out,home,lap,outTable,homeTable,partIndex,partSeconds,partMetres:partIndex*loop.step,
    // Where it waits, still, if less motion is asked for: a third of the way round.
    restMetres:loop.length/3};
}
// How many whole laps fit a session of `seconds`, leaving five minutes at the dock at the end.
export function lapsIn(plan,seconds){
  const spare=seconds-plan.boat.offset-plan.outTable.seconds-plan.partSeconds-plan.homeTable.seconds-300;
  return Math.max(0,Math.floor(spare/plan.lap.seconds));
}
// Where a boat is `seconds` into a session lasting `length` seconds. stage is
// gone, docked, out, laps, home or rest. Fills `out` with x, z, the bow's direction fx, fz,
// speed, strokes rowed and rate.
const scratch={metres:0,strokes:0,speed:0,rate:0};
export function boatAt(plan,seconds,length,out={}){
  const {boat,loop,lap}=plan,laps=lapsIn(plan,length),pushOff=boat.offset;
  out.speed=0;out.rate=0;out.strokes=0;
  const docked=(home)=>{
    out.stage='docked';out.x=plan.dock.x;out.z=plan.dock.z;
    out.fx=plan.dock.heading[0]*(home?-1:1);out.fz=plan.dock.heading[1]*(home?-1:1);return out;
  };
  // Boats are brought down to the dock four minutes before they push off.
  if(seconds<pushOff-240){out.stage='gone';return out;}
  if(seconds<pushOff)return docked(false);
  let e=seconds-pushOff;
  if(e<plan.outTable.seconds){
    lookup(plan.out,plan.outTable,e,scratch);at(plan.out,scratch.metres,out);
    Object.assign(out,{stage:'out',speed:scratch.speed,rate:scratch.rate,strokes:scratch.strokes});return out;
  }
  e-=plan.outTable.seconds;
  let rowed=plan.outTable.count;
  const lapsSeconds=laps*lap.seconds+plan.partSeconds;
  if(e<lapsSeconds){
    const done=Math.floor(e/lap.seconds);
    lookup(loop,lap,e-done*lap.seconds,scratch);at(loop,scratch.metres,out);
    Object.assign(out,{stage:'laps',speed:scratch.speed,rate:scratch.rate,strokes:rowed+done*lap.strokesPerLap+scratch.strokes});return out;
  }
  e-=lapsSeconds;rowed+=laps*lap.strokesPerLap+Math.round(lap.strokes[plan.partIndex]);
  if(e<plan.homeTable.seconds){
    lookup(plan.home,plan.homeTable,e,scratch);at(plan.home,scratch.metres,out);
    Object.assign(out,{stage:'home',speed:scratch.speed,rate:scratch.rate,strokes:rowed+scratch.strokes});return out;
  }
  // Alongside, bow the other way, until the boat is carried in.
  if(seconds<length-60)return docked(true);
  out.stage='gone';return out;
}
// Round and round the loop by the clock, for a time of day the visitor has fixed.
export function boatLapping(plan,clockSeconds,out={}){
  const {loop,lap}=plan,e=clockSeconds+plan.boat.offset*7.3,done=Math.floor(e/lap.seconds);
  lookup(loop,lap,e-done*lap.seconds,scratch);at(loop,scratch.metres,out);
  Object.assign(out,{stage:'laps',speed:scratch.speed,rate:scratch.rate,strokes:scratch.strokes});
  return out;
}
// Still on the water, blades flat, for less motion.
export function boatResting(plan,out={}){
  at(plan.loop,plan.restMetres,out);
  Object.assign(out,{stage:'rest',speed:0,rate:0,strokes:0});
  return out;
}

// ---- the stroke ----
// One stroke from catch to catch, `phase` 0 to 1. The drive takes a little over a third of it,
// more as the rate rises. sweep is the oar's angle from square, toward the bow; dip how far the
// blade end is below the pin, as an angle; feather turns the blade flat on the recovery.
const catchAngle=.92,finishAngle=-.6;
export function stroke(phase,rate,kind,out={}){
  const drive=clamp(.3+(rate-16)*.008,.3,.45),p=((phase%1)+1)%1;
  const buried=Math.asin(clamp((kind.pinHigh+.06)/(kind.outboard-.25),0,.9));
  const lifted=Math.asin(clamp((kind.pinHigh-.16)/(kind.outboard-.25),0,.9));
  if(p<drive){
    const t=p/drive;
    out.sweep=catchAngle+(finishAngle-catchAngle)*(t<.5?2*t*t:1-2*(1-t)*(1-t))*.98+(finishAngle-catchAngle)*.02*t;
    out.dip=lifted+(buried-lifted)*clamp(Math.min(t/.08,(1-t)/.08),0,1);
    out.feather=0;
  }else{
    const t=(p-drive)/(1-drive);
    out.sweep=finishAngle+(catchAngle-finishAngle)*ease(t);
    out.dip=lifted;
    // Feathered just after the finish, squared again on the way to the catch.
    out.feather=Math.PI/2*clamp(Math.min(t/.1,(.82-t)/.14),0,1);
  }
  out.drive=p<drive;
  return out;
}
// Oars square and flat on the water, for a boat at rest or at its dock.
export function oarsAtRest(kind,out={}){
  out.sweep=0;out.dip=Math.asin(clamp((kind.pinHigh-.01)/(kind.outboard-.25),0,.9));out.feather=Math.PI/2;out.drive=false;
  return out;
}

// The pin of each seat in the boat's own frame: x toward the bow, z to starboard. The stroke
// seat, nearest the stern, rows on port (the usual rig), and the sides alternate up the boat.
export function seatPins(kind){
  const pins=[];
  for(let k=0;k<kind.seats;k++){
    const side=k%2===0?-1:1;
    pins.push({x:-kind.length/2+kind.stroke+k*kind.pitch,y:kind.pinHigh,z:side*kind.spread,side});
  }
  return pins;
}
// An oar's frame in the boat's frame: d out along the shaft from the pin, b across the blade
// (square: upright), w the blade's face.
function oarFrame(pin,pose,o){
  const c=Math.cos(pose.sweep),s=Math.sin(pose.sweep),cd=Math.cos(pose.dip),sd=Math.sin(pose.dip);
  const dx=s*cd,dy=-sd,dz=pin.side*c*cd;
  // Square: the blade's long side is upright, at right angles to the shaft.
  let bx=-dx*dy,by=1-dy*dy,bz=-dz*dy;const bl=Math.hypot(bx,by,bz)||1;bx/=bl;by/=bl;bz/=bl;
  let wx=dy*bz-dz*by,wy=dz*bx-dx*bz,wz=dx*by-dy*bx;
  const cf=Math.cos(pose.feather),sf=Math.sin(pose.feather);
  const ux=cf*bx+sf*wx,uy=cf*by+sf*wy,uz=cf*bz+sf*wz;
  wx=cf*wx-sf*bx;wy=cf*wy-sf*by;wz=cf*wz-sf*bz;
  o[0]=dx;o[1]=dy;o[2]=dz;o[3]=ux;o[4]=uy;o[5]=uz;o[6]=wx;o[7]=wy;o[8]=wz;o[9]=pin.x;o[10]=pin.y;o[11]=pin.z;
  return o;
}
// The places a boat takes up on the water at a moment, for the tests: the hull's outline, each
// rigger's pin and each blade's tip, in the lake's own x, z.
export function boatFootprint(plan,state,pose){
  const kind=plan.kind,points=[],{x,z,fx,fz}=state,rx=-fz,rz=fx;
  const world=(px,pz)=>[x+fx*px+rx*pz,z+fz*px+rz*pz];
  for(let i=0;i<=8;i++){
    const px=-kind.length/2+kind.length*i/8,half=hullHalf(kind,px);
    points.push(world(px,half),world(px,-half));
  }
  const frame=new Float64Array(12);
  for(const pin of seatPins(kind)){
    oarFrame(pin,pose,frame);
    points.push(world(pin.x,pin.z));
    for(const v of [-1,1]){
      const reach=kind.outboard;
      points.push(world(pin.x+frame[0]*reach+frame[3]*v*kind.blade[1]/2,pin.z+frame[2]*reach+frame[5]*v*kind.blade[1]/2));
    }
  }
  return points;
}

// ---- the shapes ----
// Half the hull's width `px` metres from its middle.
function hullHalf(kind,px){
  const u=clamp(Math.abs(px)/(kind.length/2),0,1);
  return kind.beam/2*Math.pow(Math.max(0,1-Math.pow(u,2+3*(1-kind.bluff))),.45+.25*kind.bluff);
}
const tint=new T.Color();
class Parts{
  constructor(){this.position=[];this.normal=[];this.color=[];this.alpha=[];}
  tri(a,b,c,color,alpha=1){
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;
    tint.set(color);
    for(const p of [a,b,c]){this.position.push(p[0],p[1],p[2]);this.normal.push(nx/l,ny/l,nz/l);this.color.push(tint.r,tint.g,tint.b);this.alpha.push(typeof alpha==='number'?alpha:alpha(p));}
  }
  quad(a,b,c,d,color,alpha){this.tri(a,b,c,color,alpha);this.tri(a,c,d,color,alpha);}
  get count(){return this.position.length/3;}
}
// A thin bar from a to b, its four long faces, `r` across.
function bar(parts,a,b,r,color){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1;
  // Two directions across the bar: level where it can be, else along x.
  let ex=-dz,ey=0,ez=dx;const el=Math.hypot(ex,ez);
  if(el<1e-6){ex=1;ez=0;}else{ex/=el;ez/=el;}
  const gx=(dy*ez-dz*ey)/l,gy=(dz*ex-dx*ez)/l,gz=(dx*ey-dy*ex)/l;
  const corner=(p,i,j)=>[p[0]+r*(ex*i+gx*j),p[1]+r*(ey*i+gy*j),p[2]+r*(ez*i+gz*j)];
  const ring=[[1,1],[-1,1],[-1,-1],[1,-1]];
  for(let k=0;k<4;k++){
    const [i,j]=ring[k],[i2,j2]=ring[(k+1)%4];
    parts.quad(corner(a,i,j),corner(b,i,j),corner(b,i2,j2),corner(a,i2,j2),color);
  }
}
// The hull in the boat's own frame, with its deck, its open cockpit and, on a shell, the riggers.
function hull(parts,kind,colors){
  const n=16,L=kind.length,f=kind.freeboard,under=-kind.draught,cockpit=kind.rigger?[-L/2+kind.stroke-(kind.cox==='stern'?2:1.1),-L/2+kind.stroke+(kind.seats-1)*kind.pitch+1]:[-L/2+1.2,L/2-1.5];
  const xs=[];for(let i=0;i<=n;i++)xs.push(-L/2+L*(.5-.5*Math.cos(Math.PI*i/n)));
  for(let i=0;i<n;i++){
    const a=xs[i],b=xs[i+1],ha=hullHalf(kind,a),hb=hullHalf(kind,b);
    // The gunwale rises a little toward each end, as a boat's sheer does.
    const sa=f+.04*(2*Math.abs(a)/L)**3,sb=f+.04*(2*Math.abs(b)/L)**3;
    for(const s of [-1,1]){
      parts.quad([a,under,s*ha*.55],[b,under,s*hb*.55],[b,sb*.55,s*hb],[a,sa*.55,s*ha],colors.hull);
      // A barge's upper strake is pale, a band along the gunwale that reads from across the lake.
      parts.quad([a,sa*.55,s*ha],[b,sb*.55,s*hb],[b,sb,s*hb*.97],[a,sa,s*ha*.97],kind.rigger?colors.hull:colors.strake);
    }
    // The deck, or the cockpit's dark floor between the decks.
    const open=(a+b)/2>cockpit[0]&&(a+b)/2<cockpit[1];
    const top=open?kind.rigger?f*.55:f*.4:f,color=open?colors.inside:colors.deck,inset=open?.9:.97;
    parts.quad([a,top,-ha*inset],[b,top,-hb*inset],[b,top,hb*inset],[a,top,ha*inset],color);
    if(open&&!kind.rigger)for(const s of [-1,1])parts.quad([a,top,s*ha*.9],[b,top,s*hb*.9],[b,sb,s*hb*.97],[a,sa,s*ha*.97],colors.hull);
  }
  // Thwarts or seats, and on a barge the broad gunwale the oarlocks stand on.
  for(const pin of seatPins(kind)){
    const sx=pin.x-.25,h=kind.rigger?f*.75:f*.75,w=kind.rigger?.14:hullHalf(kind,sx)*.9;
    parts.quad([sx-.15,h,-w],[sx+.15,h,-w],[sx+.15,h,w],[sx-.15,h,w],colors.seat);
    if(kind.rigger){
      const g=hullHalf(kind,pin.x);
      bar(parts,[pin.x-.25,f,pin.side*g],[pin.x,pin.y,pin.z],.018,colors.rigger);
      bar(parts,[pin.x+.25,f,pin.side*g],[pin.x,pin.y,pin.z],.018,colors.rigger);
    }else bar(parts,[pin.x,f,pin.z],[pin.x,pin.y,pin.z],.03,colors.rigger);
  }
}
// One oar in its own frame: u out along the shaft from the pin, v across the blade, w through it.
function oar(parts,kind,colors){
  // A shaft is about five centimetres through, the handle a little more.
  const s=.026;
  const shaft=(u0,u1,r,color)=>{
    const ring=[[r,r],[-r,r],[-r,-r],[r,-r]];
    for(let k=0;k<4;k++){
      const [v,w]=ring[k],[v2,w2]=ring[(k+1)%4];
      parts.quad([u0,v,w],[u1,v,w],[u1,v2,w2],[u0,v2,w2],color);
    }
  };
  shaft(-kind.inboard,-kind.inboard+.32,s*1.3,colors.handle);
  shaft(-kind.inboard+.32,kind.outboard-kind.blade[0],s,colors.shaft);
  // The blade: a long, slightly curved spoon, coloured on both faces.
  const [bl,bw]=kind.blade,u0=kind.outboard-bl,u1=kind.outboard;
  const edge=t=>bw/2*(.55+.45*Math.sin(Math.PI/2*t));
  for(let i=0;i<4;i++){
    const a=i/4,b=(i+1)/4,ua=u0+bl*a,ub=u0+bl*b,ca=-.02*Math.sin(Math.PI*a),cb=-.02*Math.sin(Math.PI*b);
    parts.quad([ua,-edge(a),ca],[ub,-edge(b),cb],[ub,edge(b),cb],[ua,edge(a),ca],colors.blade);
  }
}
// A plain seated figure, no face: a torso and a head, in the frame of its seat.
const heads=['#c99f80','#8a5a3c','#e2c2a4','#5f3b27','#b07d58','#d7b190'];
function figure(parts,color,skin){
  const box=(x0,x1,y0,y1,z0,z1,c)=>{
    const p=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
    for(const [a,b,c2,d] of [[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7]])parts.quad(p[a],p[b],p[c2],p[d],c);
  };
  box(-.11,.11,0,.58,-.19,.19,color);
  box(-.09,.09,.62,.84,-.085,.085,skin);
}

// ---- the wake ----
// Two thin arms spreading back from the bow and a wash behind the stern, in the boat's frame.
function wake(parts,kind){
  const L=kind.length,spread=.33,arm=Math.min(28,L*1.6);
  for(const s of [-1,1]){
    const steps=6;
    for(let i=0;i<steps;i++){
      const a=i/steps,b=(i+1)/steps,xa=L/2-.5-arm*a,xb=L/2-.5-arm*b;
      const za=s*(.15+arm*a*spread),zb=s*(.15+arm*b*spread);
      const wa=.3+1.5*a,wb=.3+1.5*b;
      parts.quad([xa,.015,za],[xb,.015,zb],[xb,.015,zb+s*wb],[xa,.015,za+s*wa],'#ffffff',p=>.5*(1-clamp((L/2-.5-p[0])/arm,0,1))**1.2);
    }
  }
  const back=Math.min(26,L*1.5),steps=6;
  for(let i=0;i<steps;i++){
    const a=i/steps,b=(i+1)/steps,xa=-L/2-back*a,xb=-L/2-back*b,wa=kind.beam*.5+back*a*.1,wb=kind.beam*.5+back*b*.1;
    parts.quad([xa,.014,-wa],[xb,.014,-wb],[xb,.014,wb],[xa,.014,wa],'#ffffff',p=>.4*(1-clamp((-L/2-p[0])/back,0,1))**1.4);
  }
}

// ---- the scene ----
// surface is the lake's level. clock gives the present in milliseconds. fleet is 'shells',
// 'barges' or 'both'; rowers draws the plain figures in the boats. reducedMotion is true, false
// or a function; left out, it is the visitor's own setting.
const fixedHour={day:15.5,dusk:18.75,night:22};
export function addLakeRowing(scene,{surface=32.9,clock=()=>Date.now(),reducedMotion,fleet='shells',rowers=true}={}){
  const motionQuery=reducedMotion===undefined?globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'):null;
  const stillness=()=>typeof reducedMotion==='function'?reducedMotion():reducedMotion??Boolean(motionQuery?.matches);
  const chosen=fleet==='both'?[...rowingFleets.barges,...rowingFleets.shells.filter(b=>b.kind!=='eight')]:rowingFleets[fleet]??rowingFleets.shells;
  const boats=chosen.map(boat=>({boat,plan:planBoat(boat),state:{stage:'gone',x:0,z:0,fx:1,fz:0,speed:0,rate:0,strokes:0},
    pose:{},showing:false,ranges:[],wakeRange:null}));
  let phase='day',live=false,progress=null,mesh=null,wakeMesh=null,rest=null,restNormal=null,wakeRest=null,wakeAlpha=null;
  const frame=new Float64Array(12),lift={value:.2};

  function build(){
    const parts=new Parts(),trail=new Parts();
    for(const b of boats){
      const kind=b.plan.kind,{hull:hullColor,deck,blade}=b.boat;
      const colors={hull:hullColor,deck,strake:deck,inside:'#4a4038',seat:'#8a7a66',rigger:kind.rigger?'#9aa1a8':'#6f6a62',shaft:'#e9e6df',handle:'#3b3a38',blade};
      // bone -1 is the hull; 0 up are the oars, one to a seat; seats+1 up the figures.
      const mark=bone=>{const start=parts.count;return ()=>b.ranges.push({bone,start,end:parts.count});};
      let done=mark(-1);hull(parts,kind,colors);done();
      for(let k=0;k<kind.seats;k++){done=mark(k);oar(parts,kind,colors);done();}
      if(rowers){
        // Matching navy kit and a grey jacket for the cox; heads in a range of plain tones.
        for(let k=0;k<=kind.seats;k++){done=mark(kind.seats+k);figure(parts,k===kind.seats?'#66717b':'#33558f',heads[(k*3+b.boat.id.length)%heads.length]);done();}
      }
      const start=trail.count;wake(trail,kind);b.wakeRange={start,end:trail.count};
    }
    rest=Float32Array.from(parts.position);restNormal=Float32Array.from(parts.normal);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(rest.length),3).setUsage(T.DynamicDrawUsage));
    geometry.setAttribute('normal',new T.BufferAttribute(new Float32Array(rest.length),3).setUsage(T.DynamicDrawUsage));
    geometry.setAttribute('color',new T.Float32BufferAttribute(parts.color,3));
    geometry.boundingSphere=new T.Sphere();
    // A little of each colour's own light, as the wildlife has, so a hull in the shade of its
    // own side still reads as purple, yellow or green across the water.
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    material.onBeforeCompile=shader=>{
      shader.uniforms.lift=lift;
      shader.fragmentShader='uniform float lift;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*lift;');
    };
    mesh=new T.Mesh(geometry,material);
    mesh.name='Rowing boats on Lake Waban';mesh.visible=false;scene.add(mesh);
    wakeRest=Float32Array.from(trail.position);wakeAlpha=Float32Array.from(trail.alpha);
    const colors=new Float32Array(trail.count*4);
    for(let i=0;i<trail.count;i++)colors.set([trail.color[i*3],trail.color[i*3+1],trail.color[i*3+2],0],i*4);
    const wakeGeometry=new T.BufferGeometry();
    wakeGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(wakeRest.length),3).setUsage(T.DynamicDrawUsage));
    const up=new Float32Array(trail.count*3);for(let i=1;i<up.length;i+=3)up[i]=1;
    wakeGeometry.setAttribute('normal',new T.BufferAttribute(up,3));
    wakeGeometry.setAttribute('color',new T.BufferAttribute(colors,4).setUsage(T.DynamicDrawUsage));
    wakeGeometry.boundingSphere=new T.Sphere();
    wakeMesh=new T.Mesh(wakeGeometry,new T.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    wakeMesh.name='Rowing wakes';wakeMesh.visible=false;wakeMesh.renderOrder=1;scene.add(wakeMesh);
  }

  // Put one boat where its state says, its oars where the stroke has them.
  function pose(b){
    const kind=b.plan.kind,s=b.state,position=mesh.geometry.attributes.position.array,normal=mesh.geometry.attributes.normal.array;
    const fx=s.fx,fz=s.fz,rx=-fz,rz=fx,ox=s.x,oy=surface,oz=s.z;
    const moving=s.stage==='out'||s.stage==='laps'||s.stage==='home';
    const oars=moving?stroke(s.strokes,s.rate,kind,b.pose):oarsAtRest(kind,b.pose);
    const pins=seatPins(kind);
    for(const {bone,start,end} of b.ranges){
      // The part's frame in the boat's: columns a (its x), u (its y), c (its z) and its origin p.
      let ax=1,ay=0,az=0,ux=0,uy=1,uz=0,cx=0,cy=0,cz=1,px=0,py=0,pz=0;
      if(bone>=0&&bone<kind.seats){
        oarFrame(pins[bone],oars,frame);
        [ax,ay,az,ux,uy,uz,cx,cy,cz,px,py,pz]=frame;
      }else if(bone>=kind.seats){
        const k=bone-kind.seats;
        if(k===kind.seats){
          // The cox faces the bow: sitting up just astern of the stroke seat in an eight, lying
          // back in the bow of a four with only head and shoulders above the deck.
          const lying=kind.cox==='bow',lean=lying?-1.25:0,cl=Math.cos(lean),sl=Math.sin(lean);
          px=lying?kind.length/2-2.2:pins[0].x-1.5;py=lying?kind.freeboard*.6:kind.freeboard*.55;
          ax=cl;ay=-sl;ux=sl;uy=cl;
        }else{
          // A rower faces the stern and follows the oar: forward up the slide past the pin and
          // leaning in toward the stern at the catch, back at the finish with the handle at the chest.
          const slide=clamp((oars.sweep-finishAngle)/(catchAngle-finishAngle),0,1);
          px=pins[k].x+.1-.65*slide;py=kind.freeboard*.75;pz=kind.rigger?0:-pins[k].side*.25;
          const lean=moving?.38*slide-.28*(1-slide):0,cl=Math.cos(lean),sl=Math.sin(lean);
          ax=-cl;ay=-sl;ux=-sl;uy=cl;cz=-1;
        }
      }
      for(let i=start*3;i<end*3;i+=3){
        const qx=rest[i],qy=rest[i+1],qz=rest[i+2],nx=restNormal[i],ny=restNormal[i+1],nz=restNormal[i+2];
        // Into the boat's frame, then onto the lake.
        const bx=px+ax*qx+ux*qy+cx*qz,by=py+ay*qx+uy*qy+cy*qz,bz=pz+az*qx+uz*qy+cz*qz;
        const mx=ax*nx+ux*ny+cx*nz,my=ay*nx+uy*ny+cy*nz,mz=az*nx+uz*ny+cz*nz;
        position[i]=ox+fx*bx+rx*bz;position[i+1]=oy+by;position[i+2]=oz+fz*bx+rz*bz;
        normal[i]=fx*mx+rx*mz;normal[i+1]=my;normal[i+2]=fz*mx+rz*mz;
      }
    }
    // The wake shows with way on the boat.
    const wp=wakeMesh.geometry.attributes.position.array,wc=wakeMesh.geometry.attributes.color.array,{start,end}=b.wakeRange;
    const strength=clamp(s.speed/3.2,0,1.2);
    for(let i=start;i<end;i++){
      const qx=wakeRest[i*3],qy=wakeRest[i*3+1],qz=wakeRest[i*3+2];
      wp[i*3]=ox+fx*qx+rx*qz;wp[i*3+1]=oy+qy;wp[i*3+2]=oz+fz*qx+rz*qz;
      wc[i*4+3]=wakeAlpha[i]*strength;
    }
  }
  function hide(b){
    const position=mesh.geometry.attributes.position.array;
    for(const {start,end} of b.ranges)position.fill(0,start*3,end*3);
    const wp=wakeMesh.geometry.attributes.position.array;wp.fill(0,b.wakeRange.start*3,b.wakeRange.end*3);
  }

  function update(){
    const now=clock();
    const date=new Date(now),{weekday,minutes}=campusDate(date);
    const hour=live?minutes/60:fixedHour[phase]??fixedHour.day;
    const day=Math.min(365,Math.floor((progress??0)*365)+1),iced=groundSeason(progress??0).lakeIced;
    const still=stillness();
    let any=false;
    for(const b of boats){
      const session=progress===null?null:rowingSession(b.boat.crew,{day,weekday,hour,phase,iced});
      const was=b.showing;
      if(!session){b.showing=false;b.state.stage='gone';}
      else{
        if(!live)still?boatResting(b.plan,b.state):boatLapping(b.plan,now/1000,b.state);
        else{
          boatAt(b.plan,(hour-session.start)*3600,(session.end-session.start)*3600,b.state);
          if(still&&b.state.stage!=='gone'&&b.state.stage!=='docked')boatResting(b.plan,b.state);
        }
        b.showing=b.state.stage!=='gone';
      }
      if(b.showing){any=true;if(!mesh)build();pose(b);}
      else if(was&&mesh)hide(b);
    }
    if(!mesh)return;
    mesh.visible=wakeMesh.visible=any;
    if(!any)return;
    mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.attributes.normal.needsUpdate=true;
    wakeMesh.geometry.attributes.position.needsUpdate=true;wakeMesh.geometry.attributes.color.needsUpdate=true;
    // Kept round the boats on the water, for culling.
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
    for(const b of boats)if(b.showing){minX=Math.min(minX,b.state.x);maxX=Math.max(maxX,b.state.x);minZ=Math.min(minZ,b.state.z);maxZ=Math.max(maxZ,b.state.z);}
    for(const m of [mesh,wakeMesh]){
      m.geometry.boundingSphere.center.set((minX+maxX)/2,surface,(minZ+maxZ)/2);
      m.geometry.boundingSphere.radius=Math.hypot(maxX-minX,maxZ-minZ)/2+32;
    }
  }
  // conditions as world.setTime gives them: an hour only when the clock is the real one, and
  // how far the year has run, which the season menu may have chosen.
  function setTime(time='day',conditions={}){
    phase=time;live=conditions.hour!==undefined;
    lift.value=time==='day'?.2:time==='dusk'?.12:.04;
    if(conditions.yearProgress!==undefined)progress=conditions.yearProgress;
    else if(scene.userData.season?.progress!==undefined)progress=scene.userData.season.progress;
  }
  function dispose(){
    if(!mesh)return;
    for(const m of [mesh,wakeMesh]){scene.remove(m);m.geometry.dispose();m.material.dispose();}
    mesh=wakeMesh=null;
  }
  return {boats,setTime,update,dispose,get mesh(){return mesh;},get wake(){return wakeMesh;},get phase(){return phase;}};
}
