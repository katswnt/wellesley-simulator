// Where the campus beds, borders, bulb drifts and wall ivy are, in map metres.
// No planting is mapped in OpenStreetMap here: a December 2026 Overpass check found no
// flowerbed, shrubbery, hedge or garden feature on the campus. Each place below comes from
// a dated photograph already recorded for the building (the flora note of its exterior
// review in tools/*-exterior-review.mjs), the College's 1998 Landscape Master Plan, or a
// College or local report. Positions follow the doors and outlines; the plants in each bed,
// their species and spacing are illustrative.

// The look of the planting at a door, from the building's photographed flora note.
//   hedge       a clipped hedge along the front, either side of the door
//   shrubs      rounded foundation shrubs with a low edge of groundcover and bulbs
//   setback     the same shrubs, set back from a broad flight of steps
//   flowering   flowering shrubs with a seasonal bed in front
//   beds        low beds of perennials, grasses and bulbs
//   groundcover a mat of groundcover with bulbs and hostas
//   band        foundation shrubs in a long run either side of the door
export const entranceStyles=Object.freeze({
  'pomeroy-hall':'shrubs','shafer-hall':'shrubs','claflin-hall':'beds','stone-davis-hall':'hedge','casa-cervantes':'shrubs',
  'french-house':'shrubs','dower-orchard':'shrubs',
  'founders-hall':'groundcover','pendleton-east':'shrubs','pendleton-west':'beds',
  'whitin-observatory':'beds','shakespeare-house':'shrubs','acorns-house':'flowering','billings-hall':'beds',
  'college-club':'flowering','health-services':'beds','slater-international-center':'setback','stone-center':'shrubs',
  'weaver-house':'hedge','presidents-house':'hedge','cheever-house':'shrubs','horton-house':'hedge',
  'shepard-house':'hedge','hallowell-house':'beds','west-lodge':'shrubs',
  // Added 11 December 2026 from the same flora notes: doors whose photograph shows shrubs,
  // beds or planting at the front and that had none drawn.
  'green-hall':'shrubs','child-study-center':'shrubs','continuing-education':'flowering','distribution-center':'shrubs',
  'harambee-house':'groundcover','beebe-hall':'beds','ridgeway-apartments':'band','waban-house':'band',
  'science-center':'beds','global-flora':'beds'
});
// The doors given planting on 11 December 2026. Their beds, and the woodland beds, are planted
// from a sequence of their own, so the beds placed before them keep their plants.
export const laterDoors=Object.freeze(['green-hall','child-study-center','continuing-education','distribution-center',
  'harambee-house','beebe-hall','ridgeway-apartments','waban-house','science-center','global-flora']);

// The plants of each kind of bed, as atlas tiles (campus-planting-atlas.js), and how many
// plants a square metre holds. A layered spot carries a bulb, a summer annual and a
// chrysanthemum together; only one of them is up at a time.
export const bedMixes=Object.freeze({
  foundation:{tiles:[8,8,8,10,11],density:.9},
  hedge:{tiles:[8],density:2.6,clipped:true},
  flowering:{tiles:[10,11,10,8],density:.9},
  rhododendron:{tiles:[10,10,10,8],density:.75},
  edging:{tiles:[9,9,9,5],density:4,layered:true},
  bedding:{tiles:[14,5,9],density:3.2,layered:true},
  perennial:{tiles:[4,5,6,14,15,9,4,6],density:2.4,layered:true},
  groundcover:{tiles:[9,9,9,9,5],density:4.2,layered:true},
  // Shade planting where a walk runs under close trees: hostas, groundcover and sedge, unmulched.
  woodland:{tiles:[5,5,9,9,9,15],density:1.5,wild:true}
});

