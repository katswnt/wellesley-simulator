// The railway along the north edge of campus, and the commuter trains that run on it.
//
// The line is OpenStreetMap's (rail-line.js) and the times are the MBTA's (train-times.js), the
// ones the horn already keeps. A train is at the platform at its timetable minute: it comes in,
// stands for forty seconds and leaves on the minute, by the real clock in Wellesley whatever
// light the visitor has chosen. Nothing here asks anyone anything while it runs.
//
// The track is one mesh and is always there. The trains are a second mesh, built the first time
// one is due and hidden between trains. An inbound train and an outbound one can meet at the
// station, so the mesh holds two: each is a locomotive at the west end and five bi-level coaches.
import * as T from './vendor/three.module.min.js';
import {railTracks} from './rail-line.js';
import {campusDate,trainsBetween} from './sound-plan.js';

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// Metres between the points a line is walked by.
const step=5;
// Top of the stones over the smoothed ground, the rail head over that, and the room a train
// is given under a road bridge.
const bedLift=.32,railHigh=.15,headroom=5.1;
const bedHalf=1.7,footHalf=3.1,gauge=1.435;

// Speeds are metres a second. 26 is a little under the 60 mph the line is signed for. The
// rates and the forty seconds at the platform are ordinary figures for a commuter train, not
// measurements of this one.
export const trainFacts={cruise:26,braking:.5,pulling:.35,dwell:40,coaches:5,locomotive:21,coach:26,gap:1,high:4.6};
const {cruise,dwell}=trainFacts;
// Where each vehicle's middle sits, east of the middle of the train, and how far apart its trucks are.
const consist=(()=>{
  const {locomotive,coach,gap,coaches}=trainFacts,length=locomotive+coaches*(coach+gap),cars=[{kind:'locomotive',offset:locomotive/2-length/2,trucks:6.4}];
  for(let i=0;i<coaches;i++)cars.push({kind:'coach',offset:locomotive+gap+coach/2+i*(coach+gap)-length/2,trucks:9,last:i===coaches-1});
  return {length,cars};
})();
export const trainLength=consist.length;

// Metres run in `seconds` from a standing start, levelling off at the line speed. Read
// backwards it is the metres still to go that long before a stop.
const covered=(seconds,rate)=>{
  const ramp=cruise/rate;
  return seconds<=0?0:seconds<ramp?.5*rate*seconds*seconds:.5*cruise*ramp+cruise*(seconds-ramp);
};
const secondsFor=(metres,rate)=>{
  const ramp=cruise/rate,run=.5*cruise*ramp;
  return metres<=0?0:metres<=run?Math.sqrt(2*metres/rate):ramp+(metres-run)/cruise;
};

