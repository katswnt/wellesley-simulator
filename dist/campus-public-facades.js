import {addButlerExterior} from './butler-exterior.js';
import {addGolfPorch} from './golf-porch.js';
// Original exterior studies. Source photographs and remaining uncertainties
// appear alongside each building in tools/campus-exterior-review-a.mjs.
// Coordinates and eaves refer to the unchanged campus survey roof mesh.
import {addFrenchCarriageHouse} from './french-carriage-exterior.js';
import {addAlumnaeClimbers} from './facade-climbers.js';
import {addSurveyRoof,surveyEaves} from './survey-roof.js';

const studies=new Map([
  [38,['garage','#60554c']],[291,['police','#685e52']],
  [44,['alumnae','#a36958']],[45,['plant','#aa735f']],[55,['distribution','#ab7866']],
  [56,['boat','#b8ad76']],[58,['acorns','#a07360']],[60,['continuing','#dedbcf']],
  [62,['harambee','#e6e3d5']],[64,['music','#ad6f59']],[67,['club','#ac7966']],
  [78,['fiske','#dddcc2']],[79,['study','#e4ddc9']],[80,['children','#c0baa7']],[222,['carriage','#ded5ba']],[263,['golf','#766856']]
]);
const brickKinds=new Set(['alumnae','music','acorns','club','distribution','plant']);
const pale='#dfd9c8',limestone='#c8bca5',glass='#74898c',dark='#464c49';

