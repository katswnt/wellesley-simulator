import {seatedSill} from './landscape-kit.js';
import {isWallFace} from './survey-roof.js';
// The short returns immediately south of the western sanctuary gable, shown
// in Daderot's 2011 DSC09615. Widths and elevations are estimated from the
// photograph. These raised openings have no registered player route.
export function addHoughtonPeaceFlank(trim,edge,{vert,rect,len},floor){
  const stone='#d7cfba',light='#e1dac4',shade='#928977',lead='#5e6059';
  function pointed(t,bottom,half,spring,rise,fill){
    const l=t-half,r=t+half,y=floor+bottom,shoulder=y+spring;
    const offset=half*.34,radius=half+offset;
    const scale=rise/Math.sqrt(radius*radius-offset*offset);
    const vertical=(x,y0,y1,c,d)=>rect(trim,x-.04,x+.04,y0,y1,c,d);
    rect(trim,l,r,y,shoulder,fill,.085);
    for(const x of [l,r]){
      vertical(x,y,shoulder,shade,.102);
      vertical(x+Math.sign(x-t)*.09,y,shoulder,stone,.155);
    }
    const height=u=>shoulder+scale*Math.sqrt(Math.max(0,radius*radius-(Math.abs(u)+offset)**2));
    for(let i=0;i<16;i++){
      const a=half*(i/8-1),b=half*((i+1)/8-1),ya=height(a),yb=height(b);
      trim.quad(vert(t+a,shoulder,.085),vert(t+b,shoulder,.085),
        vert(t+b,yb,.085),vert(t+a,ya,.085),fill);
      const at=(u,level,d)=>vert(t+u,level,d);
      trim.quad(at(a,ya,.090),at(b,yb,.090),at(b,yb+.085,.150),at(a,ya+.085,.150),shade);
      trim.quad(at(a,ya+.085,.150),at(b,yb+.085,.150),at(b,yb+.19,.151),at(a,ya+.19,.151),stone);
    }
    for(const x of [l-.12,r+.12])rect(trim,x-.09,x+.09,shoulder-.075,shoulder+.04,light,.176);
  }
  function sill(t,y,half){
    rect(trim,t-half-.15,t+half+.15,y-.10,y,light,.174);
    trim.quad(vert(t-half-.15,y,.174),vert(t+half+.15,y,.174),
      vert(t+half+.15,y+.045,.061),vert(t-half-.15,y+.045,.061),stone);
  }
  if(edge===3){
    for(const [i,fraction] of [.32,.69].entries()){
      const t=len*fraction,bottom=3.86,y=floor+bottom;
      pointed(t,bottom,.49,2.61,.66,i?'#566674':'#57697a');
      const colours=['#697794','#7174a0','#9a756d','#778e8d','#849ab0'];
      for(let row=0;row<4;row++)for(let col=0;col<3;col++){
        const l=t-.41+col*.273,base=y+.14+row*.574;
        rect(trim,l,l+.249,base,base+.543,colours[(col+row*2+i*3)%colours.length],.096);
      }
      sill(t,y,.49);
    }
    // The divided basement light faces the existing plaza, left of its arch.
    const t=len*.81,y=floor+.26,half=.47,head=y+1.45;
    rect(trim,t-half-.07,t+half+.07,y-.035,head+.09,stone,.123);
    rect(trim,t-half,t+half,y,head,'#454d48',.135);
    rect(trim,t-.026,t+.026,y,head,lead,.147);
    for(const h of [.45,.94])rect(trim,t-half,t+half,y+h,y+h+.052,lead,.147);
    sill(t,y,half);
    return;
  }
  const door=len*.45,window=len*.75,windowBottom=3.54;
  pointed(door,2.98,.51,1.91,.48,'#4b4e47');
  rect(trim,door-.035,door+.035,floor+3.02,floor+4.88,'#615f52',.100);
  rect(trim,door+.22,door+.286,floor+3.90,floor+4.00,'#9c8c68',.114);
  pointed(window,windowBottom,.44,1.46,.38,'#53605b');
  rect(trim,window-.435,window+.435,floor+4.27,floor+4.33,lead,.102);
  sill(window,floor+windowBottom,.44);
}

