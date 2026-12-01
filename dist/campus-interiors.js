import {buildButlerShellBay} from './butler-shell-bay.js';
import {campusRoomKit} from './campus-room-kit.js';
import {buildWorshipHall} from './houghton-worship.js';
import {buildAssembly} from './campus-assembly.js';
import {buildActivity} from './campus-activities.js';
import {buildGathering} from './campus-gathering.js';

export function buildCampusInterior(group,b,profile,room){
  if(room.kind!=='campus-interior')return null;
  const kit=campusRoomKit(group,b,profile);
  if(room.model==='shell-bay')return buildButlerShellBay(group,kit);
  if(room.model==='multifaith-worship')return buildWorshipHall(group,kit);
  return buildAssembly(kit,room.model)??buildActivity(kit,room.model)??buildGathering(kit,room.model);
}
