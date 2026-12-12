// Slater: College campus map and Wellesley Historical Commission, Agora House
// (2016, Town Document 42745). Weaver: College campus map and Aimin Tang's
// 2025 street photograph. Simpson: WCW Research & Action Annual Report 2025.
// The 2021 roof is retained on the original cottage. The north half of the
// shared survey predates the replacement health center completed in 2025.
import {lowestGround,seatedSill} from './landscape-kit.js';
import {addSurveyRoof,surveyEaves} from './survey-roof.js';
import {addCottageRoof,addKaoExterior,cottageWall} from './kao-center-exterior.js';
import {weaverEntry} from './weaver-entry-site.js';
import {createSlaterEntry,slaterEntry,slaterColumns,slaterRails} from './slater-entry-site.js';
import {createSimpsonPorch,simpsonPorch,simpsonStairBands,simpsonStairFoot,simpsonWalkRows} from './simpson-porch-site.js';

const weaverWall='#b4c1b1';
const cream='#e4ded0', warmWhite='#d9d9c9', slate='#797c80', timber='#715746', brick='#ad7566';
const active=new Map([[63,'slater'],[69,'weaver'],[77,'simpson']]);

function makeFace(a,b,orientation,trim,hAt){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),u=dx/len,v=dz/len;
  const p=(x,y,d=0)=>[a[0]+x*u+v*orientation*d,y,a[1]+x*v-u*orientation*d];
  const quad=(q,tone,batch=trim)=>batch.quad(...q.map(pt=>p(...pt)),tone);
  const rect=(l,r,lo,hi,d,tone,batch=trim)=>quad([[l,lo,d],[r,lo,d],[r,hi,d],[l,hi,d]],tone,batch);
  const tri=(l,r,t,tone)=>trim.tri(p(...l),p(...r),p(...t),tone);
  const box=(l,r,lo,hi,back,front,tone,batch=trim)=>{
    rect(l,r,lo,hi,front,tone,batch);
    for(const x of [l,r])quad([[x,lo,back],[x,lo,front],[x,hi,front],[x,hi,back]],tone,batch);
    quad([[l,hi,back],[l,hi,front],[r,hi,front],[r,hi,back]],tone,batch);
    quad([[l,lo,back],[l,lo,front],[r,lo,front],[r,lo,back]],tone,batch);
  };
  const bar=(a,b,w,d,tone)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),ox=-dy*w/(length*2),oy=dx*w/(length*2);
    quad([[a[0]+ox,a[1]+oy,d],[a[0]-ox,a[1]-oy,d],[b[0]-ox,b[1]-oy,d],[b[0]+ox,b[1]+oy,d]],tone);
  };
  return {p,quad,rect,tri,box,bar,len,hAt,trim};
}

function sash(f,x,y,w,h,d,frame=cream,cols=2,rows=4){
  if(f.hAt){const sill=seatedSill(f.hAt,y,y+h,f.p(x-w/2,y),f.p(x+w/2,y));if(sill===null)return;h-=sill-y;y=sill;}
  f.rect(x-w/2-.075,x+w/2+.075,y-.07,y+h+.075,d,frame);
  f.rect(x-w/2,x+w/2,y,y+h,d+.012,'#526766');
  f.rect(x-w/2+.025,x+w/2-.025,y+h*.50,y+h-.025,d+.016,'#819696');
  for(let j=1;j<cols;j++){const c=x-w/2+w*j/cols;f.rect(c-.016,c+.016,y,y+h,d+.025,frame);}
  for(let j=1;j<rows;j++){const c=y+h*j/rows,thickness=j===rows/2?.026:.013;f.rect(x-w/2,x+w/2,c-thickness,c+thickness,d+.026,frame);}
  f.box(x-w/2-.11,x+w/2+.11,y-.115,y-.065,d-.015,d+.065,frame);
}

function fanlight(f,x,y,r,d,tone){
  const n=12;
  for(let j=0;j<n;j++){
    const a=Math.PI*j/n,b=Math.PI*(j+1)/n;
    const at=(v,k)=>[x+k*Math.cos(v),y+k*Math.sin(v),d];
    f.tri([x,y,d],at(a,r),at(b,r),'#718687');
    f.quad([at(a,r),at(a,r+.085),at(b,r+.085),at(b,r)],tone);
  }
  for(let j=1;j<6;j++){const a=j*Math.PI/6;f.bar([x,y],[x+r*Math.cos(a),y+r*Math.sin(a)],.036,d+.025,tone);}
}
function column(f,x,depth,lo,hi,r,tone){
  const levels=[[lo,r*1.29],[lo+.095,r*1.29],[lo+.13,r*.99],[hi-.24,r*.84],[hi-.19,r],[hi-.13,r*1.18],[hi,r*1.18]],n=12;
  for(let j=1;j<levels.length;j++)for(let k=0;k<n;k++){
    const at=(l,c)=>[x+l[1]*Math.cos(c*Math.PI*2/n),l[0],depth+l[1]*Math.sin(c*Math.PI*2/n)];
    f.quad([at(levels[j-1],k),at(levels[j-1],k+1),at(levels[j],k+1),at(levels[j],k)],tone);
  }
}
function gable(f,x,w,y,rise,d,back,infill,edge){
  const l=x-w/2,r=x+w/2;
  f.tri([l,y,d],[r,y,d],[x,y+rise,d],infill);
  for(const a of [l,r]){
    f.quad([[a,y,back],[a,y,d],[x,y+rise,d],[x,y+rise,back]],slate);
    f.bar([a,y],[x,y+rise],.13,d+.028,edge);
  }
  f.box(l,r,y-.13,y+.025,back,d+.09,edge);
}
function entranceDoor(f,x,y,w,h,d,frame,paint,glazed=false){
  f.rect(x-w/2-.12,x+w/2+.12,y,y+h+.14,d,frame);f.rect(x-w/2,x+w/2,y+.025,y+h,d+.012,paint);
  if(glazed)sash(f,x,y+h*.48,w*.71,h*.42,d+.033,paint,2,2);
  else for(const a of [-1,1])for(const [lo,hi]of [[.10,.47],[.52,.88]])f.rect(x+a*w*.22-w*.165,x+a*w*.22+w*.165,y+h*lo,y+h*hi,d+.029,'#684d3d');
  f.rect(x+w*.31,x+w*.37,y+.91,y+1.045,d+.049,'#b59e63');
}
function shrub(f,x,d,y,r,h,seed){
  const base=[],middle=[],n=8,greens=['#65734f','#718157','#546945','#768654'];
  for(let j=0;j<n;j++){
    const a=j*Math.PI*2/n,t=.89+.13*Math.sin(seed+7*j);
    base.push([x+Math.cos(a)*r*.64,y-.20,d+Math.sin(a)*r*.43]);
    middle.push([x+Math.cos(a)*r*t,y+h*(.45+.11*Math.sin(seed+j*4)),d+Math.sin(a)*r*.57*t]);
  }
  for(let j=0;j<n;j++){const k=(j+1)%n,color=greens[(seed+j)%4];f.quad([base[j],base[k],middle[k],middle[j]],color);f.tri(middle[j],middle[k],[x-.1,y+h,d],color);}
}
function cladding(f,lo,top,tone,spacing=.23,offset=.045){
  for(let y=lo+.18;y<top-.13;y+=spacing)f.rect(0,f.len,y,y+.012,offset,tone);
}

