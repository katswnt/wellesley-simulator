import {geo} from './map-data.js';
import {walkLift} from './pavement-dimensions.js';

// Slater's west front. The portico's columns and door are shown in the
// Historical Commission's Agora House profile. The Street View frames from the
// walk in front (July 2017) and a photosphere from the steps (August 2020) show
// a grey timber deck across the front. It runs from in front of the north
// window, under the portico, and on as a narrower walk past the south wing.
// Four risers, white with grey treads, come down to a brick patio across the
// north half. A black rail guards the deck's north end and follows the steps
// down; a black handrail on three posts closes the steps' south end. The walk
// runs south past the south wing and on past its corner to the side path, with a
// white fascia over the planting where the ground falls away from it.
const [a,b]=geo.buildings[63].poly;
const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
export const slaterPoint=(s,d)=>[a[0]+s*ux-d*uz,a[1]+s*uz+d*ux];
const local=(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,-(x-a[0])*uz+(z-a[1])*ux];
// Along the front from its north end (s) and out from the wall (d). The deck
// spans deckNorth to stairSouth out to deckFront; the walk south of it runs
// out to walkFront and ends at deckSouth, 2.4 m past the south corner, where
// the side path meets it. The steps fill deckNorth to stairSouth from deckFront to foot; the
// brick patio is pathHalfWidth either side of the door, from the foot out to
// the lakeside walk.
export const slaterEntry={center:5.72,deckNorth:1.9,stairSouth:6.55,deckSouth:15.85,
  landingBack:-.025,deckFront:3.62,walkFront:2.4,foot:4.52,pathHalfWidth:4.4,
  board:.14,doorDepth:.132};
const {center,deckNorth,stairSouth,deckSouth,landingBack,deckFront,walkFront,foot,pathHalfWidth}=slaterEntry;
const patioLeft=center-pathHalfWidth,patioRight=center+pathHalfWidth;
// The mapped lakeside walk passes the front a few metres out, running a little
// away from the wall towards the south. The patio runs out to the walk's near
// edge, so the walk and the patio meet instead of the patio cutting across it.
const lakeWalk=geo.paths.find(p=>p.points.some(([x,z])=>x===-135.6&&z===278.2));
// The stretch of that walk laid on a bench in the bank below Slater (benchLakeWalk).
export const onSlaterBench=(p,a,b)=>p===lakeWalk&&Math.max(a[1],b[1])>255&&Math.min(a[1],b[1])<319;
const [walkA,walkB]=[[-135.6,278.2],[-135.2,298.2]].map(([x,z])=>local(x,z));
const walkSlope=(walkB[1]-walkA[1])/(walkB[0]-walkA[0]);
const walkMiddle=s=>walkA[1]+(s-walkA[0])*walkSlope;
export const slaterPatioEnd=s=>walkMiddle(s)-lakeWalk.width/2*Math.hypot(1,walkSlope);
const treadDepth=(foot-deckFront)/3;
const nosings=[deckFront,deckFront+treadDepth,deckFront+2*treadDepth,foot];
// The north rail runs from the wall out along the deck's end and down the
// steps; the south handrail closes the steps from the walk's corner down.
export const slaterRails=[
  {s:deckNorth+.05,from:.25,to:foot-.05,posts:[.25,1.3,2.45,deckFront,deckFront+.45,foot-.05]},
  {s:stairSouth-.05,from:walkFront+.05,to:foot-.05,posts:[walkFront+.05,deckFront,foot-.05]}];
// Visiting uses the mapped wall plane. The rendered leaf projects forward as trim.
export const slaterDoor=slaterPoint(center,0);
export const slaterArrival=slaterPoint(center,3.2);
const panel=(left,right,near,far)=>[slaterPoint(left,near),slaterPoint(right,near),
  slaterPoint(right,far),slaterPoint(left,far)];
export const slaterPavingPlan=[panel(deckNorth,stairSouth,landingBack,foot),panel(stairSouth,deckSouth,landingBack,walkFront),
  [slaterPoint(patioLeft,foot),slaterPoint(patioRight,foot),slaterPoint(patioRight,slaterPatioEnd(patioRight)),slaterPoint(patioLeft,slaterPatioEnd(patioLeft))]];
