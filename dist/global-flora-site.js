// The gravel court in global-flora-exterior.js also reserves space for
// planting and seating. The two approaches are separate mapped walks.
import {triangleFanHeight,edgeDistance} from './walk-geometry.js';
import {drape} from './surface-fit.js';
import {contains} from './campus-passages.js';

// At the corner of the Camellia Pavilion the survey rises to the height
// of the flat link roof (47.5 m) in a single cell. Carry the court grade
// into those cells so the bank begins behind the cedar wall.
export function gradeFloraLink(grid){
  const {x,z,step,cols,rows,heights}=grid;
  if(step!==2)return;
  for(const [u,v] of [[294,-38],[294,-36],[296,-36],[296,-34],[298,-34]]){
    const col=(u-x)/step,row=(v-z)/step;
    if(!Number.isInteger(col)||!Number.isInteger(row)||col<0||col+2>=cols||row<0||row>=rows)continue;
    const i=row*cols+col,level=heights[i+2];
    if(heights[i]-level>1)heights[i]=level;
  }
}

export const floraCourt=[[295.5,307,-67.4],[295,309.4,-63],[294.8,310,-58],
    [294.3,309.2,-54],[293.2,306.1,-50],[291.1,304.1,-46],
    [288,301.4,-42],[284.4,297.5,-38.3]];
export const floraOutline=[...floraCourt.map(([l,,z])=>[l,z]),...floraCourt.map(([,r,z])=>[r,z]).reverse()];
export function onFloraPaving(x,z,r=0){
  if(x<284-r||x>311+r||z< -68-r||z> -38+r)return false;
  return contains(floraOutline,x,z)||r>0&&edgeDistance(floraOutline,x,z)<r;
}

// One bed of gravel for the renderer, the path cuts and the explorer's feet.
// The long gravel strips cross several small ridges near the visitor doors.
// Fit them to the ground, then index the finished triangles by strip.
export function createFloraCourt(ground){
  const faces=[],strips=[];
  const vertex=([x,z])=>[x,ground(x,z)+.12,z];
  const rows=floraCourt.map(([l,r,z])=>Array.from({length:5},(_,i)=>[l+(r-l)*i/4,z]));
  for(let i=1;i<rows.length;i++){
    const prev=rows[i-1],next=rows[i],start=faces.length;
    const add=(a,b,c)=>faces.push([vertex(a),vertex(b),vertex(c)]);
    for(let j=1;j<next.length;j++){
      drape(prev[j-1],prev[j],next[j],ground,add);
      drape(prev[j-1],next[j],next[j-1],ground,add);
    }
    strips.push({south:next[0][1],start,end:faces.length});
  }
  function height(x,z){
    if(x<284||x>310||z< -67.4||z> -38.3)return null;
    const strip=strips.find(row=>z<=row.south);
    for(let i=strip.start;i<strip.end;i++){
      const y=triangleFanHeight(x,z,faces[i]);
      if(y!==null)return y;
    }
    return null;
  }
  return {faces,height};
}

export const floraTables=[[299.1,-44.3],[301.1,-48.5]];
export const floraChairs=[.2,2.3,4.4];
export const floraFurniturePlan=floraTables.flatMap(([x,z])=>[[x,z,.6],
  ...floraChairs.map(a=>[x+.95*Math.cos(a),z+.95*Math.sin(a),.24])]);
export function floraFurniture(x,z,margin=0){
  if(x<297-margin||x>303+margin||z< -50-margin||z> -43+margin)return false;
  return floraFurniturePlan.some(([u,v,r])=>(u-x)**2+(v-z)**2<(r+margin)**2);
}
