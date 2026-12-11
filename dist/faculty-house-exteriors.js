// Facade geometry is registered to the 2025 roof outlines and the individual
// state address points. Photographic attribution lives in the public checklist.
import {addSurveyRoof,addSurveyWalls,surveyEaves} from './survey-roof.js';
import {cheeverPorch} from './cheever-porch-site.js';
import {cheeverEastPorch,cheeverNorthPorch,cheeverWingEntry} from './cheever-rear-site.js';
import {westLodgeBay} from './west-lodge-site.js';
import {makeFace,sash,fanlight,column,gable,entranceDoor,shrub,cladding} from './campus-house-exteriors.js';
import {sillClears} from './landscape-kit.js';

const white='#e3dfd0',timber='#614938',brick='#a56b57';
function houseWindows(f,y,top,step,frame,width=1.05){
  const count=Math.floor((f.len+.52)/3.20);
  for(let j=0;j<count;j++){
    const t=f.len*(j+.5)/count;
    for(let k=0;k<3;k++){
      const lo=y+.72+step*k;
      if(lo+1.47>top(t)-.21)continue;
      sash(f,t,lo,width,1.43,.105,frame,2,3);
    }
  }
}
function hallowell(f,i,y,top){
  if(f.len<1.38)return;
  const trim='#cdbda8',soffit=Math.min(top(.12),top(f.len-.12));
  if(soffit>y+3.4)f.rect(0,f.len,soffit-.16,soffit+.01,.086,timber);
  const pointed=i===11,secondGable=i===15;
  // The north-east gable end: two full rows, and the third row is one
  // window centred under the ridge.
  if(i===8){
    houseWindows(f,y,t=>Math.min(top(t),y+6.4),2.94,trim,.99);
    const ridge=hallowellGable.ridgeAt;
    if(y+.72+2*2.94+1.68<top(ridge))sash(f,ridge,y+.72+2*2.94,.99,1.43,.105,trim,2,3);
  }else if(!pointed)houseWindows(f,y,top,2.94,trim,.99);
  if(pointed||secondGable){
    const t=f.len/2,w=Math.min(f.len-.04,pointed?5.05:5.56),lo=y+.12,head=y+(pointed?5.52:5.69),peak=2.57,d=.147;
    if(pointed){
      f.rect(t-w/2,t+w/2,lo,head,d,'#d6c7ac');
      for(let j=0;j<=6;j++){const u=t-w/2+w*j/6;f.rect(u-.065,u+.065,lo,head,d+.021,timber);}
      for(const ht of [lo+.16,lo+2.33,lo+2.65,head-.21])f.rect(t-w/2,t+w/2,ht,ht+.14,d+.042,timber);
      for(const k of [-1,1]){
        f.bar([t+k*(w*.48),lo+2.73],[t+k*.66,head-.20],.156,d+.052,timber);
        sash(f,t+k*1.36,lo+.72,.77,1.12,d+.080,timber,2,3);
      }
      entranceDoor(f,t,lo,.98,2.09,d+.09,timber,'#604a38',true);
      sash(f,t,lo+3.07,.99,1.49,d+.088,timber,2,3);
      gable(f,t,w+.20,head,peak,d+.03,-1.92,'#d6c7ac',timber);
      f.rect(t-.065,t+.065,head,head+peak-.08,d+.08,timber);
      for(const k of [-1,1]){
        f.bar([t+k*w*.31,head+.10],[t+k*.15,head+peak*.82],.125,d+.08,timber);
      }
    }else{
      // The Faculty Housing photograph shows this as a tall, steep brick
      // gable beside the dormered eaves of the next wall, and the survey's
      // eave rises to 54.3 m there, 3.4 m from that corner.
      const at=3.4,wide=4.6,rise=Math.max(peak,54.25-head);
      gable(f,at,wide,head,rise,d,-rise-.4,'#a46e59',timber);
      sash(f,at,head+.16,.85,1.11,d+.06,trim,2,3);
      sash(f,at,head+rise*.56,.46,.70,d+.06,trim,1,2);
    }
  }
  if(i===13){
    const lo=y+5.25,hi=lo+1.27,d=.085;
    f.box(.15,f.len-.15,lo,hi,-1.06,d,'#9a8a75');
    for(const k of [.20,.50,.80])sash(f,f.len*k,lo+.11,.68,.89,d+.035,'#d6c8b1',2,2);
    f.quad([[.02,hi+.025,d+.14],[f.len-.02,hi+.025,d+.14],[f.len-.02,hi+.57,-1.33],[.02,hi+.57,-1.33]],'#71736e');
  }
  if(i===11||i===13)for(const t of [.13,.83])shrub(f,f.len*t,.67,y-.10,.80,.60,Math.round(t*17));
}
function horton(f,i,y,top){
  if(f.len<1.6)return;
  const main=i===14,surround='#ccbea6',head=Math.min(top(.12),top(f.len-.12));
  if(!main&&![0,2,16,18].includes(i))houseWindows(f,y,top,2.91,surround,1.00);
  if(head>y+3.50)f.rect(0,f.len,head-.13,head+.015,.065,'#746b5a');
  if([0,2,18].includes(i))hortonGarden(f,i,y,top,surround);
  // August 2023 Street View from Washington Street. The tall pavilion gable
  // (edge 14) is plain brick: two windows a storey over a string course and
  // a triple window in the gable.
  if(main){
    const t=f.len*.50;
    for(const k of [-1,1]){
      sash(f,t+k*1.55,y+.72+(k<0?.35:0),1.0,k<0?1.20:1.55,.105,surround,2,3);
      sash(f,t+k*1.55,y+3.63,1.0,1.55,.105,surround,2,3);
    }
    f.rect(0,f.len,y+3.05,y+3.17,.06,surround);
    const g=y+6.25;
    if(top(t)-.40>g+1.15){
      for(const k of [-.68,0,.68])sash(f,t+k,g,.60,1.15,.11,surround,2,3);
      f.box(t-1.08,t+1.08,g+1.20,g+1.32,.02,.15,surround);
    }
    for(const k of [-1,1])shrub(f,t+k*2.89,.89,y-.18,1.33,.82,Math.round(20+k));
  }
  // Edge 16, the set-back wing on the road (t runs south-west to north-east):
  // a small front gable at its south-west end, the round-arched entrance,
  // two rows tucked under the low eave and two gabled dormers on the slope.
  if(i===16){
    const floor=44.62,low=45.0,high=46.75,eave=head;
    for(const x of [1.05,2.45])sash(f,x,high,.78,1.30,.105,surround,2,3);
    sash(f,1.75,low,1.60,1.40,.105,surround,3,3);
    gable(f,1.75,3.55,eave,2.55,.12,-2.2,brick,'#b8ab96');
    sash(f,1.75,eave+.42,.66,.78,.16,surround,2,2);
    for(const x of [4.9,7.9])sash(f,x,high,1.0,1.30,.105,surround,2,3);
    sash(f,7.9,low,1.0,1.40,.105,surround,2,3);
    sash(f,11.4,low+.85,.90,1.10,.105,surround,2,3);
    const at=f.p(4.9,0),doorFoot=f.hAt(at[0],at[2])+.12;
    entranceDoor(f,4.9,doorFoot,1.0,2.0,.14,surround,'#5d4636',false);
    fanlight(f,4.9,doorFoot+2.02,.42,.15,surround);
    for(const x of [4.9,9.0]){
      f.box(x-.78,x+.78,eave-.15,eave+1.20,-2.3,-.55,'#6f706b');
      for(const k of [-.3,.3])sash(f,x+k,eave+.18,.50,.78,-.53,surround,2,2);
      gable(f,x,1.72,eave+1.20,.62,-.50,-2.4,'#d8d2c4',surround);
    }
    for(const x of [3.6,10.4])shrub(f,x,.9,y-.15,1.0,.75,Math.round(x*7));
    // The wing's one chimney (August 2023 Street View and the satellite): a
    // plain brick stack just south-east of the ridge, behind the south-west
    // dormer, about a metre clear of the 55 m ridge under a pale cap and a
    // round rain cap.
    f.box(3.5,4.5,53.0,56.0,-5.25,-4.55,brick);
    f.box(3.42,4.58,56.0,56.12,-5.33,-4.47,'#bdb6a8');
    f.box(3.88,4.12,56.12,56.32,-5.02,-4.78,'#8f9496');
  }
  if(i===12){
    const t=f.len*.46;
    entranceDoor(f,t,y+.10,1.20,2.15,.14,surround,'#6e5845',true);
    f.box(t-.98,t+.98,y+2.21,y+2.41,.01,.27,surround);
    for(const k of [-1,1])shrub(f,t+k*3.24,1.07,y-.12,1.21,.86,9+k);
  }
}
// The garden (south-east) side, counted in Google Earth's 2022 mesh from the
// south-east: a front gable at each end of the main block, two two-storey
// bays each under a small gable between them, a low flat-roofed projection
// on the ground floor between the bays, and copper-capped dormers. The walls
// keep the survey's heights; the attic row sits only where the mesh shows a
// gable or dormer window. Bays stand no further out than the footprint allows
// a walker to meet them.
function hortonGarden(f,i,y,top,surround){
  const r1=y+.72,r2=r1+2.91,r3=r2+2.91,out=.12;
  // Projections are masonry, so the glazing in them is backed like the walls'.
  const mass=(l,r,lo,hi)=>{f.box(l,r,lo,hi,0,out,brick);f.quad([[l,lo,out+.004],[r,lo,out+.004],[r,hi,out+.004],[l,hi,out+.004]],brick,f.bricks);};
  const one=(t,lo,w=1.0,h=1.43,d=.105)=>sash(f,t,lo,w,h,d,surround,2,3);
  const pair=(t,lo)=>{for(const k of [-.36,.36])sash(f,t+k,lo,.62,1.15,.105,surround,2,3);};
  const dormer=t=>{one(t,r3,.9,1.15);f.box(t-.62,t+.62,r3+1.30,r3+1.46,-.25,.32,'#c4876a');f.box(t-.5,t+.5,r3+1.46,r3+1.58,-.25,.24,'#b97c60');};
  const bay=t=>{
    const half=1.3,hi=r2+1.43+.30;
    mass(t-half,t+half,y-.25,hi);
    for(const lo of [r1,r2])sash(f,t,lo,1.75,1.43,out+.03,surround,3,3);
    f.box(t-half-.08,t+half+.08,hi,hi+.13,-.02,out+.08,'#5f6466');
    pair(t,r3);
    gable(f,t,3.0,top(t)-.10,1.90,.06,-2.3,brick,surround);
  };
  if(i===0){
    // t runs from the north-east end of the recessed middle.
    bay(4.7);bay(12.0);
    mass(6.5,10.5,y-.25,y+3.25);
    f.box(6.42,10.58,y+3.25,y+3.37,-.02,out+.08,'#5f6466');
    for(const t of [7.5,9.5])one(t,r1,1.0,1.43,out+.03);
    pair(8.5,r2);dormer(8.5);
    one(1.6,r1);one(1.6,r2);dormer(1.6);
  }else if(i===2){
    // The south-west front gable: a band of three below, two above, a pair in the gable.
    for(const t of [2.4,3.7,5.0])one(t,r1,.95);
    for(const t of [2.0,5.9])one(t,r2);
    pair(4.0,r3);
  }else{
    // The north-east front gable on the wing; the wing's far end is behind
    // trees in every view, so its windows stay as they were.
    for(const t of [1.73,5.19,8.65])for(const lo of [r1,r2,r3])if(lo+1.47<=top(t)-.21)one(t,lo);
    for(const t of [13.2,14.2,15.2])one(t,r1,.9);
    for(const t of [12.5,15.5])one(t,r2);
    pair(13.9,r3);
  }
}
// Cheever's garden side (edge 0, t from its north corner) and the wing's
// north end (edge 23, t from its west corner) have no ground photograph.
// Google Earth's 2022 3D mesh, from the east-south-east and the north-north-
// east, shows their rows, openings and porches; fine trim is not read from it.
// Garden side: three bays; one window, two, one under the cornice; two in
// each bay on the floor below; on the ground a window with narrow side lights
// in the north bay, an enclosed one-storey porch across the middle bay, and
// the south bay behind a tree, where the two windows the model had are kept;
// one small hipped dormer centred on the roof above.
function cheeverGarden(f,y,top,whitewash){
  const r1=y+.72,r2=y+3.82,r3=y+6.92;
  const one=(t,lo,w=1.05)=>{if(lo+1.47<=top(t)-.21)sash(f,t,lo,w,1.43,.105,white,2,3);};
  for(const t of [3.3,8.2,10.9,15.6])one(t,r3);
  for(const t of [2.1,4.7,8.3,10.9,14.5,17.1])one(t,r2);
  one(3.5,r1,1.15);
  for(const k of [-1,1])sash(f,3.5+k*.92,r1,.42,1.43,.105,white,1,3);
  for(const t of [14.25,17.42])one(t,r1);
  cheeverPorchBox(f,y,cheeverEastPorch,cheeverEastPorch.door,whitewash);
  // One small hipped dormer of two lights, centred on the slope above.
  const t=cheeverEastPorch.door,lo=top(t)-.05,hi=lo+1.15,face=-.62,back=-2.55,peak=[t,hi+.6,-1.55];
  f.box(t-.78,t+.78,lo,hi,back,face,whitewash);
  for(const k of [-.3,.3])sash(f,t+k,lo+.3,.46,.72,face+.02,white,2,2);
  const e=[[t-.88,hi,face+.10],[t+.88,hi,face+.10],[t+.88,hi,back],[t-.88,hi,back]];
  f.tri(e[0],e[1],peak,'#8c8073');f.tri(e[1],e[2],peak,'#8c8073');f.tri(e[3],e[0],peak,'#8c8073');
}
// Wing's north end: a small centred gable with a pair of windows in it; on
// the floor below one window toward each corner and a pair in the middle; a
// one-storey porch on four posts across the whole end, over the ground row,
// its openings dark: screened, or in shadow.
function cheeverNorthEnd(f,y,top,whitewash){
  const r1=y+.72,r2=y+3.82,c=f.len/2;
  const one=(t,lo,w=1.05)=>{if(lo+1.47<=top(t)-.21)sash(f,t,lo,w,1.43,.105,white,2,3);};
  const count=Math.floor((f.len+.52)/3.20);
  for(let j=0;j<count;j++)one(f.len*(j+.5)/count,r1);
  for(const t of [1.7,c-.85,c+.85,f.len-1.7])one(t,r2,t===1.7||t===f.len-1.7?1.05:.9);
  const base=top(c)-.10;
  gable(f,c,4.2,base,2.0,.06,-2.3,'#bec0b2',white);
  for(const k of [-.45,.45])sash(f,c+k,base+.22,.7,.95,.09,white,2,2);
  cheeverPorchBox(f,y,cheeverNorthPorch,null,whitewash);
}
// Wing's east side (edge 26, t from its north corner). A closer Google Earth
// view (heading 275), pinned by probing the mesh, shows four windows on the
// upper floor in two pairs, each pair shuttered on its outer sides; three on
// the ground floor south of a small one-storey entry in the corner by the
// north block (not drawn: it needs its own collision); and two hipped dormers
// on the roof above, each about 1.5 m wide with a window about 1 m wide.
export const cheeverWingEastPlan={upper:[1.55,3.0,6.8,7.85],ground:[3.4,6.1,8.6],dormers:[2.3,7.35]};
function cheeverWingEast(f,y,top,whitewash){
  const {upper,ground,dormers}=cheeverWingEastPlan;
  for(const t of upper)sash(f,t,y+3.82,1.0,1.43,.105,white,2,3);
  for(const t of ground)sash(f,t,y+.72,1.0,1.43,.105,white,2,3);
  // The corner entry: a whitewashed box with one window and a flat roof.
  const {from,to,depth,window:at,roof}=cheeverWingEntry;
  f.box(from,to,y-.3,y+roof,0,depth,whitewash);
  sash(f,at,y+.72,1.0,1.43,depth+.02,white,2,3);
  f.box(from,to+.12,y+roof,y+roof+.16,0,depth+.12,'#5d6261');
  for(const t of dormers){
    const lo=top(t)+.15,hi=lo+1.2,face=-.6,back=-2.55,w=.74,peak=[t,hi+.66,-1.4];
    f.box(t-w,t+w,lo,hi,back,face,whitewash);
    sash(f,t,lo+.22,.95,.8,face+.02,white,2,2);
    const e=[[t-w-.1,hi,face+.1],[t+w+.1,hi,face+.1],[t+w+.1,hi,back],[t-w-.1,hi,back]];
    f.tri(e[0],e[1],peak,'#8c8073');f.tri(e[1],e[2],peak,'#8c8073');f.tri(e[3],e[0],peak,'#8c8073');
  }
}
// A one-storey porch against the wall: deck, low wall, dark openings between
// square posts, an optional glazed door in the front, and a shed roof.
function cheeverPorchBox(f,y,{from,to,depth,posts},door,whitewash){
  const floor=y+.30,low=y+2.95,high=y+3.55,knee=floor+.75;
  const fronts=door===null?[[from,to]]:[[from,door-.55],[door+.55,to]];
  f.box(from,to,y-.3,floor,0,depth,'#b3b1a1');
  if(door!==null)f.box(door-.9,door+.9,y-.3,y+.15,depth,depth+.35,'#aaad9e');
  for(const [l,r] of fronts)f.box(l,r,floor,knee,depth-.12,depth,whitewash);
  for(const t of [from,to-.12])f.box(t,t+.12,floor,knee,0,depth,whitewash);
  for(const [l,r] of fronts)f.rect(l,r,knee,low-.05,depth-.07,'#3f4645');
  for(const t of [from+.06,to-.06])f.quad([[t,knee,0],[t,knee,depth-.07],[t,low-.05,depth-.07],[t,high-.05,0]],'#3f4645');
  for(const t of posts)f.box(t-.09,t+.09,floor,low,depth-.18,depth,whitewash);
  if(door!==null)entranceDoor(f,door,floor,.95,2.1,depth-.05,white,'#53574b',true);
  f.quad([[from-.2,low,depth+.25],[to+.2,low,depth+.25],[to+.2,high,0],[from-.2,high,0]],'#7f8584');
  f.box(from-.2,to+.2,low-.18,low,depth+.08,depth+.25,whitewash);
}
function cheever(f,i,y,top){
  const broad=i===20,whitewash='#e1dfcc';
  if(i>=3&&i<=17){
    const lo=y+.16,hi=y+3.76;
    f.box(0,f.len,lo-.17,lo+.025,-.58,.07,'#b8b6a6');
    f.box(0,f.len,hi-.14,hi+.07,-.86,.09,whitewash);
    if(i%2===1)column(f,f.len*.5,-.095,lo,hi-.12,.112,whitewash);
    return;
  }
  if(f.len<1.19)return;
  const head=Math.min(top(.03),top(f.len-.03));
  if(head>y+.75)cladding(f,y-.36,head,'#bec0b2',.223);
  if(head>y+2.9)f.box(0,f.len,head-.21,head+.055,-.08,.16,whitewash);
  if(i===0){cheeverGarden(f,y,top,whitewash);return;}
  if(i===23){cheeverNorthEnd(f,y,top,whitewash);return;}
  if(i===26){cheeverWingEast(f,y,top,whitewash);return;}
  if(!broad){houseWindows(f,y,top,3.10,white,1.17);return;}
  const t=cheeverPorch.center,w=cheeverPorch.width,floor=y+.18,headPorch=floor+3.13;
  f.quad([[-.16,y+9.70,.19],[f.len+.16,y+9.70,.19],[f.len-2.0,y+11.67,-3.84],[2.0,y+11.67,-3.84]],'#8c8073');
  f.box(-.19,f.len+.19,y+9.53,y+9.73,-.10,.24,whitewash);
  // The 1978 inventory photograph and the 2015 drive photograph: three bays
  // between four full-height pilasters; two shuttered windows a side bay on
  // the ground storey, one capped window a side bay above, a Palladian window
  // over the porch, and two short windows a bay under the cornice, each pair
  // framed by three shutters.
  const shutters='#586456',bay=6.4;
  for(const dx of [-9.25,-3.5,3.5,9.25]){
    f.box(t+dx-.19,t+dx+.19,floor-.12,y+9.42,.02,.15,whitewash);
    f.box(t+dx-.26,t+dx+.26,y+9.08,y+9.42,.02,.19,whitewash);
  }
  for(const side of [-1,1]){
    for(const k of [-1.38,1.38]){
      const at=t+side*bay+k;
      sash(f,at,floor+.70,1.05,1.89,.09,white,2,4);
      for(const a of [-1,1])f.rect(at+a*.78-.16,at+a*.78+.16,floor+.70,floor+2.61,.117,shutters);
      f.box(at-.68,at+.68,floor+2.68,floor+2.84,.02,.17,whitewash);
    }
    const up=t+side*bay;
    sash(f,up,floor+4.11,1.17,1.89,.09,white,2,4);
    for(const a of [-1,1])f.rect(up+a*.85-.17,up+a*.85+.17,floor+4.11,floor+6.02,.117,shutters);
    f.box(up-.80,up+.80,floor+6.10,floor+6.30,.02,.20,whitewash);
  }
  for(const dx of [-bay,0,bay]){
    for(const k of [-1,1])sash(f,t+dx+k*.98,floor+7.70,.88,1.16,.094,white,2,2);
    for(const k of [-1.96,0,1.96])f.rect(t+dx+k-.15,t+dx+k+.15,floor+7.70,floor+8.86,.120,shutters);
  }
  sash(f,t,floor+3.66,1.30,1.83,.095,white,3,4);fanlight(f,t,floor+5.49,.65,.11,white);
  for(const k of [-1,1])sash(f,t+k*1.10,floor+3.70,.50,1.62,.095,white,1,4);
  f.box(t-1.45,t+1.45,floor+3.50,floor+3.62,.02,.17,whitewash);
  // One centred dormer of three lights on the front slope.
  {
    const lo=y+9.55,top=y+10.78,face=-.62,back=-2.55,peak=[t,y+11.42,-1.55];
    f.box(t-.98,t+.98,lo,top,back,face,whitewash);
    for(const k of [-.58,0,.58])sash(f,t+k,y+9.86,.46,.72,face+.02,white,2,2);
    const e=[[t-1.08,top,face+.10],[t+1.08,top,face+.10],[t+1.08,top,back],[t-1.08,top,back]];
    f.tri(e[0],e[1],peak,'#8c8073');f.tri(e[1],e[2],peak,'#8c8073');f.tri(e[3],e[0],peak,'#8c8073');
  }
  f.box(t-w/2,t+w/2,headPorch-.18,headPorch+.075,-.015,2.38,whitewash);
  // Four columns across the front in two pairs (2015 drive photograph); the
  // outer two stand again at the wall. Each has its own collision block.
  for(const dx of cheeverPorch.columns)column(f,t+dx,cheeverPorch.front,floor,headPorch-.13,cheeverPorch.radius,white);
  for(const dx of [-2.81,2.81])column(f,t+dx,cheeverPorch.back,floor,headPorch-.13,cheeverPorch.radius,white);
  entranceDoor(f,t,floor,1.45,2.27,.13,white,'#53574b',true);
  // The deck and its three steps stand where cheever-porch-site.js gives the walker footing.
  const {slabTop,slabDepth,stepHalf,steps}=cheeverPorch;
  // Both are swept after snow.
  f.box(t-w/2,t+w/2,floor-.18,y+slabTop,.05,slabDepth,'#b3b1a1',f.trim.part('pavement'));
  for(const [front,lift] of steps)f.box(t-stepHalf,t+stepHalf,floor-.31,y+lift,.05,front,'#aaad9e',f.trim.part('pavement'));
  // The low rail flanks the public drive as seen in the 2013 photograph.
  for(const k of [-1,1]){
    const l=t+k*6.80-2.49,r=l+4.98;
    f.box(l,r,y+.23,y+.35,6.73,6.90,whitewash);f.box(l,r,y+.97,y+1.075,6.73,6.91,whitewash);
    for(let q=0;q<=11;q++){const xx=l+(r-l)*q/11;f.box(xx-.055,xx+.055,y+.29,y+.99,6.75,6.86,whitewash);}
    for(const xx of [l,r])f.box(xx-.12,xx+.12,y+.04,y+1.18,6.69,6.94,whitewash);
    shrub(f,t+k*6.51,1.25,y-.11,1.55,1.10,10+k);
  }
  // Two tall stacks behind the front slope and two shorter ones at the sides.
  for(const [dx,top,d] of [[-5.1,14.50,-5.1],[2.7,14.50,-5.1],[-8.2,13.30,-7.6],[8.2,13.30,-7.6]]){
    const r=t+dx;f.box(r-.44,r+.44,y+10.3,y+top,d,d+.93,'#a77562');
    f.box(r-.51,r+.51,y+top-.07,y+top+.13,d-.07,d+1.0,'#9b6e5a');
  }
}
function westLodge(b,hAt,{trim,roofs,stone}){
  // An OSM outline exists here without a LiDAR roof. The archive front
  // photograph resolves the main east gable, the north cross gable and bay.
  const p=b.poly,y=hAt(-620.06,-277.67),start=y-.28,eave=y+3.60,ridge=y+8.66;
  const sign=Math.sign(p.reduce((s,a,i)=>{const q=p[(i+1)%p.length];return s+a[0]*q[1]-a[1]*q[0];},0));
  const faces=p.map((a,i)=>makeFace(a,p[(i+1)%p.length],sign,trim,hAt));
  const tone='#b7a893',wood='#d1c3a8',dark='#716556',slate='#6e706c';
  faces.forEach((f,i)=>{
    const l=f.len,mid=l/2;
    const corners=[f.p(0,start),f.p(l,start),f.p(l,eave),f.p(0,eave)];
    stone.quad(...corners,tone,[[0,0],[l/2,0],[l/2,(eave-start)/2],[0,(eave-start)/2]]);
    if(i===0||i===2){
      stone.tri(f.p(0,eave),f.p(l,eave),f.p(mid,ridge),tone,[[0,0],[l/2,0],[l/4,(ridge-eave)/2]]);
      for(const a of [0,l])f.bar([a-.09,eave],[mid,ridge+.05],.17,.13,wood);
      f.rect(.03,l-.03,eave-.12,eave+.025,.075,dark);
      if(i===0){
        // July 2017 campus-side view shows a pale upper oriel, with rough
        // stone continuing below. Faceted sides and underside project from
        // the gable; dimensions are estimated from the photograph.
        const lo=y+3.28,hi=y+5.54,front=1.03,half=.66,outer=1.16;
        f.box(mid-half,mid+half,lo,hi,.03,front,wood);
        for(const k of [-1,1]){
          const inner=mid+k*half,edge=mid+k*outer;
          f.quad([[inner,lo,front],[edge,lo,.04],[edge,hi,.04],[inner,hi,front]],wood);
          // Inset glazing follows the angled side rather than the wall plane.
          f.quad([[inner+k*.10,lo+.39,front-.13],[edge-k*.10,lo+.39,.18],
            [edge-k*.10,hi-.23,.18],[inner+k*.10,hi-.23,front-.13]],'#697a76');
          f.bar([inner,lo+.33],[inner,hi-.12],.08,front+.03,wood);
        }
        f.quad([[mid-half,lo,front],[mid+half,lo,front],[mid+outer,lo+.22,.04],[mid-outer,lo+.22,.04]],wood);
        f.quad([[mid-half-.08,hi,front+.08],[mid+half+.08,hi,front+.08],
          [mid+outer+.10,hi+.42,.02],[mid-outer-.10,hi+.42,.02]],slate);
        sash(f,mid,lo+.40,1.03,1.60,front+.045,wood,1,2);
        // The pierced panel under the bargeboards appears in the archive view.
        const loPanel=ridge-1.29;f.tri([mid-.97,loPanel,.11],[mid+.97,loPanel,.11],[mid,ridge,.11],wood);
        for(const [cx,cy,r] of [[mid,loPanel+.61,.15],[mid-.34,loPanel+.24,.15],[mid+.34,loPanel+.24,.15]]){
          for(let j=0;j<7;j++){const a=j*Math.PI*2/7,z=(j+1)*Math.PI*2/7;f.tri([cx,cy,.125],[cx+r*Math.cos(a),cy+r*Math.sin(a),.125],[cx+r*Math.cos(z),cy+r*Math.sin(z),.125],dark);}
        }
      }else {houseWindows(f,y,()=>eave,2.75,wood,.89);sash(f,mid,eave+.33,.91,1.20,.09,wood);}
    }else{
      const n=i===3?3:4;
      for(let j=0;j<n;j++){const t=i===3&&j===1?l*.58:(j+.5)*l/n;if(i===3&&j===2)continue;sash(f,t,y+.71,1.03,1.54,.095,wood,2,3);}
      if(i===3){
        const t=westLodgeBay.at,head=eave+.12,w=westLodgeBay.gableWidth,rx=l*.78;
        f.box(t-w/2,t+w/2,y+.06,head,-.04,westLodgeBay.gableDepth,tone);
        gable(f,t,w+.28,head,2.49,.45,-2.21,tone,wood);
        for(const k of [-1,1])sash(f,t+k*.36,head+.10,.53,1.02,.48,wood,2,2);
        // The archive and Central Street views show a three-sided ground
        // bay under this gable: three sashes across its front, one on each
        // angled side, on a panelled base under a slate hood. It stands about
        // 0.7 m proud of the gable; the walking outline in west-lodge-site.js follows it.
        const {depth:bay,half,outer}=westLodgeBay,sill=y+.78,top=y+2.62;
        f.box(t-half,t+half,y+.06,sill-.08,.36,bay,wood);
        f.rect(t-half,t+half,sill-.08,top,bay,wood);
        for(const k of [-1,1]){
          const inner=t+k*half,edge=t+k*outer;
          f.quad([[inner,y+.06,bay],[edge,y+.06,.36],[edge,sill-.08,.36],[inner,sill-.08,bay]],wood);
          f.quad([[inner,sill-.08,bay],[edge,sill-.08,.36],[edge,top,.36],[inner,top,bay]],wood);
          // Glazing a little proud of the angled side, inset from its ends.
          const at=u=>[inner+k*(outer-half)*u,bay+(.36-bay)*u+.03];
          const [s0,d0]=at(.17),[s1,d1]=at(.83);
          if(sillClears(hAt,f.p(s0,sill,d0),f.p(s1,sill,d1)))
            f.quad([[s0,sill,d0],[s1,sill,d1],[s1,top-.28,d1],[s0,top-.28,d0]],'#697a76');
        }
        for(const k of [-1,0,1])sash(f,t+k*.47,sill,.38,top-.28-sill,bay+.03,wood,1,2);
        f.box(t-half-.10,t+half+.10,top,top+.16,.30,bay+.12,wood);
        f.quad([[t-half-.10,top+.16,bay+.12],[t+half+.10,top+.16,bay+.12],[t+outer+.06,top+.16,.36],[t-outer-.06,top+.16,.36]],slate);
        // The door has its own smaller cross gable, one window in its peak.
        gable(f,rx,2.46,eave-.02,1.62,.12,-1.75,tone,wood);
        sash(f,rx,eave+.18,.58,.92,.15,wood,2,2);
        entranceDoor(f,rx,y+.05,1.0,2.14,.11,wood,'#5e5b4e',true);
        f.box(rx-.99,rx+.99,y+2.26,y+2.41,-.02,.82,dark);
        for(const a of [.08,.96])shrub(f,l*a,.67,y-.11,.71,.70,Math.round(a*26));
      }
    }
  });
  const left=faces[0].p(faces[0].len/2,ridge),right=faces[2].p(faces[2].len/2,ridge);
  // The slates are laid in bands of red and green across the gray.
  const lerp=(a,b,k,lift)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k+lift,a[2]+(b[2]-a[2])*k];
  for(const i of [1,3]){
    const f=faces[i],a=f.p(-.20,eave+.035,.16),b=f.p(f.len+.20,eave+.035,.16),c=i===1?right:left,d=i===1?left:right;
    roofs.quad(a,b,c,d,slate);
    for(const [k0,k1,band] of [[.24,.33,'#7d4f45'],[.52,.61,'#56675a']])
      trim.quad(lerp(a,d,k0,.03),lerp(b,c,k0,.03),lerp(b,c,k1,.03),lerp(a,d,k1,.03),band);
  }
  // The chimney stands on the ridge between the two north cross gables.
  const north=faces[3],t=north.len*.47,r=-faces[0].len/2;
  north.box(t-.36,t+.36,ridge-.9,ridge+1.13,r-.34,r+.34,'#8e7660');
  north.box(t-.40,t+.40,ridge+.72,ridge+.82,r-.40,r+.41,'#a7947e');
  north.box(t-.43,t+.43,ridge+1.04,ridge+1.25,r-.42,r+.42,'#8f816d');
}
// Cheever's north wing: the survey's wall run along the north end (edge 23)
// is levelled to the ground returns, so its roof ran down to the lawn with no
// wall under it. The wing's own eave (edge 22, 50.9 m) is carried round the
// north and east ends, and roof samples within 6 m of the north wall are
// raised to it, so the end reads as a wall under a hipped slope. A copy; the
// shared survey object is untouched.
export const cheeverWingEave=50.9;
const cheeverNorth=[[183.3,1025.0],[195.6,1028.9],[193.2,1036.4]];
export function cheeverSurvey(survey){
  const v=Array.from(survey.v),eave=cheeverWingEave*10;
  const [a,b,c]=cheeverNorth,len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  const onSegment=(x,z,p,q)=>{const dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-p[0]-t*dx,z-p[1]-t*dz)<.3;};
  const rim=new Set((survey.edges??[]).flat());
  for(let i=0;i<v.length/3;i++){
    const x=v[3*i]/10,z=v[3*i+2]/10,along=(x-a[0])*ux+(z-a[1])*uz,inside=(x-a[0])*uz-(z-a[1])*ux;
    if(rim.has(i)&&(onSegment(x,z,a,b)||onSegment(x,z,b,c)))v[3*i+1]=eave;
    else if(!rim.has(i)&&along>-.5&&along<len+.5&&Math.abs(inside)<6)v[3*i+1]=Math.max(v[3*i+1],eave);
  }
  return {...survey,v};
}
// Hallowell's north-east end (edge 8): the satellite shows the main ridge
// running straight out to a gable end, but the laser samples there are torn
// into two peaks. The last 3.5 m of roof are set to one gable: the north-west
// eave (53.3 m, the long side's) and the lower south-east eave (51.7 m) rise
// to the 55.6 m ridge, 5.4 m along the end wall. A copy; the survey file is
// untouched.
export const hallowellGable={from:[732.5,289.7],to:[738.9,297.1],ridgeAt:5.4,ridge:55.6,eaves:[53.3,51.7],depth:3.5};
export function hallowellGableHeight(t){
  const {from,to,ridgeAt,ridge,eaves}=hallowellGable,len=Math.hypot(to[0]-from[0],to[1]-from[1]);
  const u=Math.max(0,Math.min(len,t));
  return u<=ridgeAt?eaves[0]+(ridge-eaves[0])*u/ridgeAt:eaves[1]+(ridge-eaves[1])*(len-u)/(len-ridgeAt);
}
export function hallowellSurvey(survey){
  const v=Array.from(survey.v),{from,to,depth}=hallowellGable,len=Math.hypot(to[0]-from[0],to[1]-from[1]);
  const ux=(to[0]-from[0])/len,uz=(to[1]-from[1])/len;
  for(let i=0;i<v.length/3;i++){
    const x=v[3*i]/10,z=v[3*i+2]/10,t=(x-from[0])*ux+(z-from[1])*uz,inward=-((x-from[0])*uz-(z-from[1])*ux);
    if(t>-.3&&t<len+.3&&Math.abs(inward)<=depth)v[3*i+1]=Math.round(hallowellGableHeight(t)*10);
  }
  return {...survey,v};
}
export function createFacultyHouseExteriors(geo,hAt,{trim,roofs,bricks,stone=trim}){
  const styles=new Map([[geo.buildings[16],'cheever'],[geo.buildings[181],'hallowell'],[geo.buildings[218],'horton']]);
  return b=>{
    if(b===geo.buildings[295]){westLodge(b,hAt,{trim,roofs,stone});return true;}
    const style=styles.get(b);if(!style||!b.roofSurvey)return false;
    const isCheever=style==='cheever',survey=isCheever?cheeverSurvey(b.roofSurvey):style==='hallowell'?hallowellSurvey(b.roofSurvey):b.roofSurvey;
    const p=b.poly,base=Math.min(...p.map(v=>hAt(...v)))-.37,eave=surveyEaves(survey);
    if(isCheever){
      // The rounded southern survey ring marks the veranda eave. Its outer
      // columns are open, with a separate rear wall on the chord of the arc.
      const arc=p.slice(3,18),near=(x,z)=>arc.some(q=>Math.hypot(x-q[0],z-q[1])<1.17);
      const xyz=i=>survey.v.slice(3*i,3*i+3).map(n=>n/10);
      for(const ring of survey.edges)for(let j=0;j<ring.length;j++){
        const a=xyz(ring[j]),c=xyz(ring[(j+1)%ring.length]);
        if(near((a[0]+c[0])/2,(a[2]+c[2])/2))continue;
        trim.quad([a[0],base,a[2]],[c[0],base,c[2]],c,a,'#dbddce');
      }
      const chord=makeFace(p[2],p[19],1,trim,hAt),y=hAt(...p[19]);
      chord.rect(0,chord.len,base+.02,y+12.15,-.06,'#d5d7c8');
      // The sash sits in front of the solid rear wall, not coplanar with it.
      for(const t of [.19,.50,.81])for(const h of [.68,3.78,7.0])sash(chord,chord.len*t,y+h,1.0,1.43,.04,white,2,3);
    }else addSurveyWalls(bricks,trim,survey,base,style==='horton'?brick:'#996851','#866e58');
    // The survey triangulates the veranda eave to the upper house as steep
    // roof-coloured curtains. The 2013 photo shows a low open porch with the
    // pale house wall behind it. Remove only those steep south-end curtains;
    // retain the shallow measured porch roof and the rest of the survey.
    let roof=survey;
    if(isCheever){
      const {v,t}=roof,kept=[];
      for(let j=0;j<t.length;j+=3){
        const ids=t.slice(j,j+3),p=ids.map(i=>v.slice(3*i,3*i+3).map(n=>n/10));
        const [a,c,d]=p,u=c.map((n,k)=>n-a[k]),w=d.map((n,k)=>n-a[k]);
        const normal=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
        const size=Math.hypot(...normal),vertical=size&&Math.abs(normal[1])/size<.45;
        if(vertical&&p.reduce((sum,q)=>sum+q[2],0)/3>1061.4&&Math.max(...p.map(q=>q[1]))-Math.min(...p.map(q=>q[1]))>2)continue;
        kept.push(...ids);
      }
      roof={...roof,t:kept};
    }
    addSurveyRoof(roofs,roof,isCheever?'#8e8074':style==='horton'?'#757775':'#6f706b');
    const sign=Math.sign(p.reduce((s,a,i)=>{const q=p[(i+1)%p.length];return s+a[0]*q[1]-a[1]*q[0];},0));
    p.forEach((a,i)=>{
      const f={...makeFace(a,p[(i+1)%p.length],sign,trim,hAt),bricks},m=f.p(f.len/2,0),y=hAt(m[0],m[2]);
      const top=t=>{const q=f.p(t,0);return eave(q[0],q[2],y+5);};
      if(isCheever)cheever(f,i,y,top);else if(style==='horton')horton(f,i,y,top);else hallowell(f,i,y,top);
    });
    return true;
  };
}