function approach(f,x,halfWidth,near,far,tone){
  // Follow the surveyed incline beneath the photographed entrance walk.
  for(let d=near;d<far;d+=1.25){
    const end=Math.min(far,d+1.25);
    f.quad([[x-halfWidth,f.ground(x-halfWidth,d)+.105,d],[x+halfWidth,f.ground(x+halfWidth,d)+.105,d],
      [x+halfWidth,f.ground(x+halfWidth,end)+.105,end],[x-halfWidth,f.ground(x-halfWidth,end)+.105,end]],tone);
  }
}
function slater(f,i,y,top,entry,bricks){
  const front=i===0;
  if(Math.abs(top[0]-top[1])<.5)f.box(0,f.len,Math.min(...top)-.22,Math.min(...top)-.09,-.03,.13,cream);
  if(!front){
    const n=Math.floor(f.len/3.9);for(let j=0;j<n;j++)sash(f,(j+.5)*f.len/n,y+1.03,1.12,2.57,.08,cream,3,5);return;
  }
  const {center:x,deckNorth,stairSouth,deckSouth,deckFront,walkFront,foot,landingBack,board,doorDepth}=slaterEntry;
  const {floor,treads,railTop}=entry,w=5.75,header=floor+5.25;
  const porchWhite='#e9e7de',moulding='#d8d6cc';
  // Two Palladian windows: a tall round-headed light whose arch reaches
  // nearly to the frieze, between narrow sidelights under small entablatures.
  for(const t of [1.84,10.53]){
    sash(f,t,floor+.55,1.05,2.45,.12,cream,3,6);
    fanlight(f,t,floor+3.0,.53,.15,cream);
    for(const k of [-1,1]){
      sash(f,t+k*.93,floor+.58,.44,2.18,.12,cream,1,6);
      f.box(t+k*.93-.33,t+k*.93+.33,floor+2.80,floor+2.94,.02,.18,cream);
    }
    f.box(t-1.32,t+1.32,floor+.40,floor+.49,.02,.18,cream);
  }
  f.rect(x-1.43,x+1.43,floor,floor+3.74,.045,'#b2c7bd');
  for(const side of [-1,1]){
    const p=x+side*1.08;
    f.box(p-.15,p+.15,floor+.14,floor+3.55,.048,.128,porchWhite);
    f.box(p-.19,p+.19,floor,floor+.15,.042,.16,porchWhite);
    f.box(p-.18,p+.18,floor+3.50,floor+3.62,.049,.166,moulding);
  }
  f.box(x-1.31,x+1.31,floor+3.60,floor+3.74,.048,.18,porchWhite);
  f.box(x-1.40,x+1.40,floor+3.73,floor+3.82,.040,.204,porchWhite);
  for(const {s:c,d,radius,square} of slaterColumns){
    if(square){
      const h=radius*.86;
      f.box(c-h-.06,c+h+.06,floor,floor+.22,d-h-.06,d+h+.06,porchWhite);
      f.box(c-h,c+h,floor+.22,header-.42,d-h,d+h,porchWhite);
      f.box(c-h-.04,c+h+.04,header-.62,header-.42,d-h-.04,d+h+.04,moulding);
    }else column(f,c,d,floor,header-.16,radius,porchWhite);
    f.box(c-.30,c+.30,header-.42,header-.33,d-.30,d+.30,moulding);
    f.box(c-.35,c+.35,header-.34,header-.26,d-.35,d+.35,porchWhite);
  }
  f.box(x-w/2,x+w/2,header-.27,header+.03,-.02,2.03,porchWhite);
  gable(f,x,w+.24,header+.035,1.19,2.06,-.10,'#a1b7ad',porchWhite);
  entranceDoor(f,x,floor,1.29,2.55,doorDepth-.012,porchWhite,'#654835');
  sash(f,x,floor+2.60,1.30,.36,.13,porchWhite,4,1);

  // A small, centrally hung lantern with a dark frame and pale glazing.
  const lampDepth=1.03,lampTop=floor+4.36,lampBottom=floor+4.00,metal='#363833';
  f.box(x-.024,x+.024,lampTop+.10,header-.26,lampDepth-.024,lampDepth+.024,metal);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const corner=(j,r,y)=>[x+corners[j%4][0]*r,y,lampDepth+corners[j%4][1]*r];
  for(let j=0;j<4;j++){
    const a=corner(j,.118,lampBottom),b=corner(j+1,.118,lampBottom);
    const c=corner(j+1,.147,lampTop),d=corner(j,.147,lampTop);
    f.quad([a,b,c,d],'#d6cfaf');
    f.tri(corner(j,.167,lampTop),corner(j+1,.167,lampTop),[x,lampTop+.12,lampDepth],metal);
    f.box(a[0]-.014,a[0]+.014,lampBottom,lampTop,a[2]-.014,a[2]+.014,metal);
  }
  f.box(x-.133,x+.133,lampBottom-.03,lampBottom+.018,lampDepth-.133,lampDepth+.133,metal);
  // The timber deck: white skirting boards down to the lawn under grey
  // decking laid along the front, one board to each 0.14 m. A shadow line
  // under each skirting board lets the skirt read as boards, not a plinth.
  // The decking, walk and treads are swept after snow; the white boards are not walked on.
  const skirt='#e2e2dc',seam='#c4c5bd',decking=['#939693','#a2a5a2'],riser='#e8e8e2',swept=f.trim.part('pavement');
  const footing=(l,r,n,m)=>Math.min(...[l,r].flatMap(s=>[n,m].map(d=>f.ground(s,d))))-.12;
  function deck(l,r,n,m){
    const base=footing(l,r,n,m);
    f.box(l,r,base,floor-.03,n,m,skirt);
    for(let h=floor-.03-board;h>base;h-=board)f.box(l-.004,r+.004,h-.014,h,n,m+.004,seam);
    for(let d=n,k=0;d<m-.001;d+=board,k++){
      const e=Math.min(m,d+board);
      f.box(l,r,floor-.03,floor,d,e,decking[k%2],swept);
    }
  }
  deck(deckNorth,stairSouth,landingBack,deckFront);
  // The walk south of the steps, level and then climbing with the lawn past the
  // south corner: the same boards on each run between its stations, and the
  // fascia closing its front, its end and, past the corner, its inner side.
  // Each fascia runs down past the lowest lawn along its own length, so the
  // lawn dipping between two stations leaves no gap under it.
  const lowest=(l,r,d)=>{let low=Infinity;for(let k=0;k<=8;k++)low=Math.min(low,f.ground(l+(r-l)*k/8,d));return low-.12;};
  const skirtDown=(p,q)=>{const low=lowest(p[0],q[0],p[2]);return [[p[0],low,p[2]],[q[0],low,q[2]]];};
  for(let j=1;j<entry.ramp.length;j++){
    const a=entry.ramp[j-1],b=entry.ramp[j];
    for(let d=landingBack,k=0;d<walkFront-.001;d+=board,k++){
      const e=Math.min(walkFront,d+board);
      f.quad([[a.s,a.top,d],[a.s,a.top,e],[b.s,b.top,e],[b.s,b.top,d]],decking[k%2],swept);
    }
    const front=[[a.s,a.top,walkFront],[b.s,b.top,walkFront]];
    const [fa,fb]=skirtDown(front[0],front[1]);f.quad([front[0],fa,fb,front[1]],skirt);
    if(b.s>f.len){
      const l=Math.max(a.s,f.len),inner=[[l,entry.walkTop(l),landingBack],[b.s,b.top,landingBack]];
      const [ia,ib]=skirtDown(inner[0],inner[1]);f.quad([inner[1],ib,ia,inner[0]],skirt);
    }
  }
  const end=entry.ramp.at(-1),ends=[[end.s,end.top,landingBack],[end.s,end.top,walkFront]];
  const endLow=Math.min(f.ground(end.s,landingBack),f.ground(end.s,walkFront),f.ground(end.s,(landingBack+walkFront)/2))-.12;
  f.quad([ends[1],[end.s,endLow,walkFront],[end.s,endLow,landingBack],ends[0]],skirt);
  // Four white risers with grey treads, each tread two boards.
  for(const {back,front,top} of treads){
    f.box(deckNorth,stairSouth,footing(deckNorth,stairSouth,back,foot),top-.03,back,front,riser);
    f.box(deckNorth,stairSouth,top-.03,top,back,(back+front)/2,decking[0],swept);
    f.box(deckNorth,stairSouth,top-.03,top,(back+front)/2,front,decking[1],swept);
  }

  // The brick patio, laid in courses along the front, falls gently from the
  // bottom riser to the lakeside walk. Its sides stand a few centimetres
  // over the graded lawn, rising to the walk's own height where they meet it.
  const {patio}=entry,paver='#a87262',paverEdge='#97624f';
  const courses=([s,y,d])=>[s/2.8,d/2.8];
  for(let i=1;i<patio.length;i++)for(let j=1;j<patio[i].length;j++){
    const p=patio[i-1][j-1],q=patio[i][j-1],r=patio[i][j],w=patio[i-1][j];
    bricks.tri(f.p(...p),f.p(...r),f.p(...q),paver,[p,r,q].map(courses));
    bricks.tri(f.p(...p),f.p(...w),f.p(...r),paver,[p,w,r].map(courses));
  }
  // Its edges are faced with the same brick, the courses level.
  const patioSide=(m,n)=>{
    const foot=([s,,d])=>[s,f.ground(s,d)-.015,d],face=[m,foot(m),foot(n),n];
    bricks.quad(...face.map(q=>f.p(...q)),paverEdge,face.map(([s,y,d])=>[(s+d)/2.8,y/2.8]));
  };
  const columns=patio.length-1,rows=patio[0].length-1;
  for(let j=1;j<=rows;j++){patioSide(patio[0][j-1],patio[0][j]);patioSide(patio[columns][j],patio[columns][j-1]);}
  for(let i=1;i<=columns;i++){
    patioSide(patio[i][rows],patio[i-1][rows]);
    // The near edge, where no riser stands over it.
    const [l,r]=[patio[i-1][0],patio[i][0]];
    for(const [from,to] of [[l[0],Math.min(r[0],deckNorth)],[Math.max(l[0],stairSouth),r[0]]]){
      if(to-from<.001)continue;
      const at=t=>[t,l[1]+(r[1]-l[1])*(t-l[0])/(r[0]-l[0]),foot];
      patioSide(at(from),at(to));
    }
  }
  // Black rails: square posts and a round-topped rail, level along the deck
  // and sloping with the steps.
  const black='#2a2c2b';
  for(const {s,from,to,posts} of slaterRails){
    const base=d=>d<deckFront?floor:treads.find(step=>d<step.front)?.top??entry.toe;
    for(const d of posts)f.box(s-.024,s+.024,base(d),railTop(d),d-.024,d+.024,black);
    for(const [a,b] of [[from,deckFront],[deckFront,to]]){
      if(b<=a)continue;
      const lo=railTop(a),hi=railTop(b);
      f.quad([[s-.026,lo,a],[s-.026,hi,b],[s+.026,hi,b],[s+.026,lo,a]],black);
      f.quad([[s+.026,lo-.045,a],[s+.026,hi-.045,b],[s+.026,hi,b],[s+.026,lo,a]],black);
      f.quad([[s-.026,lo,a],[s-.026,hi,b],[s-.026,hi-.045,b],[s-.026,lo-.045,a]],black);
    }
  }
  shrub(f,1.0,.79,y-.06,.76,.56,18);
  shrub(f,11.9,3.3,f.ground(11.9,3.3)+.06,.76,.56,214);
}

