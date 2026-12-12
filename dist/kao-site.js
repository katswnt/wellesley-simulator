import {triangleFanHeight} from './walk-geometry.js';
import {paveSurvey} from './paving-clip.js';
import {geo} from './map-data.js';
import {physicalPlantFootprint} from './physical-plant-site.js';
import {clubOutline} from './college-club-site.js';
import {butlerWalls,butlerRoof} from './butler-roof.js';
import {golfHouseIndex,golfOutline,golfRoof} from './golf-porch-site.js';
import {quadOutline} from './quad-plan.js';
import {whitinObservatoryFootprint} from './whitin-observatory-site.js';
import {lakesideBuildingFootprint,lakesideStructureIndex} from './lakeside-wing.js';

// Local coordinates follow the long 1941 foundation. The white membrane in the
// spring 2025 MassGIS orthophoto distinguishes the replacement from the cottage.
// The trace is an exterior reconstruction, not an architectural survey.
const origin=[290.8,17.2];
const length=Math.hypot(30.3,16.4),ux=30.3/length,uz=-16.4/length;
export function kaoPoint(u,v){return [origin[0]+ux*u-uz*v,origin[1]+uz*u+ux*v];}
export function kaoLocal(x,z){
  const dx=x-origin[0],dz=z-origin[1];return [dx*ux+dz*uz,-dx*uz+dz*ux];
}
// The second set used to straddle a bank, with its chairs at elevations
// 74 cm apart. Seat the two lower groups on the gentle part of the same
// terrace, clear of the direct approach. The upper set stays by the cottage.
export const kaoTables=[[-2.6,4.2],[-1.74,7.3],[8.7,22.35]];
export const kaoSeats=[-.93,.93];
export const kaoFurniturePlan=kaoTables.flatMap(([u,v])=>[[...kaoPoint(u,v),.6],
  ...kaoSeats.map(d=>[...kaoPoint(u,v+d),.25])]);
export function kaoFurniture(x,z,margin=0){
  if(Math.abs(x-origin[0])>24+margin||Math.abs(z-origin[1])>24+margin)return false;
  const [u,v]=kaoLocal(x,z);
  return kaoTables.some(([a,b])=>(u-a)**2+(v-b)**2<(.6+margin)**2||
    Math.abs(u-a)<.26+margin&&kaoSeats.some(offset=>Math.abs(v-b-offset)<.22+margin));
}

// Match the lobby threshold. The two apron surfaces abut at u = -5.5
// without the old 5 cm overlap. Cut each at the survey's own grade breaks.
const panels=[[-5.5,.68,1.1,15.9,'#bcb9a8'],[-15,-5.5,8.95,11.7,'#97998d'],[1.55,10.35,19.35,23.75,'#c2bcad'],
  [.68,1.05,1.1,6.05,'#bcb9a8']];
export const kaoPavers=panels.map(([l,r,n,f])=>[kaoPoint(l,n),kaoPoint(r,n),kaoPoint(r,f),kaoPoint(l,f)]);
export const kaoLift=.024;
export function createKaoCourt(ground){
  const faces=[],tones=[],sides=[];
  for(const [i,poly] of kaoPavers.entries()){
    function edge(a,b,k){
      // Retain the exposed sides. Skip walls and the shared approach end.
      if(k===1&&i<2||i===2&&k===0||i===3&&k!==0)return;
      if(i===0&&k===3){
        const v=kaoLocal((a[0]+b[0])/2,(a[2]+b[2])/2)[1];
        if(v>8.95&&v<11.7)return;
      }
      sides.push([a,b]);
    }
    for(const face of paveSurvey(poly,geo.dem,ground,kaoLift,edge)){
      faces.push(face);tones.push(panels[i][4]);
    }
  }
  function height(x,z){
    if(x<277||x>312||z<17||z>39)return null;
    for(const face of faces){
      const y=triangleFanHeight(x,z,face);
      if(y!==null)return y;
    }
    return null;
  }
  return {faces,tones,sides,height};
}

export const kaoCottageSeam=24;
export function kaoCottageSide(x,z){return kaoLocal(x,z)[1]>=kaoCottageSeam;}