// Four supports carry the pediment along the landing's front, as the College's
// campus-map photograph shows them: a round Ionic column either side of the
// door and a square anta at each outer corner. A square one is held as the
// circle round its shaft.
export const slaterColumns=[[1.63,.256,false],[2.50,.30,true]].flatMap(([offset,radius,square])=>
  [-1,1].map(side=>({s:center+side*offset,d:1.67,radius,square})));
export const slaterColumnPlan=slaterColumns.map(c=>[...slaterPoint(c.s,c.d),c.radius]);
export const slaterTreadLines=nosings.map(d=>[slaterPoint(deckNorth,d),slaterPoint(stairSouth,d)]);
export const slaterRailLines=slaterRails.map(r=>[slaterPoint(r.s,r.from),slaterPoint(r.s,r.to)]);
const nearby=(x,z)=>x>-140&&x<-119&&z>279&&z<299;
const railAt=(s,d)=>slaterRails.some(r=>d>=r.from-.10&&d<=r.to+.10&&Math.abs(s-r.s)<.15);
// A walker's middle keeps a hand's width off the shaft, as it does off a rail.
const columnAt=(s,d)=>slaterColumns.some(c=>Math.hypot(s-c.s,d-c.d)<c.radius+.10);
const onDeck=(s,d)=>d>=landingBack&&(s>=deckNorth&&s<=stairSouth&&d<deckFront||s>stairSouth&&s<=deckSouth&&d<=walkFront);
const onStairs=(s,d)=>s>=deckNorth&&s<=stairSouth&&d>=deckFront&&d<foot-1e-6;
const onPatio=(s,d)=>d>=foot-1e-6&&Math.abs(s-center)<=pathHalfWidth&&d<=slaterPatioEnd(s);
export function slaterPaving(x,z){
  if(!nearby(x,z))return false;
  const [s,d]=local(x,z);
  return onDeck(s,d)||onStairs(s,d)||onPatio(s,d);
}

// The patio is drawn as a grid of triangles, columns across the front and rows
// from the lowest riser out to the walk, and the walker stands on the same
// triangles.
const patioColumns=8,patioRows=6;
const patioWidth=patioRight-patioLeft;