// The beds at one door: a back row against the wall and a front row beside the walk, mirrored
// either side of the door. u runs along the wall, v out from it, both from the door. A door in a
// porch or recess is not on the wall line: the planting finds the wall beside it (wallAt).
const doorRows={
  hedge:[['hedge',4.1,.7,2.4,.42]],
  shrubs:[['foundation',3.3,.9,1.55,.58],['edging',3.0,1.95,1.15,.42]],
  setback:[['foundation',6.2,1.0,1.6,.6]],
  flowering:[['flowering',3.2,.95,1.45,.62],['bedding',3.0,2.05,1.15,.48]],
  beds:[['perennial',3.4,1.05,1.65,.78]],
  groundcover:[['groundcover',3.1,1.05,1.45,.82]],
  band:[['foundation',3.3,.9,1.55,.58],['foundation',7.2,.9,2.0,.58],['foundation',11.6,.9,2.0,.58]]
};
export function doorBeds(id,door,arrival,style){
  const dx=arrival[0]-door[0],dz=arrival[1]-door[1],length=Math.hypot(dx,dz)||1;
  const n=[dx/length,dz/length],t=[-n[1],n[0]],angle=Math.atan2(t[1],t[0])*180/Math.PI;
  return doorRows[style].flatMap(([mix,u,v,rx,rz])=>[-1,1].map(side=>{
    const x=door[0]+t[0]*u*side+n[0]*v,z=door[1]+t[1]*u*side+n[1]*v;
    return {place:id,mix,x,z,rx,rz,angle,v,out:n};
  }));
}

// How far out from the door's line the wall stands beside it, at the middle of a bed: the
// outermost point within 3 m either side of the line where the building is solid.
export function wallAt(solid,{x,z,out:[nx,nz]},v){
  for(let d=5;d>=-3;d-=.2)if(solid(x+nx*(d-v),z+nz*(d-v),.25))return d+.2;
  return 0;
}

// A strip bed along a wall, from a to b on the outline, standing out from it on its outside.
// The side is the direction the wall faces, as on a compass: 0 north (−z), 90 east (+x).
function wallBand(place,mix,[ax,az],[bx,bz],faces,{out=.95,depth=.62,trim=.6}={}){
  const a=faces*Math.PI/180,nx=Math.sin(a),nz=-Math.cos(a),length=Math.hypot(bx-ax,bz-az);
  return {place,mix,x:(ax+bx)/2+nx*out,z:(az+bz)/2+nz*out,rx:length/2-trim,rz:depth,angle:Math.atan2(bz-az,bx-ax)*180/Math.PI};
}

// Beds that are not at a door. source names the record each comes from.
export const placeBeds=[
  // 1998 Landscape Master Plan, Working Paper 4, p. 12: a nearly continuous band of rhododendron
  // and shrubs at the base of the academic buildings round the Academic Quad, except Jewett.
  {source:'plan-1998-wp4-p12',...wallBand('Academic Quad','rhododendron',[-50.6,-76.3],[-11.7,-76.5],180)},
  {source:'plan-1998-wp4-p12',...wallBand('Academic Quad','rhododendron',[-11.7,-76.5],[20.1,-58.8],209)},
  {source:'plan-1998-wp4-p12',...wallBand('Academic Quad','rhododendron',[20.7,-13.8],[4.3,16.4],299)},
  {source:'plan-1998-wp4-p12',...wallBand('Academic Quad','rhododendron',[19.5,-35.6],[12.6,-22.9],299)},
  // Tower Court, October 2017 College photograph: clipped foundation shrubs at the foot of the
  // wings round the courtyard lawn, the middle of the lawn open.
  {source:'tower-court-2017',...wallBand('Tower Court courtyard','foundation',[-276.6,56.1],[-277.4,85.7],92,{out:1})},
  {source:'tower-court-2017',...wallBand('Tower Court courtyard','foundation',[-247.7,87.4],[-246.8,57.6],272,{out:1})},
  // Harris Courtyard, made a garden in spring 2000: a perennial border on the lawn side of the
  // planted east and south edges the aerial shows (harris-courtyard.js). Species are illustrative.
  {source:'harris-courtyard-2000',place:'Harris Courtyard',mix:'perennial',x:54.5,z:18.7,rx:11.2,rz:.62,angle:115.8},
  {source:'harris-courtyard-2000',place:'Harris Courtyard',mix:'perennial',x:49.7,z:-1.8,rx:4.2,rz:.6,angle:28.8}
];

