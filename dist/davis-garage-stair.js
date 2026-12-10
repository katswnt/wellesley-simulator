// The Davis Parking Facility's glazed stair tower on its west wall, shared by the drawn exterior and the walker.
// Google Earth 3D (2014 mesh) from the west and north shows a flat-roofed glazed tower standing out from the
// west wall near its north end. The 2021 survey places its roof: returns at 55.3 m, about 3 m over the top
// deck, from 24.8 to 28.3 m along the wall from its south corner and up to 4.7 m out from it.
import {geo} from './map-data.js';

const poly=geo.buildings[38]?.poly??[];
// Along edge 3, from the south-west corner toward the north-west corner; out is west.
export const garageStair={face:3,from:24.6,to:28.5,depth:4.9,roof:55.3};
const a=poly[3],b=poly[0];
const length=a?Math.hypot(b[0]-a[0],b[1]-a[1]):1,ux=a?(b[0]-a[0])/length:0,uz=a?(b[1]-a[1])/length:0;
export const garageStairPoint=(t,d=0)=>[a[0]+ux*t+uz*d,a[1]+uz*t-ux*d];

// The tower as a walking block: a walker goes round it, not through it.
export const garageStairBlocks=a?[{name:'Davis Parking Facility stair tower',
  poly:[[garageStair.from,-.1],[garageStair.to,-.1],[garageStair.to,garageStair.depth],[garageStair.from,garageStair.depth]].map(([t,d])=>garageStairPoint(t,d))}]:[];
