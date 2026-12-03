import {addButlerExterior} from './butler-exterior.js';
import {addHarambeeEntry} from './harambee-entry-exterior.js';
import {harambeeDeckBase,harambeeDeckRise} from './harambee-entry-site.js';
import {addGolfPorch} from './golf-porch.js';
// Original exterior studies. Source photographs and remaining uncertainties
// appear alongside each building in tools/campus-exterior-review-a.mjs.
// Measured eaves are used wherever a reference does not resolve the roof.
import {addFrenchCarriageHouse} from './french-carriage-exterior.js';
import {addAlumnaeClimbers} from './facade-climbers.js';
import {addSurveyRoof,surveyEaves} from './survey-roof.js';
import {billingsRoof,fiskeRoofSurvey,schneiderRoof,schneiderRoofSurvey} from './reference-roofs.js';
import {garageEntry,garageEntryPoint,garageFloorHeight} from './davis-garage-entry.js';
import {continuingEducationFront} from './continuing-education-exterior.js';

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
  const harambee=kind==='harambee',n=harambee?4:2,white=harambee?'#ebe8da':'#e2d8bf';
  const [x,,z]=f.p(f.len/2,0),base=ground(x,z)+.34;
  const floor=harambee?harambeeDeckBase(ground)+harambeeDeckRise:base;
  const spring=Math.min(top-.65,base+(harambee?4.6:4.3)),peak=spring+f.len*.19,offset=harambee?-1.28:-.61;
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
  if(harambee)addHarambeeEntry(batch,ground);
  else plants(f,batch,ground,[[-.85,.96,.62,.74],[f.len+.8,1.02,.71,.68]]);
}
function musicHall(f,bricks,trim,roofs,ground){
  const mid=f.len/2,q=f.p(mid,0),floor=ground(q[0],q[2]);
  const {eave}=billingsRoof,brick='#aa705c',stone='#b98b76',slate='#67717a';
  // The photograph shows three full gables and two lower attic windows.
  // Return each cap into the main roof so its silhouette also reads side-on.
  for(const [position,half,rise,curved] of [
    [.095,2.33,3.36,true],[.245,1.03,1.50,true],[.5,2.44,4.22,false],
    [.755,1.03,1.50,true],[.905,2.33,3.36,true],
  ]){
    const x=f.len*position,front=.28,base=eave-.12,back=rise/.92+.20;
    const profile=curved?[[1,0],[.83,.16],[.78,.34],[.61,.38],[.54,.58],[.30,.72],[.11,.90],[.04,1]]:[[1,0],[0,1]];
    for(const side of [-1,1]){
      for(let i=1;i<profile.length;i++){
        const [w0,h0]=profile[i-1],[w1,h1]=profile[i];
        const outer=f.p(x+side*w0*half,base+h0*rise,front),inner=f.p(x+side*w1*half,base+h1*rise,front);
        bricks.quad(f.p(x+side*w0*half,base-.30,front),outer,inner,f.p(x+side*w1*half,base-.30,front),brick);
        f.beam(x+side*w0*half,base+h0*rise,x+side*w1*half,base+h1*rise,.11,'#985f4e',front+.07);
        // Where the main roof rises beneath the cross gable, its valley
        // terminates each strip at the height of the strip's front edge.
        roofs.quad(outer,inner,f.p(x+side*w1*half,base+h1*rise,-Math.max(.3,h1*back)),
          f.p(x+side*w0*half,base+h0*rise,-Math.max(.3,h0*back)),slate);
      }
    }
    if(curved)f.rect(x-.04*half,x+.04*half,base-.3,base+rise,brick,front);
    const w=half<1.1?.80:1.20,h=half<1.1?1.35:2.05;
    sash(f,x,base-.65,w,h,stone,front+.10,2,3);
    f.rect(x-w*.60,x+w*.60,base-.78,base-.62,'#a57765',front+.17);
  }
  for(const u of [.345,.665]){
    const x=f.len*u,r=1.76,centerDepth=.16,shoulder=eave+.13;
    // Only the forward half of each bay is outside the brick wall.
    for(let i=-5;i<5;i++){
      const point=(angle,y,extra=0)=>f.p(x+(r+extra)*Math.sin(angle),y,centerDepth+(r+extra)*Math.cos(angle));
      const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
      bricks.quad(point(a,floor-.25),point(b,floor-.25),point(b,shoulder),point(a,shoulder),brick,
        [[i*.16,0],[(i+1)*.16,0],[(i+1)*.16,(shoulder-floor)/3.5],[i*.16,(shoulder-floor)/3.5]]);
    }
    for(const y of [floor+.28,floor+3.20,floor+6.42,shoulder-.30]){
      for(let i=0;i<8;i++){
        const band=(j,height,radius)=>f.p(x-radius*Math.cos(j*Math.PI/8),height,centerDepth+radius*Math.sin(j*Math.PI/8));
        trim.quad(band(i,y,r+.10),band(i+1,y,r+.10),band(i+1,y+.15,r+.04),band(i,y+.15,r+.04),stone);
      }
    }
    ring(roofs,f,x,centerDepth,shoulder,shoulder+4.77,r+.15,.11,slate,24);
    ring(trim,f,x,centerDepth,shoulder+4.73,shoulder+5.15,.11,.06,'#778984',12);
    ring(trim,f,x,centerDepth,shoulder+5.12,shoulder+5.48,.055,.005,'#637771',8);
    for(const y of [floor+.8,floor+3.95,floor+7.03]){
      for(const angle of [-.76,-.25,.25,.76]){
        const panel=(delta,h,offset)=>f.p(x+(r+offset)*Math.sin(angle+delta),h,centerDepth+(r+offset)*Math.cos(angle+delta));
        const pane=(w,lo,hi,c,off)=>trim.quad(panel(-w,lo,off),panel(w,lo,off),panel(w,hi,off),panel(-w,hi,off),c);
        pane(.195,y-.08,y+1.91,stone,.07);
        pane(.146,y,y+1.78,'#637278',.10);
        pane(.15,y+1.21,y+1.26,stone,.115);
      }
    }
  }
  arch(f,trim,mid,floor+.08,2.34,3.45,'#986954',.32);
}
function schneiderWestRoof(f,bricks,trim,roofs,ground){
  const {eave,ridge,halfWidth}=schneiderRoof;
  const pitch=(ridge-eave)/halfWidth,slate='#73777a';
  const roof=(u,y,inset)=>f.p(u,y,-inset);
  // The approach photograph shows the brick gables interrupting this eave.
  // Each roof returns into the main slope at the height of its crest.
  for(const [center,half,rise] of [[6.15,2.7,4.1],[15.1,2.2,3.25],[24.1,2.25,3.25]]){
    const peak=eave+rise,left=center-half,right=center+half;
    bricks.tri(f.p(left,eave-.03),f.p(right,eave-.03),f.p(center,peak),'#ad6f59',[[0,0],[2*half/3.5,0],[half/3.5,rise/3.5]]);
    for(const side of [left,right]){
      f.beam(side,eave,center,peak,.15,'#7d8e80',.11);
      roofs.tri(f.p(side,eave,.10),f.p(center,peak,.10),roof(center,peak,rise/pitch+.18),slate);
    }
    const q=f.p(center,0),base=ground(q[0],q[2])+1.11;
    arch(f,trim,center,base,2.9,eave+rise*.53-base,'#aa7c68');
  }
  // One long glazed dormer sits above the approach. Its flared end cheeks
  // close against the measured roof rather than extending down to the wall.
  const start=17.9,end=30.1,front=4.25,back=7.4;
  const bottom=eave+front*pitch-.20,head=bottom+1.5,backY=ridge+.09;
  const at=(u,y)=>roof(u,y,front);
  trim.quad(at(start,bottom),at(end,bottom),at(end,head),at(start,head),'#687875');
  for(let i=0;i<7;i++){
    const left=start+i*(end-start)/7+.08,right=start+(i+1)*(end-start)/7-.08;
    const pane=(u,y)=>roof(u,y,front-.035);
    trim.quad(pane(left,bottom+.15),pane(right,bottom+.15),pane(right,head-.11),pane(left,head-.11),'#546769');
  }
  for(const [u,outer] of [[start,start-.96],[end,end+.96]]){
    trim.tri(at(u,bottom),at(u,head),at(outer,bottom),'#74736a');
    roofs.tri(at(outer,bottom),at(u,head+.10),roof(u,backY,back),slate);
  }
  roofs.quad(at(start,head+.10),at(end,head+.10),roof(end,backY,back),roof(start,backY,back),slate);

  // The small louvered cupola sits along the ridge south of the dormer.
  const cupola=[13.8,7.7],base=ridge-.42,top=ridge+.98;
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const corner=(i,y,width)=>{
    const [u,v]=corners[i%4];return roof(cupola[0]+u*width,y,cupola[1]+v*width);
  };
  for(let i=0;i<4;i++){
    trim.quad(corner(i,base,.65),corner(i+1,base,.65),corner(i+1,top,.65),corner(i,top,.65),'#4e5652');
    for(let h=base+.12;h<top-.10;h+=.17){
      trim.quad(corner(i,h,.68),corner(i+1,h,.68),corner(i+1,h+.056,.68),corner(i,h+.056,.68),'#9bafa5');
    }
    roofs.tri(corner(i,top,.79),corner(i+1,top,.79),roof(cupola[0],top+.78,cupola[1]),'#698679');
  }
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
    f.beam(l,hl,r,hr,.14,'#555a59',.082);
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

function garage(f,trim,ground,top,entry=false){
  const base=ground(...[f.p(f.len/2,0)[0],f.p(f.len/2,0)[2]])-.13;
  if(top<base+2.1)return;
  const rect=(l,r,lo,hi,tone,d)=>{
    if(!entry){f.rect(l,r,lo,hi,tone,d);return;}
    if(lo<garageEntry.lintel){
      const upper=Math.min(hi,garageEntry.lintel);
      if(l<garageEntry.start)f.rect(l,Math.min(r,garageEntry.start),lo,upper,tone,d);
      if(r>garageEntry.end)f.rect(Math.max(l,garageEntry.end),r,lo,upper,tone,d);
    }
    if(hi>garageEntry.lintel)f.rect(l,r,Math.max(lo,garageEntry.lintel),hi,tone,d);
  };
  rect(0,f.len,base,top-.12,'#444849',.08);
  const decks=Math.max(1,Math.round((top-base)/3.05)),height=(top-base)/decks;
  for(let j=0;j<decks;j++){
    const bottom=base+j*height;
    rect(0,f.len,bottom,bottom+.24,'#9c978a',.18);
    rect(0,f.len,bottom+.46,bottom+.54,'#757d7b',.20);
    for(let t=.5;t<f.len;t+=1.35)rect(t-.026,t+.026,bottom+.22,bottom+.82,'#828a87',.23);
    rect(0,f.len,bottom+.77,bottom+.82,'#9a9e95',.22);
  }
  for(let t=.25;t<f.len;t+=5.5)rect(t-.13,t+.13,base,top,'#a19a89',.24);
  // The upper screen is weathered metal, with thin horizontal openings.
  const slats=Math.min(8,Math.floor((top-base)*.32/.36));
  for(let j=0;j<slats;j++)rect(0,f.len,top-.35*(j+1),top-.35*j-.08,
    entry?(j%2?'#63483f':'#705149'):(j%2?'#786a5c':'#706458'),.30);
}
function garagePocket(trim,ground){
  const {start,end,divider,depth,lintel}=garageEntry;
  const p=(t,d,y)=>{const [x,z]=garageEntryPoint(t,d);return [x,y,z];};
  const floor=(t,d)=>{const [x,z]=garageEntryPoint(t,d);return [x,garageFloorHeight(ground,x,z,d),z];};
  const lanes=[[start+.28,divider-.30],[divider+.30,end-.28]];
  for(const [l,r] of lanes){
    for(let d=-depth;d<.45;d+=1){
      const next=Math.min(.45,d+1),n=Math.ceil((r-l)/1.4);
      for(let i=0;i<n;i++){
        const a=l+(r-l)*i/n,b=l+(r-l)*(i+1)/n;
        trim.quad(floor(a,d),floor(b,d),floor(b,next),floor(a,next),'#777974');
      }
    }
    trim.quad(p(l,.0,lintel-.05),p(r,.0,lintel-.05),p(r,-depth,lintel-.05),p(l,-depth,lintel-.05),'#343b3c');
    const signY=lintel-.55;
    trim.quad(p(l+.65,.12,signY-.23),p(r-.65,.12,signY-.23),p(r-.65,.12,signY),p(l+.65,.12,signY),'#5b4d45');
    trim.quad(p(l+.76,.14,signY-.22),p(r-.76,.14,signY-.22),p(r-.76,.14,signY-.18),p(l+.76,.14,signY-.18),'#c1c2b8');
  }
  for(let d=0;d<3.5;d+=.7){
    const next=Math.min(3.5,d+.7),span=v=>{
      const u=v/3.5;
      return [start+.28+u*(divider-5-start-.28),end-.28+u*(divider+5-end+.28)];
    };
    const [l,r]=span(d),[nl,nr]=span(next);
    const n=Math.ceil((r-l)/1.4);
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n;
      trim.quad(floor(l+(r-l)*u,d),floor(l+(r-l)*v,d),
        floor(nl+(nr-nl)*v,next),floor(nl+(nr-nl)*u,next),'#777974');
    }
  }
  for(const [l,r] of [[start,start+.32],[divider-.30,divider+.30],[end-.32,end]]){
    trim.quad(floor(l,0),floor(r,0),p(r,0,lintel),p(l,0,lintel),'#85746a');
    for(const t of [l,r]){
      trim.quad(floor(t,0),floor(t,-depth),p(t,-depth,lintel),p(t,0,lintel),'#554c46');
    }
  }
  trim.quad(floor(start,-depth),floor(end,-depth),p(end,-depth,lintel),p(start,-depth,lintel),'#343739');
  // The photographed control arm occupies the left vehicle lane; the right
  // lane remains open for entering and leaving the deck on foot.
  const armStart=divider+.45,armEnd=end-.9,d=.55;
  for(let t=armStart;t<armEnd;t+=.85){
    const r=Math.min(armEnd,t+.85),c=Math.floor((t-armStart)/.85)%2?'#a84f46':'#e4ded0';
    trim.quad(p(t,d,ground(...garageEntryPoint(t,d))+.94),p(r,d,ground(...garageEntryPoint(r,d))+.94),
      p(r,d,ground(...garageEntryPoint(r,d))+1.02),p(t,d,ground(...garageEntryPoint(t,d))+1.02),c);
  }
}
// Alumnae Hall's arcaded front. Heights above the ground at the middle of the face, in
// metres: `base` is where the centre gable starts, `apex` its tip, `half` half its width.
// These three are provisional, read from a written description; see EXTERIOR-NOTES.md.
const alumnaeGable={half:6,base:11.4,apex:17.6,back:8.5};
function alumnae(f,trim,ground,bricks,roofs,brick){
  const mid=f.len/2,q=f.p(mid,0),y=ground(q[0],q[2]);
  const {half,back}=alumnaeGable,base=y+alumnaeGable.base,apex=y+alumnaeGable.apex;
  const disc=(x,cy,rx,ry,tone,d,from=0,to=2*Math.PI,n=16)=>{
    for(let i=0;i<n;i++){
      const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n;
      trim.tri(f.p(x,cy,d),f.p(x+rx*Math.cos(a),cy+ry*Math.sin(a),d),f.p(x+rx*Math.cos(b),cy+ry*Math.sin(b),d),tone);
    }
  };
  for(const u of [-1,0,1])arch(f,trim,mid+u*3.43,y+.1,2.39,3.71,pale);
  for(const yy of [y+4.14,y+4.65])f.rect(mid-6.16,mid+6.16,yy,yy+.17,pale,.25);
  for(let x=mid-6.10;x<mid+6.11;x+=.42)f.rect(x-.06,x+.06,y+4.21,y+4.68,pale,.27);
  // Three bay windows, two storeys tall and standing proud of the wall, glazed in small
  // panes. The outer two carry a triangular stone pediment and the centre one a curved one.
  for(const u of [-1,0,1]){
    const x=mid+u*3.43,w=2.5,lo=y+4.95,hi=y+10.15,out=.42,l=x-w/2-.14,r=x+w/2+.14;
    f.rect(l,r,lo-.12,hi+.14,pale,out);f.rect(x-w/2,x+w/2,lo,hi,glass,out+.014);
    for(let i=1;i<4;i++){const a=x-w/2+i*w/4;f.rect(a-.03,a+.03,lo,hi,pale,out+.024);}
    for(let k=1;k<7;k++){const a=lo+k*(hi-lo)/7,t=k===4?.07:.028;f.rect(x-w/2,x+w/2,a-t,a+t,pale,out+.026);}
    for(const side of [l,r])trim.quad(f.p(side,lo-.12,.06),f.p(side,lo-.12,out),f.p(side,hi+.14,out),f.p(side,hi+.14,.06),limestone);
    trim.quad(f.p(l,hi+.14,.06),f.p(r,hi+.14,.06),f.p(r,hi+.14,out),f.p(l,hi+.14,out),limestone);
    if(u)f.tri(l-.16,hi+.14,r+.16,hi+.14,x,hi+1.05,pale,out+.02);
    else disc(x,hi+.14,(r-l)/2+.16,.78,pale,out+.02,0,Math.PI,12);
    f.rect(l-.2,r+.2,hi+.08,hi+.24,limestone,out+.05);
  }
  // Four small windows above the bays.
  for(const dx of [-3.45,-1.2,1.2,3.45])sash(f,mid+dx,base+.35,.7,1.02,pale,.1,1,2);
  // The piers either side of the centre: a chequer of stone and brick, each under a small stone gable.
  for(const side of [-1,1]){
    const l=mid+side*5.74-.42;
    for(let k=0,yy=y+4.86;yy<base+1.55;yy+=.42,k++)f.rect(l+(k%2)*.42,l+(k%2)*.42+.42,yy,yy+.42,pale,.1);
    f.tri(l-.1,base+1.6,l+.94,base+1.6,l+.42,base+2.3,pale,.12);
  }
  // The centre gable: brick laid in a diamond pattern, a stone coping up each rake, a round
  // window on the centre line and a carved cartouche near the apex.
  const rise=apex-base,wide=yy=>half*(1-(yy-base)/rise);
  bricks.quad(f.p(mid-half,y+10.3,.03),f.p(mid+half,y+10.3,.03),f.p(mid+half,base,.03),f.p(mid-half,base,.03),brick,
    [[0,0],[2*half/3.5,0],[2*half/3.5,(base-y-10.3)/3.5],[0,(base-y-10.3)/3.5]]);
  bricks.tri(f.p(mid-half,base,.03),f.p(mid+half,base,.03),f.p(mid,apex,.03),brick,[[0,0],[2*half/3.5,0],[half/3.5,rise/3.5]]);
  for(let row=0,cy=base+1.25;cy<apex-1.2;cy+=.62,row++)for(let cx=(row%2?.62:0)-6.2;cx<6.3;cx+=1.24){
    if(Math.abs(cx)+.62>wide(cy+.5)||Math.hypot(cx,cy-base-2.25)<1.05||Math.hypot(cx,cy-apex+1.9)<.9)continue;
    for(const [sx,sy] of [[1,1],[1,-1],[-1,1],[-1,-1]])f.beam(mid+cx,cy+sy*.5,mid+cx+sx*.5,cy,.085,'#7d483a',.05);
  }
  for(const side of [-1,1]){
    f.beam(mid+side*(half+.22),base-.12,mid,apex+.16,.34,pale,.14);
    trim.quad(f.p(mid+side*(half+.22),base-.12,.14),f.p(mid,apex+.16,.14),f.p(mid,apex+.16,-.2),f.p(mid+side*(half+.22),base-.12,-.2),limestone);
  }
  f.rect(mid-.16,mid+.16,apex+.05,apex+.72,pale,.15);
  disc(mid,base+2.25,.78,.78,pale,.09);disc(mid,base+2.25,.56,.56,glass,.1);
  f.rect(mid-.03,mid+.03,base+1.69,base+2.81,pale,.11);f.rect(mid-.56,mid+.56,base+2.22,base+2.28,pale,.11);
  disc(mid,apex-1.9,.5,.66,pale,.1);disc(mid,apex-1.9,.3,.42,limestone,.12);
  for(const side of [-1,1])f.rect(mid+side*.72-.2,mid+side*.72+.2,apex-2.02,apex-1.78,pale,.1);
  // The gable's own roof runs back to the auditorium roof behind it.
  for(const side of [-1,1])roofs.quad(f.p(mid+side*(half+.1),base-.05,.1),f.p(mid,apex,.1),f.p(mid,apex,-back),f.p(mid+side*(half+.1),base-.05,-back),'#777975');
  addAlumnaeClimbers(f,trim,y);
  plants(f,trim,ground,[[mid-9.5,.97,.76,.6],[mid+9.5,.95,.83,.72]]);
}
// Distribution Center road (north) wall, in metres from its north-west corner. The College's
// September 2024 campus-map photograph looks west along it from the main entrance: tall
// dark-framed windows with obscured upper lights between brick piers, a blank run of brick and
// two glazed doors under flat metal canopies. Both canopies also show in the 2025 state aerial.
// Windows are [centre, width, lower lights, upper lights]; doors are [centre, width, mullions].
// The wall east of `seen` is outside the photograph and keeps the generic windows.
export const distributionRoad={seen:27,sill:1.15,bar:2.5,head:4.1,
  windows:[[2,1.8,2,1],[7.2,1.8,2,1],[10.4,1.6,2,1],[13.4,2.75,3,2],[19,2.2,3,1],[25.5,2.2,3,1]],
  doors:[[4.6,1.8,[.5]],[22.3,2.3,[.17,.5,.83]]]};