// A face along one facet of a bay, its +d pointing away from the wall at d=back.
function facet(f,[t0,d0],[t1,d1],back){
  const a=f.p(t0,0,d0),b=f.p(t1,0,d1),mid=f.p((t0+t1)/2,0,back);
  for(const o of [1,-1]){
    const g=makeFace([a[0],a[2]],[b[0],b[2]],o,f.trim,f.hAt),q=g.p(g.len/2,0,1),r=g.p(g.len/2,0,0);
    if(Math.hypot(q[0]-mid[0],q[2]-mid[2])>Math.hypot(r[0]-mid[0],r[2]-mid[2]))return g;
  }
}
// The two half-towers: three-sided bays corbelled out over the ground
// storey, three windows on storey two, one on storey three, turret hips.
function weaverHalfTower(f,t,y,facade,lo,top,wall){
  const out=facade+.80,corners=[[t-1.30,facade],[t-.72,out],[t+.72,out],[t+1.30,facade]];
  for(let j=0;j<3;j++){
    const g=facet(f,corners[j],corners[j+1],facade),front=j===1;
    g.rect(0,g.len,lo,top,0,wall);
    for(let h=lo+.12;h<top-.09;h+=.183)g.rect(0,g.len,h,h+.014,.018,'#9eac9b');
    sash(g,g.len/2,y+4.13,front?1.0:.55,1.51,.058,cream,2,3);
    if(front)sash(g,g.len/2,y+6.54,.95,1.48,.058,cream,2,3);
  }
  f.quad([[corners[0][0],lo,facade],[corners[1][0],lo,out],[corners[2][0],lo,out],[corners[3][0],lo,facade]],'#a4ae9f');
  for(const k of [-.6,.6])f.box(t+k-.07,t+k+.07,lo-.42,lo,facade,out-.08,cream);
  const eave=[[t-1.44,facade],[t-.80,out+.14],[t+.80,out+.14],[t+1.44,facade]].map(([x,d])=>[x,top,d]);
  const apex=[t,top+1.55,facade+.18];
  for(let j=0;j<3;j++)f.tri(eave[j],eave[j+1],apex,'#646862');
}
function weaverEntrance(f,y){
  const x=f.len*.51,w=f.len+.12,base=weaverEntry.sill,eave=y+2.76,back=-2.92;
  // The survey marks the roof perimeter of this open porch. Recess its door
  // behind the column line, and leave the existing visitor trigger at the step.
  const sideL=-2.50,sideR=f.len+2.21,facade=-1.70,head=y+8.80;
  f.box(sideL,sideR,base-.7,head,facade-3.60,facade,weaverWall);
  for(let h=base+.12;h<head-.09;h+=.183)f.rect(sideL,sideR,h,h+.014,facade+.018,'#9eac9b');
  f.box(sideL-.12,sideR+.12,head-.18,head+.09,facade-.33,facade+.19,'#5f5247');
  // A gambrel over the central block: a steep, flared lower slope breaking to
  // a shallow upper one, hipped at both ends (the College's drive photograph).
  {
    const shingle='#767973',end='#6f726c';
    const foot=[[sideL-.16,head+.09,facade+.14],[sideR+.16,head+.09,facade+.14]];
    const kick=[[sideL-.02,head+.42,facade-.06],[sideR+.02,head+.42,facade-.06]];
    const bend=[[sideL+.62,head+1.58,facade-.62],[sideR-.62,head+1.58,facade-.62]];
    const crest=[[sideL+2.21,head+2.51,facade-2.75],[sideR-2.34,head+2.51,facade-2.75]];
    f.quad([foot[0],foot[1],kick[1],kick[0]],shingle);
    f.quad([kick[0],kick[1],bend[1],bend[0]],shingle);
    f.quad([bend[0],bend[1],crest[1],crest[0]],shingle);
    for(const k of [0,1]){
      const back=[k?sideR+.16:sideL-.16,head+.09,facade-3.76];
      f.tri(foot[k],kick[k],back,end);f.tri(kick[k],bend[k],back,end);f.tri(bend[k],crest[k],back,end);
    }
    // One hipped dormer with a single window, centred over the middle bay.
    const at=(sideL+1.20+sideR-1.23)/2,half=1.0,near=facade-.38,far=facade-2.45,lo=head+.30,hi=head+1.92;
    f.box(at-half,at+half,lo,hi,far,near,weaverWall);
    for(let h=lo+.12;h<hi-.08;h+=.183)f.rect(at-half,at+half,h,h+.014,near+.018,'#9eac9b');
    sash(f,at,lo+.42,.82,1.0,near+.04,cream,2,4);
    f.box(at-half-.08,at+half+.08,hi-.12,hi+.04,far,near+.16,'#5f5247');
    const e=half+.30,t=half*.45,eaveD=near+.42,ridgeD=far+.25,peak=hi+.72;
    f.quad([[at-e,hi+.04,eaveD],[at+e,hi+.04,eaveD],[at+t,peak,ridgeD],[at-t,peak,ridgeD]],shingle);
    f.tri([at-e,hi+.04,eaveD],[at-t,peak,ridgeD],[at-e,hi+.04,ridgeD],end);
    f.tri([at+e,hi+.04,eaveD],[at+e,hi+.04,ridgeD],[at+t,peak,ridgeD],end);
  }
  // The College photograph from the drive: the east half-tower (low t) has
  // two ground-storey windows under its brackets; the west one stands over
  // the portico. The middle bay has two columns: a window over a small
  // attic window on the east, the tall round-headed stair window on the west.
  for(const t of [sideL+1.20,sideR-1.23])weaverHalfTower(f,t,y,facade,y+3.70,head-.05,weaverWall);
  for(const k of [-.55,.55])sash(f,sideL+1.20+k,base+.72,.86,1.52,facade+.058,cream,2,3);
  sash(f,x-.68,y+4.13,1.0,1.51,facade+.058,cream,2,3);
  sash(f,x-.68,y+6.62,.82,1.18,facade+.058,cream,2,3);
  sash(f,x+.70,y+5.05,1.10,2.35,facade+.058,cream,2,4);
  fanlight(f,x+.70,y+7.40,.55,facade+.081,cream);
  f.rect(0,f.len,y-.45,eave+.14,facade+.025,weaverWall);
  entranceDoor(f,x-.57,base,1.05,2.08,facade+.08,'#b1b3a5','#5a2f26',true);
  sash(f,x+.57,base+.62,.98,1.62,facade+.06,cream,1,1);
  for(const a of [-1,1]){
    f.box(x+a*2.21-.56,x+a*2.21+.56,y-.06,base+.72,back+.19,-.10,'#a9b5a5');
    for(const v of [-.29,.29])column(f,x+a*2.21+v,-.18,base+.73,eave-.08,.17,cream);
  }
  f.box(-.12,f.len+.12,eave-.19,eave+.06,back,.17,cream);
  gable(f,x,w+.15,eave+.07,1.27,.19,back,weaverWall,'#e4ded0');
  for(let j=0;j<6;j++){const rise=.13+j*.16,span=(1-rise/1.27)*w/2;f.rect(x-span,x+span,eave+.07+rise,eave+.083+rise,.21,'#aab0a5');}
  // A low semicircular sign panel sits in the shingled porch pediment.
  for(let j=0;j<12;j++){
    const a=j*Math.PI/12,b=(j+1)*Math.PI/12;
    f.tri([x,eave+.16,.24],[x+.87*Math.cos(a),eave+.16+.50*Math.sin(a),.24],[x+.87*Math.cos(b),eave+.16+.50*Math.sin(b),.24],'#dedecf');
  }
  f.rect(x-.92,x+.92,eave+.06,eave+.24,.28,'#d3d4c6');
  // Stone platform and five broad steps, with the walking height taken from
  // the same dimensions in weaver-entry-site.js.
  // Close the sides down to the drive even when the surveyed porch
  // base stands above the lower shoulder of the turnaround.
  const footing=Math.min(y-.45,base-weaverEntry.count*weaverEntry.rise-.45);
  // This facade runs west. The walk sampler measures from the west end.
  const left=f.len-weaverEntry.stairRight,right=f.len-weaverEntry.stairLeft;
  const centre=(left+right)/2;
  f.box(x-2.05,x+2.05,footing,base,back,weaverEntry.landingFront,'#8d8d81');
  for(let j=0;j<weaverEntry.count;j++){
    const front=weaverEntry.front-j*weaverEntry.tread;
    f.box(left,right,footing,base-(weaverEntry.count-j)*weaverEntry.rise,weaverEntry.landingFront,front,'#9a9b8b');
  }
  // Open black iron handrails leave the centre of every tread clear.
  for(const side of [-1,1]){
    const t=centre+side*1.82,front=weaverEntry.front,land=weaverEntry.landingFront;
    const low=base-weaverEntry.count*weaverEntry.rise;
    for(const d of [front,front-1.0,front-2.0,land]){
      const tread=Math.min(weaverEntry.count-1,Math.floor((front-d)/weaverEntry.tread));
      const foot=d===land?base:base-(weaverEntry.count-tread)*weaverEntry.rise;
      f.box(t-.027,t+.027,foot,foot+.85,d-.027,d+.027,'#303735');
    }
    f.quad([[t-.035,low+.85,front],[t+.035,low+.85,front],
      [t+.035,base+.85,land],[t-.035,base+.85,land]],'#303735');
    f.box(t-.035,t+.035,base+.82,base+.89,-.12,land,'#303735');
  }
  approach(f,centre,1.73,weaverEntry.front,5.0,'#85877e');
  for(const t of [-.75,f.len+1.38])shrub(f,t,.80,y-.10,1.16,.79,Math.round(t+24));
}
function weaver(f,i,y,eTop){
  if(i>=10&&i<=12){if(i===11)weaverEntrance(f,y);return;}
  const top=Math.min(...eTop),base=43.28;
  cladding(f,y-.45,top,'#9eac9b',.19);f.rect(0,f.len,top-.20,top-.03,.072,warmWhite);
  if(i===5){
    // The clapboarded east block: two pairs of sashes in each of three rows,
    // in dark red-brown frames (2017 Street View from the drive).
    for(const at of [.25,.75])for(const lo of [base+.66,base+3.53,base+6.39]){
      if(lo+1.54>f.top(f.len*at)-.23||lo+.5<y)continue;
      for(const k of [-.56,.56])sash(f,f.len*at+k,lo,1.0,1.55,.08,'#6a3a2e',2,3);
    }
    for(const t of [.075,f.len-.075])f.rect(t-.06,t+.06,y-.25,top-.08,.077,'#dddbcf');
    return;
  }
  const n=Math.floor((f.len+.46)/2.78);
  for(let j=0;j<n;j++){
    const x=(j+.5)*f.len/n;
    for(const lo of [base+.66,base+3.53,base+6.39]){
      if(lo+1.54>f.top(x)-.23||lo+.5<y)continue;
      sash(f,x,lo,1.05,1.55,.08,cream,2,3);
    }
  }
  for(const t of [.075,f.len-.075])f.rect(t-.06,t+.06,y-.25,top-.08,.077,'#dddbcf');
}

