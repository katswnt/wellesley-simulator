// The College's Faculty Housing apartment photographs identify the front
// elevations at 668 Washington Street and 2 Norfolk Terrace. The Town's
// address points place them in measured roofprints 206 and 159 respectively.
import {shepardBay,shepardHedge} from './shepard-house-site.js';
import {addSurveyRoof,addSurveyWalls,surveyEaves} from './survey-roof.js';
import {seatedSill,seeded,sillClears} from './landscape-kit.js';
import {createRidgewayEntry,ridgewayEntry,ridgewayPiers,ridgewayWall} from './ridgeway-entry-site.js';

function face(a,b,batch,ground,eaves) {
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
  const p=(s,y,n=0)=>[a[0]+ux*s+uz*n,y,a[1]+uz*s-ux*n];
  const rect=(l,r,lo,hi,color,n=.09)=>batch.quad(p(l,lo,n),p(r,lo,n),p(r,hi,n),p(l,hi,n),color);
  const board=(l,r,n1,n2,y,color)=>batch.quad(p(l,y,n1),p(r,y,n1),p(r,y,n2),p(l,y,n2),color);
  const side=(s,d0,d1,lo,hi,color)=>batch.quad(p(s,lo,d0),p(s,lo,d1),p(s,hi,d1),p(s,hi,d0),color);
  function location(s,n=0){const v=p(s,0,n);return [v[0],v[2]];}
  const grade=(s,n=0)=>ground(...location(s,n));
  const top=s=>eaves(...location(s),grade(s)+6);
  return {p,rect,side,board,len,location,top,grade,ground};
}

function window(f,s,y,w,h,trim,n=.12,split=false) {
  const l=s-w/2,r=s+w/2;
  if(!sillClears(f.ground,f.p(l,y),f.p(r,y)))return;
  f.rect(l-.09,r+.09,y-.09,y+h+.09,trim,n);
  f.rect(l,r,y,y+h,'#526779',n+.021);
  f.rect(l+.025,r-.025,y+h*.51,y+h-.025,'#809099',n+.028);
  f.rect(l,r,y+h*.50-.025,y+h*.50+.025,trim,n+.037);
  if(split)f.rect(s-.03,s+.03,y,y+h,trim,n+.037);
  f.rect(l-.15,r+.15,y-.16,y-.09,trim,n+.04);
}

function shrub(f,s,n,w,h,trim,shade,hedge=false) {
  const y=f.grade(s,n),colors=shade==='gold'?['#7d8251','#8d8d59','#777c49']:['#627348','#73824f','#566a42'];
  const point=(i,r,t)=>f.p(s+Math.cos(i*Math.PI/4)*r*w,y+h*t,n+Math.sin(i*Math.PI/4)*r*w*.80);
  const foot=i=>{
    const p=point(i,.66,.05);
    if(hedge)p[1]=f.ground(p[0],p[2])-.03;
    return p;
  };
  for(let i=0;i<8;i++){
    trim.quad(foot(i),foot(i+1),point(i+1,1,.62),point(i,1,.62),colors[i%3]);
    trim.quad(point(i,1,.62),point(i+1,1,.62),point(i+1,.66,.93),point(i,.66,.93),colors[(i+1)%3]);
    trim.tri(point(i,.66,.93),point(i+1,.66,.93),f.p(s,y+h,n),colors[(i+2)%3]);
  }
}

// The laser rim of Shepard's first front gable jumps to 54.3 m at the gable's
// east corner, 1.2 m over both neighbours, and the slate return drawn on that
// roof and its slate return stood up as a shard beside the gable. Seat that
// one corner at the higher neighbour, in a copy, so roof and walls still meet.
export function shepardSurvey(survey){
  const v=Array.from(survey.v);
  for(const ring of survey.edges??[])for(let k=0;k<ring.length;k++){
    const i=ring[k],x=v[3*i]/10,z=v[3*i+2]/10;
    if(Math.hypot(x-717.5,z-264.3)>.3)continue;
    const a=ring[(k+ring.length-1)%ring.length],c=ring[(k+1)%ring.length];
    v[3*i+1]=Math.min(v[3*i+1],Math.max(v[3*a+1],v[3*c+1]));
  }
  return {...survey,v};
}

