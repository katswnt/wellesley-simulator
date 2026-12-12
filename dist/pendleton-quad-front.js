import {seatedSill,sillClears,Batch} from './landscape-kit.js';
import {addMiddleLeaf,addCornerTracery,addPortalLamp} from './pendleton-middle-door.js';
import {westRange,eastRange,westLobbyPosition,middleBay,upperDoorPosition,frontSteps,upperStepLevel} from './pendleton-front-site.js';

const stone='#c6beaa',cut='#ded5c1',shade='#918b7b',plinth='#a9a290';
const doorUV=Array.from({length:4},()=>[.5,.03]);
function frame(range){
  return (t,y,d)=>{const [x,z]=range.point(t,d);return [x,y,z];};
}
function panel(batch,v,l,r,base,top,d,color,texture){
  batch.quad(v(l,base,d),v(r,base,d),v(r,top,d),v(l,top,d),color,texture);
}
function stoneWindow(parts,v,t,w,bottom,top,lights){
  const left=t-w/2,right=t+w/2;
  panel(parts.trim,v,left-.13,right+.13,bottom-.12,top+.16,.245,stone);
  const span=w/lights;
  for(let i=0;i<lights;i++){
    const x=left+i*span;
    panel(parts.plainWindows,v,x+.045,x+span-.045,bottom,top,.255,'#cfcec1');
  }
  panel(parts.trim,v,left-.18,right+.18,bottom-.16,bottom-.06,.30,cut);
}
function brickPanel(parts,v,l,r,lo,hi,depth){
  panel(parts.bricks,v,l,r,lo,hi,depth,parts.wallColor,[[l/3.5,lo/3.5],[r/3.5,lo/3.5],[r/3.5,hi/3.5],[l/3.5,hi/3.5]]);
}
function gable(parts,v,t,half,shoulder,peak,d=.16){
  const left=v(t-half,shoulder,d),ridge=v(t,peak,d),right=v(t+half,shoulder,d);
  parts.bricks.tri(left,right,ridge,parts.wallColor,[[0,0],[2*half/3.5,0],[half/3.5,(peak-shoulder)/3.5]]);
  const back=d-4.1;
  for(const [sign,edge] of [[-1,left],[1,right]]){
    parts.roofs.quad(edge,ridge,v(t,peak,back),v(t+sign*half,shoulder,back),parts.roofColor,[[0,0],[half/3,0],[half/3,1.4],[0,1.4]]);
    parts.trim.quad(edge,ridge,v(t,peak-.11,d+.016),v(t+sign*half,shoulder-.11,d+.016),'#aca494');
  }
}
function greenLeaf(parts,v,t,y,depth,half,head){
  const points=[];
  for(let i=-12;i<=12;i++){
    const u=i/12;points.push([half*u,head-.55+.55*Math.sqrt((1-Math.abs(u))*(1+.28*Math.abs(u)))]);
  }
  for(let i=0;i<points.length-1;i++){
    const [x,a]=points[i],[z,b]=points[i+1];
    parts.trim.quad(v(t+x,y,depth),v(t+z,y,depth),v(t+z,y+b,depth),v(t+x,y+a,depth),'#294739');
  }
  panel(parts.doors,v,t-half,t+half,y+.015,y+head-.59,depth+.015,'#385f4f',doorUV);
  for(const side of [-1,1]){
    const x=t+side*half*.5;
    panel(parts.trim,v,x-half*.32,x+half*.32,y+.97,y+head-.77,depth+.025,'#456263');
    panel(parts.trim,v,x-.025,x+.025,y+.97,y+head-.77,depth+.031,'#899389');
    panel(parts.trim,v,x-half*.32,x+half*.32,y+.17,y+.82,depth+.026,'#2c493b');
  }
  panel(parts.trim,v,t-.022,t+.022,y+.02,y+head-.59,depth+.03,'#243d32');
  panel(parts.trim,v,t+.12,t+.17,y+.86,y+1.04,depth+.032,'#ac986e');
}
function middlePortal(parts,ground){
  const v=frame(middleBay),y=ground(...middleBay.point(0,.44));
  const front=1.81,back=.83,half=4.29,shoulder=57.15,peak=63.62;
  // The brick either side starts behind the hood's lip, not at the reveal: at
  // 1.14 its face cut through the first stone course and showed as a red line
  // down each jamb.
  const jamb=1.2;
  for(const side of [-1,1]){
    const a=side<0?-half:jamb,b=side<0?-jamb:half;
    brickPanel(parts,v,a,b,y-.5,shoulder,front);
    parts.trim.quad(v(side*1.14,y,front),v(side*1.14,y,back),v(side*1.14,y+3.6,back),v(side*1.14,y+3.6,front),shade);
    parts.bricks.quad(v(side*half,y-.5,-1.28),v(side*half,y-.5,front),v(side*half,shoulder,front),v(side*half,shoulder,-1.28),parts.wallColor,[[0,0],[.9,0],[.9,3],[0,3]]);
    panel(parts.trim,v,a,b,y-.25,y+.64,front+.025,plinth);
    panel(parts.trim,v,a,b,y+.62,y+.76,front+.06,stone);
  }
  brickPanel(parts,v,-jamb,jamb,y+3.60,shoulder,front);
  gable(parts,v,0,half,shoulder,peak,front);
  // Square carved hood around the pointed recess. Each stone course follows
  // both jambs up to the crown and turns back towards the glazed door.
  function outline(w,spring,top,d){
    const pts=[v(-w,y,d)];
    for(let i=-12;i<=12;i++){const u=i/12,a=Math.abs(u);pts.push(v(w*u,y+spring+(top-spring)*Math.sqrt((1-a)*(1+.18*a)),d));}
    pts.push(v(w,y,d));return pts;
  }
  function band(a,b,c){for(let i=0;i<a.length-1;i++)parts.trim.quad(a[i],a[i+1],b[i+1],b[i],c);}
  const outer=outline(1.52,2.15,3.65,front+.12),lip=outline(1.26,2.10,3.38,front+.15),inner=outline(1.01,1.98,3.01,back+.02);
  band(outer,lip,cut);band(lip,outline(1.19,2.05,3.28,front+.04),shade);
  let rim=outline(1.19,2.05,3.28,front+.04);
  for(const [half,spring,head,d,color] of [[1.15,2.03,3.23,front-.08,stone],[1.13,2.03,3.20,front-.11,cut],[1.105,2.02,3.16,front-.17,shade],[1.08,2.01,3.13,front-.28,cut],[1.05,2.0,3.09,front-.37,stone]]){
    const next=outline(half,spring,head,d);band(rim,next,color);rim=next;
  }
  band(rim,inner,stone);
  // A dark frame fills the opening just behind the doors, so no brick shows
  // between the transom's crown and the innermost stone course.
  const opening=outline(1.03,1.96,3.04,back-.025);
  for(let i=1;i<opening.length-1;i++)parts.trim.tri(opening[0],opening[i],opening[i+1],'#1f3530');
  for(let i=1;i<outer.length-2;i++){
    const a=outer[i],b=outer[i+1];parts.trim.quad(a,b,[b[0],y+3.85,b[2]],[a[0],y+3.85,a[2]],stone);
  }
  panel(parts.trim,v,-1.56,1.56,y+3.82,y+3.96,front+.16,cut);
  // Paving actually follows the footway into the recess. Use its local grade
  // at each corner so the path cannot cover the landing on the Quad slope.
  const paver=(t,d)=>v(t,ground(...middleBay.point(t,d))+.09,d);
  for(let row=0;row<4;row++)for(let col=0;col<3;col++){
    const l=-1.13+col*.755,d=back+row*.54;
    parts.trim.quad(paver(l,d),paver(l+.754,d),paver(l+.754,d+.539),paver(l,d+.539),['#a6a49b','#b0afa4','#a9a89e'][(row+col)%3]);
  }
  const pt=(u,h,d)=>v(u,y+h,d);
  addMiddleLeaf(parts,(u,h,d)=>pt(u,h,back+d));
  addCornerTracery(parts.trim,pt,front+.163);
  for(const sign of [-1,1])addPortalLamp(parts.trim,pt,sign*2.04,2.82,front+.06);
  // Shallow stepped buttresses frame the tower bay. Their pale shoulders
  // interrupt the brick uprights in the ground photograph.
  for(const sign of [-1,1]){
    const center=sign*(half-.34);
    for(const [base,top,width,depth] of [[y-.16,y+4.75,.76,.28],[y+4.75,y+8.9,.61,.20],[y+8.9,y+11.65,.44,.14]]){
      brickPanel(parts,v,center-width/2,center+width/2,base,top,front+depth);
      const left=center-width/2,right=center+width/2;
      for(const edge of [left,right])parts.bricks.quad(v(edge,base,front),v(edge,base,front+depth),v(edge,top,front+depth),v(edge,top,front),parts.wallColor);
      parts.trim.quad(v(left,top,front+depth+.025),v(right,top,front+depth+.025),v(right,top+.24,front-.05),v(left,top+.24,front-.05),cut);
    }
  }
  // An inset shallow plane lets the upper windows share the portal's forward face.
  const upper=(t,h,d)=>v(t,h,front+d);
  for(const t of [-1.82,1.82])stoneWindow(parts,upper,t,1.42,y+4.15,y+5.62,2);
  stoneWindow(parts,upper,0,4.75,y+6.75,y+9.55,6);
  stoneWindow(parts,upper,0,1.84,y+11.18,y+13.12,2);

}
function sideSteps(parts,v,ground){
  const s=frontSteps,door=upperDoorPosition;
  const level=t=>upperStepLevel(t);
  let previous=level(s.start)-.166;
  for(let i=0;i<=s.count;i++){
    const a=s.start+i*s.tread,b=i===s.count?s.end:a+s.tread,h=level(a+.001);
    parts.trim.part('pavement').quad(v(a,h,s.inner),v(b,h,s.inner),v(b,h,s.outer),v(a,h,s.outer),stone);
    parts.trim.quad(v(a,previous,s.outer),v(a,h,s.outer),v(a,h,s.inner),v(a,previous,s.inner),shade);
    const base=ground(...eastRange.point(b,s.outer))-.12,highLeft=previous+.54,highRight=h+.54;
    parts.bricks.quad(v(a,base,s.outer),v(b,base,s.outer),v(b,highRight,s.outer),v(a,highLeft,s.outer),parts.wallColor,[[a/3.5,0],[b/3.5,0],[b/3.5,(highRight-base)/3.5],[a/3.5,(highLeft-base)/3.5]]);
    parts.trim.quad(v(a,highLeft,s.outer+.015),v(b,highRight,s.outer+.015),v(b,highRight+.07,s.outer+.015),v(a,highLeft+.07,s.outer+.015),cut);
    parts.trim.quad(v(a,highLeft+.07,s.outer),v(b,highRight+.07,s.outer),v(b,highRight+.07,s.outer-.19),v(a,highLeft+.07,s.outer-.19),stone);
    previous=h;
  }
  parts.bricks.quad(v(s.end,previous+.54,s.inner),v(s.end,previous+.54,s.outer),v(s.end,previous-3,s.outer),v(s.end,previous-3,s.inner),parts.wallColor);
  panel(parts.trim,v,door-1.04,door+1.04,previous-.03,previous+2.89,.115,stone);
  greenLeaf(parts,v,door,previous,.15,.83,2.7);
}
export function addPendletonQuadFront(parts,ground){
  const west=frame(westRange),east=frame(eastRange);
  // Six matched gables on the straight wing in the College's figure 6a and
  // the owner's winter photograph. The canopy in the ortho is displaced by
  // parallax, so register the row between the surveyed wall corners.
  // The levels were drawn between a lawn at 47.37 m and the surveyed eave. The lawn
  // is surveyed at 48.38 m, so each level keeps its place between lawn and eave.
  const span=34.4/6,datum=47.37,lawn=48.38,eave=55.9;
  const fit=y=>eave-(eave-y)*(eave-lawn)/(eave-datum);
  for(let i=0;i<6;i++){
    const t=(i+.5)*span,lo=ground(...westRange.point(t,.24));
    brickPanel(parts,west,t-span/2,t+span/2,lo-.4,55.9,.16);
    panel(parts.trim,west,t-span/2,t+span/2,lo-.4,fit(datum+.46),.18,plinth);
    gable(parts,west,t,span/2-.045,55.9,59.05);
    // The former Chemistry door occupies the lower central portion of this bay.
    if(Math.abs(t-12.10)>3.45)stoneWindow(parts,west,t,3.62,fit(datum+.61),fit(datum+3.53),4);
    stoneWindow(parts,west,t,3.62,fit(datum+4.56),fit(datum+7.24),4);
  }
  middlePortal(parts,ground);
  // Two gables on the east range rise above the tall, transomed hall windows.
  for(const t of [13.05,34.1]){
    brickPanel(parts,east,t-3.46,t+3.46,45.1,55.92,.16);
    gable(parts,east,t,3.46,55.92,59.12);
    stoneWindow(parts,east,t,3.76,53.35,55.94,4);
  }
  // The hall windows keep their heads. Their sills stood 0.7 m over a lawn at 46.2 m;
  // the lawn is surveyed at 47.9 m, and the sills keep their place between it and the head.
  for(const t of [7.25,13.05])stoneWindow(parts,east,t,3.72,48.46,52.88,4);
  for(const t of [27.0,34.1,40.0]){
    const grade=ground(...eastRange.point(t,.25));
    stoneWindow(parts,east,t,4.03,grade+.59,48.36,4);
    stoneWindow(parts,east,t,4.03,49.61,52.49,4);
  }
  sideSteps(parts,east,ground);
}
// The generic walls elsewhere on Pendleton. The 1989 form says every window
// is rectangular and grouped in pairs, threes or fours; the Quad photographs
// show limestone surrounds round multi-light casements. Where no photograph
// gives the grouping, a bay keeps its place and width as a pair of lights.
export function addPendletonCasement(parts,v,t,w,sill,head,lights=2){
  const left=t-w/2,span=w/lights;
  panel(parts.trim,v,left-.12,left+w+.12,sill-.1,head+.14,.05,stone);
  for(let i=0;i<lights;i++){
    const x=left+i*span;
    panel(parts.plainWindows,v,x+.04,x+span-.04,sill,head,.075,'#cfcec1');
  }
  panel(parts.trim,v,left-.16,left+w+.16,sill-.14,sill-.05,.11,cut);
}
// The gabled east end (footprint edge from 42.7,-46.1 to 47.3,-54.3). Street
// View from the drive below it (September 2012) shows one column of grouped
// windows up the gable: three lights in a stone surround on the ground floor,
// a projecting stone bay of four lights with angled cheeks on corbels at the
// middle floor, and four lights high in the gable. Heights follow the
// generic rows; the column's place on the wall is read off the view.
export const pendletonEastGable={a:[42.7,-46.1],b:[47.3,-54.3],t:4.3};
export function addPendletonEastGable(parts,v,ground){
  const t0=pendletonEastGable.t,seat=(t,w,lo,hi,u=v)=>seatedSill(ground,lo,hi,u(t-w/2,lo),u(t+w/2,lo));
  const ground1=seat(t0,2.0,45.24,47.4);
  if(ground1!==null)addPendletonCasement(parts,v,t0,2.0,ground1,47.4,3);
  // Middle-floor bay: front 0.6 m out, cheeks back to the wall at 45 degrees.
  const out=.6,half=1.4,bay=(t,y,d=0)=>v(t,y,d+out),sill=48.95,head=51.0;
  const seated=seat(t0,2*half,sill,head,bay);
  if(seated!==null){
    addPendletonCasement(parts,bay,t0,2*half,seated,head,4);
    for(const s of [-1,1]){
      // Each cheek runs from the bay's front corner back to the wall.
      const at=(k,y,d)=>v(t0+s*(half+out*k),y,out*(1-k)+d);
      const cheek=(batch,y0,y1,d,color,k0,k1)=>{
        const q=[at(k0,y0,d),at(k1,y0,d),at(k1,y1,d),at(k0,y1,d)];
        batch.quad(...(s>0?q:[q[1],q[0],q[3],q[2]]),color);
      };
      cheek(parts.trim,seated-.1,head+.14,.02,stone,0,1);
      cheek(parts.plainWindows,seated,head,.075,'#cfcec1',.18,.82);
    }
    // Stone cap over the bay and the corbelled base under it.
    const capY=head+.14,lo=seated-.75;
    for(const [y0,y1] of [[capY,capY+.22],[lo,seated-.1]]){
      panel(parts.trim,bay,t0-half-.12,t0+half+.12,y0,y1,.06,y0>head?stone:cut);
      for(const y of [y0,y1])parts.trim.quad(v(t0-half-.12,y,0),v(t0+half+.12,y,0),v(t0+half+.12,y,out+.06),v(t0-half-.12,y,out+.06),shade);
    }
    for(let i=0;i<4;i++){
      const x=t0-half+.35+i*(2*half-.7)/3;
      panel(parts.trim,v,x-.14,x+.14,lo-.45,lo,out-.05,stone);
    }
  }
  const top=seat(t0,3.2,52.8,54.2);
  if(top!==null)addPendletonCasement(parts,v,t0,3.2,top,54.2,4);
  if(parts.bricks)addPendletonChimneyBreast(parts,v,ground);
}
// North of the window column the September 2012 view (bearing-fitted) shows a
// brick chimney breast about 1.5 m wide rising from the ground; at about 53.2 m
// its north side steps in under a sloped stone weathering and the stack goes on
// up past the gable. Google Earth's 3D mesh shows the stack standing at the
// gable end with pale caps. Its projection and the stack's height are estimates.
export const pendletonChimneyBreast={l:5.45,r:6.95,stack:6.4,out:.45,shoulder:53.2,top:57.6};
function addPendletonChimneyBreast(parts,v,ground){
  const {l,r,stack,out,shoulder,top}=pendletonChimneyBreast,brick=parts.wallColor;
  const foot=Math.min(...[l,r].map(t=>{const [x,,z]=v(t,0,out);return ground(x,z);}))-.12;
  const uv=(a,b,lo,hi)=>[[a/3.5,lo/3.5],[b/3.5,lo/3.5],[b/3.5,hi/3.5],[a/3.5,hi/3.5]];
  const both=(batch,q,color,tex)=>{batch.quad(...q,color,tex);batch.quad(q[1],q[0],q[3],q[2],color,tex);};
  function box(a,b,lo,hi,back,front,color,batch=parts.bricks){
    both(batch,[v(a,lo,front),v(b,lo,front),v(b,hi,front),v(a,hi,front)],color,uv(a,b,lo,hi));
    both(batch,[v(a,lo,back),v(b,lo,back),v(b,hi,back),v(a,hi,back)],color,uv(a,b,lo,hi));
    for(const t of [a,b])both(batch,[v(t,lo,back),v(t,lo,front),v(t,hi,front),v(t,hi,back)],color,uv(back,front,lo,hi));
    both(batch,[v(a,hi,back),v(b,hi,back),v(b,hi,front),v(a,hi,front)],color);
  }
  box(l,r,foot,shoulder,0,out,brick);
  // The weathering slopes up from the breast's north edge to the stack.
  const rise=.55;
  both(parts.trim,[v(stack,shoulder+rise,0),v(r+.04,shoulder,0),v(r+.04,shoulder,out+.04),v(stack,shoulder+rise,out+.04)],stone);
  both(parts.trim,[v(stack,shoulder,out+.04),v(r+.04,shoulder,out+.04),v(stack,shoulder+rise,out+.04),v(stack,shoulder+rise,out+.04)],stone);
  // The stack runs back into the roof so it stands clear of the gable.
  box(l,stack,shoulder,top,-1.1,out,brick);
  box(l-.06,stack+.06,top,top+.2,-1.16,out+.06,stone,parts.trim);
}