export function createSlaterEntry(ground){
  const grade=(s,d)=>ground(...slaterPoint(s,d));
  const across=d=>[deckNorth,center,stairSouth].map(s=>grade(s,d));
  const floor=Math.max(grade(length/2,0)+.24,Math.max(...across(landingBack))+.02);
  // Four risers of 0.185 m. The lawn in front is graded up to the lowest one
  // (gradeSlaterForecourt below), so the patio need not stand over it.
  const toe=floor-.74;
  const rise=(floor-toe)/4;
  const treads=nosings.slice(1).map((front,i)=>({back:nosings[i],front,top:floor-(i+1)*rise}));
  // The patio falls from the toe to the walk's own surface at its near edge,
  // following the walk as it falls toward the north. The patio falls no faster
  // than 1 in 4, so at the north corner, where the walk drops away faster, the
  // patio's far edge stands on its brick face a step over the walk.
  const far=s=>Math.max(grade(s,slaterPatioEnd(s))+walkLift,toe-(slaterPatioEnd(s)-foot)/4);
  // Its height at any point along the front and out from the wall, held level
  // beyond its sides and behind the toe.
  // The plane runs on past the patio's edges for the lawn graded against it.
  const patioPlane=(s,d)=>toe+(far(s)-toe)*(d-foot)/(slaterPatioEnd(s)-foot);
  function patioTop(s,d){
    const sc=Math.max(patioLeft,Math.min(patioRight,s));
    return patioPlane(sc,Math.max(foot,Math.min(slaterPatioEnd(sc),d)));
  }
  const patio=[];
  for(let i=0;i<=patioColumns;i++){
    const s=patioLeft+patioWidth*i/patioColumns,end=slaterPatioEnd(s);
    patio.push(Array.from({length:patioRows+1},(_,j)=>{
      const d=foot+(end-foot)*j/patioRows;
      return [s,toe+(far(s)-toe)*j/patioRows,d];
    }));
  }
  // The College's walk is level, but the game's lawn rises along the front past
  // the south corner, where it comes out of the bank cut for the patio. The walk
  // keeps the deck's level until that lawn reaches it, then climbs as a ramp just
  // clear of the lawn at its highest across the walk, every station 0.75 m, to its
  // end. Where the lawn rises faster than 1 in 6, the ramp starts sooner.
  const lawnAcross=s=>{
    let top=-Infinity;
    for(let d=landingBack-.1;d<=walkFront+.1;d+=.1)top=Math.max(top,grade(s,d));
    return top;
  };
  const count=Math.ceil((deckSouth-stairSouth)/.75),stations=[];
  for(let k=0;k<=count;k++){
    const s=stairSouth+(deckSouth-stairSouth)*k/count;
    let lawn=-Infinity;
    for(let o=-.4;o<=.4;o+=.1)lawn=Math.max(lawn,lawnAcross(s+o));
    stations.push({s,top:Math.max(floor,lawn+.03,stations.at(-1)?.top??floor)});
  }
  for(let k=count-1;k>0;k--)stations[k].top=Math.max(stations[k].top,stations[k+1].top-(stations[k+1].s-stations[k].s)/6);
  // One level run to the last station at the deck's level.
  const level=stations.findLastIndex(row=>row.top===floor);
  const ramp=[stations[0],...stations.slice(Math.max(1,level))];
  const walkTop=s=>{
    const j=Math.max(1,ramp.findIndex(row=>s<=row.s));
    const a=ramp[j-1],b=ramp[j]??a,u=b.s>a.s?Math.min(1,Math.max(0,(s-a.s)/(b.s-a.s))):0;
    return a.top+(b.top-a.top)*u;
  };
  const railTop=d=>floor+.84-(floor-toe)*(Math.max(deckFront,d)-deckFront)/(foot-deckFront);

  // Lines of equal row run straight from column to column, so the cell is
  // found from the row fraction and split along its drawn diagonal.
  function patioHeight(s,d){
    const i=Math.max(0,Math.min(patioColumns-1,Math.floor((s-patioLeft)/patioWidth*patioColumns)));
    const t=(d-foot)/(slaterPatioEnd(s)-foot);
    const j=Math.max(0,Math.min(patioRows-1,Math.floor(t*patioRows)));
    const p=patio[i][j],q=patio[i+1][j],r=patio[i+1][j+1],w=patio[i][j+1];
    const side=(m,n,o)=>(n[0]-m[0])*(o[2]-m[2])-(n[2]-m[2])*(o[0]-m[0]);
    const here=[s,0,d],[k,l,m]=side(p,r,here)*side(p,r,q)>=0?[p,q,r]:[p,r,w];
    const area=side(k,l,m),u=side(here,l,m)/area,v=side(k,here,m)/area;
    return k[1]*u+l[1]*v+m[1]*(1-u-v);
  }
  function height(x,z){
    if(!nearby(x,z))return null;
    const [s,d]=local(x,z);
    if(onDeck(s,d))return s>stairSouth?walkTop(s):floor;
    if(onStairs(s,d))return treads[Math.min(treads.length-1,Math.floor((d-deckFront)/treadDepth))].top;
    if(!onPatio(s,d))return null;
    return patioHeight(s,d);
  }
  function barrier(x,z,feet=-Infinity){
    if(!nearby(x,z))return false;
    const [s,d]=local(x,z);
    // The columns stood in the walk with nothing to stop a walker or a bicycle passing through them.
    return railAt(s,d)&&feet<railTop(d)||columnAt(s,d)&&feet<floor+5;
  }
  return {floor,toe,treads,patio,patioTop,patioPlane,ramp,walkTop,railTop,height,barrier};
}