// Edge 11, the 32 m south-west side, has no ground photograph. Google Earth's
// 3D mesh (looking north-east, heading 50) shows it as a second gabled front:
// four steep gables, the outer two white with a paired attic window, two
// first-floor windows and a wide ground window, the middle two hung dark
// with a wide attic window, two small dormers between the outer and middle
// gables, and three rows of windows under the eave. The College's class-6
// (building) laser returns put all four gable crests at 55.3 to 55.5 m and
// the gutter between them at about 51.2 m. Like most of the survey, they sit
// off the mapped outline (here 2.4 m east and 0.4 m south: SURVEY-REBUILD.md,
// the outline offset), which shows on every side of the house at once. Slid
// back onto the outline, the main roof spans this wall from end to end and
// the crests stand 3.8, 12.4, 19.9 and 28.8 m from the south-east end,
// symmetric about the middle as the mesh shows them. The white gables are as
// wide as the mesh draws them, their outer feet about 0.9 m in from the ends.
// Trees hide the ground under the middle gables; the old single row of windows
// is kept there.
// [centre along the edge from its south-east end, half width, dark, crest]
export const shepardGardenGables=[[3.8,2.9,false,55.4],[12.4,2.3,true,55.3],[19.9,2.3,true,55.5],[28.8,2.9,false,55.4]];
export const shepardGardenEave=51.2;
// A small flat-topped dormer clings to the outer foot of each white gable,
// just above the eave and tight against the rake.
export const shepardGardenEar={lo:.25,hi:1.10,w:.40};
function shepardGardenSide(f,trim,base,sill,{pale,fascia,slate}){
  const l=f.len,eave=shepardGardenEave,light='#d6dad2';
  f.rect(0,l,base,eave,pale);
  for(let y=sill+.12;y<eave-.12;y+=.22)f.rect(0,l,y,y+.014,'#d3d6cc',.10);
  f.rect(-.08,l+.08,eave-.08,eave+.05,fascia,.14);
  const white=shepardGardenGables.filter(g=>!g[2]);
  for(const [x,half,dark,crest] of shepardGardenGables){
    trim.tri(f.p(x-half,eave-.06,.12),f.p(x+half,eave-.06,.12),f.p(x,crest,.12),dark?'#4d4b45':pale);
    for(const sign of [-1,1]){
      const end=x+sign*half;
      trim.quad(f.p(end,eave,.16),f.p(x,crest+.05,.16),f.p(x,crest+.18,.18),f.p(end,eave+.13,.18),fascia);
      trim.quad(f.p(end,eave+.13,.18),f.p(x,crest+.18,.18),f.p(x,crest+.18,-.95),f.p(end,eave+.13,-.95),slate);
    }
    if(dark){
      window(f,x,eave+.45,1.95,.92,light,.17);
      for(const k of [-.33,.33])f.rect(x+k*1.95-.03,x+k*1.95+.03,eave+.45,eave+1.37,light,.21);
    }else{
      window(f,x,eave-1.15,1.2,.9,fascia,.17,true);
      for(const k of [-.95,.95])window(f,x+k,47.75,.84,1.3,light,.15);
      window(f,x,45.35,2.0,1.3,light,.15,true);
    }
  }
  // Where trees hide the wall, keep the single ground row the model had.
  for(let k=0;k<10;k++){
    const s=l*(k+.5)/10;
    if(white.some(([x,half])=>Math.abs(s-x)<half+.5))continue;
    window(f,s,sill+1.11,.84,1.54,'#d7dbd1');
  }
  for(const [g,half,,crest] of white){
    const {w}=shepardGardenEar,lo=eave+shepardGardenEar.lo,hi=eave+shepardGardenEar.hi,face=.2,back=-.9;
    const out=g<l/2?-1:1,x=g+out*(half*(1-(hi-eave)/(crest-eave))+w+.05);
    f.rect(x-w,x+w,lo,hi,pale,face);
    for(const s of [x-w,x+w])f.side(s,back,face,lo,hi,pale);
    window(f,x,lo+.3,.5,.42,light,face+.03);
    f.board(x-w-.06,x+w+.06,back,face+.08,hi,slate);
  }
  // The small dormers sit midway between the outer and middle gables.
  const [outerSE,middleSE,middleNW,outerNW]=shepardGardenGables.map(g=>g[0]);
  for(const x of [(outerSE+middleSE)/2,(middleNW+outerNW)/2]){
    const lo=eave-.10,hi=eave+1.15,face=.22,back=-1.10,w=.62,peak=hi+.62;
    f.rect(x-w,x+w,lo,hi,pale,face);
    for(const s of [x-w,x+w])f.side(s,back,face,lo,hi,pale);
    window(f,x,lo+.28,.78,.72,light,face+.03,true);
    trim.tri(f.p(x-w-.06,hi,face+.02),f.p(x+w+.06,hi,face+.02),f.p(x,peak,face+.02),pale);
    for(const sign of [-1,1])trim.quad(f.p(x+sign*(w+.14),hi-.04,face+.12),f.p(x,peak+.04,face+.12),f.p(x,peak+.04,back),f.p(x+sign*(w+.14),hi-.04,back),'#626c72');
  }
}

