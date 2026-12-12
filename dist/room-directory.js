import {modeledEntrances} from './modeled-entrances.js';
import {aliases} from './destination-aliases.js';
import {visitorRooms} from './additional-visitor-rooms.js';
import {campusRooms} from './campus-rooms.js';
import {buildingStudies} from './building-studies.js';
import {exteriorViews} from './exterior-views.js';
import {roomBuildingById,roomBuildings} from './room-buildings.js';
import {academicRooms} from './room-catalog.js';
import {residenceRooms} from './residence-rooms.js';
import {gardenRooms} from './garden-rooms.js';
import {societyRooms} from './society-rooms.js';
import {interiorsOpen} from './release.js';
import {nearbyAlumnaeNorthDrive} from './alumnae-north-site.js';
import {shakespearePaving} from './shakespeare-porch-site.js';

const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
const byName=(a,b)=>collator.compare(a.name,b.name);
const roomGroups=new Map();
for(const room of [...academicRooms,...residenceRooms,...gardenRooms,...societyRooms,...campusRooms,...visitorRooms,...buildingStudies(visitorRooms)]){
  if(!roomGroups.has(room.buildingId))roomGroups.set(room.buildingId,[]);
  roomGroups.get(room.buildingId).push(room);
}
for(const group of roomGroups.values())group.sort((a,b)=>Number(!!b.preferredEntry)-Number(!!a.preferredEntry)||byName(a,b));
export const buildings=roomBuildings.filter(b=>roomGroups.has(b.id)).sort(byName);
export const roomsIn=id=>roomGroups.get(id)||[];
export function exteriorApproachAt(x,z){
  if(shakespearePaving(x,z))return roomBuildingById.get('shakespeare-house');
  return nearbyAlumnaeNorthDrive(x,z);
}


// When the visitor actually walks across a threshold, start in a documented
// shared room where one is available. The room chooser retains its own order.
const entryRooms={
  'clapp-library':'clapp-library-special-collections',
  'founders-hall':'founders-hall-entry-window',
  'campus-center':'campus-center-main-stair','science-center':'science-center-focus',
  'tower-court':'tower-court-great-hall','freeman-hall':'freeman-hall-lounge',
  'french-house':'french-house-living-room','mcafee-hall':'mcafee-hall-living-room',
  'munger-hall':'munger-hall-common-room','pomeroy-hall':'pomeroy-hall-living-room',
  'severance-hall':'severance-hall-formal-living-room','davis-museum':'davis-museum-upper-gallery',
  'jewett-arts-center':'jewett-arts-center-art-gallery','whitin-observatory':'whitin-observatory-glass-corridor'
};
export const walkInRoom=(id,portal)=>portal?.roomId||entryRooms[id]||roomsIn(id)[0]?.id;

// A shared footprint can contain several wings, and a building can have multiple doors.
export const entrancePortals=buildings.flatMap(building=>{
  const doors=[{building,door:building.door,arrival:building.arrival,walkInDepth:building.walkInDepth,
    view:building.id==='beebe-hall'?'hallway':undefined,...building.approach}];
  for(const entry of modeledEntrances){
    if(entry.buildingId===building.id)doors.push({building,door:entry.door,arrival:entry.arrival,walkInDepth:entry.walkInDepth,roomId:entry.roomId,view:entry.view,approachLabel:entry.approachLabel,approachOwns:entry.approachOwns,cameraArrival:entry.cameraArrival,pitch:entry.pitch});
  }
  if(building.id==='clapp-library')doors.push({building,door:[-72.35,156.7],arrival:[-71.28,153.67]});
  for(const view of Object.values(exteriorViews)){
    if(view.buildingId===building.id)doors.push({building,door:view.target,arrival:view.arrival});
  }
  return doors;
});
export const roomEntrance=(buildingId,roomId)=>roomId&&entrancePortals.find(p=>p.building.id===buildingId&&p.roomId===roomId);
export function nearestPortal(x,z){
  const owned=entrancePortals.find(portal=>portal.approachOwns?.(x,z));
  if(owned)return owned;
  let nearest=null,best=14*14;
  for(const portal of entrancePortals){
    if(portal.exteriorOnly)continue;
    for(const [px,pz] of [portal.door,portal.arrival]){
      const distance=(px-x)**2+(pz-z)**2;
      if(distance<best){best=distance;nearest=portal;}
    }
  }
  return nearest;
}
export function nearestEntrance(x,z){return nearestPortal(x,z)?.building??null;}

