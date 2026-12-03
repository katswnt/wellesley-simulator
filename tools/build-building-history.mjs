// Rebuilds tools/building-history.mjs from the Massachusetts Historical Commission inventory, as MassGIS serves it.
//   node tools/build-building-history.mjs              asks the state server
//   node tools/build-building-history.mjs points.json  reads a saved reply (asked for with outSR=4269)
// A record is kept when its point lies inside a simulator footprint and it shares a
// distinctive word with a directory building on that footprint. Two lists below hold
// the matches a person reviewed. The reply itself is never kept in the repository.
import {readFile,writeFile} from 'node:fs/promises';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance} from '../dist/landscape-kit.js';
import {buildings} from '../dist/room-directory.js';
import {collegeBuildingIndex,simpsonBuildings} from './college-building-index.mjs';
import {designForBuilding} from './design-sources.mjs';

const layer='https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/MHC_Inventory/FeatureServer/1';
const agent={headers:{'User-Agent':'campus-survey-check'},signal:AbortSignal.timeout(60000)};

const reach=1;
// Accepted on position and meaning where no word is shared.
const reviewed={
  'WEL.135':['cheever-house','The inventory files this house as The Pines at 828 Washington Street. The exterior review already records that the assessor names The Pines and Cheever House on one parcel, and that the state point for 828 Washington Street falls inside this footprint.'],
  'WEL.479':['physical-plant','The inventory’s Power House and Maintenance Buildings stand inside the Physical Plant footprint, the College’s central utility plant.']
};
// Inside a footprint and sharing a word, but not a fact about the building that stands there now.
const withheld={
  'WEL.457':'The record describes the Ferguson Greenhouses and Sage Hall of 1923. Both have been replaced, so its year does not date the present Science Center.'
};

async function ask() {
  const about=await (await fetch(layer+'?f=json',agent)).json();
  // The layer is stored in State Plane metres on NAD83. Asking a State Plane layer for
  // WGS84 can return points about a metre north, so ask for NAD83 degrees unless the layer is already global.
  const native=about.extent?.spatialReference?.latestWkid??about.extent?.spatialReference?.wkid;
  const outSR=[4326,3857,102100].includes(native)?4326:4269;
  const [west,north,east,south]=geo.bounds,[lon0,lat0]=geo.origin,k=111320*Math.cos(lat0*Math.PI/180);
  const box=[lon0+west/k,lat0-south/111132,lon0+east/k,lat0-north/111132].map(v=>v.toFixed(5)).join(',');
  const query=new URLSearchParams({where:"TOWN_NAME='Wellesley'",geometry:box,geometryType:'esriGeometryEnvelope',inSR:String(outSR),
    spatialRel:'esriSpatialRelIntersects',outFields:'MHCN,DEMOLISHED,TYPE,HISTORIC_N,COMMON_NAM,CONSTRUCTI,ARCHITECTU,MAKER',outSR:String(outSR),f:'json'});
  const reply=await (await fetch(layer+'/query?'+query,agent)).json();
  if(reply.exceededTransferLimit)throw new Error('The inventory reply was cut short.');
  return reply;
}