function shepard(building,ground,trim,roofs) {
  const roof=shepardSurvey(building.roofSurvey),r=building.poly,eaves=surveyEaves(roof);
  const pale='#f2f2e7',fascia='#323a3d',slate='#485461',wood='#544e42';
  const base=Math.min(...r.map(p=>ground(...p)))-.35;
  // The edge returns pass through the steep front gables and roof planes.
  // Cladding ends at the eaves or at a gable; the higher returns are slate.
  addSurveyWalls(trim,trim,roof,base,slate,slate);
  addSurveyRoof(roofs,roof,'#626c72');
  const fronts=new Set([1,3,5,7,15,17,19,21]);
  for(let i=0;i<r.length;i++) {
    const f=face(r[i],r[(i+1)%r.length],trim,ground,eaves),l=f.len;
    if(i===11){shepardGardenSide(f,trim,base,44.50,{pale,fascia,slate});continue;}
    const publicSide=fronts.has(i),gable=[1,5,15,19].includes(i),bay=shepardBay.edges.includes(i);
    const sill=44.50,shoulder=publicSide?48.72:Math.min(49.65,f.top(l/2)-.16);
    f.rect(0,l,base,shoulder,pale);
    for(let y=sill+.12;y<shoulder-.12;y+=.22)f.rect(0,l,y,y+.014,'#d3d6cc',.10);
    f.rect(-.08,l+.08,shoulder-.08,shoulder+.05,fascia,.14);
    if(gable) {
      const x=l*.50,crest=Math.min(53.50,Math.max(f.top(x)+.55,52.65));
      const half=l*.52;
      // The College photograph shows the two middle gables, over the bays,
      // hung dark with a wide three-light window; the outer two are white.
      trim.tri(f.p(x-half,shoulder-.06,.12),f.p(x+half,shoulder-.06,.12),f.p(x,crest,.12),bay?'#4d4b45':pale);
      for(const sign of [-1,1]){
        const end=x+sign*half;
        trim.quad(f.p(end,shoulder,.16),f.p(x,crest+.05,.16),f.p(x,crest+.18,.18),f.p(end,shoulder+.13,.18),fascia);
        trim.quad(f.p(end,shoulder+.13,.18),f.p(x,crest+.18,.18),f.p(x,crest+.18,-.95),f.p(end,shoulder+.13,-.95),slate);
      }
      if(bay){
        window(f,x,49.40,1.95,.92,'#d6dad2',.17);
        for(const k of [-.33,.33])f.rect(x+k*1.95-.03,x+k*1.95+.03,49.40,50.32,'#d6dad2',.21);
      }else window(f,x,49.40,1.82,.92,fascia,.17,true);
      if(bay) {
        const {halfWidth,depth}=shepardBay,l=x-halfWidth,r=x+halfWidth,hi=48.17;
        f.rect(l,r,base,hi,wood,depth);
        for(const s of [l,r])f.side(s,.08,depth,base,hi,wood);
        for(const s of [x-.81,x+.81])window(f,s,sill+1.16,1.17,1.65,'#49483e',depth+.03,true);
        f.board(l-.14,r+.14,-.04,depth+.14,hi+.11,'#77766c');
        f.rect(l-.14,r+.14,hi-.03,hi+.11,'#696459',depth+.14);
      } else for(const s of [l*.26,l*.74])window(f,s,sill+1.05,1.04,1.48,'#d6dad2',.15);
    }else if(i===9||i===13){
      // Earth's 3D mesh shows each recessed end bay of the south-west side
      // with a wide first-floor window; the south-east one has a wide ground
      // window under it, the north-west one's ground floor is behind a bush.
      window(f,l/2,Math.min(47.75,shoulder-1.5),2.2,1.3,'#d6dad2',.15,true);
      if(i===9)window(f,l/2,45.35,2.2,1.3,'#d6dad2',.15,true);
      else window(f,l/2,sill+1.11,1.17,1.54,'#d7dbd1');
    }else if(l>2.4){
      const n=Math.max(1,Math.floor(l/3.0));
      for(let k=0;k<n;k++)window(f,l*(k+.5)/n,sill+1.11,l/n>4?1.17:.84,1.54,'#d7dbd1');
    }
    if(publicSide&&l>2.5)f.rect(l-.17,l-.08,sill,shoulder,fascia,.12);
    // One small gabled dormer on each of the two front roofs beside the bays.
    if(i===3||i===17){
      const x=l*(i===3?.30:.50),lo=shoulder-.10,hi=shoulder+1.15,face=.22,back=-1.10,w=.62;
      f.rect(x-w,x+w,lo,hi,pale,face);
      for(const s of [x-w,x+w])f.side(s,back,face,lo,hi,pale);
      window(f,x,lo+.28,.78,.72,'#d6dad2',face+.03,true);
      const peak=hi+.62;
      trim.tri(f.p(x-w-.06,hi,face+.02),f.p(x+w+.06,hi,face+.02),f.p(x,peak,face+.02),pale);
      for(const sign of [-1,1])trim.quad(f.p(x+sign*(w+.14),hi-.04,face+.12),f.p(x,peak+.04,face+.12),f.p(x,peak+.04,back),f.p(x+sign*(w+.14),hi-.04,back),'#626c72');
    }
  }
  // The photograph shows a clipped hedge between the street and windows.
  // Register its ends to the two outer gables; leave the path at each end clear.
  const line=face(r[15],r[8],trim,ground,eaves);
  for(const {s,n,width,height} of shepardHedge)shrub(line,s,n,width,height,trim,'gold',true);
  // Three warm masonry stacks: between the middle gables, between the
  // north-west pair, and beside the south-east gable.
  for(const [at,y,width] of [[.48,55.13,.64],[.24,54.6,.46],[.84,54.6,.46]]){
    const x=line.len*at,n=-3.25;
    line.rect(x-width,x+width,51.65,y,'#956a54',n+.45);
    line.rect(x-width,x+width,51.65,y,'#85604d',n-.45);
    for(const edge of [x-width,x+width])line.side(edge,n-.45,n+.45,51.65,y,'#8e6651');
    line.board(x-width-.09,x+width+.09,n-.53,n+.53,y+.08,'#746254');
  }
}