// Height of a survey roof at a plan point: the highest triangle over it.
function roofAt(survey,x,z){
  const v=survey.v,t=survey.t;let best=-Infinity;
  for(let i=0;i<t.length;i+=3){
    const [a,b,c]=[t[i],t[i+1],t[i+2]].map(k=>[v[3*k]/10,v[3*k+1]/10,v[3*k+2]/10]);
    const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(!d)continue;
    const l1=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,l2=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d,l3=1-l1-l2;
    if(l1>=-1e-6&&l2>=-1e-6&&l3>=-1e-6)best=Math.max(best,l1*a[1]+l2*b[1]+l3*c[1]);
  }
  return best;
}
// Weaver's main block ends to the west in a gable standing over the lower
// west ell's roof; the survey steps from about 50.7 m to 54.8 m there, and
// the roof drew it as one slope. No street photograph reaches it. Google
// Earth's 2022 3D mesh, looking east and pinned by reading the status bar's
// position for points hovered on it, puts the gable wall at x ≈ 256.7 from
// z ≈ 285 to 295, with a pair of attic windows near 53 m under the peak,
// two small shed dormers on the north slope at x ≈ 259.2 and 262.5, faces
// at z ≈ 287.3, and a chimney on the south slope at (261.9, 293.3) rising
// to about 56 m.
export const weaverWestGable={x:256.5,from:285.5,to:296.0,dormers:[259.2,262.5],dormerFace:287.3,chimney:[261.9,293.3]};
function weaverGable(trim,roof,hAt){
  const {x,from,to,dormers,dormerFace,chimney}=weaverWestGable;
  // One clean gable: its two eaves and its peak are the survey's roof just
  // east of the wall; its foot is tucked under the ell's roof.
  const wall=makeFace([x,to],[x,from],1,trim,hAt),len=to-from,ridge=[];
  for(let t=0;t<=len+1e-6;t+=.25)ridge.push([t,roofAt(roof,x+1.1,to-t)]);
  const [peakT,peak]=ridge.reduce((m,r)=>r[1]>m[1]?r:m);
  const eaveS=ridge[0][1],eaveN=ridge.at(-1)[1];
  const foot=Math.min(...ridge.map(([t])=>roofAt(roof,x-.7,to-t)))-.3;
  wall.quad([[0,foot,0],[len,foot,0],[len,eaveN,0],[0,eaveS,0]],weaverWall);
  wall.tri([0,eaveS,0],[len,eaveN,0],[peakT,peak,0],weaverWall);
  for(const [t,y] of [[0,eaveS],[len,eaveN]])wall.bar([t,y],[peakT,peak],.16,.06,warmWhite);
  for(const k of [-.42,.42])sash(wall,peakT+k,52.55,.62,.9,.04,cream,1,2);
  for(const cx of dormers){
    const face=makeFace([cx+.85,dormerFace],[cx-.85,dormerFace],-1,trim,hAt);
    const lo=roofAt(roof,cx,dormerFace+.1)-.1,hi=lo+1.15,back=-2.9;
    face.box(0,1.7,lo,hi,back,0,weaverWall);
    sash(face,.85,lo+.3,.8,.7,.03,cream,2,2);
    // The shed roof is drawn with the trim so the roof batch stays the survey's
    // mesh; courses of slate and a shadow line under each give it the roof's look.
    const at=u=>[hi+.08+.37*u,.12+(back-.12)*u],courses=7;
    for(let k=0;k<courses;k++){
      const [y0,d0]=at(k/courses),[y1,d1]=at((k+1)/courses),[ys,ds]=at((k+.18)/courses);
      face.quad([[-.1,y0,d0],[1.8,y0,d0],[1.8,ys,ds],[-.1,ys,ds]],'#5e605c');
      face.quad([[-.1,ys,ds],[1.8,ys,ds],[1.8,y1,d1],[-.1,y1,d1]],k%2?'#6f716d':'#777975');
    }
  }
  const [cx,cz]=chimney,c=makeFace([cx-.35,cz],[cx+.35,cz],1,trim,hAt),stack=roofAt(roof,cx,cz)-.4;
  c.box(0,.7,stack,56.3,-.7,0,'#8e6651');c.box(-.06,.76,56.3,56.42,-.76,.06,'#7a5a49');
}