const reply=process.argv[2]?JSON.parse(await readFile(process.argv[2],'utf8')):await ask();
const [lon0,lat0]=geo.origin,metresEast=111320*Math.cos(lat0*Math.PI/180);
const list=text=>text.split(';').map(s=>s.trim()).filter(Boolean);
// Words too common on this campus to tell one building from another.
const common=new Set(['wellesley','college','hall','house','center','centre','building','buildings','the','and','of','for','society','memorial','dormitory','historic','apartments']);
const words=text=>new Set(text.toLowerCase().replace(/[’']/g,'').split(/[^a-z]+/).filter(w=>w.length>2&&!common.has(w)));
const aliases=new Map();
for(const entry of [...collegeBuildingIndex,...simpsonBuildings])for(const footprint of entry.footprints) {
  if(!aliases.has(footprint))aliases.set(footprint,[]);
  aliases.get(footprint).push(entry);
}
// A directory building answers to its own name and to the index names that share a word with it.
function names(building) {
  const own=words(building.name),all=new Set(own);
  for(const entry of aliases.get(building.footprint)??[]) {
    const theirs=[entry.name,...(entry.aliases??[])];
    if(theirs.some(name=>[...words(name)].some(w=>own.has(w))))for(const name of theirs)for(const w of words(name))all.add(w);
  }
  return all;
}

const history=[],dropped=[];
for(const {attributes:a,geometry} of reply.features) {
  const title=(a.HISTORIC_N+' '+a.COMMON_NAM).trim();
  if(a.TYPE!=='Building'||!/wellesley college/i.test(title)||a.DEMOLISHED.trim())continue;
  const at=[(geometry.x-lon0)*metresEast,(lat0-geometry.y)*111132];
  // The outer ring only: the inventory point of a courtyard building can fall in its court.
  // A point up to a metre outside still counts: Beebe's lies 3 cm off its mapped wall.
  let footprint=geo.buildings.findIndex(b=>contains(b.poly,...at));
  if(footprint<0)footprint=geo.buildings.findIndex(b=>edgeDistance(b.poly,...at)<=reach);
  const here=buildings.filter(b=>b.footprint===footprint),recorded=words(title);
  // Where several buildings share the footprint, the record goes to those that share the most words with it.
  const shared=new Map(here.map(b=>[b,[...names(b)].filter(w=>recorded.has(w)).length])),most=Math.max(0,...shared.values());
  let matched=most?here.filter(b=>shared.get(b)===most):[];
  if(reviewed[a.MHCN])matched=here.filter(b=>b.id===reviewed[a.MHCN][0]);
  if(withheld[a.MHCN]||!matched.length) {
    dropped.push(a.MHCN+' '+a.HISTORIC_N+(a.COMMON_NAM.trim()?' / '+a.COMMON_NAM.trim():'')+' → '+
      (withheld[a.MHCN]?'withheld':footprint<0?'no footprint':here.length?'no shared name with '+here.map(b=>b.id).join(', '):'footprint '+footprint+' has no guide entry'));
    continue;
  }
  const year=/^\d{4}$/.test(a.CONSTRUCTI.trim())?Number(a.CONSTRUCTI):null;
  for(const building of matched)history.push({building:building.id,mhc:a.MHCN,name:a.HISTORIC_N.replace(/\s+-\s+Wellesley Co\w*$/,'').trim(),year,
    makers:list(a.MAKER),styles:list(a.ARCHITECTU).filter(s=>s!=='No style'&&s!=='Not researched'),at:at.map(v=>Math.round(v*10)/10)});
}
const number=mhc=>Number(mhc.split('.')[1]);
history.sort((p,q)=>number(p.mhc)-number(q.mhc)||p.building.localeCompare(q.building));

await writeFile(new URL('./building-history.mjs',import.meta.url),`// Generated by tools/build-building-history.mjs. Do not edit by hand.
// Facts from the Massachusetts Historical Commission inventory, as MassGIS publishes it: inventory number, name as
// recorded, construction year, the architects and makers named, and style. Each is attached to one directory building.
// at is the inventory point in map metres. Reviewed and withheld matches are listed in the build script.
export const inventoryLayer=${JSON.stringify(layer)};
export const inventoryRecord=mhc=>'https://mhc-macris.net/#!/details?mhcid='+mhc;
export const inventoryCopy=mhc=>inventoryLayer+'/query?'+new URLSearchParams({where:"MHCN='"+mhc+"'",outFields:'*',returnGeometry:'false',f:'html'});
// An inventory point counts for a footprint when it lies inside the outer ring or within this many metres of it.
export const inventoryReach=${reach};
export const buildingHistory=[
${history.map(h=>'  '+JSON.stringify(h)).join(',\n')}
];
`);
console.log(history.length+' facts for '+new Set(history.map(h=>h.building)).size+' buildings from '+new Set(history.map(h=>h.mhc)).size+' records');
console.log('Not attached:\n  '+dropped.join('\n  '));
// For the person reviewing: years in the guide's own text that differ from the inventory's.
for(const h of history) {
  const text=designForBuilding(buildings.find(b=>b.id===h.building))?.text??'';
  const years=[...text.matchAll(/\b(1[89]\d\d|20\d\d)\b/g)].map(m=>Number(m[1]));
  if(h.year&&years.length&&!years.includes(h.year))console.log('Compare '+h.building+': inventory '+h.year+', guide text mentions '+years.join(', '));
}
