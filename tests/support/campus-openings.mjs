// Every opening drawn as passable on a College building outside the Hazard
// Quad, as a line a walker follows from open ground to open ground. Each is
// walked in both directions by tests/campus-passages.test.mjs.
import {geo} from '../../dist/map-data.js';
import {towerPassageLines,towerPlan} from '../../dist/tower-court-passages.js';
import {keohanePoint} from '../../dist/keohane-walk.js';
import {davisPassagePoint} from '../../dist/arts-campus-walk.js';
import {jewettPoint,jewettColumns,wangRamp} from '../../dist/campus-passages.js';
import {golfPoint} from '../../dist/golf-porch-site.js';
import {extended} from './campus-walker.mjs';

const keohane=s=>{const p=keohanePoint(s,0,0);return [p[0],p[2]];};
const jewett=(u,v)=>{const p=jewettPoint(u,0,v);return [p[0],p[2]];};
const green='Green Hall and Founders Hall',tower='Tower Court / Claflin Hall / Severance Hall',art='Jewett Arts Center';
// A bay midway between two neighbouring columns of the Jewett art wing.
const bays=[0,2,6,9,11].map(k=>(jewettColumns[k][0]+jewettColumns[k+1][0])/2);

export const openings=[
  ...geo.paths.filter(p=>p.greenDrive&&p.tunnel==='building_passage').map(p=>({
    name:'Green Hall '+(p.kind==='footway'?'foot passage':'drive arch')+', '+p.width+' m, from '+p.points[0].join(','),building:green,line:extended(p.points)})),
  {name:'Tower Court drive through the porte cochère',building:tower,line:extended(towerPassageLines[0])},
  {name:'Tower Court porte cochère, north arch to the drive',building:tower,line:[towerPlan(0,-11),towerPlan(0,-4.21)]},
  {name:'Tower Court porte cochère, north arch to the east arch',building:tower,line:[towerPlan(0,-11),towerPlan(0,-6.8),towerPlan(2,-6.8),towerPlan(2,-4.2),towerPlan(6,-4.2)]},
  {name:'Tower Court porte cochère, drive to the rear door step',building:tower,line:[towerPlan(5.5,-4.21),towerPlan(0,-4.21),towerPlan(0,-1.6)],oneWay:true},
  {name:'Claflin garden foot passage',building:tower,line:extended(towerPassageLines[1])},
  {name:'Keohane west link',building:'Keohane Sports Center',line:[keohane(-1),keohane(11.5)]},
  {name:'Keohane east link',building:'Keohane Sports Center',line:[keohane(31),keohane(43)]},
  {name:'Davis–Collins covered stair',building:'Davis Museum',line:[davisPassagePoint(-2,0),davisPassagePoint(26,0)]},
  {name:'Jewett gallery bridge passage',building:art,line:[jewett(0,-29.2),jewett(36,-29.2)]},
  ...bays.flatMap(u=>[
    {name:'Jewett south colonnade, bay at '+u.toFixed(1)+' m',building:art,line:[jewett(u,2),jewett(u,-1.2)],oneWay:true},
    // The gallery bridge closes the north bays between 8.8 and 27.7 m.
    {name:'Jewett north colonnade, bay at '+u.toFixed(1)+' m',building:art,line:[jewett(u,-19),jewett(u,-15.82)],oneWay:true}
  ].slice(0,u>8&&u<28.5?1:2)),
  {name:'Jewett south colonnade, end to end behind the columns',building:art,line:[jewett(-1,-1.1),jewett(59,-1.1)]},
  {name:'Jewett north colonnade, end to end behind the columns',building:art,line:[jewett(-1,-15.92),jewett(59,-15.92)]},
  {name:'Jewett west end overhang',building:art,line:[jewett(.6,2),jewett(.6,-19)]},
  {name:'Jewett east end overhang',building:art,line:[jewett(57.4,2),jewett(57.4,-19)]},
  {name:'Pendleton West bridge, east span',building:'Pendleton West Arts Passage bridge',line:[[-71,-77],[-71,-86.3]]},
  {name:'Pendleton West bridge, west leg',building:'Pendleton West Arts Passage bridge',line:[[-84.5,-81],[-75,-79.5]]},
  {name:'Wang Campus Center east ramp to the door',building:'Lulu Chow Wang Campus Center',line:wangRamp.map(p=>[p[0],p[2]])},
  {name:'Nehoiden Golf House porch, lawn to door',building:'Nehoiden Golf House',line:[golfPoint(11.75,-3.2),golfPoint(11.75,1.2)],oneWay:true},
  {name:'Nehoiden Golf House porch, end to end',building:'Nehoiden Golf House',line:[golfPoint(1.6,1.1),golfPoint(12.6,1.1)]},
];

// Lines that cross drawn masonry or glass beside an opening and stay closed.
export const closed=[
  {name:'Tower Court north arch, east jamb',line:[towerPlan(2.4,-11),towerPlan(2.4,-4.21)]},
  {name:'Jewett south glazing behind the colonnade',line:[jewett(20,2),jewett(20,-3)]},
  {name:'Jewett column on the bay line',line:[jewett(jewettColumns[3][0],2),jewett(jewettColumns[3][0],-1.2)]},
  {name:'Jewett gallery bridge pier behind the north colonnade',line:[jewett(18,-19),jewett(18,-16.2)]},
];