function shake(f,l,r,lo,hi,offset) {
  const tones=['#835f4b','#785643','#87624e','#795945','#886550'];
  let row=0;
  for(let y=lo;y<hi-.02;y+=.245,row++) {
    f.rect(l,r,y,Math.min(y+.025,hi),'#614b3e',offset);
    let index=0;
    for(let s=l+(row%2)*.25;s<r-.02;s+=.54,index++){
      const end=Math.min(r,s+.52);
      f.rect(s,end,y+.027,Math.min(y+.225,hi),tones[(index*13+row*7+index*row)%tones.length],offset+.008);
    }
  }
}

function ridgewayFieldstone(f,groundFloor,trim){
  const rock=['#827c6b','#948976','#79746a','#aa9b81','#8c8777'];
  const bottom=Math.min(f.grade(0),f.grade(f.len/2),f.grade(f.len))-.12;
  const random=seeded(3027+Math.round(f.len*263));
  f.rect(0,f.len,bottom,groundFloor,'#69675d',.065);
  for(let row=0,y=bottom;y<groundFloor-.045;y+=.27,row++){
    for(let s=0;s<f.len-.03;){
      const end=Math.min(f.len,s+.33+random()*.44);
      const hi=Math.min(groundFloor-.012,y+.24),lo=y+.018;
      if(hi>lo+.035&&end-s>.08){
        const l=s+.016,r=end-.018,c=(l+r)/2,m=(lo+hi)/2,cut=Math.min(.10,(r-l)*.22);
        const ring=[[l,lo+.036],[l+cut,lo],[r-cut*.78,lo+.013],[r,m-.018],
          [r-cut*.53,hi-.022],[l+cut*.94,hi],[l,m+.052]];
        const color=rock[Math.floor(random()*rock.length)],crest=f.p(c,m,.111+random()*.014);
        for(let k=0;k<ring.length;k++)trim.tri(crest,f.p(...ring[k],.079),f.p(...ring[(k+1)%ring.length],.079),color);
      }
      s=end;
    }
  }
}