// A track as the trains use it: points every five metres from west to east with the height of
// the rail head at each. `ground` is the only thing read about the land, so the line follows
// whatever terrain it is given. `deck` may say how high a road bridge stands over a point.
export function layLine(track,bounds,ground,deck=null){
  const [west,north,east,south]=bounds;
  // Two rounds of corner cutting turn the mapped angles into curves.
  let path=track.points;
  for(let round=0;round<2;round++){
    const next=[path[0]];
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      next.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);
    }
    next.push(path.at(-1));path=next;
  }
  const xs=[],zs=[];
  let walked=0,want=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],span=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(;want<=walked+span;want+=step){
      const t=(want-walked)/span;
      xs.push(a[0]+(b[0]-a[0])*t);zs.push(a[1]+(b[1]-a[1])*t);
    }
    walked+=span;
  }
  const count=xs.length,x=Float64Array.from(xs),z=Float64Array.from(zs),y=new Float64Array(count);
  const inside=i=>x[i]>=west&&x[i]<=east&&z[i]>=north&&z[i]<=south;
  // Where the line comes onto the map and where it leaves, in metres along it.
  let first=0,last=count-1;
  while(first<count&&!inside(first))first++;
  while(last>first&&!inside(last))last--;
  if(first>=last)throw new Error('The railway does not cross the map.');
  const edge=(out,into)=>{
    // Walk from the point outside to the one inside until the edge of the map is found.
    let lo=0,hi=1;
    for(let n=0;n<16;n++){
      const t=(lo+hi)/2,px=x[out]+(x[into]-x[out])*t,pz=z[out]+(z[into]-z[out])*t;
      if(px>=west&&px<=east&&pz>=north&&pz<=south)hi=t;else lo=t;
    }
    return (out+(into-out)*hi)*step;
  };
  const enter=first>0?edge(first-1,first):0,leave=last<count-1?edge(last+1,last):(count-1)*step;
  // The land along the line: the highest of the middle and both rails, so the stones cover a
  // side slope and are not buried by it. Past the edge of the map it is the land at the edge.
  const land=new Float64Array(count);
  for(let i=0;i<count;i++){
    const j=clamp(i,first,last),a=Math.max(0,j-1),b=Math.min(count-1,j+1),run=Math.hypot(x[b]-x[a],z[b]-z[a])||1;
    const nx=-(z[b]-z[a])/run,nz=(x[b]-x[a])/run;
    const at=side=>ground(clamp(x[j]+nx*side,west+.5,east-.5),clamp(z[j]+nz*side,north+.5,south-.5));
    land[i]=Math.max(at(0),at(2),at(-2));
    const over=deck?.(x[j],z[j]);
    if(over!=null&&over>land[i]+2)land[i]=Math.min(land[i],over-headroom-bedLift-railHigh);
  }
  // A middle value over fifty metres drops the mound a bridge abutment leaves in the survey,
  // and two averages over the same length leave a grade a railway could have.
  const window=5,seen=[];
  for(let i=0;i<count;i++){
    seen.length=0;
    for(let k=Math.max(0,i-window);k<=Math.min(count-1,i+window);k++)seen.push(land[k]);
    seen.sort((p,q)=>p-q);y[i]=seen[seen.length>>1];
  }
  for(let round=0;round<2;round++){
    const from=Float64Array.from(y);
    for(let i=0;i<count;i++){
      let sum=0,n=0;
      for(let k=Math.max(0,i-window);k<=Math.min(count-1,i+window);k++){sum+=from[k];n++;}
      y[i]=sum/n;
    }
  }
  for(let i=0;i<count;i++)y[i]+=bedLift+railHigh;
  // Where a train's middle stands at the platform: at the mapped stopping place, moved back
  // if it must be to keep the whole train on the map.
  let stop=first,near=Infinity;
  for(let i=first;i<=last;i++){
    const d=Math.hypot(x[i]-track.stop[0],z[i]-track.stop[1]);
    if(d<near){near=d;stop=i;}
  }
  const room=consist.length/2+6,stand=clamp(stop*step,enter+room,leave-room);
  return {side:track.side,osmWays:track.osmWays,count,x,y,z,mate:new Float64Array(count).fill(NaN),first,last,enter,leave,stand,length:(count-1)*step};
}
// The two tracks carry each other's height, so they lie level side by side, and each learns how
// far across the other is: `mate` is metres to its right hand, facing east, or NaN where it runs alone.
function level(a,b){
  const pair=(line,other)=>{
    const out=new Float64Array(line.count);
    let k=0;
    for(let i=0;i<line.count;i++){
      const gap=n=>Math.hypot(line.x[i]-other.x[n],line.z[i]-other.z[n]);
      while(k<other.count-1&&gap(k+1)<=gap(k))k++;
      if(!(gap(k)<12)){out[i]=line.y[i];continue;}
      out[i]=(line.y[i]+other.y[k])/2;
      const p=Math.max(0,i-1),q=Math.min(line.count-1,i+1),run=Math.hypot(line.x[q]-line.x[p],line.z[q]-line.z[p])||1;
      line.mate[i]=((other.x[k]-line.x[i])*-(line.z[q]-line.z[p])+(other.z[k]-line.z[i])*(line.x[q]-line.x[p]))/run;
    }
    return out;
  };
  const ya=pair(a,b),yb=pair(b,a);
  a.y.set(ya);b.y.set(yb);
}
// The rail head at a distance along a line, written into `out`.
export function place(line,metres,out){
  const f=clamp(metres/step,0,line.count-1.0001),i=Math.floor(f),t=f-i;
  out.x=line.x[i]+(line.x[i+1]-line.x[i])*t;
  out.y=line.y[i]+(line.y[i+1]-line.y[i])*t;
  out.z=line.z[i]+(line.z[i+1]-line.z[i])*t;
  return out;
}

