import {gardenLevel} from './harris-upper.js';
import {approachGrades} from './approach-grades.js';
import {sampleGrid} from './swimming.js';

// Short cross sections through the survey, in metres. The high bank beside Green's
// east arch and the drop towards Jewett both intrude into the 2 m cells under the
// asphalt. Keep the surveyed centre elevations, interpolating across the contaminated
// cells. The extra shoulder carries the full tread through oblique grid triangles.
// [east, south, elevation], rounded from geo.dem on the mapped centre lines.
const drives=[
  // The eastern path climbs steeply in its last few metres. Spread the
  // rise between the same endpoints before blending the verge into Green.
  {shoulder:1.3,line:[[80,8.65,36.82],[77.4,7.35,37.43],[73.9,5.6,39.00]]},
  {shoulder:4.65,left:3.05,leftEnd:19.4,line:[[71.9,-3.8,40.96],[69.7,.7,40.73],[67.7,5,40.48],
    [60.7,19.4,39.60],[52.1,37.1,38.45],[51.2,43,38.14],[52,48.2,37.85],
    [54,53.1,37.46],[57.5,62.7,36.54]]},
  {shoulder:4.2,line:[[-96.3,18.5,44.48],[-113.4,12.8,43.78],[-124.7,8.9,43.23],
    [-134.3,5.7,42.71],[-140.7,3.3,42.41]]},
  {shoulder:2.9,line:[[-284.4,31.3,46.86],[-278.2,36.1,46.57],[-272.9,36.7,46.49],
    [-269.5,37.1,46.42],[-267,36.2,46.27],[-263.7,34.6,46.12],[-260.7,30.9,45.84]]}
];

// Limit grading to the roadbed and fade into the original survey beyond each end.
// Pick the nearest segment once per node so turn corners never get graded twice.
function grade(grid,profiles,waterAt){
  const {x,z,step,cols,rows,heights}=grid;
  for(const {line,shoulder,left=shoulder,leftEnd=Infinity,shore,join} of profiles){
    const nodes=new Map(),reach=shoulder+step;
    for(let i=1;i<line.length;i++){
      const [ax,az,lo]=line[i-1],[bx,bz,hi]=line[i];
      const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
      const west=Math.max(0,Math.ceil((Math.min(ax,bx)-reach-x)/step));
      const north=Math.max(0,Math.ceil((Math.min(az,bz)-reach-z)/step));
      for(let r=north;r<rows&&z+r*step<=Math.max(az,bz)+reach;r++)
        for(let c=west;c<cols&&x+c*step<=Math.max(ax,bx)+reach;c++){
          const u=x+c*step-ax,v=z+r*step-az,s=(u*dx+v*dz)/length;
          const t=Math.max(0,Math.min(1,s/length)),d=Math.hypot(u-t*dx,v-t*dz),at=r*cols+c;
          if(d>=reach||d>=(nodes.get(at)?.d??Infinity))continue;
          if(shore&&waterAt?.(x+c*step,z+r*step))continue;
          const beyond=i===1&&s<0?-s:i===line.length-1&&s>length?s-length:0;
          // Green's east side abuts a separate footway climbing from below.
          const taper=Math.max(0,Math.min(1,(leftEnd-az-v)/6));
          const verge=u*dz-v*dx>0?shoulder+(left-shoulder)*taper:shoulder;
          // Keep the dry crest between the two bank trails undisturbed.
          const fade=shore?Math.min(step,1.25):step;
          const w=Math.max(0,Math.min(1,(verge+fade-d)/fade,1-beyond/verge));
          const level=lo+(hi-lo)*(beyond?s/length:t);
          nodes.set(at,{d,y:join?join(ax+u,az+v,level):level,weight:w*w*(3-2*w)});
        }
    }
    for(const [index,{y,weight}] of nodes)heights[index]+=(y-heights[index])*weight;
  }
}

// Cut the west approach to its actual road edge. A full grid cell of
// shoulder here would fill the three-metre well and bury a basement window.
const westDrive={shoulder:2.51,line:[[15,44.6,44.03],[12.6,48.3,44.26],[9.5,50.3,44.47],
  [4.8,51.6,44.66],[1.6,51.6,44.78]]};

export const drivePatches=[
  {name:'Harris Courtyard bank',bounds:[40,0,72,44],step:.5,height:harrisHeight},
  {name:'Green Hall window well',bounds:[-2,40,20,56],step:.25,drive:westDrive}
];
export const drivePatchCut=drivePatches.map(({bounds:[w,n,e,s]})=>
  `if(p.x>${w}.0&&p.x<${e}.0&&p.y>${n}.0&&p.y<${s}.0)discard;`).join('\n');

// The Harris walk is only 6.8 m from the road centre at its north end,
// yet stands over three metres higher. A 2 m diagonal cuts through both
// treads. Sample the grass slope between their verges at half-metre intervals.
function harrisHeight(x,z,base){
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const length=Math.hypot(15.6,32.1);
  const along=((67.7-x)*15.6+(z-5)*32.1)/length;
  const side=((67.7-x)*32.1-(z-5)*15.6)/length;
  const low=40.48+(38.45-40.48)*along/length,high=43.85+.002*along-.13*smooth((z-31)/6);
  const upperEdge=5.05+.052*along;
  const target=low+(high-low)*smooth((side-3.35)/(upperEdge-3.35));
  const blend=smooth((side-1.2)/1.5)*smooth((9.5-side)/1.25)*smooth(z/4)*smooth((38-z)/3.75);
  return gardenLevel(x,z,base+(target-base)*blend);
}

export function gradeCampusDrives(grid,paths,waterAt){
  grade(grid,approachGrades(grid,paths),waterAt);
  grade(grid,drives);
  const [harris,west]=drivePatches.map(({bounds:[x,z,east,south],step,height,drive})=>{
    const cols=1+(east-x)/step,rows=1+(south-z)/step,heights=new Float32Array(cols*rows);
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const u=x+c*step,v=z+r*step,base=sampleGrid(grid,u,v);
      heights[r*cols+c]=height?height(u,v,base):base;
    }
    const patch={x,z,step,rows,cols,heights};
    if(drive)grade(patch,[drive]);
    return (u,v)=>u>=x&&u<=east&&v>=z&&v<=south?sampleGrid(patch,u,v):null;
  });
  return (x,z)=>harris(x,z)??west(x,z);
}