// The west end, seen only in Google Earth's 3D mesh (imagery 14 June 2022) from
// headings 90 and 45. Two faces carry windows. Both readings are coarse: places
// are good to about half a metre and fine trim is not read.
// The north wing's west face (footprint edge from -52.3,-104.1 to -52.2,-93.1),
// over the terrace: a column of pairs near its north end and a column of
// four-light groups further south, three rows each. The rows are the generic
// rows; the columns replace the generic two pairs.
export const pendletonWestWing={a:[-52.3,-104.1],b:[-52.2,-93.1],columns:[{t:2.2,w:1.54,lights:2},{t:7.6,w:3.0,lights:4}]};
export function addPendletonWestWing(parts,v,ground,sills,glazing){
  for(const y of sills)for(const {t,w,lights} of pendletonWestWing.columns){
    const sill=seatedSill(ground,y,y+glazing,v(t-w/2,y),v(t+w/2,y));
    if(sill!==null)addPendletonCasement(parts,v,t,w,sill,y+glazing,lights);
  }
}
// The main block's west gable stands on the survey's step at x = -57.4, over
// the low planted roof (53.5 m) that fills the west end of the outline; it is
// not on a footprint edge. The survey puts a stack at 64.4 m on its apex, and
// the mesh shows it there with a pale cap. Above the planted roof the gable
// has a pair of lights north of the stack and a four-light group under and
// south of it. t runs south from z = -85.3.
export const pendletonWestGable={x:-57.6,z0:-85.3,len:9.0,base:53.45,eaves:58.0,apex:62.2,peak:4.5,
  stack:{l:3.4,r:5.7,lo:59.6,top:64.4,back:1.3},sill:54.05,head:56.0,windows:[{t:1.4,w:1.54,lights:2},{t:6.0,w:3.0,lights:4}]};