function facade(a,b,sign,batch){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
  const p=(x,y,d=0)=>[a[0]+ux*x+uz*sign*d,y,a[1]+uz*x-ux*sign*d];
  const rect=(l,r,lo,hi,tone,d=.08)=>batch.quad(p(l,lo,d),p(r,lo,d),p(r,hi,d),p(l,hi,d),tone);
  const tri=(l,y1,r,y2,x,y3,tone,d=.1)=>batch.tri(p(l,y1,d),p(r,y2,d),p(x,y3,d),tone);
  const beam=(x1,y1,x2,y2,width,tone,d=.12)=>{
    const l=Math.hypot(x2-x1,y2-y1),ox=-(y2-y1)*width/(2*l),oy=(x2-x1)*width/(2*l);
    batch.quad(p(x1+ox,y1+oy,d),p(x1-ox,y1-oy,d),p(x2-ox,y2-oy,d),p(x2+ox,y2+oy,d),tone);
  };
  return {len,p,rect,tri,beam};
}
function sash(f,x,y,w,h,frame=limestone,d=.09,cols=2,rows=2){
  const l=x-w/2,r=x+w/2;f.rect(l-.09,r+.09,y-.09,y+h+.09,frame,d);
  f.rect(l,r,y,y+h,glass,d+.014);
  for(let i=1;i<cols;i++){const a=l+i*w/cols;f.rect(a-.027,a+.027,y,y+h,frame,d+.023);}
  for(let j=1;j<rows;j++){const a=y+j*h/rows;f.rect(l,r,a-.025,a+.025,frame,d+.024);}
}
function ring(batch,f,x,d,y0,y1,r0,r1,tone,n=12){
  const p=(i,y,r)=>f.p(x+r*Math.cos(i*2*Math.PI/n),y,d+r*Math.sin(i*2*Math.PI/n));
  for(let i=0;i<n;i++)batch.quad(p(i,y0,r0),p(i+1,y0,r0),p(i+1,y1,r1),p(i,y1,r1),tone);
}
function arch(f,batch,x,y,w,h,stone=limestone,depth=.19){
  const r=w/2,spring=y+h-r;
  f.rect(x-r,x+r,y,spring,'#494f50',depth);
  f.rect(x-r-.23,x-r,y,spring,stone,depth+.025);f.rect(x+r,x+r+.23,y,spring,stone,depth+.025);
  for(let i=0;i<12;i++){
    const q=(j,rr,d)=>f.p(x+rr*Math.cos(j*Math.PI/12),spring+rr*Math.sin(j*Math.PI/12),d);
    batch.tri(f.p(x,spring,depth),q(i,r,depth),q(i+1,r,depth),'#58666b');
    batch.quad(q(i,r,depth+.03),q(i,r+.23,depth+.03),q(i+1,r+.23,depth+.03),q(i+1,r,depth+.03),stone);
  }
  f.rect(x-.04,x+.04,y,spring+r-.05,stone,depth+.055);
}
function plants(f,batch,ground,positions){
  for(const [s,offset,w,h] of positions){
    const q=f.p(s,0,offset),y=ground(q[0],q[2]),start=[],rim=[],peak=f.p(s,y+h,offset);
    for(let j=0;j<8;j++){const a=2*Math.PI*j/8,rr=1+.1*Math.sin(s*3+j*7);
      start.push(f.p(s+w*.65*Math.cos(a),y+.02,offset+w*.50*Math.sin(a)));
      rim.push(f.p(s+w*rr*Math.cos(a),y+h*(.44+.09*Math.sin(j)),offset+w*.68*Math.sin(a)));}
    for(let j=0;j<8;j++){const k=(j+1)%8,tone=['#667551','#728354','#7b895a'][j%3];
      batch.quad(start[j],start[k],rim[k],rim[j],tone);batch.tri(rim[j],rim[k],peak,tone);}
  }
}
function classical(f,batch,ground,top,kind){
  const n=kind==='harambee'?4:2,white=kind==='harambee'?'#ebe8da':'#e2d8bf',floor=ground(...[f.p(f.len/2,0)[0],f.p(f.len/2,0)[2]])+.34;
  const spring=Math.min(top-.65,floor+(kind==='harambee'?4.6:4.3)),peak=spring+f.len*.19,offset=kind==='harambee'?-1.28:-.61;
  f.rect(0,f.len,floor-.38,spring,white,offset);
  sash(f,f.len/2,floor+.04,1.45,2.46,white,offset+.015,2,3);
  for(let j=0;j<n;j++){
    const u=n===2?(j?.72:.28):.07+j*.86/3,x=f.len*u,r=kind==='harambee'?.21:.25;
    ring(batch,f,x,.03,floor,spring-.20,r,r*.78,white);
    ring(batch,f,x,.03,floor,floor+.18,r*1.38,r*1.12,limestone);
    ring(batch,f,x,.03,spring-.25,spring,r*1.04,r*1.42,white);
  }
  for(const [l,h,d,color] of [[spring-.06,spring+.19,.12,limestone],[spring+.19,spring+.31,.19,white]])f.rect(-.16,f.len+.16,l,h,color,d);
  f.tri(-.14,spring+.29,f.len+.14,spring+.29,f.len/2,peak+.19,white,.13);
  f.beam(-.27,spring+.22,f.len/2,peak+.25,.16,limestone,.24);
  f.beam(f.len/2,peak+.25,f.len+.27,spring+.22,.16,limestone,.24);
  plants(f,batch,ground,[[-.85,.96,.62,.74],[f.len+.8,1.02,.71,.68]]);
}
function musicHall(f,trim,roofs,ground){
  const mid=f.len/2,q=f.p(mid,0),y=ground(q[0],q[2]),shoulder=y+11.4;
  // Four projecting upper gables and two conical turrets face the north
  // approach. Ridge and setback are schematic, proportioned to the College view.
  for(const u of [.095,.5,.905]){
    const x=u*f.len,w=u===.5?2.46:2.3;
    f.rect(x-w,x+w,shoulder-2.15,shoulder-.19,'#a76c58',.17);
    f.tri(x-w,shoulder-.2,x+w,shoulder-.2,x,shoulder+2.55,'#a76c58',.18);
    for(const j of [-1,1])f.beam(x+j*w,shoulder-.21,x,shoulder+2.57,.16,'#885345',.26);
    sash(f,x,shoulder-.11,1.02,1.57,'#9a7563',.27);
  }
  for(const u of [.345,.665]){
    const x=f.len*u,r=1.74,d=.02;
    ring(trim,f,x,d,y-.25,shoulder,r,r,'#ad725e',16);
    for(const yy of [y+3.46,y+6.96,shoulder-.2])ring(trim,f,x,d,yy,yy+.16,r+.08,r+.09,'#986b59',16);
    ring(roofs,f,x,d,shoulder,shoulder+3.75,r+.17,.11,'#637078',16);
    ring(trim,f,x,d,shoulder+3.71,shoulder+4.06,.08,.026,'#575e60',8);
    for(const yy of [y+.82,y+4.37,y+7.87])sash(f,x,yy,.86,1.72,'#b28875',d+r+.025);
  }
  arch(f,trim,mid,y+.08,2.14,3.23,'#a07665',.21);
}
// Wellesley Historical Commission inventory WEL.97 identifies this roof
// as the relocated Hunnewell School. Dorin's Winter 2013 Fiske House image
// shows pale siding below a patterned shingle mansard and a shallow dark cap.
function fiskeWing(f,edge,ground,topAt,trim){
  const {len}=f,q=f.p(len/2,0),base=ground(q[0],q[2]);
  const mansard=[3,4,5,6,7].includes(edge),cornice=55.60;
  const eave=s=>{const v=f.p(s,0);return topAt(v[0],v[2],base+5);};
  const sectionCount=Math.max(1,Math.ceil(len/2.3));
  const tops=Array.from({length:sectionCount+1},(_,j)=>eave(len*j/sectionCount)-.06);
  // One strip per full-width siding course. Only the courses intersecting
  // an irregular eave need shorter runs.
  const commonTop=Math.min(...tops,mansard?cornice:Infinity);
  let firstPartial=base+.25;
  while(firstPartial<commonTop-.03){f.rect(0,len,firstPartial,firstPartial+.023,'#bebfa9',.023);firstPartial+=.23;}
  for(let j=0;j<sectionCount;j++){
    const l=j*len/sectionCount,r=(j+1)*len/sectionCount;
    const hl=tops[j],hr=tops[j+1],wallTop=Math.min(hl,hr,mansard?cornice:Infinity);
    for(let h=firstPartial;h<wallTop-.03;h+=.23)
      f.rect(l,r,h,h+.023,'#bebfa9',.023);
    if(!mansard||Math.min(hl,hr)<cornice+.20)continue;
    trim.quad(f.p(l,cornice,.34),f.p(r,cornice,.34),f.p(r,hr,.035),f.p(l,hl,.035),'#b5a596');
    f.rect(l,r,cornice-.20,cornice+.035,'#d6d7c8',.38);
    f.rect(l,r,cornice-.055,cornice+.07,'#eff0df',.40);
    // Offset alternating shingle courses along the slope, following the
    // surveyed eaves at both ends even where a roof return crosses the face.
    for(let t=0;t<1;t+=.10){
      const h0=cornice+(hl-cornice)*t,h1=cornice+(hr-cornice)*t,d=.348-.305*t;
      trim.quad(f.p(l,h0,d),f.p(r,h1,d),f.p(r,h1+.031,d),f.p(l,h0+.031,d),'#998d82');
    }
  }
  const n=Math.floor(len/3.65);
  for(let i=0;i<n;i++){
    const x=(i+.5)*len/n,top=eave(x),limit=mansard?Math.min(cornice,top):top;
    for(let y=base+.67;y+1.55<limit-.14;y+=3.48)sash(f,x,y,1.03,1.55,'#e7e7da',.07,2,2);
    if(mansard&&top>cornice+2.05){
      sash(f,x,cornice+.31,.84,Math.min(1.66,top-cornice-.52),'#d4d5c8',.36,1,2);
      f.rect(x-.54,x+.54,cornice+.24,cornice+.32,'#e7e7da',.38);
    }
  }
  if(edge===5){
    const x=len*.36,lo=cornice+.13,hi=Math.max(eave(x)+1.15,61.66),l=x-.34,r=x+.34;
    f.rect(l,r,lo,hi,'#aa7967',.39);
    for(const u of [l,r])trim.quad(f.p(u,lo,-.06),f.p(u,lo,.39),f.p(u,hi,.39),f.p(u,hi,-.06),'#986d5f');
    trim.quad(f.p(l,hi,-.06),f.p(r,hi,-.06),f.p(r,hi,.39),f.p(l,hi,.39),'#866a5b');
  }
}

