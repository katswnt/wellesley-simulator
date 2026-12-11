// The July 2017 Street View stations nt-0qkl3Xeds3AoE42Nw1Q (upper gravel
// walk) and CoD5UAIUZBQyq3sYCPMh5Q (lower dirt trail) show two narrow
// treads cut into the hillside. A 2 m survey cell spans either tread.
import {foot} from './walk-geometry.js';
import {sampleGrid} from './swimming.js';
function smoothstep(x,min,max){
  const t=Math.max(0,Math.min(1,(x-min)/(max-min)));
  return t*t*(3-2*t);
}

export function towerBankTrail(path){
  if(path.kind!=='path')return null;
  if(path.points.some(([x,z])=>x===-324.4&&z===141.2))return 'upper';
  if(path.points.some(([x,z])=>x===-322.8&&z===148.4))return 'lower';
  return null;
}

// Taper both ends into the original paths outside the photographed stretch.
export const towerBankWeight=x=>smoothstep(x,-341,-324)*(1-smoothstep(x,-295,-278));

export function gradeTowerBankTrails(grid,paths){
  const {x,z,step,cols,rows,heights}=grid;
  if(step>2)return;
  const segments=[];
  for(const path of paths){
    if(!towerBankTrail(path))continue;
    for(let i=1;i<path.points.length;i++){
      const a=path.points[i-1],b=path.points[i];
      if(Math.min(a[0],b[0])>=-278||Math.max(a[0],b[0])<=-341)continue;
      // Below Claflin the survey cuts obliquely across the lower tread. It
      // picks up a 0.8 m hump in 3 m mid-segment. Join the two trail grades
      // on either side seen from the lower Street View station.
      const join=a[0]===-306.4&&a[1]===153.5&&b[0]===-295.3&&b[1]===156.3;
      const levels=join?[sampleGrid(grid,...a),sampleGrid(grid,...b)]:null;
      segments.push({a,b,levels});
    }
  }
  if(!segments.length)return;
  const changes=[];
  const startCol=Math.max(0,Math.ceil((-341-x)/step)),endCol=Math.min(cols-1,Math.floor((-278-x)/step));
  const startRow=Math.max(0,Math.ceil((130-z)/step)),endRow=Math.min(rows-1,Math.floor((165-z)/step));
  for(let row=startRow;row<=endRow;row++)for(let col=startCol;col<=endCol;col++){
    const px=x+col*step,pz=z+row*step,along=towerBankWeight(px);
    let nearest=null,segment=null,gap=4;
    for(const s of segments){
      const q=foot(px,pz,s.a,s.b),distance=Math.hypot(q[0]-px,q[1]-pz);
      if(distance<gap){nearest=q;segment=s;gap=distance;}
    }
    if(!nearest)continue;
    // Carry the surveyed longitudinal grade across the tread, then feather
    // into the shoulders. Keep the bank between the trails at its own height.
    const weight=along*(1-smoothstep(gap,1.6,4));
    const i=row*cols+col;
    let level=sampleGrid(grid,...nearest);
    if(segment.levels){
      const t=(nearest[0]-segment.a[0])/(segment.b[0]-segment.a[0]);
      level=segment.levels[0]+t*(segment.levels[1]-segment.levels[0]);
    }
    changes.push([i,heights[i]+weight*(level-heights[i])]);
  }
  for(const [i,level] of changes)heights[i]=level;
}

// Against Severance's north block, on its east wall (x −211.9, z 89 to 92), four survey nodes drop to
// 46.4–47.1 m in lawn that otherwise lies at 47.7–47.9 m: a pit about 1.3 m deep and one 2 m cell across.
// Drawn on the 2 m grid it was a V-shaped notch in the grass at the wall foot, which read as broken ground;
// what is really there (an areaway, perhaps) is not in any photograph found. The four nodes are filled
// level with the lawn around them, so the grass meets the wall.
export const severanceHollow={west:-212,east:-210,north:90,south:92,level:z=>47.72+.065*(z-90)};
export function fillSeveranceHollow(grid){
  const {x,z,step,cols,rows,heights}=grid,{west,east,north,south,level}=severanceHollow;
  for(let row=Math.max(0,Math.ceil((north-z)/step));row<rows&&z+row*step<=south;row++)
    for(let col=Math.max(0,Math.ceil((west-x)/step));col<cols&&x+col*step<=east;col++){
      const i=row*cols+col;
      heights[i]=Math.max(heights[i],level(z+row*step));
    }
}
