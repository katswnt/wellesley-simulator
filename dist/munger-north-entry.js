import {geo} from './map-data.js';

export const mungerNorthEdge=5;
const wall=geo.buildings[52].poly,a=wall[mungerNorthEdge],b=wall[mungerNorthEdge+1];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
// Project the established game entrance onto the measured north wall.
export const mungerNorthStation=(-46.08-a[0])*ux+(-301.09-a[1])*uz;
export function mungerNorthPoint(s,d=0){
  return [a[0]+(mungerNorthStation+s)*ux+d*uz,a[1]+(mungerNorthStation+s)*uz-d*ux];
}
export const mungerNorthDoor=mungerNorthPoint(0),mungerNorthArrival=mungerNorthPoint(0,3.2);

// Both photographs show a clipped hedge on each side of the short walk.
export const mungerNorthHedges=[-1,1].flatMap(side=>
  Array.from({length:8},(_,i)=>[...mungerNorthPoint(side*(2.11+i*.80),1.15+.12*Math.sin(i)),
    .87,.74,1.72+.22*Math.sin(.9+i*.83)]));

const half=.95,northEnd=5.32;
export const mungerNorthPlan=[mungerNorthPoint(-half,0),mungerNorthPoint(half,0),
  mungerNorthPoint(half,northEnd),mungerNorthPoint(-half,northEnd)];
const stations=[0,.68,1.10,1.57,2.08,2.59,3.10,3.64,4.18,4.72,northEnd];
const edges=[-half,0,half];

function local(x,z){
  const dx=x-mungerNorthDoor[0],dz=z-mungerNorthDoor[1];
  return [dx*ux+dz*uz,dx*uz-dz*ux];
}
export function mungerNorthPaving(x,z){
  if(x< -47.4||x> -44.9||z< -306.6||z> -301)return false;
  const [s,d]=local(x,z);
  return Math.abs(s)<=half&&d>=-1e-7&&d<=northEnd;
}

export function createMungerNorthEntry(ground){
  // The contractor view shows a simple stone sill at pavement level.
  const floor=ground(...mungerNorthDoor)+.075;
  const rows=stations.map(d=>({d,y:edges.map(s=>d<=.68?floor:ground(...mungerNorthPoint(s,d))+.075)}));
  function height(x,z){
    if(!mungerNorthPaving(x,z))return null;
    const [s,d]=local(x,z),i=Math.max(1,rows.findIndex(row=>d<=row.d)),a=rows[i-1],b=rows[i];
    const lane=s<0?0:1,v=Math.max(0,(d-a.d)/(b.d-a.d)),u=(s-edges[lane])/half;
    const left=a.y[lane],right=a.y[lane+1],farLeft=b.y[lane],farRight=b.y[lane+1];
    return v>u?left*(1-v)+farLeft*(v-u)+farRight*u:left*(1-u)+right*(u-v)+farRight*v;
  }
  return {floor,rows,height};
}

export function addMungerNorthDoor(trim,ground){
  const {floor,rows}=createMungerNorthEntry(ground);
  const p=(s,y,d=0)=>{const [x,z]=mungerNorthPoint(s,d);return [x,y,z];};
  const rect=(s0,s1,y0,y1,d,color)=>trim.quad(p(s0,y0,d),p(s1,y0,d),p(s1,y1,d),p(s0,y1,d),color);
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],color=i===1?'#b7ad9a':'#a8a393';
    for(const j of [0,1])trim.quad(p(edges[j],a.y[j],a.d),p(edges[j],b.y[j],b.d),
      p(edges[j+1],b.y[j+1],b.d),p(edges[j+1],a.y[j+1],a.d),color);
    for(const j of [0,2]){
      const s=edges[j],y=d=>ground(...mungerNorthPoint(s,d))-.034;
      trim.quad(p(s,a.y[j],a.d),p(s,y(a.d),a.d),p(s,y(b.d),b.d),p(s,b.y[j],b.d),'#9c9384');
    }
  }

  const inner=.68,spring=floor+1.91;
  const arch=(t,grow,d)=>p((inner+grow)*Math.cos(t),spring+(.62+grow)*Math.sin(t),d);
  const brick=['#885c48','#986a54','#91624c','#a27056'],jamb='#806052',wood='#285640';
  rect(-.80,.80,floor-.02,floor+.043,.19,'#c6bda8');
  for(const side of [-1,1]){
    const s=side*.78;
    rect(s-.10,s+.10,floor+.044,spring,.153,brick[1]);
    trim.quad(p(side*inner,floor+.044,.082),p(side*inner,floor+.044,.153),
      p(side*inner,spring,.153),p(side*inner,spring,.082),jamb);
    for(let y=floor+.115;y<spring-.04;y+=.10)rect(s-.10,s+.10,y,y+.012,.155,jamb);
  }

  for(let j=0;j<16;j++){
    const a=j*Math.PI/16,b=(j+1)*Math.PI/16;
    trim.quad(arch(a,0,.085),arch(a,0,.158),arch(b,0,.158),arch(b,0,.085),jamb);
    for(const [from,to,d] of [[0,.109,.160],[.115,.208,.145],[.217,.287,.123]])
      trim.quad(arch(a,from,d),arch(a,to,d),arch(b,to,d),arch(b,from,d),brick[(j+Math.round(from*16))%brick.length]);
    trim.tri(p(0,spring,.089),arch(a,-.031,.089),arch(b,-.031,.089),j%3?'#d9b869':'#d1b172');
    trim.quad(arch(a,-.043,.094),arch(a,0,.094),arch(b,0,.094),arch(b,-.043,.094),wood);
  }
  for(let j=1;j<6;j++){
    const t=j*Math.PI/6;
    trim.tri(p(-.012,spring,.097),p(.012,spring,.097),arch(t,-.049,.097),'#6f7052');
  }
  rect(-inner,inner,floor+.043,spring,.093,wood);
  rect(-.65,.65,spring-.035,spring+.030,.109,'#36644d');
  for(const y of [.23,1.11])for(const s of [-.30,.30]){
    rect(s-.225,s+.225,floor+y,floor+y+.62,.103,'#315e47');
    rect(s-.190,s+.190,floor+y+.042,floor+y+.581,.107,'#264f3c');
  }
  rect(.44,.477,floor+.89,floor+1.022,.123,'#948459');
  const y=spring+.91;
  rect(-.078,.078,y,y+.257,.164,'#cfb777');
  rect(-.103,.103,y+.235,y+.282,.187,'#52463a');
  rect(-.090,.090,y-.022,y+.020,.184,'#52463a');
}

