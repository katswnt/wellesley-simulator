// A virtual exhibition for buildings with map evidence and no sourced room model.
// The architectural model uses each specific footprint and its available roof.
import {additionalBuildings} from './additional-buildings.js';
import {campusRooms} from './campus-rooms.js';
import {roomBuildingById} from './room-buildings.js';

export function buildingStudies(otherRooms=[]){
  const modeled=new Set([...campusRooms,...otherRooms].map(r=>r.buildingId));
  return additionalBuildings.filter(([id])=>!modeled.has(id)).map(([buildingId,name,footprint])=>({
    id:buildingId+'-model-room',buildingId,footprint,kind:'architectural-study',
    name:'Architectural model room',evidence:'exhibit',accuracy:'interpretive',geometryBasis:'Virtual exhibit of the mapped building',
    source:roomBuildingById.get(buildingId).source,
    sources:['https://www.mass.gov/info-details/massgis-data-building-structures-2-d',
      ...(buildingId==='whitin-house'?['https://www1.wellesley.edu/sites/default/files/assets/departments/astronomy/earlyhistoryofwhitin.pdf#page=2']:[])],
    features:['scale-model','exhibition-table'],dimensions:{width:6.35,depth:7.5,height:3.25},
    description:'A walk-around scale model of '+name+' in a virtual exhibition room.',
    basis:buildingId==='whitin-house'?'This exhibit shows the former house as mapped before the July 2023 demolition permit. The Town photograph records the facade. The College’s history identifies the observers’ residence and mentions its cellar. Room layouts and finishes are unverified.':'The model on the table follows the mapped outline. The exhibition room is an original space created for the simulator. The building’s interior finishes and layout are unverified.',
    entryPose:{x:1.46,z:2.42,yaw:.41,pitch:-.03}
  }));
}
