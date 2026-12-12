// The gravel court in global-flora-exterior.js also reserves space for
// planting and seating. The two approaches are separate mapped walks.
import {contains,edgeDistance} from './landscape-kit.js';

export const floraCourt=[[295.5,307,-67.4],[295,309.4,-63],[294.8,310,-58],
    [294.3,309.2,-54],[293.2,306.1,-50],[291.1,304.1,-46],
    [288,301.4,-42],[284.4,297.5,-38.3]];
const ring=[...floraCourt.map(([l,,z])=>[l,z]),...floraCourt.map(([,r,z])=>[r,z]).reverse()];
export function onFloraPaving(x,z,r=0){
  if(x<284-r||x>311+r||z< -68-r||z> -38+r)return false;
  return contains(ring,x,z)||r>0&&edgeDistance(ring,x,z)<r;
}