// One train's run past the map. `way` is 1 for a train heading east. at(seconds) is where the
// middle of the train is, in metres along the line, that many seconds after its timetable
// minute. It is on the map from `lead` seconds before the minute to `tail` seconds after.
export function trainRun(line,inbound){
  const way=inbound?1:-1,half=consist.length/2,{braking,pulling}=trainFacts;
  const coming=inbound?line.stand-(line.enter-half):line.leave+half-line.stand;
  const going=inbound?line.leave+half-line.stand:line.stand-(line.enter-half);
  const lead=dwell+secondsFor(coming,braking),tail=secondsFor(going,pulling);
  return {line,inbound,way,lead,tail,
    at:seconds=>line.stand+way*(seconds< -dwell?-covered(-dwell-seconds,braking):covered(seconds,pulling)),
    speed:seconds=>seconds< -dwell?Math.min(cruise,braking*(-dwell-seconds)):seconds>0?Math.min(cruise,pulling*seconds):0};
}

// Flat faces in a vehicle's own frame: x toward the east end of the train, y up from the rail
// head and z across. `out` points the way a face should look, so its corners can come in any order.
// A face may carry places on the sleeper pattern; left alone it takes the pattern's plain column.
const tint=new T.Color(),dark=[0,0,0,0],plain=[.0625,0];
class Shell{
  constructor(){this.position=[];this.normal=[];this.color=[];this.glow=[];this.uv=[];}
  tri(a,b,c,color,out,glow=dark,ua=plain,ub=plain,uc=plain){
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const size=Math.hypot(nx,ny,nz)||1;nx/=size;ny/=size;nz/=size;
    const flip=nx*out[0]+ny*out[1]+nz*out[2]<0;
    if(flip){nx=-nx;ny=-ny;nz=-nz;}
    tint.set(color);
    for(const [p,at] of flip?[[a,ua],[c,uc],[b,ub]]:[[a,ua],[b,ub],[c,uc]]){
      this.position.push(p[0],p[1],p[2]);this.normal.push(nx,ny,nz);this.uv.push(at[0],at[1]);
      this.color.push(tint.r,tint.g,tint.b);this.glow.push(glow[0],glow[1],glow[2],glow[3]);
    }
  }
  quad(a,b,c,d,color,out,glow,ua,ub,uc,ud){this.tri(a,b,c,color,out,glow,ua,ub,uc);this.tri(a,c,d,color,out,glow,ua,uc,ud);}
  // The four walls of a box and, if asked, its lid.
  box(x0,x1,y0,y1,z0,z1,color,lid=false,glow){
    this.quad([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],color,[0,0,-1],glow);
    this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],color,[0,0,1],glow);
    this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],color,[-1,0,0],glow);
    this.quad([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],color,[1,0,0],glow);
    if(lid)this.quad([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],color,[0,1,0],glow);
  }
}
// A plain silver and purple, no lettering and no emblem.
const silver='#b4bac0',purple='#6a2c80',roof='#868c93',glass='#26313b',under='#2b2c2f',endWall='#565a60',grille='#3a3340',door='#989ea6',lens='#3b3e42';
// What a lamp gives off: white ones at the end that leads and red ones at the end that trails.
const white=[1.7,1.6,1.3,0],red=[1.3,.1,.07,0];
function lamps(shell,x,way,leading,high){
  const x0=Math.min(x,x+way*.07),x1=Math.max(x,x+way*.07);
  shell.box(x0,x1,high,high+.24,-.3,.3,leading?'#fff6dc':lens,false,leading?white:dark);
  for(const z of [-.95,.95])shell.box(x0,x1,1.3,1.5,z-.13,z+.13,leading?'#fff6dc':'#b3231c',false,leading?white:red);
}
// A bi-level coach: a low deck between the trucks, a row of windows to each level and a door at each corner.
function coach(shell,random,cabEnd,leading){
  const half=trainFacts.coach/2,wide=1.5,sill=.95,eave=3.85;
  for(const side of [-1,1]){
    const z=side*wide,out=[0,0,side];
    const wall=(x0,x1,y0,y1,color,glow)=>shell.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],color,out,glow);
    const panes=(x0,count,y0,y1)=>{
      for(let i=0;i<count;i++){
        const x=x0+i*1.8;
        wall(x,x+.25,y0,y1,silver);wall(x+.25,x+1.55,y0,y1,glass,[0,0,0,.8+.2*random()]);wall(x+1.55,x+1.8,y0,y1,silver);
      }
    };
    for(const end of [-1,1]){
      const a=end*(half-2.2),b=end*(half-1.75),c=end*(half-.55),d=end*half;
      wall(a,d,sill,1.1,silver);wall(a,b,1.1,3.1,silver);wall(c,d,1.1,3.1,silver);wall(a,d,3.1,eave,silver);
      wall(b,c,1.1,2,door);wall(b,c,2,2.8,glass,[0,0,0,.7]);wall(b,c,2.8,3.1,door);
    }
    const m=half-2.2;
    wall(-m,m,sill,1.3,silver);
    wall(-m,-7.2,1.3,1.95,silver);panes(-7.2,8,1.3,1.95);wall(7.2,m,1.3,1.95,silver);
    wall(-m,m,1.95,2.2,silver);wall(-m,m,2.2,2.6,purple);wall(-m,m,2.6,2.8,silver);
    panes(-m,12,2.8,3.45);
    wall(-m,m,3.45,eave,silver);
  }
  const crown=[[-wide,eave],[-1.2,4.4],[-.55,trainFacts.high],[.55,trainFacts.high],[1.2,4.4],[wide,eave]];
  for(let i=1;i<crown.length;i++){
    const [z0,y0]=crown[i-1],[z1,y1]=crown[i];
    shell.quad([-half,y0,z0],[half,y0,z0],[half,y1,z1],[-half,y1,z1],roof,[0,1,0]);
  }
  for(const end of [-1,1]){
    const x=end*half,cab=cabEnd&&end===1,out=[end,0,0];
    const ring=[...(cab?[]:[[-wide,sill],[wide,sill]]),...crown.slice().reverse()].map(([z,y])=>[x,y,z]);
    for(let i=2;i<ring.length;i++)shell.tri(ring[0],ring[i-1],ring[i],cab?silver:endWall,out);
    if(!cab)continue;
    // The end a driver sits at when the locomotive pushes: a windscreen over the purple band.
    const face=(z0,z1,y0,y1,color)=>shell.quad([x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0],color,out);
    face(-wide,wide,sill,2.2,silver);face(-wide,wide,2.2,2.6,purple);face(-wide,wide,2.6,2.75,silver);
    face(-wide,-1.2,2.75,3.4,silver);face(-1.2,-.3,2.75,3.4,glass);face(-.3,.3,2.75,3.4,silver);face(.3,1.2,2.75,3.4,glass);face(1.2,wide,2.75,3.4,silver);
    face(-wide,wide,3.4,eave,silver);
  }
  shell.box(-7.4,7.4,.42,sill,-wide,wide,silver);
  for(const x of [-9.6,9.6])shell.box(x-1.8,x+1.8,.02,sill,-1.3,1.3,under);
  if(cabEnd)lamps(shell,half,1,leading,3.5);
}
// A diesel locomotive with its cab at the west end.
function locomotive(shell,leading){
  const wide=1.5,nose=-trainFacts.locomotive/2,cab=nose+1.9,tail=-nose,sill=1.05,eave=3.9,top=4.4;
  // The windscreen leans back from the top of the nose.
  const lean=y=>nose+(y-2.55)/(eave-2.55)*1.1;
  for(const side of [-1,1]){
    const z=side*wide,out=[0,0,side];
    const wall=(x0,x1,y0,y1,color)=>shell.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],color,out);
    wall(cab,tail,sill,2.2,silver);wall(cab,tail,2.2,2.9,purple);
    let x=cab;
    for(const [a,b] of [[-5.6,-2.6],[-.6,3],[5.4,9]]){wall(x,a,2.9,3.7,purple);wall(a,b,2.9,3.7,grille);x=b;}
    wall(x,tail,2.9,3.7,purple);wall(cab,tail,3.7,eave,purple);
    wall(nose,cab,sill,2.55,silver);
    const slant=(xa,xb,y0,y1,color)=>shell.quad([lean(y0)+xa,y0,z],[xb,y0,z],[xb,y1,z],[lean(y1)+xa,y1,z],color,out);
    slant(0,cab,2.55,2.75,purple);slant(0,cab,3.55,eave,purple);
    shell.quad([lean(2.75),2.75,z],[lean(2.75)+.2,2.75,z],[lean(3.55)+.2,3.55,z],[lean(3.55),3.55,z],purple,out);
    slant(.2,cab-.35,2.75,3.55,glass);wall(cab-.35,cab,2.75,3.55,purple);
  }
  // The nose, the windscreen and the cab roof.
  shell.quad([nose,sill,-wide],[nose,sill,wide],[nose,1.6,wide],[nose,1.6,-wide],silver,[-1,0,0]);
  shell.quad([nose,1.6,-wide],[nose,1.6,wide],[nose,2.55,wide],[nose,2.55,-wide],purple,[-1,0,0]);
  const screen=(z0,z1,y0,y1,color)=>shell.quad([lean(y0),y0,z0],[lean(y0),y0,z1],[lean(y1),y1,z1],[lean(y1),y1,z0],color,[-1,.5,0]);
  screen(-wide,wide,2.55,2.72,purple);screen(-wide,-1.25,2.72,3.72,purple);screen(-1.25,1.25,2.72,3.72,glass);
  screen(1.25,wide,2.72,3.72,purple);screen(-wide,wide,3.72,eave,purple);
  shell.quad([lean(eave),eave,-wide],[cab,eave,-wide],[cab,eave,wide],[lean(eave),eave,wide],roof,[0,1,0]);
  shell.quad([cab,eave,-wide],[cab,top,-1.1],[cab,top,1.1],[cab,eave,wide],roof,[-1,0,0]);
  // The long hood's roof, with the exhaust and the fans standing on it.
  const crown=[[-wide,eave],[-1.1,top],[1.1,top],[wide,eave]];
  for(let i=1;i<crown.length;i++){
    const [z0,y0]=crown[i-1],[z1,y1]=crown[i];
    shell.quad([cab,y0,z0],[tail,y0,z0],[tail,y1,z1],[cab,y1,z1],roof,[0,1,0]);
  }
  shell.box(1.6,2.8,top,top+.16,-.45,.45,under,true);shell.box(5.6,9,top,top+.1,-.8,.8,endWall,true);
  const back=[[-wide,sill],[wide,sill],[wide,eave],[1.1,top],[-1.1,top],[-wide,eave]].map(([z,y])=>[tail,y,z]);
  for(let i=2;i<back.length;i++)shell.tri(back[0],back[i-1],back[i],endWall,[1,0,0]);
  // Below the frame: the plough, the fuel tank and the trucks.
  shell.box(nose,nose+.5,.25,sill,-1.4,1.4,under);shell.box(-3.2,3.2,.35,sill,-1.35,1.35,under);
  for(const x of [-6.4,6.4])shell.box(x-2.1,x+2.1,.02,sill,-1.3,1.3,under);
  lamps(shell,nose,-1,leading,2.05);
}