// The lakeside walk runs along the bank below Slater's front, where the survey
// falls steeply to the water. Its centre height is carried across its width and
// feathered into the shoulders, so the walk lies level across, on a bench cut
// into the bank, as Tower Court's trails are. The bench fades out over 12 m at
// each end of the frontage.
function benchLakeWalk(grid,ground){
  const {x,z,step,cols,rows,heights}=grid,half=lakeWalk.width/2;
  const ramp=(a,b,t)=>smooth((t-a)/(b-a));
  const segments=lakeWalk.points.slice(1).map((b,i)=>[lakeWalk.points[i],b]);
  const benched=[];
  for(let row=Math.max(0,Math.ceil((255-z)/step));row<rows&&z+row*step<=319;row++)
    for(let col=Math.max(0,Math.ceil((-150-x)/step));col<cols&&x+col*step<=-120;col++){
      const px=x+col*step,pz=z+row*step;
      let near=null,gap=half+2.4;
      for(const [a,b] of segments){
        const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz)));
        const q=[a[0]+t*dx,a[1]+t*dz],d=Math.hypot(px-q[0],pz-q[1]);
        if(d<gap){gap=d;near=q;}
      }
      if(!near)continue;
      const weight=ramp(255,267,near[1])*(1-ramp(307,319,near[1]))*(1-ramp(half+.4,half+2.4,gap));
      const i=row*cols+col;
      benched.push([i,heights[i]+weight*(ground(...near)-heights[i])]);
    }
  for(const [i,h] of benched)heights[i]=h;
}

// The survey puts the lawn in front of Slater level with the foot of the wall,
// about 0.24 m under the deck, though four risers come down 0.74 m to the
// patio. The lawn is cut down to sit just under the patio and the steps and
// rises back to the survey in a 1:2 bank. North of the patio, where the
// survey falls toward the lake, it is filled to the patio's level and falls
// away in an even bank beyond a flat shelf; toward the walk the fill fades
// out, so the walk keeps its ground. The ground between grid nodes is blended
// from the four around it, so the nodes within one cell of the patio are laid
// on the patio's own plane: a blend of points on a plane stays on it. The
// patio's far edge meets the walk on the graded lawn, which the grading itself
// shapes, so the two are settled together over a few passes. Only existing
// grid nodes change, so the drawn lawn and the walker's footing agree.
const lip=.03,flat=2.9,bank=.3,cut=.5,fade=2.5;
const smooth=t=>{const n=Math.max(0,Math.min(1,t));return n*n*(3-2*n);};
export function gradeSlaterForecourt(grid,ground){
  benchLakeWalk(grid,ground);
  const reach=flat+1.5/bank,corners=[[patioLeft-reach,0],[patioRight+reach,0],
    [patioRight+reach,slaterPatioEnd(patioRight+reach)],[patioLeft-reach,slaterPatioEnd(patioLeft-reach)]].map(c=>slaterPoint(...c));
  const xs=corners.map(c=>c[0]),zs=corners.map(c=>c[1]);
  const {x,z,step,cols,rows,heights}=grid,cell=step*Math.SQRT2;
  const nodes=[];
  for(let row=Math.max(0,Math.ceil((Math.min(...zs)-z)/step));row<rows&&z+row*step<=Math.max(...zs);row++)
    for(let col=Math.max(0,Math.ceil((Math.min(...xs)-x)/step));col<cols&&x+col*step<=Math.max(...xs);col++){
      const [s,d]=local(x+col*step,z+row*step),end=slaterPatioEnd(s),i=row*cols+col;
      if(d<0||d>end)continue;
      const outside=Math.hypot(s-Math.max(patioLeft,Math.min(patioRight,s)),Math.max(0,foot-d));
      // The nearest point of the patio's plane within one cell of its edges.
      const sp=Math.max(patioLeft-cell,Math.min(patioRight+cell,s)),dp=Math.max(foot-cell,d);
      nodes.push({i,s:sp,d:dp,beyond:Math.hypot(s-sp,d-dp),outside,natural:heights[i],keep:smooth((end-d)/fade)});
    }
  for(let pass=0;pass<8;pass++){
    const {patioTop,patioPlane}=createSlaterEntry(ground);
    let moved=0;
    for(const n of nodes){
      const low=patioTop(n.s,n.d)-lip-bank*Math.max(0,n.outside-flat),high=patioPlane(n.s,n.d)-lip+cut*n.beyond;
      const h=Math.min(high,n.natural+Math.max(0,low-n.natural)*n.keep);
      moved=Math.max(moved,Math.abs(heights[n.i]-h));
      heights[n.i]=h;
    }
    if(moved<1e-4)break;
  }
}

export function onSlaterRail(x,z){
  if(!nearby(x,z))return false;
  return railAt(...local(x,z));
}
export function onSlaterColumn(x,z){
  if(!nearby(x,z))return false;
  return columnAt(...local(x,z));
}
