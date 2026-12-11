// The Davis Parking Facility's glazed stair tower on its west wall, shared by the drawn exterior and the walker.
// The 2021 survey places one flat roof at 55.3 m, about 3 m over the top deck, over two parts: a box 24.9 to
// 28.9 m along the wall from its south corner, standing 4.8 m out, and a shallow bay south of it, from 22.9 m,
// whose west face is 0.4 m out from the drawn wall. (The survey's garage wall is about 2 m east of the drawn
// one, so the bay is mostly inside the drawing; only its face shows.) The July 2017 panorama from the west
// lawn shows the box framed in weathering steel: a deep frame round the west face, about 0.85 m at the sides
// and 1.2 m at the head, around one tall recessed opening glazed in panes about 0.9 m high, and a glazed south
// side with a steel strip at the corner. The bay has a slimmer frame round the same glass. Google Earth (2014 mesh) shows a
// path arriving at the bay, so the door is drawn there; no photograph shows the door itself.
import {geo} from './map-data.js';

const poly=geo.buildings[38]?.poly??[];
// Along edge 3, from the south-west corner toward the north-west corner; out is west.
export const garageStair={face:3,from:24.9,to:28.9,depth:4.8,roof:55.3,
  bay:{from:22.9,depth:.4},frame:{side:.85,head:1.2,corner:.4},bayFrame:{side:.25,head:.6},pane:.9,door:{width:1.0,height:2.3}};
const a=poly[3],b=poly[0];
const length=a?Math.hypot(b[0]-a[0],b[1]-a[1]):1,ux=a?(b[0]-a[0])/length:0,uz=a?(b[1]-a[1])/length:0;
export const garageStairPoint=(t,d=0)=>[a[0]+ux*t+uz*d,a[1]+uz*t-ux*d];

// The tower's outer faces, each [t0,d0,t1,d1], and what each carries.
const {from,to,depth,bay}=garageStair;
export const garageStairFaces=[
  {kind:'baySouth',run:[bay.from,0,bay.from,bay.depth]},
  {kind:'bay',run:[bay.from,bay.depth,from,bay.depth]},
  {kind:'south',run:[from,bay.depth,from,depth]},
  {kind:'west',run:[from,depth,to,depth]},
  {kind:'north',run:[to,depth,to,0]}];
// The door's middle, on the bay's face.
export const garageStairDoor=garageStairPoint((bay.from+from)/2,bay.depth);

// The tower as walking blocks: a walker goes round the box and stops at the bay's face.
const block=(t0,t1,d)=>({name:'Davis Parking Facility stair tower',poly:[[t0,-.1],[t1,-.1],[t1,d],[t0,d]].map(([t,dd])=>garageStairPoint(t,dd))});
export const garageStairBlocks=a?[block(from,to,depth),block(bay.from,from,bay.depth)]:[];
