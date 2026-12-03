// The College's Faculty Housing apartment photographs identify the front
// elevations at 668 Washington Street and 2 Norfolk Terrace. The Town's
// address points place them in measured roofprints 206 and 159 respectively.
import {shepardBay} from './shepard-house-site.js';
import {addSurveyRoof,addSurveyWalls,surveyEaves} from './survey-roof.js';

function face(a,b,batch,ground,eaves) {
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
  const p=(s,y,n=0)=>[a[0]+ux*s+uz*n,y,a[1]+uz*s-ux*n];
  const rect=(l,r,lo,hi,color,n=.09)=>batch.quad(p(l,lo,n),p(r,lo,n),p(r,hi,n),p(l,hi,n),color);
  const board=(l,r,n1,n2,y,color)=>batch.quad(p(l,y,n1),p(r,y,n1),p(r,y,n2),p(l,y,n2),color);
  const side=(s,d0,d1,lo,hi,color)=>batch.quad(p(s,lo,d0),p(s,lo,d1),p(s,hi,d1),p(s,hi,d0),color);
  function location(s,n=0){const v=p(s,0,n);return [v[0],v[2]];}
  const grade=(s,n=0)=>ground(...location(s,n));
  const top=s=>eaves(...location(s),grade(s)+6);
  return {p,rect,side,board,len,location,top,grade};
}

function window(f,s,y,w,h,trim,n=.12,split=false) {
  const l=s-w/2,r=s+w/2;
  f.rect(l-.09,r+.09,y-.09,y+h+.09,trim,n);
  f.rect(l,r,y,y+h,'#526779',n+.021);
  f.rect(l+.025,r-.025,y+h*.51,y+h-.025,'#809099',n+.028);
  f.rect(l,r,y+h*.50-.025,y+h*.50+.025,trim,n+.037);
  if(split)f.rect(s-.03,s+.03,y,y+h,trim,n+.037);
  f.rect(l-.15,r+.15,y-.16,y-.09,trim,n+.04);
}

function shrub(f,s,n,w,h,trim,shade) {
  const y=f.grade(s,n),colors=shade==='gold'?['#7d8251','#8d8d59','#777c49']:['#627348','#73824f','#566a42'];
  const point=(i,r,t)=>f.p(s+Math.cos(i*Math.PI/4)*r*w,y+h*t,n+Math.sin(i*Math.PI/4)*r*w*.80);
  for(let i=0;i<8;i++){
    trim.quad(point(i,.66,.05),point(i+1,.66,.05),point(i+1,1,.62),point(i,1,.62),colors[i%3]);
    trim.quad(point(i,1,.62),point(i+1,1,.62),point(i+1,.66,.93),point(i,.66,.93),colors[(i+1)%3]);
    trim.tri(point(i,.66,.93),point(i+1,.66,.93),f.p(s,y+h,n),colors[(i+2)%3]);
  }
}