function addRidgewayPorch(f,ground,trim){
  const {width,center,floor,porchBack,porchFront,stairFoot,stairHalf,pathHalf,pierWidth,pierDepth}=ridgewayEntry;
  const {base,treads,approach,railTop}=createRidgewayEntry(ground);
  const pale='#dfd8c5',fascia='#c7beaa',brick='#755443',mortar='#684d3e',deck='#b5ae9e',iron='#464641';
  const left=center-stairHalf,right=center+stairHalf;
  const l=center-pathHalf,r=center+pathHalf;
  const bottom=Math.min(f.grade(left,stairFoot),f.grade(right,stairFoot))-.16;
  const slab=(lo,hi,near,far,footing,top,color)=>{
    f.board(lo,hi,near,far,top,color);
    f.rect(lo,hi,footing,top,color,far);
    for(const s of [lo,hi])f.side(s,near,far,footing,top,color);
  };
  slab(.07,width-.07,porchBack,porchFront,bottom,floor,deck);
  for(const step of treads)slab(left,right,step.near,step.far,bottom,step.y,deck);
  for(let i=1;i<approach.length;i++){
    const a=approach[i-1],b=approach[i],tone='#77756e';
    trim.quad(f.p(l,a.l,a.d),f.p(l,b.l,b.d),f.p(r,b.r,b.d),f.p(r,a.r,a.d),tone);
    for(const [s,key] of [[l,'l'],[r,'r']])trim.quad(f.p(s,a[key],a.d),f.p(s,f.grade(s,a.d)-.015,a.d),
      f.p(s,f.grade(s,b.d)-.015,b.d),f.p(s,b[key],b.d),'#867e6d');
  }
  // One rail, the same one ridgeway-entry-site.js makes a barrier.
  for(const side of [-1]){
    const s=center+side*(stairHalf-.035),near=porchFront-.09,far=stairFoot-.04;
    for(const d of [near,5.22,5.78,far]){
      f.rect(s-.028,s+.028,base+.15,railTop(d),iron,d);
      f.side(s,d-.026,d+.026,base+.15,railTop(d),iron);
    }
    const bar=(offset,up)=>f.p(s+offset,railTop(up),up);
    const low=(offset,up)=>f.p(s+offset,railTop(up)-.046,up);
    trim.quad(bar(-.028,near),bar(.028,near),bar(.028,far),bar(-.028,far),iron);
    for(const offset of [-.028,.028])trim.quad(bar(offset,near),bar(offset,far),low(offset,far),low(offset,near),iron);
  }
  // Three arches remain open into the lower porch. The center opening
  // aligns with the simulated stair and the door on the recessed wall.
  const spring=floor+1.28,first=floor+2.62;
  for(const s of ridgewayPiers){
    f.rect(s-pierWidth/2,s+pierWidth/2,floor,spring,mortar,porchFront);
    for(const side of [-1,1])f.side(s+side*pierWidth/2,porchFront-pierDepth,porchFront,floor,spring,brick);
    for(let y=floor+.03;y<spring-.07;y+=.085)f.rect(s-pierWidth/2,s+pierWidth/2,y,y+.072,brick,porchFront+.024);
  }
  for(let i=1;i<ridgewayPiers.length;i++){
    const a=ridgewayPiers[i-1],b=ridgewayPiers[i],s=(a+b)/2,span=(b-a-pierWidth)/2,rise=.93;
    for(let j=0;j<12;j++){
      const t0=Math.PI*(1-j/12),t1=Math.PI*(1-(j+1)/12);
      const pt=(t,offset,d)=>f.p(s+(span+offset)*Math.cos(t),spring+(rise+offset)*Math.sin(t),d);
      const x0=s+(span+.15)*Math.cos(t0),x1=s+(span+.15)*Math.cos(t1);
      trim.quad(pt(t0,.13,porchFront),pt(t1,.13,porchFront),f.p(x1,first,porchFront),f.p(x0,first,porchFront),mortar);
      trim.quad(pt(t0,0,porchFront+.032),pt(t1,0,porchFront+.032),pt(t1,.16,porchFront+.032),pt(t0,.16,porchFront+.032),j%3===0?'#86604a':brick);
      trim.quad(pt(t0,0,porchFront),pt(t1,0,porchFront),pt(t1,0,porchFront-pierDepth),pt(t0,0,porchFront-pierDepth),mortar);
    }
  }
  f.rect(.08,width-.08,floor-.17,floor+.025,fascia,porchFront+.065);
  f.rect(center-.62,center+.62,floor,floor+2.12,'#d4c2a7',.085);
  f.rect(center-.53,center+.53,floor+.025,floor+2.025,'#513b32',.100);
  f.rect(center-.31,center+.31,floor+1.00,floor+1.78,'#536261',.112);
  f.rect(center+.34,center+.39,floor+.86,floor+.94,'#b49c62',.128);
  for(const y of [first,first+2.62]){
    slab(.07,width-.07,porchBack,porchFront+.14,y-.18,y,fascia);
    // The July 2022 Norfolk Terrace view shows open, closely spaced
    // pale balusters on both upper galleries, not solid panels.
    f.rect(.06,width-.06,y+.10,y+.17,fascia,porchFront+.015);
    for(let s=.12;s<width-.10;s+=.105)
      f.rect(s,s+.035,y+.17,y+.74,pale,porchFront+.015);
    f.rect(.06,width-.06,y+.74,y+.82,pale,porchFront+.024);
    // Stout square cream columns, as photographed, not slim posts.
    for(const s of ridgewayPiers){
      f.rect(s-.15,s+.15,y,y+2.62,pale,porchFront+.035);
      f.side(s-.15,porchFront-.26,porchFront+.035,y,y+2.62,fascia);
      f.side(s+.15,porchFront-.26,porchFront+.035,y,y+2.62,fascia);
      f.rect(s-.19,s+.19,y+2.47,y+2.62,fascia,porchFront+.055);
    }
    for(const s of [center-1.97,center+1.97])window(f,s,y+.45,1.04,1.55,fascia,.08);
  }
  slab(.03,width-.03,porchBack,porchFront+.25,first+5.08,first+5.28,'#6b6a62');
  f.rect(0,width,first+5.10,first+5.25,fascia,porchFront+.28);
}