// Sleepers under the rails, as a strip eight squares wide that repeats along the track. The
// first column is plain, for everything that is not the top of the stones.
function sleeperPattern(){
  const wide=8,long=16,data=new Uint8Array(wide*long*4).fill(255);
  for(let row=0;row<long;row++)for(let col=2;col<=6;col++)if(row%8<3)data.set([146,128,112],(row*wide+col)*4);
  const pattern=new T.DataTexture(data,wide,long,T.RGBAFormat);
  pattern.colorSpace=T.SRGBColorSpace;pattern.wrapT=T.RepeatWrapping;pattern.magFilter=T.NearestFilter;
  pattern.minFilter=T.LinearMipmapLinearFilter;pattern.generateMipmaps=true;pattern.needsUpdate=true;
  return pattern;
}
// Nothing of the railway is drawn past the edge of the map: a train comes onto it there.
const cutAtEdge=(shader,edge)=>{
  shader.uniforms.mapEdge=edge;
  shader.vertexShader='varying vec2 railPlace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrailPlace=position.xz;');
  shader.fragmentShader='uniform vec4 mapEdge;varying vec2 railPlace;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
    '#include <clipping_planes_fragment>\nif(railPlace.x<mapEdge.x||railPlace.y<mapEdge.y||railPlace.x>mapEdge.z||railPlace.y>mapEdge.w)discard;');
};