function shepard(building,ground,trim,roofs) {
  const roof=building.roofSurvey,r=building.poly,eaves=surveyEaves(roof);
  const pale='#f2f2e7',fascia='#323a3d',slate='#485461',wood='#544e42';
  const base=Math.min(...r.map(p=>ground(...p)))-.35;
  // The edge returns pass through the steep front gables and roof planes.
  // Cladding ends at the eaves or at a gable; the higher returns are slate.
  addSurveyWalls(trim,trim,roof,base,slate,slate);
  addSurveyRoof(roofs,roof,'#626c72');
  const fronts=new Set([1,3,5,7,15,17,19,21]);
  for(let i=0;i<r.length;i++) {
    const f=face(r[i],r[(i+1)%r.length],trim,ground,eaves),l=f.len;
    const publicSide=fronts.has(i),gable=[1,5,15,19].includes(i),bay=shepardBay.edges.includes(i);
    const sill=44.50,shoulder=publicSide?48.72:Math.min(49.65,f.top(l/2)-.16);
    f.rect(0,l,base,shoulder,pale);
    for(let y=sill+.12;y<shoulder-.12;y+=.22)f.rect(0,l,y,y+.014,'#d3d6cc',.10);
    f.rect(-.08,l+.08,shoulder-.08,shoulder+.05,fascia,.14);
    if(gable) {
      const x=l*.50,crest=Math.min(53.50,Math.max(f.top(x)+.55,52.65));
      const half=l*.52;
      trim.tri(f.p(x-half,shoulder-.06,.12),f.p(x+half,shoulder-.06,.12),f.p(x,crest,.12),pale);
      for(const sign of [-1,1]){
        const end=x+sign*half;
        trim.quad(f.p(end,shoulder,.16),f.p(x,crest+.05,.16),f.p(x,crest+.18,.18),f.p(end,shoulder+.13,.18),fascia);
        trim.quad(f.p(end,shoulder+.13,.18),f.p(x,crest+.18,.18),f.p(x,crest+.18,-.95),f.p(end,shoulder+.13,-.95),slate);
      }
      window(f,x,49.40,bay?1.55:1.82,.92,fascia,.17,true);
      if(bay) {
        const {halfWidth,depth}=shepardBay,l=x-halfWidth,r=x+halfWidth,hi=48.17;
        f.rect(l,r,base,hi,wood,depth);
        for(const s of [l,r])f.side(s,.08,depth,base,hi,wood);
        for(const s of [x-.81,x+.81])window(f,s,sill+1.16,1.17,1.65,'#49483e',depth+.03,true);
        f.board(l-.14,r+.14,-.04,depth+.14,hi+.11,'#77766c');
        f.rect(l-.14,r+.14,hi-.03,hi+.11,'#696459',depth+.14);
      } else for(const s of [l*.26,l*.74])window(f,s,sill+1.05,1.04,1.48,'#d6dad2',.15);
    }else if(l>2.4){
      const n=Math.max(1,Math.floor(l/3.0));
      for(let k=0;k<n;k++)window(f,l*(k+.5)/n,sill+1.11,l/n>4?1.17:.84,1.54,'#d7dbd1');
    }
    if(publicSide&&l>2.5)f.rect(l-.17,l-.08,sill,shoulder,fascia,.12);
  }
  // The photograph shows a clipped hedge between the street and windows.
  // Register its ends to the two outer gables; leave the path at each end clear.
  const line=face(r[15],r[8],trim,ground,eaves);
  for(let s=3.2;s<line.len-3.2;s+=.97)shrub(line,s,4.42,.96,1.49+.12*Math.sin(s*.41),trim,'gold');
  // The single warm masonry stack rises between the photographed gables.
  const x=line.len*.48,n=-3.25,width=.64,y=55.13;
  line.rect(x-width,x+width,51.65,y,'#956a54',n+.45);
  line.rect(x-width,x+width,51.65,y,'#85604d',n-.45);
  for(const edge of [x-width,x+width])line.side(edge,n-.45,n+.45,51.65,y,'#8e6651');
  line.board(x-width-.09,x+width+.09,n-.53,n+.53,y+.08,'#746254');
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
      for(const y of levels)if(y+1.56<top)window(f,x,y,1.02,1.62,cream,.13);
    }
  }
  // Both three-sided, three-storey bays and the narrow first-storey skirt
  // are visible in the College's winter view. The surveyed wall underneath
  // keeps the main footprint and the sampled eave profile intact.
  for(const x of [front.len*.19,front.len*.81]){
    const edges=[[x-2.04,.05],[x-.80,.94],[x+.80,.94],[x+2.04,.05]];
    for(let i=0;i<3;i++){
      const a=edges[i],b=edges[i+1],f=face(front.location(...a),front.location(...b),trim,ground,eaves);
      f.rect(0,f.len,floor,57.02,bark);
      shake(f,0,f.len,floor,56.91,.10);
      belt(f,0,f.len,.09);
      f.rect(-.05,f.len+.05,56.83,57.11,cream,.15);
      for(const y of levels)window(f,f.len/2,y,Math.min(1.02,f.len-.26),1.67,cream,.15);
    }
    const rim=edges.map(([s,n])=>front.p(s,57.10,n));trim.quad(...rim,'#756f65');
  }
  for(const x of [front.len*.40,front.len*.60])for(const y of levels)window(front,x,y,1.03,1.68,cream,.15);
  const mx=front.len*.50,lo=57.27,hi=58.36,near=-.78,far=-2.68;
  front.rect(mx-1.54,mx+1.54,lo,hi,bark,near);
  for(const s of [mx-1.54,mx+1.54])front.side(s,far,near,lo,hi,bark);
  for(const s of [mx-.70,mx+.70])window(front,s,lo+.17,1.10,.72,cream,near+.03);
  trim.quad(front.p(mx-1.72,hi,near+.16),front.p(mx+1.72,hi,near+.16),
    front.p(mx+1.14,hi+.46,far+.28),front.p(mx-1.14,hi+.46,far+.28),'#77746a');
  // A low stone retaining wall, also photographed below the first row of
  // windows, follows the terrace and leaves both side approaches open.
  const l=front.len*.08,h=front.len*.91,n=3.0;
  for(let s=l;s<h;s+=.60){
    const t=Math.min(h,s+.60),low=Math.min(front.grade(s,n),front.grade(t,n))-.1;
    const top=47.93;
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