// The photo shows a rounded crown, stepped-in shoulders and pale coping.
// The narrow masonry crest stands in front of the surveyed main roof.
export const mungerNorthGableHalf=5.34;
const crownCenter=59.05,crownRadius=1.48;
const halfGable=[
  ...Array.from({length:11},(_,i)=>{
    const t=i*Math.PI/20;
    return [crownRadius*Math.sin(t),crownCenter+crownRadius*Math.cos(t)];
  }),
  [1.68,59.05],[1.69,58.83],[1.78,58.53],[1.97,58.25],[2.24,58.04],
  [2.57,57.91],[2.86,57.86],[2.99,57.86],[3.0,57.62],[3.34,57.59],
  [3.74,57.48],[4.10,57.30],[4.42,57.05],[4.68,56.76],[4.88,56.41],
  [4.98,56.10],[mungerNorthGableHalf,56.10],
];
const profile=[...halfGable.slice(1).reverse().map(([s,y])=>[-s,y]),...halfGable];

export function addMungerNorthGable(bricks,trim,windows,wallColor){
  const p=(s,y,d)=>{const [x,z]=mungerNorthPoint(s,d);return [x,y,z];};
  const bottom=53.20,face=.14,back=-.26,cap=.095;
  for(let i=1;i<profile.length;i++){
    const [a,ay]=profile[i-1],[b,by]=profile[i];
    bricks.quad(p(a,bottom,face),p(b,bottom,face),p(b,by,face),p(a,ay,face),wallColor,
      [[a/3.5,0],[b/3.5,0],[b/3.5,(by-bottom)/3.5],[a/3.5,(ay-bottom)/3.5]]);
    bricks.quad(p(b,bottom,back),p(a,bottom,back),p(a,ay,back),p(b,by,back),wallColor,
      [[b/3.5,0],[a/3.5,0],[a/3.5,(ay-bottom)/3.5],[b/3.5,(by-bottom)/3.5]]);
    trim.quad(p(a,ay,face+.055),p(b,by,face+.055),p(b,by+cap,face+.055),p(a,ay+cap,face+.055),'#bbb7a7');
    trim.quad(p(a,ay+cap,face+.055),p(b,by+cap,face+.055),p(b,by+cap,back-.035),p(a,ay+cap,back-.035),'#d0ccbb');
    trim.quad(p(b,by,back-.035),p(a,ay,back-.035),p(a,ay+cap,back-.035),p(b,by+cap,back-.035),'#a5a599');
  }
  for(const side of [-1,1]){
    const s=side*mungerNorthGableHalf,y=halfGable.at(-1)[1];
    bricks.quad(p(s,bottom,face),p(s,bottom,back),p(s,y,back),p(s,y,face),wallColor);
    trim.quad(p(s,y,face+.055),p(s,y,back-.035),p(s,y+cap,back-.035),p(s,y+cap,face+.055),'#b9b5a8');
  }
  for(const s of [-3.14,0,3.14])for(const y of [49.29,52.40]){
    const l=s-.64,r=s+.64,h=1.67,d=.17;
    windows.quad(p(l,y,d),p(r,y,d),p(r,y+h,d),p(l,y+h,d),'#ffffff');
    trim.quad(p(l-.10,y-.075,d+.018),p(r+.10,y-.075,d+.018),p(r+.10,y+.015,d+.018),
      p(l-.10,y+.015,d+.018),'#c7c0aa');
  }

  const y=57.11,ring=(r,t,d)=>p(r*Math.cos(t),y+r*Math.sin(t),d);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
    trim.tri(p(0,y,.180),ring(.49,a,.180),ring(.49,b,.180),i%4<2?'#4d6469':'#536970');
    trim.quad(ring(.45,a,.212),ring(.55,a,.219),ring(.55,b,.219),ring(.45,b,.212),'#d1c8ac');
  }
  for(let j=0;j<8;j++){
    const a=(j+.04)*Math.PI/4,b=(j+1)*Math.PI/4;
    trim.quad(ring(.445,a-.017,.217),ring(.445,a+.017,.217),ring(.17,b+.035,.218),ring(.17,b-.035,.218),'#b4afa0');
  }
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4,b=(j+1)*Math.PI/4;
    trim.quad(ring(.14,a,.218),ring(.171,a,.218),ring(.171,b,.218),ring(.14,b,.218),'#b4afa0');
  }
}

// Replace the center bay's flattened gable return in the survey wall only.
// Its roof triangles keep their original coordinates and survey edge heights.
export function mungerNorthWallSurvey(survey){
  const v=survey.v.slice();
  for(const id of survey.edges[0]){
    const i=id*3,[s,d]=local(v[i]/10,v[i+2]/10);
    if(Math.abs(s)<12.70&&Math.abs(d)<.14)v[i+1]=Math.min(v[i+1],556);
  }
  return {...survey,v};
}
