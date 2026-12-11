import {addChildrensCenterPorch,childrensCenterRoof,addChildrensEastDeck,childrensEastDeck} from './childrens-center-porch.js';
import {studyBase,studyRise} from './child-study-entry-site.js';
import {addStudyEntry,addStudySouthPorch} from './child-study-entry-exterior.js';
import {addButlerExterior} from './butler-exterior.js';
import {addHarambeeEntry} from './harambee-entry-exterior.js';
import {harambeeDeckBase,harambeeDeckRise} from './harambee-entry-site.js';
import {addGolfPorch} from './golf-porch.js';
// Original exterior studies. Source photographs and remaining uncertainties
// appear alongside each building in tools/campus-exterior-review-a.mjs.
// Measured eaves are used wherever a reference does not resolve the roof.
import {addPlantYard,plantServiceWall,plantBlockEndWall} from './physical-plant-exterior.js';
import {physicalPlantFootprint,plantBlockEnd} from './physical-plant-site.js';
import {addFrenchCarriageHouse} from './french-carriage-exterior.js';
import {addAlumnaeClimbers} from './facade-climbers.js';
import {addAlumnaeNorthPortico,alumnaeNorth,alumnaeNorthFloor} from './alumnae-north-portico.js';
import {addSurveyRoof,surveyEaves} from './survey-roof.js';
import {billingsRoof,fiskeRoofSurvey,schneiderRoof,schneiderRoofSurvey} from './reference-roofs.js';
import {addSchneiderEntry} from './schneider-entry-exterior.js';
import {garageEntry,garageEntryPoint,garageFloorHeight} from './davis-garage-entry.js';
import {garageStair,garageStairPoint,garageStairFaces} from './davis-garage-stair.js';
import {continuingEducationFront} from './continuing-education-exterior.js';
import {addAcornsLakeside} from './acorns-lakeside.js';
import {hayFaceStations} from './hay-amphitheater-site.js';
import {seatedSill} from './landscape-kit.js';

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
function diamondSash(f,x,y,w,h,frame,d){
  f.rect(x-w/2-.08,x+w/2+.08,y-.08,y+h+.08,frame,d);
  f.rect(x-w/2,x+w/2,y,y+h,glass,d+.014);
  for(let k=-4;k<=8;k++)for(const slope of [-1,1]){
    const b=k*.31,loX=Math.max(-w/2,slope>0?-b:(b-h)),hiX=Math.min(w/2,slope>0?h-b:b);
    if(hiX>loX)f.beam(x+loX,y+slope*loX+b,x+hiX,y+slope*hiX+b,.025,frame,d+.027);
  }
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
  const floor=harambee?harambeeDeckBase(ground)+harambeeDeckRise:studyBase(ground)+studyRise;
  const spring=Math.min(top-.65,base+(harambee?4.6:4.3)),peak=spring+f.len*.19,offset=harambee?-1.28:-.61;
  f.rect(0,f.len,floor-.38,spring,white,offset);
  if(harambee){
    // College's 2018 reunion photograph shows matching diamond sashes on
    // either side of the door; its 2022 close view shows the paneled door. The
    // exact stations and active entry are not established, so these are
    // visual details on the existing wall and do not move the mapped portal.
    const t=f.len/2,doorW=1.22,lo=floor+.04,head=lo+2.46,d=offset+.025;
    f.rect(t-doorW/2-.10,t+doorW/2+.10,lo,head,white,d);
    f.rect(t-doorW/2+.09,t+doorW/2-.09,lo+.15,head-.12,'#d6d2c3',d+.012);
    f.rect(t-doorW/2+.17,t+doorW/2-.17,lo+.24,head-.20,'#ebe8da',d+.023);
    f.rect(t-doorW*.34,t-doorW*.29,lo+1.00,lo+1.08,'#6e6658',d+.035);
    f.rect(t-doorW/2+.08,t+doorW/2-.08,head+.06,head+.34,glass,d+.014);
    diamondSash(f,t-1.90,lo+.15,.62,2.10,white,d);
    diamondSash(f,t+1.90,lo+.15,.62,2.10,white,d);
  }else {
    // The photographed doors are visual details; the mapped entry remains on the side.
    const t=f.len/2,d=offset+.025,lo=floor+.04;
    f.rect(t-1.10,t+1.10,lo,lo+2.85,white,d);
    f.rect(t-.95,t+.95,lo+.09,lo+2.65,'#c5bea9',d+.012);
    for(const x of [t-.475,t+.475]){
      f.rect(x-.36,x+.36,lo+.48,lo+1.96,glass,d+.025);
      f.rect(x-.05,x+.05,lo+.97,lo+1.05,'#766c57',d+.035);
    }
    f.rect(t-.95,t+.95,lo+2.16,lo+2.65,glass,d+.025);
    for(const x of [t-.32,t+.32])f.rect(x-.025,x+.025,lo+2.16,lo+2.65,white,d+.04);
  }
  for(let j=0;j<n;j++){
    const x=harambee?f.len*(.07+j*.86/3):f.len/2+(j?1.38:-1.38);
    const r=harambee?.21:.17,depth=harambee?.03:-.28;
    ring(batch,f,x,depth,floor,spring-.20,r,r*.78,white);
    ring(batch,f,x,depth,floor,floor+.18,r*1.38,r*1.12,limestone);
    ring(batch,f,x,depth,spring-.25,spring,r*1.04,r*1.42,white);
  }
  if(!harambee){
    // Square outer piers and the deep layered entablature frame the close-set
    // round door columns in the College photograph. Return the edges into the
    // recessed wall so the trim reads in an oblique view.
    const box=(l,r,lo,hi,back,front,tone)=>{
      f.rect(l,r,lo,hi,tone,front);
      for(const x of [l,r])batch.quad(f.p(x,lo,back),f.p(x,lo,front),f.p(x,hi,front),f.p(x,hi,back),tone);
      batch.quad(f.p(l,hi,back),f.p(r,hi,back),f.p(r,hi,front),f.p(l,hi,front),tone);
    };
    for(const [l,r] of [[0,.64],[f.len-.64,f.len]]){
      box(l,r,floor,spring,-.61,0,white);
      box(l-.06,r+.06,floor,floor+.16,-.61,.02,limestone);
      box(l-.06,r+.06,spring-.27,spring,-.61,.02,limestone);
    }
    const t=f.len/2;
    for(const [l,r] of [[t-1.18,t-1.05],[t+1.05,t+1.18]])box(l,r,floor+.02,floor+2.88,-.61,-.48,white);
    box(t-1.18,t+1.18,floor+2.78,floor+2.96,-.61,-.46,white);
    for(const [lo,hi,d,tone] of [[spring-.48,spring-.30,-.12,white],[spring-.30,spring-.13,-.04,limestone],[spring-.13,spring+.02,0,white]])box(-.08,f.len+.08,lo,hi,-.61,d,tone);
  }
  for(const [l,h,d,color] of [[spring-.06,spring+.19,.12,limestone],[spring+.19,spring+.31,.19,white]])f.rect(-.16,f.len+.16,l,h,color,d);
  f.tri(-.14,spring+.29,f.len+.14,spring+.29,f.len/2,peak+.19,white,.13);
  f.beam(-.27,spring+.22,f.len/2,peak+.25,.16,limestone,.24);
  f.beam(f.len/2,peak+.25,f.len+.27,spring+.22,.16,limestone,.24);
  if(harambee)addHarambeeEntry(batch,ground);
  else { addStudyEntry(batch,ground); addStudySouthPorch(batch,ground); plants(f,batch,ground,[[-.85,1.5,.8,.8],[f.len+.8,1.5,.85,.8]]); }
}
function musicHall(f,bricks,trim,roofs,ground){
  const mid=f.len/2,q=f.p(mid,0),floor=ground(q[0],q[2]);
  const {eave}=billingsRoof,brick='#aa705c',stone='#b98b76',slate='#67717a';
  // The towers and the centre bay between them rise clear of the 44.3 m main eave to one cornice.
  const shoulder=Math.max(eave,floor+9.6)+.13,centre=2.44;
  {
    const l=f.len*.345,r=f.len*.665,lo=eave-.05;
    bricks.quad(f.p(l,lo,.01),f.p(r,lo,.01),f.p(r,shoulder,.01),f.p(l,shoulder,.01),brick,
      [[l/3.5,lo/3.5],[r/3.5,lo/3.5],[r/3.5,shoulder/3.5],[l/3.5,shoulder/3.5]]);
    f.rect(l,r,shoulder-.3,shoulder-.15,stone,.12);
    // The third-storey sash over the door stands in line with the towers' top tier.
    const y=floor+7.03,sill=seatedSill(ground,y,y+1.67,f.p(mid-.57,y),f.p(mid+.57,y));
    if(sill!==null)sash(f,mid,sill,1.13,y+1.67-sill,'#b28a74',.09,2,2);
  }
  // The photograph shows three full gables and two lower attic windows. The centre gable stands
  // on the tower cornice; the outer gables and dormers are shaped, swelling out over a short
  // kneeler and drawing in to a pointed finial. Return each cap into the main roof so its
  // silhouette also reads side-on.
  for(const [position,half,rise,curved] of [
    [.095,2.33,3.36,true],[.245,1.03,1.50,true],[.5,centre,4.22,false],
    [.755,1.03,1.50,true],[.905,2.33,3.36,true],
  ]){
    const x=f.len*position,front=.28,base=curved?eave-.12:shoulder,back=rise/.92+.20;
    const profile=curved?[[1.07,0],[1.07,.07],[1,.09],[.9,.25],[.76,.38],[.6,.5],[.42,.64],[.26,.77],[.14,.87],[.07,.94],[.03,1],[0,1.08]]:[[1,0],[0,1]];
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
    const w=half<1.1?.80:1.20,h=half<1.1?1.35:2.05,sill=curved?base-.65:base+.2;
    sash(f,x,sill,w,h,stone,front+.10,2,3);
    f.rect(x-w*.60,x+w*.60,sill-.13,sill+.03,'#a57765',front+.17);
  }
  for(const u of [.345,.665]){
    // The round towers carry three tiers and rise clear of the 44.3 m main eave to their own cornice.
    const x=f.len*u,r=1.76,centerDepth=.16;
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
      // Two sash a tier face the lawn, as in the College photograph and the 2017 panorama.
      for(const angle of [-.36,.36]){
        const panel=(delta,h,offset)=>f.p(x+(r+offset)*Math.sin(angle+delta),h,centerDepth+(r+offset)*Math.cos(angle+delta));
        const pane=(w,lo,hi,c,off)=>trim.quad(panel(-w,lo,off),panel(w,lo,off),panel(w,hi,off),panel(-w,hi,off),c);
        pane(.245,y-.08,y+1.91,stone,.07);
        pane(.196,y,y+1.78,'#637278',.10);
        pane(.15,y+1.21,y+1.26,stone,.115);
      }
    }
  }
  arch(f,trim,mid,floor+.08,2.34,3.45,'#986954',.32);
}
// Billings front sash, as [fraction along the front, row]. The College photograph shows one column
// under each of the four outer gables and dormers, two storeys of sash with the gable or dormer window
// as its third; the centre column over the door has two more under its gable window. The towers
// carry their own three tiers. Rows stand 3.01 m apart from 0.67 m, as in the photograph; the
// centre's third sash stands over the 44.3 m main eave, on the wall that rises to the tower cornice.
export const billingsFront=[[.095,0],[.095,1],[.245,0],[.245,1],[.5,1],[.755,0],[.755,1],[.905,0],[.905,1]];
function schneiderWestRoof(f,bricks,trim,roofs,ground){
  const {eave,ridge,halfWidth}=schneiderRoof;
  const pitch=(ridge-eave)/halfWidth,slate='#73777a';
  const roof=(u,y,inset)=>f.p(u,y,-inset);
  // The approach photograph and the 2012 panorama from the west show three brick gables
  // interrupting this eave, the north one narrower. Each roof returns into the main slope at
  // the height of its crest.
  for(const [center,half,rise] of [[15.1,2.2,3.25],[22.4,2.25,3.25],[27.4,1.7,3.0]]){
    const peak=eave+rise,left=center-half,right=center+half;
    bricks.tri(f.p(left,eave-.03),f.p(right,eave-.03),f.p(center,peak),'#ad6f59',[[0,0],[2*half/3.5,0],[half/3.5,rise/3.5]]);
    for(const side of [left,right]){
      f.beam(side,eave,center,peak,.15,'#7d8e80',.11);
      roofs.tri(f.p(side,eave,.10),f.p(center,peak,.10),roof(center,peak,rise/pitch+.18),slate);
    }
    const q=f.p(center,0),base=ground(q[0],q[2])+1.11;
    arch(f,trim,center,base,half<2?2.2:2.9,eave+rise*.53-base,'#aa7c68');
  }
  schneiderSouthBlock(f,bricks,trim,roofs,ground,slate);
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
// Schneider's west and south sash, as [station, width]: the College photograph and the 2012
// panoramas show one window each side of the north gable, four narrow sash on the two-storey
// south end, and two pairs on the south front either side of its chimney gable.
export const schneiderSash={west:[[1.6,.55],[2.8,.55],[4.0,.55],[5.2,.55],[24.95,1.13],[29.8,1.13]],south:[[1.4,.8],[2.8,.8],[12.1,.8],[13.9,.8]]};
export const schneiderBlock={center:9.7,half:2.9,rise:2.7};
// The 2012 panorama from the west shows the south end of the west wall as a two-storey block. Its
// gable stands on the block's eave, about 2 m over the main one, and is lit by an oculus; under it
// are four narrow sash a storey between brick piers.
function schneiderSouthBlock(f,bricks,trim,roofs,ground,slate){
  const {ridge,halfWidth,block}=schneiderRoof,{center:c,half,rise}=schneiderBlock,brick='#ad6f59';
  const pitch=(ridge-block.eave)/halfWidth,l=c-half,r=c+half,top=block.eave,peak=top+rise,q=f.p(c,0),floor=ground(q[0],q[2]);
  shapedGable(f,bricks,roofs,c,half,top,rise,pitch,slate);
  f.rect(l,r,top-.14,top,'#aa7c68',.06);
  f.rect(l,r,floor+3.3,floor+3.42,'#aa7c68',.06);
  const oculus=top+rise*.42;
  for(let i=0;i<8;i++){
    const at=(j,rr,d)=>f.p(c+rr*Math.cos(j*Math.PI/4),oculus+rr*Math.sin(j*Math.PI/4),d);
    trim.tri(f.p(c,oculus,.05),at(i,.42,.05),at(i+1,.42,.05),'#58666b');
    trim.quad(at(i,.42,.07),at(i,.6,.07),at(i+1,.6,.07),at(i+1,.42,.07),'#aa7c68');
  }
  for(const x of [c-1.5,c-.5,c+.5,c+1.5])for(const [lo,h] of [[.7,1.7],[3.7,2.0]]){
    const y=floor+lo,sill=seatedSill(ground,y,y+h,f.p(x-.28,y),f.p(x+.28,y));
    if(sill!==null)sash(f,x,sill,.55,y+h-sill,'#b28a74',.09,1,2);
  }
}
// Schneider's east wall (edge 5, measured from its north end). No street photograph reaches it; Google Earth 3D (2022)
// from the east, (42.2909774, -71.3052936, heading 289, tilt 55), shows three small brick cross-gables about 6 m apart
// on the low range, each over one tall arched window, a pair of windows and a single between them, and at the south
// block a broad gable with four small upper lights over a white flat porch. The 2021 survey places the gables' crests
// near 4.7, 11.3 and 18.0 m and the broad gable's at 28.5 m, about 49 m high, with the porch roof near 41 m.
// The same view shows two small square roof lights in the slope just above the eave, one between each pair of
// gables, over the pair and the single window: about 0.85 m across, framed dark, near 14.1 and 7.8 m.
export const schneiderEast={gables:[4.7,11.3,18.0],half:1.8,rise:3.6,pair:14.65,single:8.0,kept:[2.07,22.7,26.9,31.0],
  south:{center:28.5,half:3.5},porch:{from:21.0,to:32.0,depth:1.6,height:41.1},roofLights:{at:[14.1,7.8],size:.85,up:.6}};
function schneiderEastWall(f,bricks,trim,roofs,ground){
  const {eave,ridge,halfWidth,block}=schneiderRoof,slate='#73777a',E=schneiderEast;
  for(const c of E.gables){
    shapedGable(f,bricks,roofs,c,E.half,eave,E.rise,(ridge-eave)/halfWidth,slate);
    const q=f.p(c,0),base=ground(q[0],q[2])+1.11;
    arch(f,trim,c,base,2.0,eave+E.rise*.5-base,'#aa7c68');
  }
  const {center,half}=E.south,rise=ridge-block.eave;
  shapedGable(f,bricks,roofs,center,half,block.eave,rise,rise/halfWidth,slate);
  for(const u of [-1.35,-.45,.45,1.35])sash(f,center+u,block.eave-1.25,.6,.95,'#b28a74',.09,1,2);
  // The low windows: the photographed pair and single between the gables, and the old stations kept where the
  // mesh shows nothing (the north end behind trees, the south block's ground floor under the porch).
  for(const x of [E.pair-.62,E.pair+.62,E.single,...E.kept]){
    const q=f.p(x,0),y=ground(q[0],q[2])+.75,h=1.67,sill=seatedSill(ground,y,y+h,f.p(x-.48,y),f.p(x+.48,y));
    if(sill!==null)sash(f,x,sill,.95,y+h-sill,'#b28a74',.09,2,2);
  }
  // Each roof light lies in the slope, a frame with its glass a little proud of the slates.
  const pitch=(ridge-eave)/halfWidth,run=1/Math.hypot(1,pitch),{size,up}=E.roofLights;
  const slope=(u,along,lift)=>f.p(u,eave+(along*run)*pitch+lift,-along*run);
  for(const c of E.roofLights.at){
    const box=(half,a0,a1,lift,tone)=>roofs.quad(slope(c-half,a0,lift),slope(c+half,a0,lift),slope(c+half,a1,lift),slope(c-half,a1,lift),tone);
    box(size/2,up,up+size,.07,'#3f4544');
    box(size/2-.09,up+.09,up+size-.09,.1,'#8a9ea2');
  }
  const {from,to,depth,height}=E.porch;
  trim.quad(f.p(from,height,0),f.p(to,height,0),f.p(to,height,depth),f.p(from,height,depth),'#eceae2');
  f.rect(from,to,height-.32,height,'#f2f1ea',depth);
  for(const u of [from,to])trim.quad(f.p(u,height-.32,0),f.p(u,height-.32,depth),f.p(u,height,depth),f.p(u,height,0),'#e4e2d9');
}
// A brick gable standing on the face at `top`, its roof returned into a slope of `pitch`.
function shapedGable(f,bricks,roofs,c,half,top,rise,pitch,slate){
  const l=c-half,r=c+half,peak=top+rise,brick='#ad6f59';
  bricks.tri(f.p(l,top-.03,.01),f.p(r,top-.03,.01),f.p(c,peak,.01),brick,[[l/3.5,top/3.5],[r/3.5,top/3.5],[c/3.5,peak/3.5]]);
  for(const side of [l,r]){
    f.beam(side,top,c,peak,.15,'#7d8e80',.11);
    roofs.tri(f.p(side,top,.10),f.p(c,peak,.10),f.p(c,peak,-rise/pitch-.18),slate);
  }
}
// The 2012 panorama from the south-west shows the south front two storeys high under the hip:
// two sash at each end of the upper floor, and between them a chimney gable with an arched
// window each side of the stack.
export const schneiderSouth={upper:[1.7,3.2,12.4,14.0],arched:[5.5,9.6],gable:{center:7.7,half:3.4,rise:3.3}};
function schneiderSouthFront(f,bricks,trim,roofs,ground,slate){
  const {ridge,halfWidth,block}=schneiderRoof,pitch=(ridge-block.eave)/halfWidth;
  const {center:c,half,rise}=schneiderSouth.gable,q=f.p(f.len/2,0),floor=ground(q[0],q[2]);
  shapedGable(f,bricks,roofs,c,half,block.eave,rise,pitch,slate);
  const brick='#a8654f',w=.5,front=.38,lo=floor+3.2,hi=block.eave+rise+1.4;
  trim.quad(f.p(c-w,lo,front),f.p(c+w,lo,front),f.p(c+w,hi,front),f.p(c-w,hi,front),brick);
  for(const side of [c-w,c+w])trim.quad(f.p(side,lo,0),f.p(side,lo,front),f.p(side,hi,front),f.p(side,hi,0),'#9c5c48');
  trim.quad(f.p(c-w,hi,0),f.p(c+w,hi,0),f.p(c+w,hi,front),f.p(c-w,hi,front),'#7b4a3b');
  for(const x of schneiderSouth.upper){
    const y=floor+4.5;if(y+1.55<=block.eave-.17)sash(f,x,y,.8,1.55,'#b28a74',.09,1,2);
  }
  for(const x of schneiderSouth.arched){
    const y=floor+4.5,h=1.9,r=.42;
    sash(f,x,y,.84,h,'#b28a74',.09,1,2);
    for(let i=0;i<6;i++){
      const at=j=>f.p(x+r*Math.cos(j*Math.PI/6),y+h+r*Math.sin(j*Math.PI/6),.104);
      trim.tri(f.p(x,y+h,.104),at(i),at(i+1),'#58666b');
    }
  }
}
// The College Club's main block, as the July 2022 panorama from the drive shows its east front:
// a concrete frame between brick end piers, the upper storey carried forward over a recessed,
// glazed ground floor, three bays of curtain glazing behind a balcony rail, and a brick panel
// with the door in the middle bay below. Heights are fractions of the measured wall.
export const clubFront={pier:.9,column:.6,slab:[.33,.39],rail:.5,fascia:.86,reach:.95,lights:4,tiers:3};
// The August 2020 panorama from the lake lawn shows the west front built the same way, its ground
// floor glazed doors in all three bays.
// The College Club wing's lower north annex: the 2021 survey puts its flat roof at 42.8 m, 0.45 m under the
// wing's, over the last 3 m of the wing; the 2022 Google Earth top view shows two skylights on it, a small one
// and a larger one, toward its west end.
const clubAnnexSkylights=[[3.3,.8],[8.0,1.4]];
function clubAnnexRoof(f,trim){
  for(const [t,w] of clubAnnexSkylights){
    const d=-1.5,lo=42.8,hi=lo+.3,c=[[t-w/2,d-w/2],[t+w/2,d-w/2],[t+w/2,d+w/2],[t-w/2,d+w/2]];
    for(let k=0;k<4;k++){const [a,b]=[c[k],c[(k+1)%4]];trim.quad(f.p(a[0],lo,a[1]),f.p(b[0],lo,b[1]),f.p(b[0],hi,b[1]),f.p(a[0],hi,a[1]),'#c9ccc8');}
    trim.quad(...c.map(([x,y])=>f.p(x,hi,y)),'#9fb3b8');
  }
}
function clubMainFront(f,trim,base,top,glazedMiddle=false){
  const {len}=f,{pier,column,slab,rail,fascia,reach,lights,tiers}=clubFront,h=top-base;
  const concrete='#cfcbc1',frame='#33383a',brick='#9a5f4e';
  const box=(l,r,lo,hi,d,tone)=>{
    trim.quad(f.p(l,lo,d),f.p(r,lo,d),f.p(r,hi,d),f.p(l,hi,d),tone);
    trim.quad(f.p(l,lo,0),f.p(l,lo,d),f.p(l,hi,d),f.p(l,hi,0),tone);
    trim.quad(f.p(r,lo,d),f.p(r,lo,0),f.p(r,hi,0),f.p(r,hi,d),tone);
    trim.quad(f.p(l,lo,0),f.p(r,lo,0),f.p(r,lo,d),f.p(l,lo,d),tone);
  };
  const bay=(len-2*pier-2*column)/3,bays=[0,1,2].map(k=>pier+k*(bay+column));
  const floor=base+h*slab[0],deck=base+h*slab[1],head=base+h*fascia;
  // Below the slab the piers and columns stand within half a metre of the outline a visitor meets.
  for(const [l,r] of [[0,pier],[len-pier,len]]){box(l,r,base-.1,floor,.45,brick);box(l,r,floor,top,reach,brick);}
  for(const k of [1,2]){const l=bays[k]-column;box(l,bays[k],base-.1,floor,.45,concrete);box(l,bays[k],floor,head,reach-.05,concrete);}
  box(pier,len-pier,floor,deck,reach,concrete);
  box(pier,len-pier,head,top,reach+.05,concrete);
  for(const [k,l] of bays.entries()){
    const r=l+bay;
    // Upper storey: one curtain wall a bay, in four lights and three tiers.
    f.rect(l,r,deck,head,glass,reach-.12);
    for(let j=1;j<lights;j++){const x=l+j*bay/lights;f.rect(x-.035,x+.035,deck,head,frame,reach-.1);}
    for(let j=1;j<tiers;j++){const y=deck+j*(head-deck)/tiers;f.rect(l,r,y-.03,y+.03,frame,reach-.1);}
    for(const y of [deck+rail-.05,deck+.08])f.rect(l,r,y,y+.05,frame,reach-.02);
    // Ground floor, set back under the slab: glazing in the outer bays, the door in the middle.
    if(k===1&&!glazedMiddle){
      const x=l+bay*.32;
      f.rect(x-.95,x+.95,base,base+2.3,frame,.06);
      f.rect(x-.88,x-.03,base+.03,base+2.23,glass,.075);f.rect(x+.03,x+.88,base+.03,base+2.23,glass,.075);
    }else{
      f.rect(l,r,base+.15,floor-.12,glass,.06);
      for(let j=1;j<lights;j++){const x=l+j*bay/lights;f.rect(x-.035,x+.035,base+.15,floor-.12,frame,.08);}
    }
  }
}
// Wellesley Historical Commission inventory WEL.97 identifies this roof
// as the relocated Hunnewell School. Dorin's Winter 2013 Fiske House image
// shows pale siding below a patterned shingle mansard and a shallow dark cap.
// North wall: the 2012 Central Street panorama places the east two columns 1.4 and 3.6 m from the
// east corner; a tree hides the third, kept on that spacing at 6.0 m, and the regular ones beyond.
// The west end's landing sash sits 2.4 m over the ground.
const fiskeNorth={cornice:53.7,mansardFrom:56.5,landing:2.4,
  columns:(len,n)=>[...Array.from({length:n-2},(_,i)=>(i+.5)*len/n).filter(x=>x<len-7.4),...[6.0,3.6,1.4].map(d=>len-d)]};
// The east block's north face rises behind the one-storey north projection, along the surveyed
// step from the projection roof (about 51.5 m) to the block's 59.5 m eave. The same panorama shows
// it with two upper sashes, each under a dormer in the block's mansard, about 1.0 and 3.3 m from its west
// end; the January 2013 gate photograph shows one more column on the return seen from the east.
export const fiskeEastBlockNorth={from:[499.0,-260.0],to:[507.3,-260.8],sill:52.1,cornice:55.60,eave:59.5,
  columns:[1.0,3.3,5.6]};
function fiskeEastBlockFace(f,trim){
  const {sill,cornice,eave,columns}=fiskeEastBlockNorth,{len}=f;
  for(let h=sill-.35;h<cornice-.03;h+=.23)f.rect(0,len,h,h+.023,'#bebfa9',.023);
  trim.quad(f.p(0,cornice,.34),f.p(len,cornice,.34),f.p(len,eave-.06,.035),f.p(0,eave-.06,.035),'#b5a596');
  f.beam(0,eave-.06,len,eave-.06,.14,'#555a59',.082);
  f.rect(0,len,cornice-.20,cornice+.035,'#d6d7c8',.38);
  f.rect(0,len,cornice-.055,cornice+.07,'#eff0df',.40);
  for(let t=0;t<1;t+=.10){
    const h=cornice+(eave-.06-cornice)*t,d=.348-.305*t;
    trim.quad(f.p(0,h,d),f.p(len,h,d),f.p(len,h+.031,d),f.p(0,h+.031,d),'#998d82');
  }
  for(const x of columns){
    sash(f,x,sill,1.03,1.55,'#e7e7da',.07,2,2);
    sash(f,x,cornice+.31,.84,1.66,'#d4d5c8',.36,1,2);
    f.rect(x-.54,x+.54,cornice+.24,cornice+.32,'#e7e7da',.38);
  }
}
// The middle range's south wall, standing behind the one-storey entry projection on edge 8. Google Earth 3D (2022)
// from the south shows it like the north side of the same range: a shingled mansard with five dormers over a row
// of second-floor sash, here five. The survey puts that wall about 3 m behind the projection's front, the
// projection's flat roof near 50.9 m and the range's eave at 57.2 m.
export const fiskeMiddle={edge:8,inset:2.95,from:1.1,to:15.1,roof:50.9,eave:57.2,bays:5};
function fiskeMiddleRange(face,sign,trim){
  const {inset,from,to,roof,eave,bays}=fiskeMiddle,{cornice}=fiskeNorth;
  const a=face.p(from,0,-inset),b=face.p(to,0,-inset),f=facade([a[0],a[2]],[b[0],b[2]],sign,trim),len=f.len;
  for(let h=roof+.05;h<cornice-.03;h+=.23)f.rect(0,len,h,h+.023,'#bebfa9',.023);
  f.rect(0,len,roof-.05,cornice,'#dddcc2',.01);
  trim.quad(f.p(0,cornice,.34),f.p(len,cornice,.34),f.p(len,eave,.035),f.p(0,eave,.035),'#b5a596');
  f.beam(0,eave,len,eave,.14,'#555a59',.082);
  f.rect(0,len,cornice-.20,cornice+.035,'#d6d7c8',.38);f.rect(0,len,cornice-.055,cornice+.07,'#eff0df',.40);
  for(let t=0;t<1;t+=.2){const h=cornice+(eave-cornice)*t,d=.348-.305*t;trim.quad(f.p(0,h,d),f.p(len,h,d),f.p(len,h+.031,d),f.p(0,h+.031,d),'#998d82');}
  for(let k=0;k<bays;k++){
    const x=(k+.5)*len/bays;
    sash(f,x,roof+.4,1.03,Math.min(1.55,cornice-roof-.6),'#e7e7da',.07,2,2);
    sash(f,x,cornice+.31,.84,Math.min(1.66,eave-cornice-.52),'#d4d5c8',.36,1,2);
    f.rect(x-.54,x+.54,cornice+.24,cornice+.32,'#e7e7da',.38);
  }
}
function fiskeWing(f,edge,ground,topAt,trim){
  const {len}=f,q=f.p(len/2,0),base=ground(q[0],q[2]);
  // July 2017 campus-side ground view shows an exposed gray foundation
  // below the clapboards. Height is approximate; basement openings are
  // omitted because foliage and perspective do not fix their stations.
  if(edge===5){
    const sections=Math.ceil(len/2);
    for(let i=0;i<sections;i++){
      const a=len*i/sections,b=len*(i+1)/sections;
      const y=t=>{const p=f.p(t,0);return ground(p[0],p[2]);};
      const ya=y(a),yb=y(b);
      trim.quad(f.p(a,ya-.05,.055),f.p(b,yb-.05,.055),f.p(b,yb+.37,.055),f.p(a,ya+.37,.055),'#898982');
    }
  }
  // September 2012 Central Street panorama: the north wall's taller range (survey eave 57.2 m)
  // carries the same shingled mansard over a cornice near 53.7 m, three dormers over three
  // closely set upper sashes at its east end; the lower west range keeps plain walls.
  const north=edge===0,mansard=north||[3,4,5,6,7].includes(edge),cornice=north?fiskeNorth.cornice:55.60;
  const minTop=north?fiskeNorth.mansardFrom:cornice+.20;
  const eave=s=>{const v=f.p(s,0);return topAt(v[0],v[2],base+5);};
  const sectionCount=Math.max(1,Math.ceil(len/2.3));
  const tops=Array.from({length:sectionCount+1},(_,j)=>eave(len*j/sectionCount)-.06);
  // One strip per full-width siding course. Only the courses intersecting
  // an irregular eave need shorter runs.
  const commonTop=Math.min(...tops,mansard?cornice:Infinity);
  let firstPartial=base+.25;
  while(firstPartial<commonTop-.03){f.rect(0,len,firstPartial,firstPartial+.023,'#bebfa9',.023);firstPartial+=.23;}
  let corniceStart=0;
  for(let j=0;j<sectionCount;j++){
    const l=j*len/sectionCount,r=(j+1)*len/sectionCount;
    const hl=tops[j],hr=tops[j+1],shingled=mansard&&Math.min(hl,hr)>=minTop;
    const wallTop=Math.min(hl,hr,shingled?cornice:Infinity);
    for(let h=firstPartial;h<wallTop-.03;h+=.23)
      f.rect(l,r,h,h+.023,'#bebfa9',.023);
    if(!shingled){corniceStart=r;continue;}
    trim.quad(f.p(l,cornice,.34),f.p(r,cornice,.34),f.p(r,hr,.035),f.p(l,hl,.035),'#b5a596');
    f.beam(l,hl,r,hr,.14,'#555a59',.082);
    // The two level strips can span adjoining sections of the same wall.
    if(j+1===sectionCount||tops[j+2]<minTop){
      f.rect(corniceStart,r,cornice-.20,cornice+.035,'#d6d7c8',.38);
      f.rect(corniceStart,r,cornice-.055,cornice+.07,'#eff0df',.40);
    }
    // Offset alternating shingle courses along the slope, following the
    // surveyed eaves at both ends even where a roof return crosses the face.
    for(let t=0;t<1;t+=.10){
      const h0=cornice+(hl-cornice)*t,h1=cornice+(hr-cornice)*t,d=.348-.305*t;
      trim.quad(f.p(l,h0,d),f.p(r,h1,d),f.p(r,h1+.031,d),f.p(l,h0+.031,d),'#998d82');
    }
  }
  // The 2013 photograph from the Central Street gate shows the east face of the mansard block
  // three bays wide: three dormers over three upper sashes, the chimney beside the north dormer.
  const n=edge===5?3:Math.floor(len/3.65);
  const columns=north?fiskeNorth.columns(len,n):Array.from({length:n},(_,i)=>(i+.5)*len/n);
  // The west end of the west ell shows one small sash at the stair landing and a blank upper storey.
  if(edge===11){sash(f,len/2,base+fiskeNorth.landing,1.03,1.2,'#e7e7da',.07,2,2);return;}
  for(const [k,x] of columns.entries()){
    const top=eave(x),limit=mansard&&top>=minTop?Math.min(cornice,top):top;
    // Google Earth 3D (2022) from the south: the east block's south face has its centre bay paired.
    const pair=edge===6&&k===1?[x-.66,x+.66]:[x];
    for(let y=base+.67;y+1.55<limit-.14;y+=3.48)for(const u of pair)sash(f,u,y,1.03,1.55,'#e7e7da',.07,2,2);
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

// The July 2017 panoramas from the west and south show the parking structure clad in a dark brown
// screen of vertical rods, with narrow open bands at each deck and no pale posts or edges.
const garageScreen={wall:'#30251f',edge:'#4e3d35',rail:'#57453c',post:'#45362f',slats:['#5c463d','#644d43']};
function garage(f,trim,ground,top,entry=false,screen=null){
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
  if(entry){
    // Two ground photographs show smoked reddish glazing with slender silver
    // horizontal divisions, rather than the generic slatted parking screen.
    // The dark vertical recess is visual only; it is not a mapped doorway.
    rect(0,f.len,base,top-.12,'#3c3433',.08);
    const glassTop=top-.16;
    for(let y=garageEntry.lintel;y<glassTop;y+=.78){
      const hi=Math.min(y+.73,glassTop);
      f.rect(0,f.len,y,hi,(Math.round((y-garageEntry.lintel)/.78)%2?'#543a38':'#624442'),.32);
      f.rect(0,f.len,hi-.045,hi,'#aaa9a0',.35);
    }
    for(let t=0;t<f.len;t+=5.3)f.rect(t-.025,t+.025,garageEntry.lintel,glassTop,'#827e76',.36);
    const l=6.3,r=8.6;
    f.rect(l,r,base,glassTop-.14,'#272c2d',.40);
    f.rect(l,l+.14,base,glassTop-.14,'#776c60',.42);
    f.rect(r-.14,r,base,glassTop-.14,'#776c60',.42);
    return;
  }
  rect(0,f.len,base,top-.12,screen?screen.wall:'#444849',.08);
  const decks=Math.max(1,Math.round((top-base)/3.05)),height=(top-base)/decks;
  for(let j=0;j<decks;j++){
    const bottom=base+j*height;
    rect(0,f.len,bottom,bottom+.24,screen?screen.edge:'#9c978a',.18);
    rect(0,f.len,bottom+.46,bottom+.54,screen?screen.rail:'#757d7b',.20);
    for(let t=.5;t<f.len;t+=1.35)rect(t-.026,t+.026,bottom+.22,bottom+.82,screen?screen.rail:'#828a87',.23);
    rect(0,f.len,bottom+.77,bottom+.82,screen?screen.rail:'#9a9e95',.22);
  }
  for(let t=.25;t<f.len;t+=5.5)rect(t-.13,t+.13,base,top,screen?screen.post:'#a19a89',.24);
  // The upper screen is weathered metal, with thin horizontal openings.
  const slats=Math.min(8,Math.floor((top-base)*.32/.36));
  for(let j=0;j<slats;j++)rect(0,f.len,top-.35*(j+1),top-.35*j-.08,
    entry?(j%2?'#63483f':'#705149'):screen?screen.slats[j%2]:(j%2?'#786a5c':'#706458'),.30);
}
// The stair tower on the garage's west wall (davis-garage-stair.js): weathering steel round recessed glass,
// in panes about 0.9 m high, under a flat roof; a shallow glazed bay beside it holds the door.
function garageStairTower(trim,ground){
  const {from,to,depth,roof,bay,frame,bayFrame,pane,door}=garageStair;
  const rust='#4f3327',reveal='#36231b',glassTone='#2f3a3c',bar='#242624';
  const glazed=(f,l,r,lo,hi,d,mullions)=>{
    f.rect(l,r,lo,hi,glassTone,d);
    for(let y=hi-pane;y>lo+.25;y-=pane)f.rect(l,r,y-.035,y+.035,bar,d+.015);
    const n=mullions?Math.max(1,Math.round((r-l)/1.3)):1;
    for(let k=1;k<n;k++){const x=l+k*(r-l)/n;f.rect(x-.03,x+.03,lo,hi,bar,d+.015);}
  };
  for(const {kind,run:[t0,d0,t1,d1]} of garageStairFaces){
    const A=garageStairPoint(t0,d0),B=garageStairPoint(t1,d1);
    const C=kind.startsWith('bay')?garageStairPoint((bay.from+from)/2,bay.depth/2-.1):garageStairPoint((from+to)/2,depth/2);
    // Draw each face outward, away from the part of the tower it closes.
    let f=facade(A,B,1,trim);
    const out=f.p(f.len/2,0,1);
    if(Math.hypot(out[0]-C[0],out[2]-C[1])<Math.hypot((A[0]+B[0])/2-C[0],(A[1]+B[1])/2-C[1]))f=facade(A,B,-1,trim);
    const len=f.len,lo=Math.min(ground(...A),ground(...B))-.15;
    if(kind==='west'){
      // A deep steel frame round one tall opening, its glass set back 0.4 m.
      const {side,head}=frame,sill=lo+.3,top=roof-head,rec=.4;
      f.rect(0,side,lo,roof,rust,0);f.rect(len-side,len,lo,roof,rust,0);
      f.rect(side,len-side,top,roof,rust,0);f.rect(side,len-side,lo,sill,rust,0);
      for(const x of [side,len-side])trim.quad(f.p(x,sill,0),f.p(x,sill,-rec),f.p(x,top,-rec),f.p(x,top,0),reveal);
      for(const y of [sill,top])trim.quad(f.p(side,y,0),f.p(len-side,y,0),f.p(len-side,y,-rec),f.p(side,y,-rec),reveal);
      glazed(f,side,len-side,sill,top,-rec,false);
    }else if(kind==='south'||kind==='north'){
      // Glass along the side, with the frame's steel return at the west corner and a slim post at the back.
      const corner=kind==='south'?[len-frame.corner,len]:[0,frame.corner],back=kind==='south'?[0,.15]:[len-.15,len];
      const [l,r]=kind==='south'?[back[1],corner[0]]:[corner[1],back[0]];
      for(const [x0,x1] of [corner,back])f.rect(x0,x1,lo,roof,rust,0);
      f.rect(l,r,roof-frame.head,roof,rust,0);f.rect(l,r,lo,lo+.3,rust,0);
      glazed(f,l,r,lo+.3,roof-frame.head,0,true);
    }else if(kind==='bay'){
      // A slimmer frame, glass in the same panes, and the door at its foot.
      const {side,head}=bayFrame,mid=len/2;
      f.rect(0,side,lo,roof,rust,0);f.rect(len-side,len,lo,roof,rust,0);f.rect(side,len-side,roof-head,roof,rust,0);
      glazed(f,side,len-side,lo+.15,roof-head,0,false);
      f.rect(mid-door.width/2-.07,mid+door.width/2+.07,lo,lo+.15+door.height+.07,'#77736b',.03);
      f.rect(mid-door.width/2,mid+door.width/2,lo+.15,lo+.15+door.height,'#1d2324',.045);
      f.rect(mid+door.width/2-.16,mid+door.width/2-.12,lo+1.05,lo+1.35,'#a7a59d',.06);
    }else f.rect(0,len,lo,roof,rust,0);
  }
  const top=(t0,t1,d)=>{const p=[[t0,-.1],[t1,-.1],[t1,d],[t0,d]].map(([t,dd])=>{const [x,z]=garageStairPoint(t,dd);return [x,roof,z];});trim.quad(...p,'#8f8b82');};
  top(from,to,depth);top(bay.from,from,bay.depth);
}
// July 2017 panorama from the south lot: the Campus Police front carries the same smoked reddish
// glass bands as the garage entry beside it, with the sign over a dark door recess near its west
// end and an open steel frame toward the east. Stations in metres from the east corner.
export const policeFront={face:2,door:[8.1,9.4],frame:[2.0,5.0],band:.78};
function policeSouthFront(f,ground,top){
  const {door,frame,band}=policeFront,base=ground(...[f.p(f.len/2,0)[0],f.p(f.len/2,0)[2]])-.13;
  if(top<base+2.1)return;
  const glassTop=top-.16,spans=[[0,frame[0]],[frame[1],door[0]],[door[1],f.len]];
  f.rect(0,f.len,base,top-.12,'#3c3433',.08);
  for(const [l,r] of spans){
    for(let y=base+.3,k=0;y<glassTop;y+=band,k++){
      const hi=Math.min(y+band-.05,glassTop);
      f.rect(l,r,y,hi,k%2?'#543a38':'#624442',.32);
      f.rect(l,r,hi-.045,hi,'#aaa9a0',.35);
    }
    for(let t=l;t<=r+.01;t+=(r-l)/Math.max(1,Math.round((r-l)/1.3)))f.rect(t-.025,t+.025,base+.3,glassTop,'#827e76',.36);
  }
  const [l,r]=door;
  f.rect(l,r,base,base+2.6,'#272c2d',.40);
  for(const x of [l,r-.14])f.rect(x,x+.14,base,base+2.6,'#776c60',.42);
  for(const x of [frame[0],(frame[0]+frame[1])/2,frame[1]])f.rect(x-.09,x+.09,base,top-.12,'#4a3530',.38);
  for(const y of [base+2.9,top-.5])f.rect(frame[0],frame[1],y-.07,y+.07,'#4a3530',.38);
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
        trim.part('sheltered').quad(floor(a,d),floor(b,d),floor(b,next),floor(a,next),'#777974');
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
      trim.part('pavement').quad(floor(l+(r-l)*u,d),floor(l+(r-l)*v,d),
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
  // The two ground photographs also show a dark louvered roof tower to the
  // right of the bays. Its dimensions are approximate; no source pixels used.
  const towerLeft=4.2,towerRight=9.6,front=-2.1,back=-5.2,lo=51.0,hi=54.1;
  for(const t of [towerLeft,towerRight]){
    trim.quad(p(t,front,lo),p(t,back,lo),p(t,back,hi),p(t,front,hi),'#343a39');
  }
  trim.quad(p(towerLeft,front,lo),p(towerRight,front,lo),p(towerRight,front,hi),p(towerLeft,front,hi),'#303738');
  for(let y=lo+.25;y<hi-.12;y+=.39){
    trim.quad(p(towerLeft,front+.035,y),p(towerRight,front+.035,y),p(towerRight,front+.035,y+.12),p(towerLeft,front+.035,y+.12),'#89918a');
    trim.quad(p(towerRight+.035,front,y),p(towerRight+.035,back,y),p(towerRight+.035,back,y+.12),p(towerRight+.035,front,y+.12),'#79817c');
  }
  trim.quad(p(towerLeft-.18,front+.15,hi),p(towerRight+.18,front+.15,hi),p(towerRight+.18,back-.15,hi),p(towerLeft-.18,back-.15,hi),'#747871');
  // The photographed control arm occupies the left vehicle lane; the right
  // lane remains open for entering and leaving the deck on foot.
  const armStart=divider+.45,armEnd=end-.9,d=.55;
  for(let t=armStart;t<armEnd;t+=.85){
    const r=Math.min(armEnd,t+.85),c=Math.floor((t-armStart)/.85)%2?'#a84f46':'#e4ded0';
    trim.quad(p(t,d,ground(...garageEntryPoint(t,d))+.94),p(r,d,ground(...garageEntryPoint(r,d))+.94),
      p(r,d,ground(...garageEntryPoint(r,d))+1.02),p(t,d,ground(...garageEntryPoint(t,d))+1.02),c);
  }
}
// College campus-map photograph, square on to the east front. The 3.43 m
// arcade spacing spans about 69 pixels; the pediment spans 335 and rises 79.
function alumnae(f,trim,ground,bricks,roofs,brick){
  const mid=f.len/2,q=f.p(mid,0),y=ground(q[0],q[2]);
  const half=8.4,base=y+13.25,apex=base+3.95,back=8.5;
  const disc=(x,cy,rx,ry,tone,d,from=0,to=2*Math.PI,n=10)=>{
    for(let i=0;i<n;i++){
      const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n;
      trim.tri(f.p(x,cy,d),f.p(x+rx*Math.cos(a),cy+ry*Math.sin(a),d),f.p(x+rx*Math.cos(b),cy+ry*Math.sin(b),d),tone);
    }
  };
  const panel=(l,r,lo,hi,d)=>{
    bricks.quad(f.p(l,lo,d),f.p(r,lo,d),f.p(r,hi,d),f.p(l,hi,d),brick,
      [[0,0],[(r-l)/3.5,0],[(r-l)/3.5,(hi-lo)/3.5],[0,(hi-lo)/3.5]]);
  };
  const course=(l,r,h,d)=>f.rect(l,r,y+h-.07,y+h+.07,pale,d);
  // Three tiers continue horizontally across the two outer wings; the site
  // falls along this face. Use the shared facade datum for their sashes.
  for(const side of [-1,1]){
    const x=mid+side*12.15;
    for(const sill of [.85,5.30,8.90])sash(f,x,y+sill,1.33,1.94,pale,.11,2,3);
    course(x-2.85,x+2.85,4.9,.14);
  }
  for(const u of [-1,0,1]){
    const x=mid+u*3.43;
    // The glazed double doors fill the arch under a semicircular transom.
    const spring=y+3.20,radius=1.24;
    f.rect(x-radius-.17,x+radius+.17,y+.06,spring,pale,.20);
    f.rect(x-radius,x+radius,y+.11,spring,'#516752',.22);
    for(const offset of [-.55,.55]){
      const cx=x+offset;
      f.rect(cx-.42,cx+.42,y+.40,y+2.94,glass,.24);
      f.rect(cx-.024,cx+.024,y+.40,y+2.94,'#607460',.26);
      for(const h of [1.12,1.86,2.59])f.rect(cx-.42,cx+.42,y+h,y+h+.036,'#607460',.26);
    }
    f.rect(x-radius,x+radius,spring-.08,spring,pale,.24);
    for(let j=0;j<8;j++){
      const rim=(i,r)=>f.p(x+r*Math.cos(i*Math.PI/8),spring+r*Math.sin(i*Math.PI/8),.22);
      trim.tri(f.p(x,spring,.22),rim(j,radius),rim(j+1,radius),'#536463');
      trim.quad(rim(j,radius),rim(j,radius+.17),rim(j+1,radius+.17),rim(j+1,radius),pale);
    }
  }
  course(mid-5.6,mid+5.6,4.96,.36);
  course(mid-5.6,mid+5.6,5.98,.36);
  for(let x=mid-5.48;x<mid+5.5;x+=.53)f.rect(x-.06,x+.06,y+5.03,y+5.93,pale,.33);

  panel(mid-half,mid+half,y+5.05,base,.05);
  for(const u of [-1,0,1]){
    const x=mid+u*3.13,w=1.84,out=.39,lo=y+5.26,hi=y+8.82,l=x-w/2-.13,r=x+w/2+.13;
    for(const side of [l,r])trim.quad(f.p(side,lo,.06),f.p(side,lo,out),f.p(side,hi,out),f.p(side,hi,.06),limestone);
    sash(f,x,lo,w,hi-lo,pale,out,3,4);
    f.rect(l,r,y+7.02,y+7.16,pale,out+.04);
    if(u)f.tri(l-.14,hi+.10,r+.14,hi+.10,x,hi+.63,pale,out+.04);
    else disc(x,hi+.10,(r-l)/2+.14,.52,pale,out+.04,0,Math.PI,12);
    course(l-.14,r+.14,8.9,out+.07);
    sash(f,x,y+11.15,1.17,1.22,pale,.12,2,2);
  }
  disc(mid,y+12.67,.34,.34,pale,.14);
  disc(mid,y+12.67,.20,.20,'#435254',.16);
  course(mid-half,mid+half,10.63,.17);
  course(mid-half-.20,mid+half+.20,13.25,.21);

  // The small pediments and checkerboard stonework crown two brick pavilions,
  // each a full window bay wide, rather than narrow freestanding pinnacles.
  for(const side of [-1,1]){
    const x=mid+side*7.58,l=x-2.13,r=x+2.13,out=.36,top=y+11.28,peak=y+12.36;
    const [px,,pz]=f.p(x,0),foot=ground(px,pz)-.20;
    panel(l,r,foot,top,out);
    for(const edge of [l,r])bricks.quad(f.p(edge,foot,.03),f.p(edge,foot,out),f.p(edge,top,out),f.p(edge,top,.03),brick);
    f.tri(l,top,r,top,x,peak,brick,out);
    for(const edge of [l,r]){
      trim.quad(f.p(edge,top,out),f.p(x,peak,out),f.p(x,peak,-.14),f.p(edge,top,-.14),limestone);
      f.beam(edge,top,x,peak,.18,pale,out+.03);
      f.rect(edge-.13,edge+.13,foot,top,limestone,out+.02);
      for(let h=y+5.24;h+.38<top;h+=1.06)f.rect(edge-.20,edge+.20,h,h+.38,pale,out+.04);
      f.rect(edge-.23,edge+.23,y+.36,y+4.74,pale,out+.03);
    }
    for(let row=0;row<2;row++)for(let col=-3;col<=3;col++){
      const dx=(col+(row%2)*.5)*.51;
      if((Math.abs(col)+row)%2===0 && Math.abs(dx)+.18<2.05-row*.62)
        f.rect(x+dx-.18,x+dx+.18,top+row*.29,top+row*.29+.27,pale,out+.04);
    }
    course(l-.12,r+.12,4.96,out+.08);
    course(l-.12,r+.12,11.28,out+.08);
    for(const sill of [5.9,8.68])sash(f,x,y+sill,1.26,1.59,pale,out+.07,2,3);
  }
  const rise=apex-base;
  bricks.tri(f.p(mid-half,base,.05),f.p(mid+half,base,.05),f.p(mid,apex,.05),brick,[[0,0],[2*half/3.5,0],[half/3.5,rise/3.5]]);
  for(let row=0,cy=base+.38;cy<apex-.22;cy+=.56,row++){
    const width=half*(apex-cy-.24)/rise;
    for(let i=-7;i<=7;i++){
      const dx=(i+row%2*.5)*1.22;
      if(Math.abs(dx)+.30>width || (Math.abs(dx)<1.06 && cy>apex-3.10))continue;
      const cx=mid+dx;
      trim.quad(f.p(cx-.18,cy,.08),f.p(cx,cy-.16,.08),f.p(cx+.18,cy,.08),f.p(cx,cy+.16,.08),'#835344');
    }
  }
  for(const side of [-1,1]){
    const edge=mid+side*half;
    f.beam(edge,base,mid,apex,.22,pale,.15);
    trim.quad(f.p(edge,base,.15),f.p(mid,apex,.15),f.p(mid,apex,-.2),f.p(edge,base,-.2),limestone);
    roofs.quad(f.p(edge,base,-.17),f.p(mid,apex,-.17),f.p(mid,apex,-back),f.p(edge,base,-back),'#777975');
  }
  // Silhouette of the pale carved shield in the gable field.
  const cy=apex-2.0;
  f.rect(mid-.78,mid+.78,cy-.38,cy+.69,pale,.12);
  disc(mid,cy-.35,.78,.61,pale,.12,Math.PI,2*Math.PI);
  disc(mid,cy+.60,.31,.45,limestone,.14);
  disc(mid,cy,.51,.65,limestone,.15);
  addAlumnaeClimbers(f,trim,y);
  plants(f,trim,ground,[[mid-9.5,.97,.76,.6],[mid+9.5,.95,.83,.72]]);
}
// Ground views from the Hay lawn show a vertical stack of glazed arches,
// pedimented mullioned sashes and circular windows on the south elevation.
function alumnaeHayWall(f,trim,base,top){
  const first=hayFaceStations[0],last=hayFaceStations.at(-1),sill=base+.025;
  const cornice=Math.min(top-.08,base+13.22),oculus=Math.min(cornice-.94,base+11.68);
  f.rect(first-2,last+2,base+4.20,base+4.37,limestone,.112);
  f.rect(first-2,last+2,cornice-.05,cornice+.06,limestone,.115);
  function circle(x,y,r,color,d){
    const rim=Array.from({length:8},(_,i)=>f.p(x+r*Math.cos(i*Math.PI/4),y+r*Math.sin(i*Math.PI/4),d));
    for(let i=1;i<rim.length-1;i++)trim.tri(rim[0],rim[i],rim[i+1],color);
  }
  for(const x of hayFaceStations){
    const spring=sill+2.28,radius=1.25;
    // Two pale door stiles and a fanlight over the glazed double leaf.
    f.rect(x-radius-.17,x+radius+.17,sill,spring,pale,.098);
    f.rect(x-radius,x+radius,sill,spring-.055,dark,.104);
    f.rect(x-.047,x+.047,sill,spring,pale,.108);
    for(let i=0;i<6;i++){
      const point=(j,r,d)=>f.p(x+r*Math.cos(j*Math.PI/6),spring+r*Math.sin(j*Math.PI/6),d);
      trim.tri(f.p(x,spring,.104),point(i,radius,.104),point(i+1,radius,.104),glass);
      trim.quad(point(i,radius,.113),point(i,radius+.17,.113),point(i+1,radius+.17,.113),point(i+1,radius,.113),pale);
    }
    for(const side of [-1,1])f.tri(x-.027,spring,x+.027,spring,x+side*.67,spring+1.03,pale,.118);
    sash(f,x,base+5.23,1.94,3.53,pale,.105,3,2);
    f.tri(x-1.20,base+8.94,x+1.20,base+8.94,x,base+9.46,limestone,.114);
    circle(x,oculus,.69,pale,.108);circle(x,oculus,.515,'#536367',.116);
  }
  for(const x of [2.0,4.6,f.len-4.6,f.len-2.0]){
    for(const y of [.72,4.77,8.26])f.rect(x-.60,x+.60,base+y,base+y+1.74,glass,.104);
  }
}
// Alumnae Hall west wall, in metres north from its south-west corner. The September 2012 Street
// View from the valley drive (pano -IV3SdTECzKKTu-k1Aq_ww, heading 92) shows the stage-house gable
// over the north 16.8 m: three arched French doors and one small two-light window at the foot, a
// single balconied door over the middle arch, then blank brick crossed by stone bands up to the
// rake. The south end is the three-storey wing, one window wide. Stations are read from that one
// oblique view and may be a metre out; a tree hides the north end of the gable's ground floor.
// July 2017 panorama from the north drive: the north face of the north-west block has one
// three-light stone-framed window on the ground floor and, above it, a two-light window and two
// single lights; the brick over them is blank to the cornice. [station, sill, width, height, lights]
export const acornsGable={face:8,from:.16,to:.84,sill:1.85,height:.5,lights:6};
export const alumnaeNorthWest=[[4.93,1,2.3,2.0,3],[7.36,5,1.3,1.45,2],[4.28,5,.7,1.45,1],[2.52,5,.7,1.45,1]];
export const alumnaeWest={gable:5.8,arches:[11.45,15.2,18.95],small:7.5,wing:2.9,
  bands:[[0,4.92],[0,12.1],[5.8,15.2]],
  wingSashes:[[1.1,2.0,1.6,2],[5.7,2.0,.78,1],[9.4,1.6,.72,1]]};
function alumnaeWestWall(f,trim,ground,eave){
  const {gable,arches,small,wing,bands,wingSashes}=alumnaeWest,len=f.len;
  const groundAt=t=>{const [x,,z]=f.p(t,0);return ground(x,z);},base=groundAt(len/2);
  const pane=(x,lo,w,h,cols,rows,d=.1)=>{
    const sill=seatedSill(ground,lo,lo+h,f.p(x-w/2,lo),f.p(x+w/2,lo));
    if(sill!==null)sash(f,x,sill,w,lo+h-sill,pale,d,cols,rows);
  };
  // Each band runs only where the surveyed wall stands over it.
  const clear=(t,y)=>{const [x,,z]=f.p(t,0);return eave(x,z,y)>y+.3;};
  for(const [from,h] of bands){
    const y=base+h;let start=null;
    const steps=Math.ceil((len-from)/.5);
    for(let k=0;k<=steps;k++){
      const u=Math.min(from+k*.5,len),ok=clear(u,y);
      if(ok&&start===null)start=u;
      if(start!==null&&(!ok||u>=len)){if(u>start)f.rect(start,u,y-.08,y+.12,limestone,.11);start=null;}
    }
  }
  for(const [sill,h,w,cols] of wingSashes)pane(wing,base+sill,w,h,cols,cols>1?3:2);
  pane(small,groundAt(small)+1.1,1.3,1.3,2,2);
  for(const x of arches){
    const floor=groundAt(x)+.03,radius=.85,spring=floor+2.65;
    f.rect(x-radius-.17,x+radius+.17,floor,spring,pale,.098);
    f.rect(x-radius,x+radius,floor,spring,dark,.104);
    for(const side of [-1,1])pane(x+side*.42,floor+.38,.7,spring-floor-.45,2,4,.105);
    for(let i=0;i<6;i++){
      const point=(j,r,d)=>f.p(x+r*Math.cos(j*Math.PI/6),spring+r*Math.sin(j*Math.PI/6),d);
      trim.tri(f.p(x,spring,.104),point(i,radius,.104),point(i+1,radius,.104),glass);
      trim.quad(point(i,radius,.113),point(i,radius+.17,.113),point(i+1,radius+.17,.113),point(i+1,radius,.113),pale);
    }
  }
  // The balconied door over the middle arch, with a shallow iron rail.
  const door=arches[1],sill=base+5.4,rail='#2f3332';
  pane(door,sill,1.15,2.9,2,4);
  f.rect(door-.78,door+.78,sill-.16,sill-.02,limestone,.36);
  for(const y of [sill+.02,sill+.9])f.rect(door-.74,door+.74,y,y+.04,rail,.40);
  for(let x=door-.7;x<=door+.71;x+=.14)f.rect(x-.012,x+.012,sill,sill+.92,rail,.40);
}
// Distribution Center road (north) wall, in metres from its north-west corner. The College's
// September 2024 campus-map photograph looks west along it from the main entrance: tall
// dark-framed windows with obscured upper lights between brick piers, a blank run of brick and
// two glazed doors under flat metal canopies. Both canopies also show in the 2025 state aerial.
// Windows are [centre, width, lower lights, upper lights]; doors are [centre, width, mullions].
// A September 2012 panorama from the road at the east end shows the same windows from 33.6 m
// to the corner: six, the last two paired. Neither view sees 27 to 33.6 m, left plain.
export const distributionSides={6:{count:6},2:{count:3},7:{blankTo:18.5}};
export const distributionRoad={seen:48.2,sill:1.15,bar:2.5,head:4.1,
  windows:[[2,1.8,2,1],[7.2,1.8,2,1],[10.4,1.6,2,1],[13.4,2.75,3,2],[19,2.2,3,1],[25.5,2.2,3,1],
    [34.6,1.9,3,1],[36.6,1.9,3,1],[38.85,1.5,2,1],[41.65,1.7,3,1],[44,1.8,3,1],[46.55,1.9,3,1]],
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
// 2022 Google Earth 3D from the west (42.2947387,-71.3144592, heading 76, tilt 45): the south half of the west wall
// (edge 7, measured north from its south corner) is blank brick but for a door under a small hood about 14.5 m up,
// and a loading dock at the south corner under a sloping canopy, about 6 m wide. Stations are scaled off the mesh, ±1.5 m.
export const distributionWest={door:{x:14.5,w:1.0,h:2.15},dock:{from:.4,to:6.4,door:[3.4,3.0,3.0],reach:2.2}};
function distributionWestWall(f,trim,ground,base,top){
  const {door,dock}=distributionWest,at=x=>{const q=f.p(x,0);return ground(q[0],q[2]);};
  {const {x,w,h}=door,l=x-w/2,r=x+w/2,floor=Math.min(base,at(x))+.02;
    f.rect(l-.08,r+.08,floor-.04,floor+h+.08,'#5f5a52',.09);f.rect(l,r,floor,floor+h,'#6e7573',.1);
    f.rect(r-.16,r-.1,floor+.95,floor+1.05,'#c9c7bd',.12);
    const y=Math.min(floor+h+.45,top-.25);
    trim.quad(f.p(l-.35,y,0),f.p(r+.35,y,0),f.p(r+.35,y-.12,.85),f.p(l-.35,y-.12,.85),'#7f8683');
    f.rect(l-.35,r+.35,y-.2,y-.12,'#6d7471',.85);}
  {const [x,w,h]=dock.door,l=x-w/2,r=x+w/2,floor=at(x)+.02;
    f.rect(l-.1,r+.1,floor-.05,floor+h+.1,'#5f5a52',.09);f.rect(l,r,floor,floor+h,'#a3a59c',.1);
    for(let y=floor+.6;y<floor+h-.05;y+=.6)f.rect(l,r,y-.012,y+.012,'#8b8d85',.11);
    const y=Math.min(floor+h+.75,top-.25);
    trim.quad(f.p(dock.from,y,0),f.p(dock.to,y,0),f.p(dock.to,y-.35,dock.reach),f.p(dock.from,y-.35,dock.reach),'#8c938f');
    f.rect(dock.from,dock.to,y-.5,y-.35,'#737a77',dock.reach);
    for(const x2 of [dock.from,dock.to])trim.quad(f.p(x2,y,0),f.p(x2,y-.35,dock.reach),f.p(x2,y-.5,dock.reach),f.p(x2,y-.15,0),'#737a77');}
}
export function createCampusPublicExteriors(geo,ground,{bricks,trim,roofs},scene){
  const keyed=new Map([...studies].filter(([i])=>geo.buildings[i]).map(([i,v])=>[geo.buildings[i],v]));
  return building=>{
    const style=keyed.get(building);if(!style||!building.roofSurvey)return false;
    const [kind,color]=style;
    if(kind==='plant')building=physicalPlantFootprint(building);
    const poly=building.poly;
    const measured=building.roofSurvey;
    const survey=kind==='fiske'?fiskeRoofSurvey(measured):kind==='children'?childrensCenterRoof(measured):kind==='music'&&!measured.cleaned?schneiderRoofSurvey(measured,poly):measured;
    if(kind==='boat'){addButlerExterior(ground,trim,roofs,scene);return true;}
    if(kind==='golf'){addGolfPorch(ground,trim,roofs);return true;}
    const sign=Math.sign(poly.reduce((sum,[x,z],i)=>{const q=poly[(i+1)%poly.length];return sum+x*q[1]-z*q[0];},0));
    const eaves=surveyEaves(survey),wall=brickKinds.has(kind)?bricks:trim;
    const faces=poly.map((a,i)=>facade(a,poly[(i+1)%poly.length],sign,trim));
    if(kind==='carriage'){addFrenchCarriageHouse(building,ground,trim,roofs,faces);return true;}
    const portico=kind==='harambee'?4:kind==='study'?5:-1;
    const wallRings=kind==='music'?survey.edges:[survey.edges[0]];
    const shellSpans=wallRings.flatMap(ring=>ring.map((n,j,ids)=>{
      const id=ids[(j+1)%ids.length],vertex=k=>[survey.v[k*3]/10,survey.v[k*3+1]/10,survey.v[k*3+2]/10];
      return [vertex(n),vertex(id)];
    }));
    const northFace=kind==='alumnae'?faces[alumnaeNorth.face]:null;
    const northLintel=northFace?alumnaeNorthFloor(northFace,ground)+alumnaeNorth.height:0;
    for(const [a,b] of shellSpans){
      const nearEdge=f=>{
        const q=f.p(f.len/2,0),dx=b[0]+a[0]-q[0]*2,dz=b[2]+a[2]-q[2]*2,p=f.p(0,0),n=f.p(0,0,1),ux=(q[0]-p[0])*2/f.len,uz=(q[2]-p[2])*2/f.len;
        return Math.abs(dx*(n[0]-p[0])+dz*(n[2]-p[2]))<.36&&Math.abs(dx*ux+dz*uz)<=f.len+.3;
      };
      if(portico>=0&&nearEdge(faces[portico]))continue;
      const entry=kind==='garage'&&nearEdge(faces[garageEntry.face]),north=northFace&&nearEdge(northFace);
      const f=north?northFace:faces[garageEntry.face],origin=f.p(0,0),axis=f.p(1,0),ux=axis[0]-origin[0],uz=axis[2]-origin[2];
      const ta=(a[0]-origin[0])*ux+(a[2]-origin[2])*uz,tb=(b[0]-origin[0])*ux+(b[2]-origin[2])*uz;
      const splits=[0,1];
      const cut=entry?garageEntry:north?alumnaeNorth:null;
      if(cut&&Math.abs(tb-ta)>.001)for(const edge of [cut.start,cut.end]){
        const u=(edge-ta)/(tb-ta);if(u>0&&u<1)splits.push(u);
      }
      splits.sort((u,v)=>u-v);
      for(let i=1;i<splits.length;i++){
        const interpolate=u=>a.map((value,j)=>value+(b[j]-value)*u),p=interpolate(splits[i-1]),q=interpolate(splits[i]);
        const midpoint=(ta+tb)*.5+(splits[i-1]+splits[i]-1)*(tb-ta)*.5;
        const open=cut&&midpoint>=cut.start&&midpoint<=cut.end;
        const lintel=entry?garageEntry.lintel:northLintel;
        const lowP=[p[0],open?(north?Math.min(lintel,p[1]):lintel):ground(p[0],p[2])-.19,p[2]];
        const lowQ=[q[0],open?(north?Math.min(lintel,q[1]):lintel):ground(q[0],q[2])-.19,q[2]];
        const len=Math.hypot(p[0]-q[0],p[2]-q[2]);
        wall.quad(lowP,lowQ,q,p,color,[[0,0],[len/3.5,0],[len/3.5,(q[1]-lowQ[1])/3.5],[0,(p[1]-lowP[1])/3.5]]);
      }
    }
    addSurveyRoof(roofs,survey,kind==='music'?'#62676d':kind==='fiske'?'#696967':'#777975',{wall,color});
    for(const [i,f] of faces.entries()){
      const {len}=f,q=f.p(len/2,0),base=ground(q[0],q[2]),top=eaves(q[0],q[2],base+4);
      if(kind==='children'&&(i===22||i===23))continue;
      if(kind==='plant'&&plantServiceWall(f,i,ground,eaves,trim))continue;
      if(kind==='continuing'){
        const rect=(_batch,l,r,lo,hi,tone,d)=>f.rect(l,r,lo,hi,tone,d);
        const groundAt=t=>{const [x,,z]=f.p(t,0);return ground(x,z);};
        if(continuingEducationFront(i,f.p,rect,len,groundAt,trim))continue;
      }
      if(kind==='fiske'){
        if(i===0)fiskeEastBlockFace(facade(fiskeEastBlockNorth.from,fiskeEastBlockNorth.to,sign,trim),trim);
        if(i===fiskeMiddle.edge)fiskeMiddleRange(f,sign,trim);
        fiskeWing(f,i,ground,eaves,trim);continue;
      }
      if(i===portico){classical(f,trim,ground,top,kind);continue;}
      if(kind==='harambee'&&i===2){
        // The College ground view shows the same tall patterned sash on the
        // visible right wing. Its exact station is estimated at mid-wall.
        diamondSash(f,len/2,harambeeDeckBase(ground)+harambeeDeckRise+.19,.62,2.10,'#ebe8da',.09);
        continue;
      }
      if(kind==='police'&&i===policeFront.face){policeSouthFront(f,ground,top);continue;}
      if(kind==='garage'||kind==='police'){garage(f,trim,ground,top,kind==='garage'&&i===garageEntry.face,kind==='garage'?garageScreen:null);continue;}
      if(kind==='alumnae'&&i===alumnaeNorth.face){addAlumnaeNorthPortico(f,ground,trim,bricks,color,scene);continue;}
      if(kind==='alumnae'&&i===8){alumnaeHayWall(f,trim,base,top);continue;}
      if(kind==='alumnae'&&i===9){alumnaeWestWall(f,trim,ground,eaves);continue;}
      if(kind==='alumnae'&&i===12){
        for(const [x,lo,w,h,cols] of alumnaeNorthWest){
          const y=base+lo,sill=seatedSill(ground,y,y+h,f.p(x-w/2,y),f.p(x+w/2,y));
          if(sill!==null)sash(f,x,sill,w,y+h-sill,pale,.11,cols,3);
        }
        continue;
      }
      if(len<3.2||(kind==='alumnae'&&i===3))continue;
      if(kind==='study'){
        // The July 2017 campus-walk panorama shows tall classroom sash on the main floor, an upper sash
        // over a many-light lower one, from about 0.9 m over the portico floor nearly to the cornice.
        // The 1989 form records a basement; it is lit only where the ground falls away below the floor.
        const floor=studyBase(ground)+studyRise,n=Math.max(1,Math.floor(len/4.01)),w=1.8;
        for(let k=0;k<n;k++)for(const [lo,hi,rows] of [[floor+.9,Math.min(floor+4.2,top-.2),4],[floor-1.75,floor-.65,2]]){
          const x=(k+.5)*len/n;
          if(hi-lo<.9)continue;
          const sill=seatedSill(ground,lo,hi,f.p(x-w/2,lo),f.p(x+w/2,lo));
          if(sill!==null)sash(f,x,sill,w,hi-sill,pale,.09,2,rows);
        }
        continue;
      }
      if(kind==='club'&&(i===3||i===9)){clubMainFront(f,trim,base,top,i===9);continue;}
      if(kind==='club'&&(i===0||i===1||i===11)){
        // The July 2022 Street View from the drive shows the north wing's east wall with two tiers
        // of separately framed white sash, low ground-floor sills, rather than a ribbon. The August 2020
        // lake-lawn panorama shows its west wall the same way. The wing runs 3 m further north than first
        // mapped (2022 Google Earth top view); the east wall keeps its five photographed sashes per tier
        // spread along it, and the west wall gains a sixth on the added length. The 2021 survey carries the
        // wing's lower north annex 1.4 m further; that end of the west wall was not seen, so it stays at six.
        // The annex's north wall was not seen either: it keeps the four bays it had, in the wing's two tiers.
        const n=i===1?5:i===0?4:6,w=1.25;
        for(let k=0;k<n;k++)for(const [lo,h] of [[.45,1.5],[3.2,1.8]]){
          const x=(k+.5)*len/n,y=base+lo;
          if(y+h>top-.17)continue;
          const sill=seatedSill(ground,y,y+h,f.p(x-w/2,y),f.p(x+w/2,y));
          if(sill!==null)sash(f,x,sill,w,y+h-sill,'#ece9df',.09,2,2);
        }
        continue;
      }
      if(kind==='music'&&i===5){schneiderEastWall(f,bricks,trim,roofs,ground);continue;}
      if(kind==='music'&&(i===6||i===7)){
        for(const [x,w] of i===6?schneiderSash.south:schneiderSash.west){
          const y=base+(w<1?.75:.67),h=w<1?(i===6?1.9:1.7):1.67;
          if(y+h>top-.17)continue;
          const sill=seatedSill(ground,y,y+h,f.p(x-w/2,y),f.p(x+w/2,y));
          if(sill!==null)sash(f,x,sill,w,y+h-sill,'#b28a74',.09,w<1?1:2,2);
        }
        continue;
      }
      if(kind==='acorns'&&i===acornsGable.face){
        // July 2017 panorama from the south-east path: the lakeside gable end is blank brick under
        // one band of small lights tucked beneath the eave line, with a louvre in the gable above.
        const {from,to,sill,height,lights}=acornsGable,y=base+sill;
        sash(f,len*(from+to)/2,y,len*(to-from),Math.min(height,top-y-.12),pale,.09,lights,1);
        continue;
      }
      // 2022 Google Earth 3D, Distribution Center from the south and west: the main south wall (edge 6) has a row of six
      // tall windows and the short south wall east of building 106 (edge 2) three; the south half of the west wall (edge 7)
      // is blank brick beside a door and a loading dock, its north half hidden by a tree.
      const sides=kind==='distribution'?distributionSides[i]:kind==='children'&&i===childrensEastDeck.face?{count:childrensEastDeck.openings}:undefined;
      const spacing=kind==='club'?3.20:kind==='distribution'?5.5:4.01,count=sides?.count??Math.floor(len/spacing);
      // Alumnae Hall's wings stand three storeys of about 4 m; the College photograph of the east
      // front puts their sills near 1.0, 5.0 and 8.6 m over the lawn.
      const storey=kind==='alumnae'?4:3.1,firstSill=kind==='alumnae'?1:.67;
      const levels=kind==='alumnae'?3:Math.max(1,Math.floor((top-base-.05)/(kind==='music'?3.01:3.17)));
      const road=kind==='distribution'&&i===0;
      if(road)distributionRoadWall(f,trim,ground,base);
      if(kind==='distribution'&&i===7)distributionWestWall(f,trim,ground,base,top);
      const slots=kind==='music'&&i===0?billingsFront.map(([u,j])=>[u*len,j]):
        Array.from({length:count*levels},(_,k)=>[(Math.floor(k/levels)+.5)*len/count,k%levels]);
      for(const [x,j] of slots){
        if(kind==='acorns'&&i===11&&x<4.5)continue;
        if(road&&x<distributionRoad.seen+1.4)continue;
        if(sides?.blankTo&&x<sides.blankTo)continue;
        const w=kind==='club'?len/count-.21:kind==='distribution'?2.75:kind==='acorns'?2.28:kind==='alumnae'?1.33:1.13;
        // A sloping wall top (a gable end, a hip's skirt) is lower at some windows than at mid-wall; each head stays under it.
        const under=Math.min(top,...[x-w/2,x,x+w/2].map(t=>{const p=f.p(t,0);return eaves(p[0],p[2],top);}));
        const y=base+firstSill+j*storey,h=Math.min(kind==='club'?2.24:kind==='alumnae'?1.94:1.67,under-y-.17);
        const sill=h>(kind==='alumnae'?1.2:.55)?seatedSill(ground,y,y+h,f.p(x-w/2,y),f.p(x+w/2,y)):null;
        if(sill!==null)sash(f,x,sill,w,y+h-sill,kind==='music'?'#b28a74':kind==='plant'?'#766a5e':pale,.09,kind==='club'?3:2,kind==='alumnae'?3:2);
      }
    }
    if(kind==='children'){
      addChildrensCenterPorch(trim,ground);
      addChildrensEastDeck(trim,ground);
    }
    if(kind==='plant'){
      addPlantYard(bricks,trim,ground);
      const end=plantBlockEnd(building);
      plantBlockEndWall(facade(end.from,end.to,-1,trim),end,sash);
    }
    if(kind==='garage'){garagePocket(trim,ground);garageStairTower(trim,ground);}
    if(kind==='alumnae')alumnae(faces[3],trim,ground,bricks,roofs,color);
    if(kind==='music'){
      for(const face of survey.gableFaces){
        const [a,b,c]=face.map(id=>survey.v.slice(id*3,id*3+3).map(v=>v/10));
        const width=Math.hypot(a[0]-b[0],a[2]-b[2])/3.5;
        bricks.tri(a,b,c,color,[[0,0],[width,0],[width/2,(c[1]-a[1])/3.5]]);
      }
      musicHall(faces[0],bricks,trim,roofs,ground);
      schneiderWestRoof(faces[7],bricks,trim,roofs,ground);
      schneiderSouthFront(faces[6],bricks,trim,roofs,ground,'#73777a');
      addSchneiderEntry(faces[7],trim,ground);
    }
    if(kind==='club')clubAnnexRoof(faces[0],trim);
    if(kind==='acorns')addAcornsLakeside(faces[11],ground,trim,roofs);
    return true;
  };
}