function simpsonSteps(f,entry,{base,rise,rows,railTop}){
  const {half,rail,landing,walkHalf}=simpsonPorch;
  const l=entry-half,r=entry+half;
  for(const {start,end,rises} of simpsonStairBands){
    const y=base+rise*rises;
    f.quad([[l,y,start],[r,y,start],[r,y,end],[l,y,end]],'#5c7869');
    f.rect(l,r,y-rise,y,end,'#4b6457');
    for(const t of [l,r])f.quad([[t,base-.28,start],[t,base-.28,end],[t,y,end],[t,y,start]],'#536756');
  }
  for(let i=1;i<simpsonWalkRows.length;i++){
    const a=simpsonWalkRows[i-1],b=simpsonWalkRows[i];
    for(const [j,l,r] of [[0,entry-walkHalf,entry],[1,entry,entry+walkHalf]]){
      f.quad([[l,rows[i-1][j],a],[r,rows[i-1][j+1],a],[r,rows[i][j+1],b],[l,rows[i][j],b]],'#a5a69b');
    }
  }
  for(const side of [-1,1]){
    const t=entry+side*rail,metal='#424743';
    const front=simpsonStairFoot+.055;
    for(const [a,b] of [[.24,landing],[landing,front]]){
      const lo=railTop(a),hi=railTop(b);
      f.quad([[t-.022,lo,a],[t+.022,lo,a],[t+.022,hi,b],[t-.022,hi,b]],metal);
      f.quad([[t,lo-.043,a],[t,hi-.043,b],[t,hi,b],[t,lo,a]],metal);
    }
    for(const d of [.25,.67,1.08,landing,1.69,1.97,front]){
      const floor=d>=simpsonStairFoot?base:base+rise*simpsonStairBands.find(step=>d<step.end).rises;
      const w=d===front||d<=.25?.023:.016,y=railTop(d);
      f.rect(t-w,t+w,floor,y,d,metal);
      f.quad([[t,floor,d-w],[t,floor,d+w],[t,y,d+w],[t,y,d-w]],metal);
    }
  }
}