export function addPendletonWestGable(parts,ground){
  const g=pendletonWestGable,v=(t,y,d=0)=>[g.x-d,y,g.z0+t];
  brickPanel(parts,v,0,g.len,g.base,g.eaves,0);
  gable(parts,v,g.peak,g.len/2,g.eaves,g.apex,0);
  for(const {t,w,lights} of g.windows){
    const sill=seatedSill(ground,g.sill,g.head,v(t-w/2,g.sill),v(t+w/2,g.sill));
    if(sill!==null)addPendletonCasement(parts,v,t,w,sill,g.head,lights);
  }
  const {l,r,lo,top,back}=g.stack,uv=(a,b,y0,y1)=>[[a/3.5,y0/3.5],[b/3.5,y0/3.5],[b/3.5,y1/3.5],[a/3.5,y1/3.5]];
  const both=(batch,q,color,tex)=>{batch.quad(...q,color,tex);batch.quad(q[1],q[0],q[3],q[2],color,tex);};
  function box(a,b,y0,y1,d0,d1,color,batch,tex=true){
    for(const d of [d0,d1])both(batch,[v(a,y0,d),v(b,y0,d),v(b,y1,d),v(a,y1,d)],color,tex?uv(a,b,y0,y1):undefined);
    for(const t of [a,b])both(batch,[v(t,y0,d0),v(t,y0,d1),v(t,y1,d1),v(t,y1,d0)],color,tex?uv(d0,d1,y0,y1):undefined);
    both(batch,[v(a,y1,d0),v(b,y1,d0),v(b,y1,d1),v(a,y1,d1)],color);
  }
  box(l,r,lo,top,-back,.25,parts.wallColor,parts.bricks);
  box(l-.06,r+.06,top,top+.2,-back-.06,.31,stone,parts.trim,false);
}

