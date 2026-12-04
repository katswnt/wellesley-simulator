import {contains} from './campus-passages.js';
import {edgeDistance} from './walk-geometry.js';

// The spring 2025 MassGIS aerial places the cattail marsh east of the two
// meadow slopes. MVVA's restoration plan distinguishes these from the events lawn.
export const valleyMarsh={poly:[
  [-409,-15],[-409,-29],[-407,-36],[-397,-38],[-387,-42],[-376,-49],[-368,-55],
  [-363,-62],[-358,-69],[-352,-83],[-344,-95],[-338,-98],[-330,-99],[-324,-98],
  [-321,-95],[-322,-85],[-325,-70],[-327,-54],[-328,-45],[-335,-40],[-344,-39],
  [-354,-40],[-364,-37],[-372,-33],[-379,-28],[-383,-20],[-394,-2],[-399,0],[-405,-3]
]};
export const valleyMeadows=[{poly:[
  [-447,-47],[-448,-65],[-443,-83],[-436,-93],[-429,-98],[-424,-97],[-418,-94],
  [-410,-87],[-401,-82],[-393,-79],[-398,-74],[-401,-69],[-404,-59],[-408,-46],
  [-414,-37],[-419,-32],[-429,-29],[-439,-30],[-445,-33]
]},{poly:[
  [-407,-41],[-403,-53],[-399,-64],[-396,-73],[-389,-79],[-381,-81],[-372,-86],
  [-366,-91],[-360,-99],[-357,-102],[-357,-96],[-358,-84],[-361,-72],[-366,-63],
  [-371,-58],[-375,-53],[-380,-50],[-391,-44],[-398,-41]
]}];

// Suppress survey-grid ripples on the mapped footway and its immediate mown
// verge below Lulu. Keep the wetland and its banks outside the filter.
export function smoothAlumnaeValley(grid,paths){
  const {x,z,step,cols,rows,heights}=grid;
  if(step>2)return;
  const kernel=[1,4,6,4,1],changes=[];
  const west=-344,east=-294,north=-110,south=-65,feather=6;
  const weight=(v,lo,hi)=>Math.min(1,Math.max(0,(v-lo)/feather),Math.max(0,(hi-v)/feather));
  const segments=paths.filter(p=>p.kind==='footway').flatMap(p=>p.points.slice(1).map((b,i)=>({a:p.points[i],b,half:(p.width||2.3)/2})))
    .filter(({a,b})=>Math.max(a[0],b[0])>=west-8&&Math.min(a[0],b[0])<=east+8&&Math.max(a[1],b[1])>=north-8&&Math.min(a[1],b[1])<=south+8);
  if(!segments.length)return;
  const firstRow=Math.max(2,Math.ceil((north-z)/step)),lastRow=Math.min(rows-3,Math.floor((south-z)/step));
  const firstCol=Math.max(2,Math.ceil((west-x)/step)),lastCol=Math.min(cols-3,Math.floor((east-x)/step));
  for(let row=firstRow;row<=lastRow;row++){
    const pz=z+row*step,wz=weight(pz,north,south);if(!wz)continue;
    for(let col=firstCol;col<=lastCol;col++){
      const px=x+col*step,bounds=weight(px,west,east)*wz;if(!bounds||contains(valleyMarsh.poly,px,pz))continue;
      const marshGap=edgeDistance(valleyMarsh.poly,px,pz);
      const marshWeight=Math.min(1,Math.max(0,(marshGap-4)/4));if(!marshWeight)continue;
      const pathGap=Math.min(...segments.map(s=>edgeDistance([s.a,s.b],px,pz)-s.half));
      const w=bounds*marshWeight*Math.min(1,Math.max(0,(4-pathGap)/2));if(!w)continue;
      let sum=0;
      for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)sum+=heights[(row+dz)*cols+col+dx]*kernel[dz+2]*kernel[dx+2];
      const i=row*cols+col,delta=sum/256-heights[i];
      changes.push([i,heights[i]+Math.max(-.25,Math.min(.25,delta))*w]);
    }
  }
  for(const [i,value] of changes)heights[i]=value;
}