function distributionRoadWall(f,trim,ground,base){
  const {sill,bar,head,windows,doors}=distributionRoad,obscured='#b4bcb9',mid=base+bar,top=base+head;
  const lights=(l,r,lo,hi,tone,cuts)=>{
    f.rect(l,r,lo,hi,tone,.104);
    for(const u of cuts){const a=l+u*(r-l);f.rect(a-.03,a+.03,lo,hi,dark,.113);}
  };
  const even=n=>Array.from({length:n-1},(_,i)=>(i+1)/n);
  for(const [x,w,lower,upper] of windows){
    const l=x-w/2,r=x+w/2;
    f.rect(l-.07,r+.07,base+sill-.07,top+.07,dark,.09);
    lights(l,r,base+sill,mid-.04,glass,even(lower));lights(l,r,mid+.04,top,obscured,even(upper));
  }
  for(const [x,w,cuts] of doors){
    const l=x-w/2,r=x+w/2,q=f.p(x,0),floor=Math.min(base,ground(q[0],q[2]));
    f.rect(l-.07,r+.07,floor-.05,top+.07,dark,.09);
    lights(l,r,floor+.1,base+2.13,glass,cuts);lights(l,r,mid+.2,top,obscured,[]);
    trim.quad(f.p(l-.75,mid+.14,0),f.p(r+.75,mid+.14,0),f.p(r+.75,mid+.1,1.3),f.p(l-.75,mid+.1,1.3),'#828a87');
    f.rect(l-.75,r+.75,mid-.06,mid+.1,'#9a9e95',1.3);
  }
}
export function createCampusPublicExteriors(geo,ground,{bricks,trim,roofs},scene){
  const keyed=new Map([...studies].filter(([i])=>geo.buildings[i]).map(([i,v])=>[geo.buildings[i],v]));
  return building=>{
    const style=keyed.get(building);if(!style||!building.roofSurvey)return false;
    const [kind,color]=style,poly=building.poly;
    const measured=building.roofSurvey;
    const survey=kind==='fiske'?fiskeRoofSurvey(measured):kind==='music'&&!measured.cleaned?schneiderRoofSurvey(measured,poly):measured;
    if(kind==='boat'){addButlerExterior(ground,trim,roofs,scene);return true;}
    if(kind==='golf'){addGolfPorch(ground,trim,roofs);return true;}
    const sign=Math.sign(poly.reduce((sum,[x,z],i)=>{const q=poly[(i+1)%poly.length];return sum+x*q[1]-z*q[0];},0));
    const eaves=surveyEaves(survey),wall=brickKinds.has(kind)?bricks:trim;
    const faces=poly.map((a,i)=>facade(a,poly[(i+1)%poly.length],sign,trim));
    if(kind==='carriage'){addFrenchCarriageHouse(building,ground,trim,roofs);return true;}
    const portico=kind==='harambee'?4:kind==='study'?5:-1;
    const wallRings=kind==='music'?survey.edges:[survey.edges[0]];
    const shellSpans=wallRings.flatMap(ring=>ring.map((n,j,ids)=>{
      const id=ids[(j+1)%ids.length],vertex=k=>[survey.v[k*3]/10,survey.v[k*3+1]/10,survey.v[k*3+2]/10];
      return [vertex(n),vertex(id)];
    }));
    for(const [a,b] of shellSpans){
      const nearEdge=f=>{
        const q=f.p(f.len/2,0),dx=b[0]+a[0]-q[0]*2,dz=b[2]+a[2]-q[2]*2,p=f.p(0,0),n=f.p(0,0,1),ux=(q[0]-p[0])*2/f.len,uz=(q[2]-p[2])*2/f.len;
        return Math.abs(dx*(n[0]-p[0])+dz*(n[2]-p[2]))<.36&&Math.abs(dx*ux+dz*uz)<=f.len+.3;
      };
      if(portico>=0&&nearEdge(faces[portico]))continue;
      const entry=kind==='garage'&&nearEdge(faces[garageEntry.face]);
      const f=faces[garageEntry.face],origin=f.p(0,0),axis=f.p(1,0),ux=axis[0]-origin[0],uz=axis[2]-origin[2];
      const ta=(a[0]-origin[0])*ux+(a[2]-origin[2])*uz,tb=(b[0]-origin[0])*ux+(b[2]-origin[2])*uz;
      const splits=[0,1];
      if(entry&&Math.abs(tb-ta)>.001)for(const edge of [garageEntry.start,garageEntry.end]){
        const u=(edge-ta)/(tb-ta);if(u>0&&u<1)splits.push(u);
      }
      splits.sort((u,v)=>u-v);
      for(let i=1;i<splits.length;i++){
        const interpolate=u=>a.map((value,j)=>value+(b[j]-value)*u),p=interpolate(splits[i-1]),q=interpolate(splits[i]);
        const midpoint=(ta+tb)*.5+(splits[i-1]+splits[i]-1)*(tb-ta)*.5;
        const open=entry&&midpoint>=garageEntry.start&&midpoint<=garageEntry.end;
        const lowP=[p[0],open?garageEntry.lintel:ground(p[0],p[2])-.19,p[2]];
        const lowQ=[q[0],open?garageEntry.lintel:ground(q[0],q[2])-.19,q[2]];
        const len=Math.hypot(p[0]-q[0],p[2]-q[2]);
        wall.quad(lowP,lowQ,q,p,color,[[0,0],[len/3.5,0],[len/3.5,(q[1]-lowQ[1])/3.5],[0,(p[1]-lowP[1])/3.5]]);
      }
    }
    addSurveyRoof(roofs,survey,kind==='music'?'#62676d':kind==='fiske'?'#696967':'#777975',{wall,color});
    for(const [i,f] of faces.entries()){
      const {len}=f,q=f.p(len/2,0),base=ground(q[0],q[2]),top=eaves(q[0],q[2],base+4);
      if(kind==='continuing'){
        const rect=(_batch,l,r,lo,hi,tone,d)=>f.rect(l,r,lo,hi,tone,d);
        const groundAt=t=>{const [x,,z]=f.p(t,0);return ground(x,z);};
        if(continuingEducationFront(i,f.p,rect,len,groundAt,trim))continue;
      }
      if(kind==='fiske'){fiskeWing(f,i,ground,eaves,trim);continue;}
      if(i===portico){classical(f,trim,ground,top,kind);continue;}
      if(kind==='garage'||kind==='police'){garage(f,trim,ground,top,kind==='garage'&&i===garageEntry.face);continue;}
      if(len<3.2)continue;
      const spacing=kind==='club'?3.20:kind==='distribution'?5.5:4.01,count=Math.floor(len/spacing);
      const levels=Math.max(1,Math.floor((top-base-.05)/(kind==='music'?3.01:3.17)));
      const road=kind==='distribution'&&i===0;
      if(road)distributionRoadWall(f,trim,ground,base);
      for(let n=0;n<count;n++)for(let j=0;j<levels;j++){
        const x=(n+.5)*len/count;
        if(kind==='alumnae'&&i===3&&Math.abs(x-len/2)<6.4)continue;
        if(kind==='music'&&i===0&&[.345,.5,.665].some(u=>Math.abs(x/len-u)<.06))continue;
        if(road&&x<distributionRoad.seen+1.4)continue;
        const w=kind==='club'?len/count-.21:kind==='distribution'?2.75:kind==='acorns'?2.28:1.13;
        const y=base+.67+j*3.1,h=Math.min(kind==='club'?2.24:1.67,top-y-.17);
        if(h>.55)sash(f,x,y,w,h,kind==='music'?'#b28a74':kind==='plant'?'#766a5e':pale,.09,kind==='club'?3:2,2);
      }
    }
    if(kind==='garage')garagePocket(trim,ground);
    if(kind==='alumnae')alumnae(faces[3],trim,ground,bricks,roofs,color);
    if(kind==='music'){
      for(const face of survey.gableFaces){
        const [a,b,c]=face.map(id=>survey.v.slice(id*3,id*3+3).map(v=>v/10));
        const width=Math.hypot(a[0]-b[0],a[2]-b[2])/3.5;
        bricks.tri(a,b,c,color,[[0,0],[width,0],[width/2,(c[1]-a[1])/3.5]]);
      }
      musicHall(faces[0],bricks,trim,roofs,ground);
      schneiderWestRoof(faces[7],bricks,trim,roofs,ground);
    }
    if(kind==='acorns'){
      const f=faces[11],q=f.p(f.len/2,0),base=ground(q[0],q[2]),h=base+2.62;
      trim.quad(f.p(-.2,h,0),f.p(f.len+.2,h,0),f.p(f.len+.2,h-.14,1.5),f.p(-.2,h-.14,1.5),'#77766c');
      f.rect(-.24,f.len+.24,h-.23,h-.12,pale,1.5);
      for(const s of [.13,f.len-.13])ring(trim,f,s,1.30,base,h-.16,.10,.10,pale,8);
      plants(f,trim,ground,[[-1.18,.91,.89,.88],[f.len+1.35,.85,1.0,.84]]);
    }
    return true;
  };
}
