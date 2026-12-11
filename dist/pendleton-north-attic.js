// Pendleton's north side: the attic storey behind the flat roofs.
// The 1989 MHC form gives the north side three and four storeys. The 2021
// class-6 LiDAR shows how: behind each long north wall (outline edges 1 and
// 19) a flat roof runs 7.5 m back, then the slate roof starts behind a short
// upright wall, rising at about 1.2 in 1 to its ridge. Google Earth's 3D mesh
// from the north (June 2022) shows a row of windows in each of those walls,
// right under the slate eave and over the flat roof: close-set pairs of small
// lights on the east wing, taller groups further apart on the west. Those are
// the fourth storey; the three below are the generic rows on the outer walls.
// Lines are stations along the outline edge from `a` to `b`; `depth` is how
// far in the wall stands. Heights are the LiDAR's (0.5 m bins). Window counts
// and sizes are read off the coarse mesh and are estimates.
import {addPendletonCasement} from './pendleton-quad-front.js';

export const pendletonNorthAttics=[
  {edge:19,a:[22.7,-77.0],b:[-2.3,-91.0],from:3.6,to:27.8,depth:7.5,foot:55.2,eave:57.0,pitch:1.2,
    windows:{first:1.2,spacing:1.75,count:13,width:1.0,lights:2,sill:55.5,head:56.6}},
  {edge:1,a:[-14.0,-93.5],b:[-40.8,-93.3],from:1.8,to:21.6,depth:7.5,foot:53.2,eave:56.4,pitch:1.2,
    windows:{first:1.0,spacing:2.93,count:7,width:1.5,lights:3,sill:53.6,head:55.7}}
];

// Station t along the edge and distance d out from the attic wall's face
// (negative is further in, under the slate).
export function atticFrame(line){
  const {a,b,depth}=line,len=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/len,(b[1]-a[1])/len];
  // The outline runs with the building on its right, so the left normal points out.
  const at=(t,y,d=0)=>[a[0]+u[0]*t-u[1]*(d-depth),y,a[1]+u[1]*t+u[0]*(d-depth)];
  const station=(x,z)=>[(x-a[0])*u[0]+(z-a[1])*u[1],depth+(x-a[0])*-u[1]+(z-a[1])*u[0]];
  return {at,station};
}

// How far up the slate the drawn eave strip runs, beyond the wall's face.
export const atticEaveRun=2.5;

// The survey's step is ragged (its points lie 1 to 1.5 m apart). Its points
// on the flat roof near the step move onto the wall's foot line, and those on
// the slate just behind it onto the measured pitch, so the drawn wall and eave
// cover the survey's own step and nothing of it shows in front.
export function pendletonAtticSurvey(survey){
  const v=[...survey.v],tris=[...survey.t];
  for(const line of pendletonNorthAttics){
    const {station,at}=atticFrame(line),{from,to,foot,eave,pitch}=line;
    for(let i=0;i<v.length;i+=3){
      const [t,d]=station(v[i]/10,v[i+2]/10),y=v[i+1]/10;
      // The neighbouring roofs' raised points just inside either end, in front
      // of the wall, move out past that end, so those roofs stop square at it.
      const end=t>from-2.5&&t<from+.8?from-.1:t>to-.8&&t<to+2.5?to+.1:null;
      if(end!==null&&y>foot+1&&(d>.6||(d>-.6&&(t<from||t>to)))&&d<4){const p=at(end,y,d);v[i]=Math.round(10*p[0]);v[i+2]=Math.round(10*p[2]);continue;}
      if(t<from-.3||t>to+.3)continue;
      if(d>-.35&&d<1.6&&y<foot+.6){const p=at(t,y,0);v[i]=Math.round(10*p[0]);v[i+2]=Math.round(10*p[2]);v[i+1]=Math.round(10*foot);}
      else if(d<.6&&d>-atticEaveRun-.1&&y>foot+1){
        // An eave point standing at or just proud of the face goes in behind it.
        const e=Math.min(d,-.05),p=at(t,y,e);
        v[i]=Math.round(10*p[0]);v[i+2]=Math.round(10*p[2]);v[i+1]=Math.round(10*(eave-pitch*e)-.5);
      }
    }
    // A survey face can still reach from the flat roof in front straight up
    // to an eave point behind the wall. It takes a copy of that point at the
    // wall's foot instead, and so lies flat in front of the wall.
    const feet=new Map();
    for(let i=0;i<tris.length;i+=3){
      const at3=tris.slice(i,i+3).map(k=>[...station(v[3*k]/10,v[3*k+2]/10),v[3*k+1]/10]);
      // So can a face from a neighbouring roof's corner, squared onto an end
      // line above, to the flat roof inside the run: it lies flat as well.
      const front=at3.some(([s,d,y])=>d>.3&&y<eave-.5&&s>from-.5&&s<to+.5);
      const inside=at3.some(([s,d,y])=>y<foot+.3&&d>-.05&&s>from+.2&&s<to-.2);
      if(!front&&!inside)continue;
      for(let j=0;j<3;j++){
        const [s,d,y]=at3[j],k=tris[i+j];
        const behind=front&&d<=.05&&s>=from-.3&&s<=to+.3;
        const corner=inside&&y>foot+1.5&&d>-.6&&d<4&&(Math.abs(s-from+.1)<.06||Math.abs(s-to-.1)<.06);
        if(y<foot+1||!(behind||corner))continue;
        if(!feet.has(k)){v.push(v[3*k],Math.round(10*foot),v[3*k+2]);feet.set(k,v.length/3-1);}
        tris[i+j]=feet.get(k);
      }
    }
  }
  return {...survey,v,t:tris};
}

const brickUV=(l,r,y0,y1)=>[[l/3.5,y0/3.5],[r/3.5,y0/3.5],[r/3.5,y1/3.5],[l/3.5,y1/3.5]];
const cope='#c6beaa';
export function addPendletonNorthAttics(parts){
  const {bricks,wallColor,roofs,roofColor,trim}=parts;
  for(const line of pendletonNorthAttics){
    const {at}=atticFrame(line),{from,to,foot,eave,pitch,windows:w}=line;
    // The wall, from just under the flat roof to the eave, in 2 m pieces for the brick texture.
    for(let t=from;t<to-.01;t+=2){
      const r=Math.min(to,t+2);
      bricks.quad(at(t,foot-.1,.02),at(r,foot-.1,.02),at(r,eave,.02),at(t,eave,.02),wallColor,brickUV(t,r,foot-.1,eave));
    }
    // A stone sill course along the foot, where the flat roof meets the wall.
    trim.quad(at(from,foot,.08),at(to,foot,.08),at(to,foot+.12,.08),at(from,foot+.12,.08),cope);
    // The slate eave: out 0.35 m over the wall and up the pitch, just over the survey's points.
    const out=.35,run=atticEaveRun,lip=eave+.02,up=eave+pitch*run+.04,uv=p=>[p[0]/3,p[2]/3];
    for(let t=from;t<to-.01;t+=2){
      const r=Math.min(to,t+2),q=[at(t,lip,out),at(r,lip,out),at(r,up,-run),at(t,up,-run)];
      roofs.quad(...q,roofColor,q.map(uv));
    }
    for(let n=0;n<w.count;n++)addPendletonCasement(parts,at,from+w.first+n*w.spacing,w.width,w.sill,w.head,w.lights);
  }
}
