// The gravel court in global-flora-exterior.js also reserves space for
// planting and seating. The two approaches are separate mapped walks.
import {triangleFanHeight,edgeDistance} from './walk-geometry.js';
import {contains} from './campus-passages.js';

export const floraCourt=[[295.5,307,-67.4],[295,309.4,-63],[294.8,310,-58],
    [294.3,309.2,-54],[293.2,306.1,-50],[291.1,304.1,-46],
    [288,301.4,-42],[284.4,297.5,-38.3]];
export const floraOutline=[...floraCourt.map(([l,,z])=>[l,z]),...floraCourt.map(([,r,z])=>[r,z]).reverse()];
export function onFloraPaving(x,z,r=0){
  if(x<284-r||x>311+r||z< -68-r||z> -38+r)return false;
  return contains(floraOutline,x,z)||r>0&&edgeDistance(floraOutline,x,z)<r;
}

// One bed of gravel for the renderer, the path cuts and the explorer's feet.
// Four panels across each strip, on the same diagonal as Batch.quad.
export function createFloraCourt(ground){
  const faces=[];
  const rows=floraCourt.map(([l,r,z])=>Array.from({length:5},(_,i)=>{
    const x=l+(r-l)*i/4;
    return [x,ground(x,z)+.12,z];
  }));
  for(let i=1;i<rows.length;i++){
    const prev=rows[i-1],next=rows[i];
    for(let j=1;j<next.length;j++)
      faces.push([prev[j-1],prev[j],next[j],next[j-1]]);
  }
  function height(x,z){
    if(x<284||x>310||z< -67.4||z> -38.3)return null;
    for(const face of faces)if(z>=face[0][2]&&z<=face[2][2]){
      const y=triangleFanHeight(x,z,face);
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
