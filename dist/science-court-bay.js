import {geo} from './map-data.js';

const science=geo.buildings[75];
export const scienceCourtWall=19;
const a=science.poly[scienceCourtWall],b=science.poly[scienceCourtWall+1];
const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
// The center mullion projects into the east court in SOM's inner-court photo.
// The survey anchors the two ends. Projection and top heights are estimates.
const knee=[a[0]+dx*.53,a[1]+dz*.53];
const corner=[knee[0]+dz/length*1.38,knee[1]-dx/length*1.38];
export const scienceCourtBay={face:[a,corner,b],back:[a,knee,b],head:[50.94,51.26,50.89]};

export function scienceCourtWalkingFootprint(building){
  if(building.poly!==science.poly)return building;
  const poly=building.poly.slice();
  poly.splice(scienceCourtWall+1,0,corner);
  return {...building,poly};
}