// ground(x,z) is the height of the land. bounds is the map's [west,north,east,south]. clock gives
// the present in milliseconds and times a timetable, so a scene can be set at any moment.
// reducedMotion is true, false or a function; left out, it is the visitor's own setting.
export function addCommuterTrain(scene,{ground,deck=null,bounds=[-1020,-510,930,1200],clock=()=>Date.now(),times,reducedMotion,tracks=railTracks}={}){
  const lines=tracks.map(track=>layLine(track,bounds,ground,deck));
  if(lines.length===2)level(lines[0],lines[1]);
  const edge={value:new T.Vector4(...bounds)};
  const motionQuery=reducedMotion===undefined?globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'):null;
  const stillness=()=>typeof reducedMotion==='function'?reducedMotion():reducedMotion??Boolean(motionQuery?.matches);

  // ---- the track ----
  const bed=new Shell(),up=[0,1,0],stones='#8d8a84';
  const strip=(a,b,c,d,color,...places)=>bed.quad(a,b,c,d,color,up,dark,...places);
  for(const line of lines){
    let before=null;
    for(let i=Math.max(1,line.first-3);i<=Math.min(line.count-2,line.last+3);i+=2){
      const run=Math.hypot(line.x[i+1]-line.x[i-1],line.z[i+1]-line.z[i-1]),nx=-(line.z[i+1]-line.z[i-1])/run,nz=(line.x[i+1]-line.x[i-1])/run;
      const head=line.y[i],top=head-railHigh,at=(side,y)=>[line.x[i]+nx*side,y,line.z[i]+nz*side];
      const foot=side=>{
        const [x,,z]=at(side,0);
        return [x,Math.min(top-.3,ground(clamp(x,bounds[0]+.5,bounds[2]-.5),clamp(z,bounds[1]+.5,bounds[3]-.5))-.12),z];
      };
      // Toward the other track the stones run level to the line half way between the two.
      const mate=line.mate[i],shared=side=>Math.sign(mate)===side&&Math.abs(mate)>2*bedHalf;
      const here={foot:[-1,1].map(side=>shared(side)?at(mate/2,top):foot(side*footHalf)),shared:[shared(-1),shared(1)],
        top:[at(-bedHalf,top),at(bedHalf,top)],v:i*step/1.2,
        rails:[-1,1].map(side=>[at(side*gauge/2-.08,top),at(side*gauge/2,head),at(side*gauge/2+.08,top)])};
      if(before){
        strip(before.top[0],before.top[1],here.top[1],here.top[0],stones,[.13,before.v],[.995,before.v],[.995,here.v],[.13,here.v]);
        for(const side of [0,1])strip(before.foot[side],before.top[side],here.top[side],here.foot[side],here.shared[side]&&before.shared[side]?stones:'#7b776f');
        for(let r=0;r<2;r++)for(const face of [0,1])strip(before.rails[r][face],before.rails[r][face+1],here.rails[r][face+1],here.rails[r][face],'#8b8e94');
      }
      before=here;
    }
  }
  const trackGeometry=new T.BufferGeometry();
  trackGeometry.setAttribute('position',new T.Float32BufferAttribute(bed.position,3));
  trackGeometry.setAttribute('normal',new T.Float32BufferAttribute(bed.normal,3));
  trackGeometry.setAttribute('color',new T.Float32BufferAttribute(bed.color,3));
  trackGeometry.setAttribute('uv',new T.Float32BufferAttribute(bed.uv,2));
  trackGeometry.computeBoundingSphere();
  const pattern=sleeperPattern();
  const trackMaterial=new T.MeshLambertMaterial({vertexColors:true,map:pattern});
  trackMaterial.onBeforeCompile=shader=>cutAtEdge(shader,edge);
  const track=new T.Mesh(trackGeometry,trackMaterial);
  track.name='Railway track';scene.add(track);

  // ---- the trains ----
  // Trains keep to the right: one for Boston takes the south track. That is the usual rule on
  // double track, not something read from the timetable.
  const south=lines.find(line=>line.side==='south')??lines[0],north=lines.find(line=>line.side==='north')??lines.at(-1);
  // `due` is the timetable moment in milliseconds while a train is expected, running or just gone.
  const trains=[true,false].map(inbound=>({inbound,run:trainRun(inbound?south:north,inbound),due:NaN,showing:false,metres:NaN,x:0,y:0,z:0,speed:0,cars:[],drawn:NaN}));
  const longestLead=Math.max(...trains.map(train=>train.run.lead)),longestTail=Math.max(...trains.map(train=>train.run.tail));
  const paneLight={value:new T.Color(0)},lampLevel={value:.6};
  let mesh=null,rest=null,restNormal=null,phase='day';
  function build(){
    const shell=new Shell();
    let seed=7;
    const random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
    for(const train of trains)for(const car of consist.cars){
      const start=shell.position.length/3;
      if(car.kind==='locomotive')locomotive(shell,!train.inbound);else coach(shell,random,car.last,train.inbound);
      train.cars.push({...car,start,end:shell.position.length/3});
    }
    rest=Float32Array.from(shell.position);restNormal=Float32Array.from(shell.normal);
    const geometry=new T.BufferGeometry();
    for(const [name,values,size] of [['position',new Float32Array(rest.length),3],['normal',new Float32Array(rest.length),3],['color',Float32Array.from(shell.color),3],['glow',Float32Array.from(shell.glow),4]])
      geometry.setAttribute(name,new T.BufferAttribute(values,size));
    geometry.attributes.position.setUsage(T.DynamicDrawUsage);geometry.attributes.normal.setUsage(T.DynamicDrawUsage);
    // Kept round the trains as they move, for culling.
    geometry.boundingSphere=new T.Sphere();
    const material=new T.MeshLambertMaterial({vertexColors:true});
    material.onBeforeCompile=shader=>{
      cutAtEdge(shader,edge);
      shader.uniforms.paneLight=paneLight;shader.uniforms.lampLevel=lampLevel;
      shader.vertexShader='attribute vec4 glow;varying vec4 railGlow;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrailGlow=glow;');
      shader.fragmentShader='uniform vec3 paneLight;uniform float lampLevel;varying vec4 railGlow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=railGlow.rgb*lampLevel+railGlow.a*paneLight;');
    };
    mesh=new T.Mesh(geometry,material);
    mesh.name='Commuter train';mesh.visible=false;scene.add(mesh);
  }
  // Stand every vehicle of a train on the rails, its two trucks on the line.
  const front={x:0,y:0,z:0},back={x:0,y:0,z:0};
  function pose(train){
    const position=mesh.geometry.attributes.position.array,normal=mesh.geometry.attributes.normal.array,line=train.run.line;
    for(let c=0;c<train.cars.length;c++){
      const car=train.cars[c],middle=train.metres+car.offset;
      place(line,middle+car.trucks,front);place(line,middle-car.trucks,back);
      let ax=front.x-back.x,ay=front.y-back.y,az=front.z-back.z;
      const reach=Math.hypot(ax,ay,az)||1,flat=Math.hypot(ax,az)||1;
      ax/=reach;ay/=reach;az/=reach;
      const cx=-(front.z-back.z)/flat,cz=(front.x-back.x)/flat;
      // Along the car, up from it and across it, as the car leans with the grade.
      const ux=-cz*ay,uy=cz*ax-cx*az,uz=cx*ay;
      const mx=(front.x+back.x)/2,my=(front.y+back.y)/2,mz=(front.z+back.z)/2;
      for(let i=car.start*3;i<car.end*3;i+=3){
        const px=rest[i],py=rest[i+1],pz=rest[i+2],qx=restNormal[i],qy=restNormal[i+1],qz=restNormal[i+2];
        position[i]=mx+ax*px+ux*py+cx*pz;position[i+1]=my+ay*px+uy*py;position[i+2]=mz+az*px+uz*py+cz*pz;
        normal[i]=ax*qx+ux*qy+cx*qz;normal[i+1]=ay*qx+uy*qy;normal[i+2]=az*qx+uz*qy+cz*qz;
      }
    }
    mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.attributes.normal.needsUpdate=true;
    train.drawn=train.metres;
  }

  // ---- the timetable ----
  // The timetable is read once every twenty seconds, far enough ahead that a train is known
  // before it reaches the map. Between readings a frame costs a look at the clock.
  const readEvery=20000,ahead=longestLead+2*readEvery/1000;
  let readAt=-Infinity,lastClock=-Infinity;
  function read(now){
    const until=new Date(now+ahead*1000),end=campusDate(until).minutes;
    for(const train of trains)if(!(train.due>=now-train.run.tail*1000))train.due=NaN;
    // Oldest first: each way keeps the first train that has not yet left the map.
    for(const {minutes,inbound} of trainsBetween(new Date(now-longestTail*1000),until,times)){
      const train=trains[inbound?0:1],due=Math.round(until.getTime()-(end-minutes)*60000);
      if(due>=now-train.run.tail*1000&&!(train.due<=due))train.due=due;
    }
    readAt=now;
  }
  function update(){
    const now=clock();
    if(now-readAt>=readEvery||now<lastClock)read(now);
    lastClock=now;
    let any=false,still=null;
    for(let i=0;i<trains.length;i++){
      const train=trains[i],run=train.run,seconds=(now-train.due)/1000;
      if(!(seconds<=run.tail)){train.due=NaN;train.showing=false;continue;}
      still??=stillness();
      // With less motion asked for, a train is only ever seen standing at the platform.
      train.showing=still?seconds>=-dwell&&seconds<=0:seconds>=-run.lead;
      if(!train.showing)continue;
      any=true;
      train.metres=still?run.line.stand:run.at(seconds);train.speed=still?0:run.speed(seconds);
      place(run.line,train.metres,train);
    }
    if(!any){if(mesh)mesh.visible=false;return;}
    if(!mesh)build();
    for(let i=0;i<trains.length;i++)if(trains[i].showing&&trains[i].drawn!==trains[i].metres)pose(trains[i]);
    // The two trains lie one after the other in the mesh, so either or both can be drawn.
    const split=trains[0].cars.at(-1).end,all=rest.length/3;
    mesh.geometry.setDrawRange(trains[0].showing?0:split,trains[0].showing?trains[1].showing?all:split:all-split);
    const [a,b]=trains,one=a.showing?a:b,other=b.showing?b:a,around=mesh.geometry.boundingSphere;
    around.center.set((one.x+other.x)/2,(one.y+other.y)/2+2,(one.z+other.z)/2);
    around.radius=Math.hypot(one.x-other.x,one.y-other.y,one.z-other.z)/2+consist.length/2+6;
    mesh.visible=true;
  }
  // Coach windows and lamps show against the dusk and the dark; by day the lamps are only bright.
  function setTime(time='day'){
    phase=time;
    paneLight.value.setRGB(1,.84,.55).multiplyScalar(time==='night'?.95:time==='dusk'?.7:0);
    lampLevel.value=time==='day'?.6:1;
  }
  function dispose(){
    scene.remove(track);trackGeometry.dispose();trackMaterial.dispose();pattern.dispose();
    if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null;}
  }
  setTime();
  return {lines,track,trains,get train(){return mesh;},get phase(){return phase;},get paneLight(){return paneLight.value;},get lampLevel(){return lampLevel.value;},setTime,update,dispose};
}