function hippedDormer(f,trim,s,half,near,far,lo,hi,lights,wall,frame){
  f.rect(s-half,s+half,lo,hi,wall,near);
  for(const x of [s-half,s+half])f.side(x,far,near,lo,hi,wall);
  for(const [dx,w] of lights)window(f,s+dx,lo+.17,w,hi-lo-.36,frame,near+.03);
  const e=half+.18,t=half*.55,front=near+.16,back=far+.28,tone='#77746a';
  trim.quad(f.p(s-e,hi,front),f.p(s+e,hi,front),f.p(s+t,hi+.46,back),f.p(s-t,hi+.46,back),tone);
  trim.tri(f.p(s-e,hi,front),f.p(s-t,hi+.46,back),f.p(s-e,hi,back),tone);
  trim.tri(f.p(s+e,hi,front),f.p(s+e,hi,back),f.p(s+t,hi+.46,back),tone);
}

// Google Earth's 3D mesh, pinned by probing its points, puts a three-sided,
// three-storey bay on the north-east side near the north-west corner: its
// front about 2.8 to 4.6 m along edge 5, a metre proud of the wall.
export const ridgewayNorthBay={at:3.7,half:1.3,front:.8,out:.75,dormer:{at:2.5,lo:57.2}};
// Edge 1, the notch wall between the south-west wing's street corner and the
// gallery, read from two July 2022 panoramas on the drive (headings 170 and
// 185). Stations run from the street corner. The ground storey has a pair of
// sashes and a single; the storey above a wider window and a single over the
// one below. The birch hides the top storey, which keeps the one centred window.
export const ridgewayNotchWindows={48.1:[[1.6,.86],[3.65,.78,2]],51.3:[[1.4,.72],[3.12,1.2]]};