// The two long sides of the north arm, between the north gable and the
// transepts. Street View from the east (2017-07, pano sDDr5YyWVweMUqygLUpFYA)
// and the north-east (2012-09) show the east side: three tall single lancets
// set on a string course in its southern half, then, near the north gable, a
// lower three-light traceried window with a small light over it. The 1989 form
// gives the nave its windows in threes; the west side is drawn as the mirror.
// Positions are read off the photograph against the 15.2 m surveyed wall.
const stone='#e1dac4',shade='#a49c88';
// A lancet in a shaded surround on a stone sill, seated by the window rule.
// Heights are over the highest ground along the face.
function lights({vert,rect,len},trim,ground,along){
  let floor=-Infinity;
  for(let s=0;s<=len;s+=.5){const [x,,z]=vert(s,0);floor=Math.max(floor,ground(x,z));}
  const light=(batch,s,half,bottom,top)=>{
    const t=along(s),y=floor+bottom,head=floor+top;
    const sill=seatedSill(ground,y,head,vert(t-half,y),vert(t+half,y));
    if(sill===null)return;
    const v=(sill-y)/(head-y);
    rect(trim,t-half-.12,t+half+.12,sill-.03,head+.12,shade,.05);
    if(batch)rect(batch,t-half,t+half,sill,head,0xffffff,.075,[[0,v],[1,v],[1,1],[0,1]]);
    else rect(trim,t-half,t+half,sill,head,'#566674',.075);
    rect(trim,t-half-.16,t+half+.16,sill-.12,sill,stone,.12);
  };
  return {floor,light};
}
// The east transept's north wall, an eaves side under the transept roof.
// Street View from the north entrance walk (July 2017, 42.2918996,-71.3043177,
// heading 200) shows it nearly square on: three tall single lancets, evenly
// spaced, over a string course. They are all in the part east of the north
// arm, which is the only part the walk sees; in the survey that part is about
// 4.6 m long, so they are set closer than the photograph's rhythm suggests.
// Stations run from the east corner. The west transept's north wall is not
// seen from any panorama and stays generic.
export function addHoughtonTransept({vert,rect,len},{trim,gothicWindows},ground){
  const {floor,light}=lights({vert,rect,len},trim,ground,s=>s);
  rect(trim,.5,4.4,floor+2.28,floor+2.4,stone,.09);
  for(const s of [1.1,2.45,3.8])light(gothicWindows,s,.42,2.4,6.0);
}
// The west side (edge 0) is not in any panorama. Google Earth's 3D mesh (imagery
// 14 June 2022), seen from the west at headings 90 and 110, shows three tall
// lancets right under the eaves next to the transept, with pale buttresses
// between and either side of them, and blank wall under the eaves to the north;
// trees hide the lower wall there. The mesh is coarse: the stations below are
// read against the 15.2 m wall, good to about half a metre. Stations run from
// the transept corner.
export const houghtonWestLancets=[2.6,4.35,6.1];
function addWestNaveSide({vert,rect,len},{trim,gothicWindows},ground){
  const along=s=>len-s;
  const {floor,light}=lights({vert,rect,len},trim,ground,along);
  const [l,r]=[along(1.2),along(7.5)].sort((a,b)=>a-b);
  rect(trim,l,r,floor+2.18,floor+2.3,stone,.09);
  for(const s of houghtonWestLancets)light(gothicWindows,s,.5,2.3,5.9);
  // Buttresses: 0.55 m wide, 0.3 m out (the collision outline allows no more), a sloped stone cap under the eaves.
  const out=.2,top=floor+5.6,cap=floor+5.8;
  for(const s of [1.7,3.475,5.225,7.0]){
    const [a,b]=[along(s-.275),along(s+.275)].sort((m,n)=>m-n);
    rect(trim,a,b,floor-.3,top,stone,out);
    for(const t of [a,b])trim.quad(vert(t,floor-.3,0),vert(t,floor-.3,out),vert(t,top,out),vert(t,top,0),shade);
    trim.quad(vert(a,top,out),vert(b,top,out),vert(b,cap,.02),vert(a,cap,.02),stone);
  }
  // The low three-light window near the north gable is hidden by trees in the
  // mesh and stays as mirrored from the east side.
  for(const s of [11.6,12.2,12.8])light(gothicWindows,s,.28,1.0,3.6);
}
export function addHoughtonNaveSide(edge,{vert,rect,len},{trim,gothicWindows},ground){
  if(edge===0)return addWestNaveSide({vert,rect,len},{trim,gothicWindows},ground);
  const along=s=>edge===10?s:len-s;
  const {floor,light}=lights({vert,rect,len},trim,ground,along);
  // String course under the lancets.
  const [l,r]=[along(1.9),along(8.1)].sort((a,b)=>a-b);
  rect(trim,l,r,floor+2.48,floor+2.6,stone,.09);
  for(const s of [3.4,4.95,6.5])light(gothicWindows,s,.47,2.6,5.7);
  for(const s of [11.6,12.2,12.8])light(gothicWindows,s,.28,1.0,3.6);
  light(null,12.0,.5,5.0,5.6);
}