// Shade planting along a footpath where it runs under close trees: both sides of the path, a bed
// every 9 m or so wherever at least four surveyed trunks stand within 15 m, kept 6 m from any
// building. trees are the surveyed rows [x, z, ...]; paths the mapped ways. Plants are illustrative.
export function woodlandBeds(trees,paths,outlines=[]){
  const grid=new Map(),cell=(x,z)=>Math.floor(x/15)+','+Math.floor(z/15);
  for(const [x,z] of trees){const k=cell(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push([x,z]);}
  const trunks=(x,z)=>{
    let n=0;const cx=Math.floor(x/15),cz=Math.floor(z/15);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const [tx,tz] of grid.get((cx+i)+','+(cz+j))??[])if((tx-x)**2+(tz-z)**2<225)n++;
    return n;
  };
  const boxes=outlines.map(b=>{const xs=b.poly.map(p=>p[0]),zs=b.poly.map(p=>p[1]);return [Math.min(...xs)-6,Math.min(...zs)-6,Math.max(...xs)+6,Math.max(...zs)+6];});
  const beds=[],taken=new Map();
  const near=(x,z)=>{const k=Math.floor(x/9)+','+Math.floor(z/9),[cx,cz]=k.split(',').map(Number);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const [bx,bz] of taken.get((cx+i)+','+(cz+j))??[])if(Math.hypot(bx-x,bz-z)<9)return true;
    return false;};
  for(const way of paths){
    if(!['footway','path','track'].includes(way.kind))continue;
    const width=way.width||2.3;
    for(let i=1;i<way.points.length;i++){
      const [ax,az]=way.points[i-1],[bx,bz]=way.points[i],length=Math.hypot(bx-ax,bz-az);
      if(length<4)continue;
      const ux=(bx-ax)/length,uz=(bz-az)/length,angle=Math.atan2(uz,ux)*180/Math.PI;
      for(let d=3;d<length-2;d+=6)for(const side of [1,-1]){
        const off=width/2+1.7,x=ax+ux*d-uz*off*side,z=az+uz*d+ux*off*side;
        // The central campus only, where the planting is drawn already.
        if(x<-680||x>680||z<-400||z>540||near(x,z)||trunks(x,z)<4||boxes.some(([l,t,r,b])=>x>l&&x<r&&z>t&&z<b))continue;
        const k=Math.floor(x/9)+','+Math.floor(z/9);if(!taken.has(k))taken.set(k,[]);taken.get(k).push([x,z]);
        beds.push({source:'woodland-edge',place:'Woodland edge',mix:'woodland',x,z,rx:2.3,rz:.75,angle});
      }
    }
  }
  return beds;
}

// Climbing ivy. Founders Hall's east end, beside College Road: the 2012 panorama from the
// north-east shows a dark masonry base pierced by slit windows under heavy ivy
// (EXTERIOR-NOTES.md, Founders Hall). Height is how far up the wall the growth reaches; from
// keeps it off the first metres of the wall, where an arched porch stands at the corner.
export const ivyWalls=[
  {source:'founders-east-2012',place:'Founders Hall east end',a:[40.8,50.6],b:[45.1,42.7],faces:119,height:3.1,from:2.2}
];

// The places a bed's source names, for DATA-SOURCES.md and the tests.
export const bedSources=Object.freeze({
  'plan-1998-wp4-p12':'https://www1.wellesley.edu/sites/default/files/assets/departments/facilities/files/1998_landscape_master_planpt2.pdf#page=12',
  'tower-court-2017':'tools/residence-exterior-review.mjs',
  'harris-courtyard-2000':'https://www.wellesley.edu/news/the-caretakers-of-the-canopy',
  'founders-east-2012':'EXTERIOR-NOTES.md',
  'woodland-edge':'dist/map-data.js (the surveyed trees and the mapped walks)'
});