function simpsonFront(f,y,porch){
  const entry=simpsonPorch.center,split=y+3.20,creamwood='#bba280',dark='#6b5140',pale='#bdaa8e';
  function timberBay(l,r,at,top,depth,number){
    f.box(l,r,split,top,-.05,depth,pale);
    for(let j=0;j<=number;j++){
      const t=l+(r-l)*j/number;f.rect(t-.061,t+.061,split,top,depth+.020,dark);
    }
    for(const ht of [split+.05,split+.36,split+(top-split)*.52,top-.25])f.rect(l,r,ht,ht+.115,depth+.037,dark);
    for(const lo of [split+.54,split+(top-split)*.52+.31]){
      if(lo+1.56>top-.17)continue;
      for(const [x,w] of Array.isArray(at)?at:[[at,1.18]])sash(f,x,lo,w,1.54,depth+.07,dark,2,3);
    }
  }
  const towerL=7.05,towerR=12.97,head=y+9.17;
  timberBay(towerL,towerR,9.75,head,.48,7);
  f.box(towerL-.14,towerR+.14,head-.15,head+.09,-.25,.65,dark);
  // The front hip meets a short ridge set back from the eaves.
  const peak=[10.15,head+3.58,-1.28];
  f.tri([towerL-.18,head,.67],[towerR+.18,head,.67],peak,slate);
  for(const t of [towerL-.18,towerR+.18])f.tri([t,head,.67],[t,head,-3.55],peak,slate);
  // The College's campus-map photograph shows two windows side by side
  // in the west wing's timbered storey, under its dormer.
  timberBay(.05,3.90,[[1.20,.84],[2.16,.84]],y+5.87,.34,6);
  timberBay(12.97,f.len,13.95,y+5.60,.17,3);
  f.rect(3.92,7.05,split,y+5.70,.039,'#89796a');
  sash(f,5.82,split+.49,1.08,1.49,.09,dark,2,3);
  const dorm=1.49,dormY=y+6.40;
  f.box(dorm-1.02,dorm+1.02,dormY-.2,dormY+1.76,-1.18,.075,'#ad876d');
  sash(f,dorm,dormY+.02,1.02,1.45,.105,dark,2,3);
  gable(f,dorm,2.32,dormY+1.78,1.08,.17,-1.75,'#ad876d',dark);
  // A second gabled dormer with one window rises over the east section.
  const east=13.95,eastY=y+6.10;
  f.box(east-.62,east+.62,eastY-.2,eastY+1.45,-1.0,.10,'#ad876d');
  sash(f,east,eastY+.02,.76,1.18,.13,dark,2,3);
  gable(f,east,1.46,eastY+1.47,.72,.19,-1.4,'#ad876d',dark);
  for(const at of [1.24,9.77,13.78]){
    sash(f,at,y+.68,1.00,1.72,.105,dark,2,4);fanlight(f,at,y+2.4,.49,.125,dark);
  }
  const w=3.70,front=1.43,header=y+2.68;
  entranceDoor(f,entry,porch.sill,1.18,2.18,.12,dark,'#594334',true);
  simpsonSteps(f,entry,porch);
  for(const k of [-1,1]){
    const t=entry+k*(w*.5-.22);f.box(t-.19,t+.19,y+.12,y+.92,.95,front+.10,creamwood);
    for(const d of [front-.12,.31])column(f,t,d,y+.91,header-.10,.125,creamwood);
  }
  gable(f,entry,w+.13,header,.68,front+.19,.04,'#806e54',creamwood);
  for(let k=-3;k<=3;k++)f.bar([entry,header+.025],[entry+k*.36,header+.57-Math.abs(k)*.122],.064,front+.23,creamwood);
  for(const [t,w,h] of [[-.17,1.36,1.18],[.72,.78,.75],[6.34,.69,.60],[12.17,1.11,.85],[13.51,1.52,1.21],[14.77,1.17,.94]])shrub(f,t,.84,y-.17,w,h,Math.abs(Math.round(t+36)));
}
function simpson(f,i,y,eTop,porch){
  if(i===simpsonPorch.face){simpsonFront(f,y,porch);return;}
  const cottage=i>=4&&i<=12,minTop=Math.min(...eTop),start=cottage?45.37:41.4,split=48.52;
  if(cottage){
    const top=Math.min(minTop-.15,54.35);
    f.rect(0,f.len,split,top,.058,'#b49e82');
    const n=Math.max(1,Math.round(f.len/.82));
    for(let j=0;j<=n;j++){const t=j*f.len/n;f.rect(t-.052,t+.052,split,top,.079,timber);}
    for(const at of [split+.03,split+.29,51.40,top-.16])if(at+.16<=top)f.rect(0,f.len,at,at+.12,.093,timber);
  }
  const n=Math.floor((f.len+.35)/(cottage?3.0:4.35));for(let j=0;j<n;j++){
    const t=f.len*(j+.5)/n;
    for(const lo of [start+.68,start+3.65,start+6.45]){
      if(lo+1.44>f.top(t)-.25||lo+.50<y)continue;
      sash(f,t,lo,cottage?1.01:1.38,1.45,.13,cottage?timber:'#b9b6a8',2,3);
    }
  }
}

