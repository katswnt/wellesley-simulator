// Where the location card would name the wrong building.
// node tools/audit-place-names.mjs prints every station where the card names a building
// other than the one the walker is standing at; --legacy runs the rule the card had before
// (a door on foot, else the nearest of thirteen landmarks within 120 m); --json writes rows.
// tests/place-names.test.mjs pins it at none.
//
// Stations, for every building in the room directory:
//   door  each entrance's arrival point and the spot a metre outside its door: the card
//         must name that building (a wing of a shared footprint by its own name).
//   wall  every 4 m along the footprint, 1.5 m outside it, wherever a walker can be and no
//         other named building is as near: the card must name a wing of that footprint.
// Each station is read three ways: on foot (the door is known), riding (the old rule knew
// no door for a rider or a jumper), and bare (no door at all: the room directory loads late).
// A name that is no building (Tupelo Lane, a garden, Hazard Quadrangle, the College) is
// counted apart: it is vague, not wrong.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance} from '../dist/landscape-kit.js';
import {roomBuildings} from '../dist/room-buildings.js';
import {entrancePortals,nearestPortal} from '../dist/room-directory.js';
import {nearbyBotanicCollection} from '../dist/botanic-map.js';
import {nearbyLongfellowFountain} from '../dist/longfellow-basin.js';
import {nearbyTupeloLane} from '../dist/tupelo-lane.js';
import {createPlaceNames,campusName} from '../dist/place-name.js';

export const stationRule={off:1.5,every:4,outside:1};
const today=id=>id!=='whitin-house';
const names=createPlaceNames(geo,today);
const round=v=>+v.toFixed(1);

// The card before: a door only for a walker on foot, then the nearest landmark within 120 m.
export function legacyName(x,z,{door=null,garden=null}={}){
  let nearest=null,dist=Infinity;
  for(const l of geo.landmarks){const d=Math.hypot(l.x-x,l.z-z);if(d<dist){nearest=l;dist=d;}}
  return door?.name||nearbyLongfellowFountain(x,z)?.name||garden||nearbyTupeloLane(geo,x,z)?.name||(dist<120?nearest.name:campusName);
}

// Every name that means a building: the directory's, and a landmark's name for one of them.
const alias=new Map(roomBuildings.map(b=>[b.id,new Set([b.name,geo.landmarks.find(l=>l.id===b.id)?.name].filter(Boolean))]));
const buildingNames=new Set([...alias.values()].flatMap(set=>[...set]));
const doorAt=(x,z)=>{const b=nearestPortal(x,z)?.building;return b&&today(b.id)?b:null;};

export function stations(){
  const out=[];
  for(const portal of entrancePortals){
    const b=portal.building,[dx,dz]=portal.door,[ax,az]=portal.arrival,len=Math.hypot(ax-dx,az-dz)||1;
    if(!today(b.id))continue;
    // Another building's door may own this spot (a viewpoint across a court): the card follows the door.
    for(const [x,z] of [[ax,az],[dx+(ax-dx)/len*stationRule.outside,dz+(az-dz)/len*stationRule.outside]])
      if(doorAt(x,z)===b)out.push({kind:'door',building:b.name,x:round(x),z:round(z),expect:alias.get(b.id)});
  }
  for(const site of names.sites){
    const wings=site.wings.map(w=>w.building).filter(b=>today(b.id));
    if(!wings.length)continue;
    const expect=new Set(wings.flatMap(b=>[...alias.get(b.id)])),poly=site.poly;
    const turn=Math.sign(poly.reduce((n,p,i)=>{const q=poly[(i+1)%poly.length];return n+p[0]*q[1]-q[0]*p[1];},0))||1;
    for(let i=0;i<poly.length;i++){
      const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%poly.length],len=Math.hypot(bx-ax,bz-az);
      if(len<.5)continue;
      const count=Math.max(1,Math.round(len/stationRule.every)),nx=(bz-az)/len*turn,nz=-(bx-ax)/len*turn;
      for(let k=0;k<count;k++){
        const t=(k+.5)/count,x=ax+(bx-ax)*t+nx*stationRule.off,z=az+(bz-az)*t+nz*stationRule.off;
        if(geo.buildings.some(b=>contains(b.poly,x,z)))continue;
        const own=edgeDistance(poly,x,z);
        if(names.sites.some(other=>other!==site&&edgeDistance(other.poly,x,z)<=own+.5))continue;
        out.push({kind:'wall',building:wings.map(b=>b.name).join(' / '),x:round(x),z:round(z),expect});
      }
    }
  }
  return out;
}

let cached;
export function placeNameAudit(rule=names.at){
  if(rule===names.at&&cached)return cached;
  const rows=[];
  for(const station of stations()){
    const {x,z}=station,garden=nearbyBotanicCollection(x,z)?.name??null,door=doorAt(x,z);
    for(const [mode,known] of [['foot',door],['riding',rule===legacyName?null:door],['bare',null]]){
      const name=rule(x,z,{door:known,garden});
      const verdict=station.expect.has(name)?'right':buildingNames.has(name)?'wrong':'vague';
      rows.push({...station,expect:undefined,mode,name,verdict});
    }
  }
  const count=(mode,verdict,kind)=>rows.filter(r=>r.mode===mode&&r.verdict===verdict&&(!kind||r.kind===kind)).length;
  const summary=Object.fromEntries(['foot','riding','bare'].map(mode=>[mode,{stations:rows.filter(r=>r.mode===mode).length,
    wrong:count(mode,'wrong'),wrongAtDoors:count(mode,'wrong','door'),wrongAtWalls:count(mode,'wrong','wall'),vague:count(mode,'vague')}]));
  const result={rows,summary,wrong:rows.filter(r=>r.verdict==='wrong')};
  if(rule===names.at)cached=result;
  return result;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const legacy=process.argv.includes('--legacy'),{rows,summary,wrong}=placeNameAudit(legacy?legacyName:undefined);
  const at=process.argv.indexOf('--json');
  if(at>0){
    const text=JSON.stringify({rule:legacy?'legacy':'current',summary,rows},null,1);
    if(process.argv[at+1])writeFileSync(process.argv[at+1],text);else console.log(text);
  }else{
    // One line per building and wrong name, not per station.
    const groups=new Map();
    for(const r of wrong){
      const key=[r.mode,r.kind,r.building,r.name].join('|'),g=groups.get(key)||groups.set(key,{...r,count:0}).get(key);
      g.count++;
    }
    for(const g of [...groups.values()].sort((a,b)=>a.building.localeCompare(b.building)||a.mode.localeCompare(b.mode)))
      console.log(`${g.building.padEnd(52)} ${g.mode.padEnd(7)} ${g.kind.padEnd(5)} ${String(g.count).padStart(3)} × "${g.name}"  first at ${g.x}, ${g.z}`);
    console.log(`${legacy?'The card before':'The card now'}: ${roomBuildings.filter(b=>today(b.id)).length} buildings on ${names.sites.length} footprints, ${summary.foot.stations} stations each way.`);
    for(const [mode,s] of Object.entries(summary))
      console.log(`  ${mode.padEnd(7)} names another building at ${s.wrong} (${s.wrongAtDoors} at doors, ${s.wrongAtWalls} along walls); names no building at ${s.vague}.`);
    const where=mode=>new Set(wrong.filter(r=>r.mode===mode).map(r=>r.building)).size;
    console.log(`  Buildings with a wrong name somewhere: on foot ${where('foot')}, riding ${where('riding')}, bare ${where('bare')}.`);
  }
}