// West of the second gable the outline is a low block, not a slated wing.
// Google Earth's 3D mesh (June 2022; straight down and from the north-west and
// south-west) shows a flat planted roof with a white coping, crossed along its
// north side by a white, flat-roofed glazed link with mullioned glass on both
// faces, which runs east into a white flat roof between the gable and the north
// wing. The surveyed roof gives the heights: 53.5 m for the planted roof, 56.85 m
// for the link and 57.0 m for the white roof. The link's place is the LiDAR's:
// in every 1 m strip from x -74 to -58 its class-6 roof returns run from
// z -89.05 to -86.3 (medians of the strips' edge points), with the 53.4 m
// planted roof's returns 0.1 m beyond each edge. That is the survey band's place
// (it was a little wider, -89.45 to -86.15), not the metre further north the
// mesh suggested.
// The class-6 LiDAR points (0.5 m bins) carry the link's 56.6 to 56.9 m roof on
// west past the outline, over Pendleton West's 53.4 m south link and the
// Arts Passage bridge, to the 56.65 m glazed circulation block at x -73.1;
// the mesh's white strip runs on there too. The link is drawn that far.
export const pendletonWestEnd={x0:-68.9,x1:-57.6,z0:-93.0,z1:-76.2,roof:53.5,
  link:{west:-73.1,z0:-89.1,z1:-86.3,top:56.85,bays:7,westBays:3,over:{north:53.42,south:52.92}},
  flat:{x0:-57.6,x1:-52.25,z0:-93.05,z1:-85.3,top:57.0}};