function garage(f,trim,ground,top){
  const base=ground(...[f.p(f.len/2,0)[0],f.p(f.len/2,0)[2]])-.13;
  if(top<base+2.1)return;
  f.rect(0,f.len,base,top-.12,'#444849',.08);
  const decks=Math.max(1,Math.round((top-base)/3.05)),height=(top-base)/decks;
  for(let j=0;j<decks;j++){
    const bottom=base+j*height;
    f.rect(0,f.len,bottom,bottom+.24,'#9c978a',.18);
    f.rect(0,f.len,bottom+.46,bottom+.54,'#757d7b',.20);
    for(let t=.5;t<f.len;t+=1.35)f.rect(t-.026,t+.026,bottom+.22,bottom+.82,'#828a87',.23);
    f.rect(0,f.len,bottom+.77,bottom+.82,'#9a9e95',.22);
  }
  for(let t=.25;t<f.len;t+=5.5)f.rect(t-.13,t+.13,base,top,'#a19a89',.24);
  // The upper screen is weathered metal, with thin horizontal openings.
  const slats=Math.min(8,Math.floor((top-base)*.32/.36));
  for(let j=0;j<slats;j++)f.rect(0,f.len,top-.35*(j+1),top-.35*j-.08,j%2?'#786a5c':'#706458',.30);
}
function alumnae(f,trim,ground){
  const mid=f.len/2,q=f.p(mid,0),y=ground(q[0],q[2]);
  for(const u of [-1,0,1]){const x=mid+u*3.43;arch(f,trim,x,y+.1,2.39,3.71,pale);
    sash(f,x,y+4.59,2.47,2.54,pale,.21,3,3);}
  for(const yy of [y+4.14,y+4.65])f.rect(mid-6.16,mid+6.16,yy,yy+.17,pale,.25);
  for(let x=mid-6.10;x<mid+6.11;x+=.42)f.rect(x-.06,x+.06,y+4.21,y+4.68,pale,.27);
  addAlumnaeClimbers(f,trim,y);
  plants(f,trim,ground,[[mid-9.5,.97,.76,.6],[mid+9.5,.95,.83,.72]]);
}
export function createCampusPublicExteriors(geo,ground,{bricks,trim,roofs},scene){
  const keyed=new Map([...studies].filter(([i])=>geo.buildings[i]).map(([i,v])=>[geo.buildings[i],v]));
  return building=>{
    const style=keyed.get(building);if(!style||!building.roofSurvey)return false;
    const [kind,color]=style,poly=building.poly,survey=building.roofSurvey;
    if(kind==='boat'){addButlerExterior(ground,trim,roofs,scene);return true;}
    if(kind==='golf'){addGolfPorch(ground,trim,roofs);return true;}
    const sign=Math.sign(poly.reduce((sum,[x,z],i)=>{const q=poly[(i+1)%poly.length];return sum+x*q[1]-z*q[0];},0));
    const eaves=surveyEaves(survey),wall=brickKinds.has(kind)?bricks:trim;
    const faces=poly.map((a,i)=>facade(a,poly[(i+1)%poly.length],sign,trim));
    if(kind==='carriage'){addFrenchCarriageHouse(building,ground,trim,roofs);return true;}
    const portico=kind==='harambee'?4:kind==='study'?5:-1;
    const shellSpans=survey.edges[0].map((n,j,ids)=>{
      const id=ids[(j+1)%ids.length],vertex=k=>[survey.v[k*3]/10,survey.v[k*3+1]/10,survey.v[k*3+2]/10];
      return [vertex(n),vertex(id)];
    });
    for(const [a,b] of shellSpans){
      const nearEdge=f=>{
        const q=f.p(f.len/2,0),dx=b[0]+a[0]-q[0]*2,dz=b[2]+a[2]-q[2]*2,p=f.p(0,0),n=f.p(0,0,1),ux=(q[0]-p[0])*2/f.len,uz=(q[2]-p[2])*2/f.len;
        return Math.abs(dx*(n[0]-p[0])+dz*(n[2]-p[2]))<.36&&Math.abs(dx*ux+dz*uz)<=f.len+.3;
      };
      if(portico>=0&&nearEdge(faces[portico]))continue;
      const lowA=[a[0],ground(a[0],a[2])-.19,a[2]],lowB=[b[0],ground(b[0],b[2])-.19,b[2]],len=Math.hypot(a[0]-b[0],a[2]-b[2]);
      wall.quad(lowA,lowB,b,a,color,[[0,0],[len/3.5,0],[len/3.5,(b[1]-lowB[1])/3.5],[0,(a[1]-lowA[1])/3.5]]);
    }
    addSurveyRoof(roofs,survey,kind==='music'?'#62676d':kind==='fiske'?'#696967':'#777975');
    for(const [i,f] of faces.entries()){
      const {len}=f,q=f.p(len/2,0),base=ground(q[0],q[2]),top=eaves(q[0],q[2],base+4);
      if(kind==='fiske'){fiskeWing(f,i,ground,eaves,trim);continue;}
      if(i===portico){classical(f,trim,ground,top,kind);continue;}
      if(kind==='garage'||kind==='police'){garage(f,trim,ground,top);continue;}
      if(len<3.2)continue;
      const spacing=kind==='club'?3.20:kind==='distribution'?5.5:4.01,count=Math.floor(len/spacing);
      const levels=Math.max(1,Math.floor((top-base-.05)/(kind==='music'?3.01:3.17)));
      for(let n=0;n<count;n++)for(let j=0;j<levels;j++){
        const x=(n+.5)*len/count;
        if(kind==='alumnae'&&i===3&&Math.abs(x-len/2)<6.4)continue;
        if(kind==='music'&&i===0&&[.345,.5,.665].some(u=>Math.abs(x/len-u)<.06))continue;
        const w=kind==='club'?len/count-.21:kind==='distribution'?2.75:kind==='acorns'?2.28:1.13;
        const y=base+.67+j*3.1,h=Math.min(kind==='club'?2.24:1.67,top-y-.17);
        if(h>.55)sash(f,x,y,w,h,kind==='music'?'#b28a74':kind==='plant'?'#766a5e':pale,.09,kind==='club'?3:2,2);
      }
    }
    if(kind==='alumnae')alumnae(faces[3],trim,ground);
    if(kind==='music'){
      musicHall(faces[0],trim,roofs,ground);
      const west=faces[7],q=west.p(west.len/2,0),y=ground(q[0],q[2]);
      for(const u of [.2,.49,.79])arch(west,trim,west.len*u,y+1.11,2.9,4.05,'#a6745e');
    }
    if(kind==='acorns'||kind==='continuing'){
      const f=faces[kind==='acorns'?11:6],q=f.p(f.len/2,0),base=ground(q[0],q[2]),h=base+2.62;
      trim.quad(f.p(-.2,h,0),f.p(f.len+.2,h,0),f.p(f.len+.2,h-.14,1.5),f.p(-.2,h-.14,1.5),'#77766c');
      f.rect(-.24,f.len+.24,h-.23,h-.12,pale,1.5);
      for(const s of [.13,f.len-.13])ring(trim,f,s,1.30,base,h-.16,.10,.10,pale,8);
      plants(f,trim,ground,[[-1.18,.91,.89,.88],[f.len+1.35,.85,1.0,.84]]);
    }
    return true;
  };
}