// The visitor terrace and the uphill paved apron both stay outside this ring.
// For a flush joint, interpolate the contact point on each old connecting wall.
const cottage=[[314.7,36.8],[312.7,37.9],[320.7,52.5],[333.9,45.3],[331.4,40.6],[335.5,38.3],[331,30.2],[325.9,33],[324.4,30.2],[320,32.6]];
function atSeam(a,b){
  const p=kaoLocal(...a),q=kaoLocal(...b);
  return [p[0]+(q[0]-p[0])*(kaoCottageSeam-p[1])/(q[1]-p[1]),kaoCottageSeam];
}
const westJoin=atSeam([306.6,22.1],cottage[0]);
const eastJoin=atSeam([315.5,24.4],cottage.at(-1));
export const kaoWestLobbyU=.68;
const main=[[34.45,0],[1.05,0],[1.05,6.05],[kaoWestLobbyU,6.05],[kaoWestLobbyU,18.65],[1.55,18.65],[1.55,19.35],[10.35,19.35],[10.35,22.85],[westJoin[0],22.85],westJoin];
const east=[eastJoin,[19.45,24],[19.45,11.3],[34.45,11.3]];
export const kaoWingLocal=[...main,...east];
export const kaoCampusOutline=[...main.map(p=>kaoPoint(...p)),...cottage,...east.map(p=>kaoPoint(...p))];
export const kaoLobby={door:kaoPoint(kaoWestLobbyU,10.35),arrival:kaoPoint(kaoWestLobbyU-3.2,10.35)};
// The glass corner at the uphill terrace faces toward the cottage. The
// approach reaches the near side of the entry rather than crossing its wall.
export const kaoUpperEntrance={door:kaoPoint(5.72,19.35),arrival:kaoPoint(5.72,22.5)};

// Young deciduous trees and low shrubs on the road verge in the contractor's
// ground photograph. Stations are estimated from the nearby facade bays.
const northwestVerge=(station,depth)=>kaoPoint(34.45-station,-depth);
export const kaoVergeTrees=[
  [3.45,4.67,3.05,.72,.64,26,.77,.62,0,0],
  [7.70,4.45,3.55,.97,.79,42,1.01,.72,.05,-.08],
  [13.45,3.85,3.80,1.18,.95,14,1.16,.72,-.08,.06],
  [30.55,3.75,3.62,1.02,.83,32,1.05,.70,.08,0]
].map(([station,depth,...form])=>[...northwestVerge(station,depth),...form]);
export const kaoVergeShrubs=[
  [16.55,5.32,.48,.36],[17.80,3.65,.63,.44],[18.75,5.65,.47,.38],
  [20.05,4.25,.60,.55],[21.60,2.95,.70,.62],[23.10,3.78,.40,.39],
  [25.50,4.05,.62,.55],[26.15,3.55,.52,.47],[27.26,4.40,.40,.37],
  [31.80,3.40,.52,.57],[32.75,2.70,.50,.53]
].map(([station,depth,width,height])=>[...northwestVerge(station,depth),width,width*.80,height]);


// Keep the source inventory intact. Both renderers use this same present-day
// ground outline for doors, collision and player movement.
export function currentBuildingFootprint(building,index){
  if(index===45&&building.name==='Physical Plant')return physicalPlantFootprint(building);
  if(index===lakesideStructureIndex)return lakesideBuildingFootprint(building);
  if(index===67&&building.name==='Wellesley College Club')return {...building,poly:clubOutline(building)};
  if(building.name==='Boat House')return {...building,poly:butlerWalls,roofSurvey:butlerRoof};
  if(building.name==='Whitin Observatory')return whitinObservatoryFootprint(building);
  if(index===golfHouseIndex)return {...building,name:'Nehoiden Golf House',poly:golfOutline,roofSurvey:golfRoof};
  // The four Hazard Quad halls are walked round as drawn, not as mapped.
  const quad=quadOutline(building);
  if(quad!==building)return quad;
  return building.name==='Stone Center/Simpson Infirmary'
    ? {...building,name:'Kao Center / Simpson Cottage',poly:kaoCampusOutline}
    : building;
}