// The two low side chambers either side of the apse are roofed in grey slate:
// Google Earth's 3D mesh (June 2022) shows both roofs grey from overhead and the
// west one grey from the west, against the red of the rest. Their outlines are
// read from the mesh straight down (heading 0, range 55, 42.291373,-71.304626),
// each pinned at its outer corner to the footprint's (the west chamber's
// south-west corner, the east chamber's south-east corner) at 17.4 px a metre,
// the scale the two corners give. Each is a cut-cornered octagon: square at the
// outer corner, two short facets turning in towards the apse, its back meeting
// the transept roof in a valley. The survey's laser points classed as building
// trace the free eaves at 46.8 m (0.5 m bins): they agree with the mesh at the
// west chamber's south face and the east chamber's south-east corner, and move
// the west chamber's south-west corner 0.8 m east and the east chamber's two
// south-western corners about a metre north, which is where they now stand.
export const houghtonChambers=[
  [[61.75,195.59],[67.61,194.39],[69.68,196.51],[69.57,198.47],[67.38,202.37],[65.09,203.41],[61.0,201.6]],
  [[80.75,199.83],[83.51,199.77],[86.84,204.83],[85.0,210.4],[81.0,208.5],[78.7,206.4],[78.91,202.93],[79.48,201.38]]];
// The survey roof is one mesh, so its faces are cut along those outlines in
// plan: the part of a face inside an outline is slate, the rest stays red, and
// both keep the face's own plane, so the roof keeps its surveyed heights with a
// straight edge between the colours. Upright faces stay with the walls.
export function splitHoughtonSlate(survey){
  const v=[...survey.v],point=k=>[v[3*k]/10,v[3*k+1]/10,v[3*k+2]/10];
  const add=p=>(v.push(p[0]*10,p[1]*10,p[2]*10),v.length/3-1);
  const chapel=[],slate=[];
  // Half-planes of a convex outline, inside on the left of each edge (outlines run clockwise in x east, z south).
  const sides=houghtonChambers.map(ring=>ring.map((a,i)=>{const b=ring[(i+1)%ring.length];return {a,dx:b[0]-a[0],dz:b[1]-a[1]};}));
  const side=(h,p)=>h.dx*(p[2]-h.a[1])-h.dz*(p[0]-h.a[0]);
  function clip(poly,h,keep){
    const out=[];
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length],sp=keep*side(h,p),sq=keep*side(h,q);
      if(sp>=0)out.push(p);
      if(sp*sq<0){const t=sp/(sp-sq);out.push(p.map((c,k)=>c+(q[k]-c)*t));}
    }
    return out;
  }
  const fan=(poly,into)=>{if(poly.length<3)return;const ids=poly.map(add);for(let i=1;i+1<ids.length;i++)into.push(ids[0],ids[i],ids[i+1]);};
  const area=poly=>Math.abs(poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+p[0]*q[2]-q[0]*p[2];},0))/2;
  for(let i=0;i<survey.t.length;i+=3){
    const ids=survey.t.slice(i,i+3),tri=ids.map(point);
    if(isWallFace(...tri)){chapel.push(...ids);continue;}
    let rest=[tri],cut=false;
    for(const halves of sides){
      const next=[];
      for(const piece of rest){
        let inside=piece,outside=[];
        for(const h of halves){
          if(inside.length<3)break;
          outside.push(clip(inside,h,-1));inside=clip(inside,h,1);
        }
        if(inside.length>=3&&area(inside)>1e-6){cut=true;fan(inside,slate);next.push(...outside.filter(o=>o.length>=3&&area(o)>1e-6));}
        else next.push(piece);
      }
      rest=next;
    }
    if(!cut){chapel.push(...ids);continue;}
    for(const piece of rest)fan(piece,chapel);
  }
  return {chapel:{...survey,v,t:chapel},slate:{...survey,v,t:slate,edges:[]}};
}