export function createCampusHouseExteriors(geo,hAt,{bricks,trim,roofs}){
  const buildings=new Map([...active].map(([index,style])=>[geo.buildings[index],style]));
  const slaterFront=createSlaterEntry(hAt);
  return building=>{
    const style=buildings.get(building);if(!style||!building.roofSurvey)return false;
    const simpsonEntry=style==='simpson'?createSimpsonPorch(hAt):null;
    const poly=building.poly,roof=building.roofSurvey,eave=surveyEaves(roof),base=lowestGround(poly,hAt)-.45;
    const orientation=Math.sign(poly.reduce((n,p,i)=>{const q=poly[(i+1)%poly.length];return n+p[0]*q[1]-q[0]*p[1];},0));
    const faces=poly.map((a,i)=>makeFace(a,poly[(i+1)%poly.length],orientation,trim,hAt));
    // Survey eave samples contain the gable heads and varying roof heights,
    // including the two distinct raised volumes on the cottage front.
    for(const edge of roof.edges){
      for(let j=0;j<edge.length;j++){
        const point=k=>roof.v.slice(3*k,3*k+3).map(x=>x/10);
        const ends=[point(edge[j]),point(edge[(j+1)%edge.length])];
        const kept=style==='simpson'?cottageWall(...ends):ends;
        if(!kept)continue;
        const [p,q]=kept,x=(p[0]+q[0])/2,z=(p[2]+q[2])/2;
        if(style==='weaver'&&x>260.12&&x<267.21&&z<284.18)continue;
        const batch=style==='simpson'?bricks:trim,tone=style==='simpson'?brick:style==='weaver'?weaverWall:'#a4d9da';
        const length=Math.hypot(q[0]-p[0],q[2]-p[2]);
        if(style==='simpson'){
          // On the front the survey's roof boundary runs through pitched
          // surfaces. The photographs distinguish these slate slopes from
          // the masonry ground storey and the timber wall panels below.
          const front=faces[6],a=front.p(0,0),end=front.p(front.len,0);
          const tx=(end[0]-a[0])/front.len,tz=(end[2]-a[2])/front.len;
          const along=(x-a[0])*tx+(z-a[2])*tz,off=Math.abs((x-a[0])*tz-(z-a[2])*tx);
          if(off<.19&&along>=-.05&&along<=front.len+.05){
            const split=hAt(326.6,49.3)+3.2;
            batch.quad([p[0],base,p[2]],[q[0],base,q[2]],[q[0],split,q[2]],[p[0],split,p[2]],tone,[[0,0],[length/3.5,0],[length/3.5,(split-base)/3.5],[0,(split-base)/3.5]]);
            trim.quad([p[0],split,p[2]],[q[0],split,q[2]],q,p,slate);continue;
          }
        }
        batch.quad([p[0],base,p[2]],[q[0],base,q[2]],q,p,tone,[[0,0],[length/3.5,0],[length/3.5,(q[1]-base)/3.5],[0,(p[1]-base)/3.5]]);
      }
    }
    if(style==='simpson'){
      addCottageRoof(roofs,roof,'#666673');
      addKaoExterior({bricks,trim,roofs},hAt,makeFace,shrub);
    }else addSurveyRoof(roofs,roof,style==='slater'?'#717977':'#727370',{wall:trim,color:style==='weaver'?weaverWall:'#a4d9da'});
    faces.forEach((f,i)=>{
      const p=f.p(f.len/2,0),y=hAt(p[0],p[2]);
      f.ground=(t,d)=>{const q=f.p(t,0,d);return hAt(q[0],q[2]);};
      f.top=t=>{const pt=f.p(t,0);return eave(pt[0],pt[2],base+4);};
      const eTop=[f.top(.01),f.top(f.len-.01)];
      if(style==='slater')slater(f,i,y,eTop,slaterFront,bricks);else if(style==='weaver')weaver(f,i,y,eTop);else if(i>=4&&i<=12)simpson(f,i,y,eTop,simpsonEntry);
    });
    if(style==='weaver')weaverGable(trim,roof,hAt);
    return true;
  };
}

export {makeFace,sash,fanlight,column,gable,entranceDoor,shrub,cladding};