function ridgeway(building,ground,trim,roofs) {
  const roof=building.roofSurvey,r=building.poly,eaves=surveyEaves(roof);
  const bark='#775845',cream='#f0e6cd',roofEdge='#474e50',foundation='#807968';
  const base=Math.min(...r.map(p=>ground(...p)))-.33;
  addSurveyWalls(trim,trim,roof,base,bark,cream);
  addSurveyRoof(roofs,roof,'#77746c');
  const floor=47.48,levels=[48.10,51.30,54.53],front=face(r[7],r[0],trim,ground,eaves);
  function belt(f,l,w,n=0){
    f.rect(l,w,50.44,50.65,cream,n+.085);
    trim.quad(f.p(l,50.63,n+.17),f.p(w,50.63,n+.17),f.p(w,51.07,n+.025),f.p(l,51.07,n+.025),roofEdge);
  }
  for(let i=0;i<r.length;i++){
    const f=face(r[i],r[(i+1)%r.length],trim,ground,eaves),l=f.len;
    if(i===2){
      addRidgewayPorch(f,ground,trim);
      // A small hipped dormer with one window stands over the recess.
      hippedDormer(f,trim,l*.5,.72,-1.5,-3.2,56.86,57.94,[[0,.66]],bark,cream);
      continue;
    }
    // The north-east wing's street slope carries a hipped dormer with two windows.
    if(i===4)hippedDormer(f,trim,l*.62,1.02,-1.0,-3.2,56.78,57.86,[[-.42,.62],[.42,.62]],bark,cream);
    const street=i===0||i===1||i===3||i===4;
    if(street){
      const streetFloor=ridgewayEntry.floor;
      ridgewayFieldstone(f,streetFloor,trim);
      const courses=Math.min(56.9,Math.min(f.top(0),f.top(l/2),f.top(l))-.11);
      shake(f,0,l,streetFloor,courses,.061);
      f.rect(0,l,streetFloor-.045,streetFloor+.07,'#b4a991',.124);
      f.rect(0,l,50.20,50.33,cream,.108);
      for(const y of [48.1,51.3,53.96]){
        if(i===1&&ridgewayNotchWindows[y]){
          for(const [x,w,sashes=1] of ridgewayNotchWindows[y])
            for(let k=0;k<sashes;k++)window(f,x+(k-(sashes-1)/2)*(w+.08),y,w,1.46,cream,.13);
          continue;
        }
        const centers=l>9?[l*.24,l*.73]:[l/2];
        for(const x of centers){
          const top=f.top(x);
          if(y+1.46>=top-.10)continue;
          if(l>9){
            // Each group is narrow, wide, narrow: three sashes, the centre not split.
            window(f,x,y,.95,1.46,cream,.13);
            for(const offset of [-.84,.84])window(f,x+offset,y,.56,1.46,cream,.13);
          }else window(f,x,y,.82,1.46,cream,.13);
        }
      }
      // The north-east wing's fieldstone shows two basement windows, a
      // three-sash one under the group by the recess and a single one under
      // the far group. The south-west wing stands too high on its grade here.
      if(i===4)for(const [x,sashes] of [[l*.24,[[-.66,.46],[0,.78],[.66,.46]]],[l*.73,[[0,.74]]]]){
        const sill=seatedSill(ground,46.44,47.42,f.p(x-1.0,0),f.p(x+1.0,0));
        if(sill!==null)for(const [dx,w] of sashes)window(f,x+dx,sill,w,47.42-sill,cream,.13);
      }
      continue;
    }
    f.rect(0,l,base,floor,foundation,.05);
    const shoulder=Math.min(56.91,Math.min(...[0,.25,.5,.75,1].map(t=>f.top(l*t)))-.12);
    if(shoulder>floor+.5){
      if(i===7)shake(f,0,l,floor,shoulder,.060);
      else for(let y=floor+.10;y<shoulder-.05;y+=.25)f.rect(0,l,y,y+.025,'#634c3e',.06);
    }
    if(shoulder>55.5)f.rect(-.06,l+.06,shoulder-.11,shoulder+.03,cream,.085);
    belt(f,0,l);
    if(i===7)continue;
    const n=Math.max(1,Math.round(l/3.20));
    for(let k=0;k<n;k++){
      const x=l*(k+.5)/n,top=f.top(x);
      // Earth shows bare wall between the bay and the north-west corner.
      if(i===5&&x<ridgewayNorthBay.at+ridgewayNorthBay.half+.6)continue;
      for(const y of levels)if(y+1.56<top)window(f,x,y,1.02,1.62,cream,.13);
    }
  }
  // A three-sided bay of three storeys, its front a pair of sashes a
  // storey. One drawing serves the two street bays and the north-west one.
  function bay(host,edges,cap,pair){
    for(let i=0;i<3;i++){
      const a=edges[i],b=edges[i+1],f=face(host.location(...a),host.location(...b),trim,ground,eaves);
      f.rect(0,f.len,floor,cap-.08,bark);
      shake(f,0,f.len,floor,cap-.19,.10);
      belt(f,0,f.len,.09);
      f.rect(-.05,f.len+.05,cap-.27,cap+.01,cream,.15);
      for(const y of levels){
        if(pair&&i===1)for(const s of [f.len/2-.41,f.len/2+.41])window(f,s,y,.64,1.62,cream,.15);
        else window(f,f.len/2,y,Math.min(1.02,f.len-.26),1.67,cream,.15);
      }
    }
    const rim=edges.map(([s,n])=>host.p(s,cap,n));trim.quad(...rim,'#756f65');
  }
  {
    // The mesh shows the bay stopping under the main eave with a small hipped
    // roof of its own, and one small hipped dormer on the roof above, just
    // north-west of the bay, its face about 2.2 m behind the wall.
    const f=face(r[5],r[6],trim,ground,eaves),{at,half,front,out,dormer}=ridgewayNorthBay;
    const eave=Math.min(f.top(at-half),f.top(at),f.top(at+half)),cap=Math.min(57.10,eave)-.45;
    const edges=[[at-half,.05],[at-front,out],[at+front,out],[at+half,.05]];
    bay(f,edges,cap,true);
    const lip=([s,n],k)=>f.p(s+k*.10,cap+.02,n+(n>.1?.12:0)),tone='#77746a';
    const ridge=k=>f.p(at+k*front,eave-.02,0);
    trim.quad(lip(edges[1],-1),lip(edges[2],1),ridge(1),ridge(-1),tone);
    trim.tri(lip(edges[0],-1),lip(edges[1],-1),ridge(-1),tone);
    trim.tri(lip(edges[2],1),lip(edges[3],1),ridge(1),tone);
    hippedDormer(f,trim,dormer.at,.55,-2.2,-3.9,dormer.lo,dormer.lo+1.0,[[0,.6]],bark,cream);
  }
  // Both three-sided, three-storey bays and the narrow first-storey skirt
  // are visible in the College's winter view. The surveyed wall underneath
  // keeps the main footprint and the sampled eave profile intact.
  for(const x of [front.len*.19,front.len*.81])bay(front,[[x-2.04,.05],[x-.80,.94],[x+.80,.94],[x+2.04,.05]],57.10,false);
  for(const x of [front.len*.40,front.len*.60])for(const y of levels)window(front,x,y,1.03,1.68,cream,.15);
  const mx=front.len*.50,lo=57.27,hi=58.36,near=-.78,far=-2.68;
  front.rect(mx-1.54,mx+1.54,lo,hi,bark,near);
  for(const s of [mx-1.54,mx+1.54])front.side(s,far,near,lo,hi,bark);
  for(const s of [mx-.70,mx+.70])window(front,s,lo+.17,1.10,.72,cream,near+.03);
  trim.quad(front.p(mx-1.72,hi,near+.16),front.p(mx+1.72,hi,near+.16),
    front.p(mx+1.14,hi+.46,far+.28),front.p(mx-1.14,hi+.46,far+.28),'#77746a');
  // A low stone retaining wall, also photographed below the first row of
  // windows, follows the terrace and leaves both side approaches open.
  const {from:l,to:h,depth:n}=ridgewayWall;
  for(let s=l;s<h;s+=.60){
    const t=Math.min(h,s+.60),low=Math.min(front.grade(s,n),front.grade(t,n))-.1;
    const top=ridgewayWall.top-.13;
    front.rect(s,t,low,top,foundation,n);
    front.rect(s,t,top,top+.13,'#a59b81',n+.085);
    for(let y=low+.16;y<top-.10;y+=.23)front.rect(s+.015,t-.015,y,y+.14,'#928b77',n+.015);
    front.board(s,t,n-.23,n+.14,top+.13,'#a59983');
  }
  shrub(front,front.len*.055,2.53,.76,.95,trim,'green');
  shrub(front,front.len*.93,2.73,.81,1.12,trim,'gold');
}

export function createFacultyEastExteriors(geo,ground,{trim,roofs}) {
  const shepardHouse=geo.buildings[206],ridgewayApartments=geo.buildings[159];
  return building=>{
    if(!building.roofSurvey)return false;
    if(building===shepardHouse)shepard(building,ground,trim,roofs);
    else if(building===ridgewayApartments)ridgeway(building,ground,trim,roofs);
    else return false;
    return true;
  };
}