// The survey's faces over that ground (the low block and the white roof) are
// replaced by the drawing below; the rest of the surveyed roof stays. The
// cleaned laser ring ramps across the west end between the 53.5 m block and
// its taller neighbours, so that stretch of the ring is replaced too, from the
// north wing's corner round to the gable's south foot: flat at 53.5 m, with
// square steps up to the white roof at the gable's face line on the north and
// to the gable block's eave on the south.
const nearPoint=(p,x,z)=>Math.hypot(p[0]-x,p[2]-z)<.6;
export function clearPendletonWestEnd(survey){
  const {flat,roof,x0,x1,z0,z1}=pendletonWestEnd,t=[],v=[...survey.v];
  for(let i=0;i<survey.t.length;i+=3){
    const ids=survey.t.slice(i,i+3);
    const x=ids.reduce((s,k)=>s+survey.v[3*k],0)/30,z=ids.reduce((s,k)=>s+survey.v[3*k+2],0)/30;
    if(x< -57.45||(x<flat.x1-.1&&z<flat.z1))continue;
    t.push(...ids);
  }
  const at=k=>[v[3*k]/10,v[3*k+1]/10,v[3*k+2]/10],add=(x,y,z)=>(v.push(Math.round(10*x),Math.round(10*y),Math.round(10*z)),v.length/3-1);
  const edges=survey.edges.map(ring=>{
    // The north wing's south-west corner, and the ring's first point east of the gable on the south side.
    const start=ring.findIndex(k=>nearPoint(at(k),flat.x1,flat.z0));
    if(start<0)return ring;
    const n=ring.length,step=at(ring[(start+1)%n])[0]<at(ring[start])[0]-1?1:-1;
    let end=start;
    for(let i=1;i<n;i++){const k=ring[(start+step*i+n*2)%n],p=at(k);if(p[2]>z1-1.2&&p[0]>x1+.2){end=(start+step*i+n*2)%n;break;}}
    if(end===start)return ring;
    const eave=at(ring[end])[1];
    const north=at(ring[start])[2];
    const run=[[flat.x1,flat.top,north],[x1,flat.top,north],[x1,roof,north],[x0,roof,z0],[x0+.1,roof,z1],[x1,roof,z1-.05],[x1,eave,z1-.05]].map(p=>add(...p));
    if(step<0)run.reverse();
    const out=[];
    for(let i=0;i<n;i++){
      const between=step>0?(start<end?i>start&&i<end:i>start||i<end):(end<start?i>end&&i<start:i>end||i<start);
      if(between)continue;
      out.push(ring[i]);
      if(i===(step>0?start:end))out.push(...run);
    }
    return out;
  });
  return {...survey,v,t,edges};
}
export function addPendletonWestEnd(scene,parts,ground){
  const e=pendletonWestEnd,{link,flat}=e,white='#e6e4da',glassTone='#7d9aa3';
  const flatQuad=(batch,x0,z0,x1,z1,y,c)=>batch.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],c);
  const faceX=(batch,x,z0,z1,y0,y1,c,uv)=>batch.quad([x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0],c,uv);
  const faceZ=(batch,z,x0,x1,y0,y1,c,uv)=>batch.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],c,uv);
  const brickUV=(a,b,y0,y1)=>[[a/3.5,y0/3.5],[b/3.5,y0/3.5],[b/3.5,y1/3.5],[a/3.5,y1/3.5]];
  function box(batch,x0,z0,x1,z1,y0,y1,c){
    faceX(batch,x0,z0,z1,y0,y1,c);faceX(batch,x1,z0,z1,y0,y1,c);
    faceZ(batch,z0,x0,x1,y0,y1,c);faceZ(batch,z1,x0,x1,y0,y1,c);flatQuad(batch,x0,z0,x1,z1,y1,c);
  }
  // The planted roof either side of the link, inside a white coping.
  // Sedum mats in a few greens, as the mesh shows them mottled; flat colour, not tile.
  const greens=['#7f8a4c','#86904f','#768446','#8b9157'];
  for(const [z0,z1] of [[e.z0,link.z0],[link.z1,e.z1]]){
    const nx=Math.ceil((e.x1-e.x0)/1.6),nz=Math.ceil((z1-z0)/1.6);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const a=e.x0+(e.x1-e.x0)*i/nx,b=e.x0+(e.x1-e.x0)*(i+1)/nx,c=z0+(z1-z0)*j/nz,d=z0+(z1-z0)*(j+1)/nz;
      flatQuad(parts.trim,a,c,b,d,e.roof,greens[(i*7+j*3+(i*j)%3)%4]);
    }
  }
  // The coping runs to the gable's face, where it stops against the brick.
  const cope=e.roof+.3;
  box(parts.trim,e.x0-.02,e.z0,e.x1+.02,e.z0+.3,e.roof-.05,cope,white);
  box(parts.trim,e.x0+.08,e.z1-.3,e.x1+.02,e.z1+.02,e.roof-.05,cope,white);
  box(parts.trim,e.x0-.02,e.z0,e.x0+.3,link.z0,e.roof-.05,cope,white);
  box(parts.trim,e.x0+.03,link.z1,e.x0+.35,e.z1,e.roof-.05,cope,white);
  // The link: a white curb, mullioned glass on both long faces, a white fascia and roof.
  // West of the outline it stands on Pendleton West's south link (north face) and the
  // Arts Passage bridge (south face), so its curb starts at their roofs there.
  const glass=new Batch(),head=link.top-.35;
  const stretches=[{a:link.west,b:e.x0,bays:link.westBays,base:link.over},{a:e.x0,b:e.x1,bays:link.bays,base:{north:e.roof,south:e.roof}}];
  for(const {a:xa,b:xb,bays,base} of stretches){
    const span=(xb-xa)/bays;
    for(const [z,side,out] of [[link.z0,'north',-1],[link.z1,'south',1]]){
      const sill=base[side]+.15;
      box(parts.trim,xa,Math.min(z,z-.12*out),xb,Math.max(z,z-.12*out),base[side]-.05,sill,white);
      for(let i=0;i<bays;i++){
        const a=xa+i*span+.06,b=a+span-.12;
        if(sillClears(ground,[a,sill,z],[b,sill,z]))faceZ(glass,z,a,b,sill,head,glassTone);
      }
      for(let i=0;i<=bays;i++){
        const x=xa+i*span;
        box(parts.trim,x-.06,Math.min(z,z+.07*out),x+.06,Math.max(z,z+.07*out),sill,head,white);
      }
    }
  }
  box(parts.trim,link.west,link.z0-.08,e.x1,link.z1+.08,head,link.top,white);
  const panes=glass.mesh(scene);
  if(panes)panes.name='Pendleton west end link curtain wall';
  // The white flat roof the link runs into, over brick, between the gable and the north wing.
  flatQuad(parts.trim,flat.x0,flat.z0,flat.x1,flat.z1,flat.top,white);
  // The fascia stands proud of the ring's brick and its drip edge on the north.
  box(parts.trim,flat.x0-.06,flat.z0-.15,flat.x1,flat.z0+.25,flat.top-.3,flat.top+.12,white);
  box(parts.trim,flat.x0-.06,flat.z0,flat.x0+.25,flat.z1,flat.top-.3,flat.top+.12,white);
  for(const [z0,z1] of [[flat.z0,link.z0],[link.z1,flat.z1]])
    faceX(parts.bricks,flat.x0,z0,z1,e.roof,flat.top-.3,parts.wallColor,brickUV(z0,z1,e.roof,flat.top-.3));
}
// The Quad view in the Architectural Record reprint (PDF p.17) shows
// the west lobby under the low roof. The square stone surround, timber
// recess, V in the glazing and the adjacent casements follow that view.
// Dimensions and hardware are estimates. Keep the jambs inside the wall's
// collision margin and use the same at-grade threshold as the portal.
export function addPendletonWestLobby(parts,v,groundAt){
  const {trim,doors}=parts,t=westLobbyPosition,y=groundAt(t);
  for(const [a,b] of [[0,t-1.23],[t+1.23,18.2]]){
    panel(trim,v,a,b,y-1.1,y+.61,.094,plinth);
    panel(trim,v,a,b,y+.59,y+.69,.105,cut);
  }
  for(const [centre,width,lights] of [[1.66,2.04,3],[5.33,3.08,4],[14.68,3.64,4]])
    addPendletonCasement(parts,v,centre,width,y+.84,y+3.23,lights);
  addPendletonCasement(parts,v,14.68,3.12,y+4.85,y+7.15,3);

  const pt=(u,h,d)=>v(t+u,y+h,d);
  const face=(l,r,b,h,d,c)=>panel(trim,pt,l,r,b,h,d,c);
  face(-1.23,1.23,-.17,3.46,.068,stone);
  face(-1.29,1.29,3.37,3.48,.25,cut);
  face(-1.06,1.06,-.06,3.21,.076,'#745138');
  for(let i=0;i<18;i++){
    const a=-1.06+i*2.12/18;
    face(a,a+.111,-.05,3.21,.084,['#886747','#967554','#8f6f4e'][i%3]);
  }
  trim.quad(pt(-1.06,3.21,.07),pt(1.06,3.21,.07),pt(1.06,3.21,.21),pt(-1.06,3.21,.21),shade);
  trim.quad(pt(-1.23,3.46,0),pt(1.23,3.46,0),pt(1.23,3.46,.25),pt(-1.23,3.46,.25),cut);
  face(-1.23,1.23,3.21,3.37,.21,stone);
  panel(doors,pt,-.83,.83,.01,2.66,.10,'#392f25',doorUV);
  for(const side of [-1,1]){
    const s=(a,b,c,d,z,color)=>face(...(side===1?[a,b]:[-b,-a]),c,d,z,color);
    s(1.06,1.23,-.17,3.37,.21,stone);
    for(const x of [1.06,1.23]){
      const u=x*side;
      trim.quad(pt(u,-.17,.01),pt(u,-.17,.21),pt(u,3.37,.21),pt(u,3.37,.01),shade);
    }
    for(const bottom of [.94,1.97,2.94])s(1.22,1.30,bottom,bottom+.19,.18,cut);
    s(.016,.80,.03,2.61,.113,'#5f422c');
    s(.068,.73,.20,2.54,.122,'#3c5052');
    s(.068,.73,1.87,2.48,.127,'#536365');
    trim.quad(pt(.07*side,.44,.14),pt(.07*side,.93,.14),pt(.53*side,2.54,.14),pt(.70*side,2.54,.14),'#82918b');
    s(.018,.80,.035,.18,.14,'#967858');
    s(.10,.20,.80,1.35,.152,'#473726');
    s(.129,.172,.84,1.31,.19,'#d9bc84');
  }
  face(-1.05,1.05,-.09,.07,.20,shade);
}