const searchable=value=>value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\s]/g,'');
// The College's directory codes also appear beside room numbers in course
// listings. Bind each code to its named building, including on shared footprints.
const codeToBuilding={
  bat:'bates-hall',beb:'beebe-hall',caz:'cazenove-hall',ced:'cedar-lodge',cer:'casa-cervantes',
  cla:'claflin-hall',col:'collins-cinema',dvm:'davis-museum',fhm:'french-house',fnd:'founders-hall',
  fre:'freeman-hall',grh:'green-hall',jac:'jewett-arts-center',lak:'lake-house',lib:'clapp-library',
  lwc:'campus-center',mca:'mcafee-hall',mfg:'global-flora',mun:'munger-hall',neh:'nehoiden-house',
  obs:'whitin-observatory',pne:'pendleton-east',pnw:'pendleton-west',pom:'pomeroy-hall',
  sci:'science-center',sev:'severance-hall',sha:'shafer-hall',tze:'tau-zeta-epsilon'
};
const buildingAliases={'nehoiden-house':'investment office','global-flora':'botanic gardens visitor center'};
const buildingCodePattern=new RegExp('\\b('+Object.keys(codeToBuilding).join('|')+')(?=\\s|[a-z]?\\d|$)');
const searchIndex=new Map();
for(const building of buildings){
  for(const room of roomsIn(building.id)){
    const fields=[building.name,building.id.replaceAll('-',' '),buildingAliases[building.id]||'',...(aliases[building.id]??[]),room.name,room.kind,room.number||''];
    searchIndex.set(room.id,searchable(fields.join(' ')));
  }
}
export function matchingRooms(query){
  // FND120, SCI-L037 and PNW 312 are all used for a building and room.
  const text=searchable(query).trim();
  const code=buildingCodePattern.exec(text)?.[1];
  const buildingId=codeToBuilding[code];
  const terms=text.replace(buildingCodePattern,' ').split(/\s+/).filter(term=>term&&term!=='room'&&term!=='the');
  // An exact campus nickname outranks coincidental words in different room descriptions.
  const exact=buildings.filter(b=>aliases[b.id]?.some(alias=>searchable(alias)===text));
  const result=[];
  for(const building of exact.length?exact:buildings){
    if(buildingId&&building.id!==buildingId)continue;
    const rooms=roomsIn(building.id).filter(room=>{
      if(!terms.length)return true;
      const value=searchIndex.get(room.id);
      return terms.every(term=>value.split(/\s+/).some(word=>word.startsWith(term)));
    });
    if(rooms.length)result.push({building,rooms});
  }
  return result;
}

export function showRoomChoices(container,{buildingId,roomId,onVisit,onOutside,canWalk,onWalk}){
  const get=id=>container.querySelector('#'+id);
  const search=get('roomSearch'),buildingSelect=get('roomBuilding'),roomSelect=get('roomPick');
  const status=get('roomDirectoryStatus'),source=get('roomSource');
  const walk=get('walkToDoor');
  let matches=[];
  function selection(){return matches.find(row=>row.building.id===buildingSelect.value);}
  function room(){return selection()?.rooms.find(room=>room.id===roomSelect.value);}
  function showReference(){
    const current=room(),reference=current?.source;
    get('roomFacts').textContent=current?[current.description,current.basis].filter(Boolean).join(' '):'';
    source.hidden=!reference||!interiorsOpen;
    if(reference)source.href=reference;
    else source.removeAttribute('href');
  }
  function showRooms(prefer){
    const choices=selection()?.rooms||[];
    roomSelect.replaceChildren(...choices.map(r=>new Option(r.name,r.id)));
    if(choices.some(r=>r.id===prefer))roomSelect.value=prefer;
    const choice=selection();
    if(walk)walk.hidden=!choice||!canWalk?.(choice.building.id);
    const approach=choice?.building.approach;
    get('visitDoor').textContent=approach?.exteriorOnly?'Start at '+approach.approachLabel:'Start outside';
    showReference();
  }
  function filter(preferBuilding,preferRoom){
    matches=matchingRooms(search.value);
    buildingSelect.replaceChildren();
    for(const [category,label] of [['residence','Residence halls'],['academic','Academic buildings'],['society','Society houses'],['campus','Campus buildings and structures']]){
      const group=document.createElement('optgroup');group.label=label;
      for(const {building} of matches){
        if(building.category===category)group.append(new Option(building.name,building.id));
      }
      if(group.children.length)buildingSelect.append(group);
    }
    if(matches.some(row=>row.building.id===preferBuilding))buildingSelect.value=preferBuilding;
    showRooms(preferRoom);
    for(const el of [roomSelect,buildingSelect,get('visitRoom'),get('visitDoor')])el.disabled=!matches.length;
    if(!interiorsOpen)status.textContent=matches.length?'Interiors coming soon.':'No matching building. Try a shorter name.';
    else status.textContent=matches.length?'Room names and features come from published references. Layouts are illustrative unless measured.':'No matching room. Try a building name or a shorter number.';
  }
  search.value='';
  search.oninput=()=>filter(buildingSelect.value,roomSelect.value);
  buildingSelect.onchange=()=>showRooms();
  roomSelect.onchange=showReference;
  const startOutside=()=>{
    const choice=selection();if(choice)onOutside(choice.building,interiorsOpen?room()?.id:undefined);
  };
  get('roomForm').onsubmit=e=>{
    e.preventDefault();
    const choice=selection(),r=room();
    if(!interiorsOpen)startOutside();
    else if(choice&&r)onVisit(choice.building,r.id);
  };
  get('visitDoor').onclick=startOutside;
  if(walk)walk.onclick=()=>{
    const id=selection()?.building.id;
    if(!id||!canWalk?.(id))return;
    if(onWalk(id))container.close();
    else status.textContent='No route reaches this building from here. You can still start outside.';
  };
  // With interiors closed, the directory finds a building and starts at its door.
  for(const el of [roomSelect,roomSelect.labels[0],get('roomFacts'),get('visitRoom')])el.hidden=!interiorsOpen;
  if(!interiorsOpen){search.labels[0].textContent='Find a building';search.placeholder='Hall or building name';}
  get('roomForm').hidden=false;
  filter(buildingId,roomId);
}
