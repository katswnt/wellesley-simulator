import {collegeBuildingIndex,simpsonBuildings} from './college-building-index.mjs';
import {makeChecklist,sculptureGuide} from './structure-checklist.mjs';
import {mkdir, writeFile} from 'node:fs/promises';
import {extraordinaryGems} from '../dist/extraordinary-gems.js';
import {exteriorViews} from '../dist/exterior-views.js';
import {places} from '../dist/places.js';
import {geo} from '../dist/map-data.js';
import {references as landmarkReferences} from './landmark-references.mjs';
import {drawings,collegeReport} from './college-floor-drawings.mjs';
import {designByFootprint,designForBuilding} from './design-sources.mjs';
import {recordings,recordingCredits,recordingLicences} from '../dist/sound-recordings.js';
import {buildingHistory,inventoryRecord,inventoryCopy} from './building-history.mjs';
import {buildings, roomsIn, roomEntrance} from '../dist/room-directory.js';
import {interiorsOpen} from '../dist/release.js';

const site = 'https://wellesleysimulator.katswint.com';
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const guideSlugs = {residence:'residences', academic:'learning-spaces', society:'societies',campus:'structures'};
// Every page lists rooms. Their links stay in place and start at the door while interiors are closed.
const comingSoon = interiorsOpen ? '' : '<p class="guide-notice">Interiors are coming soon. For now, room links open the building from outside.</p>';

function link(url, label) {
  return `<a href="${escape(url)}">${escape(label)}</a>`;
}

function satelliteAt(id) {
  const {x,z} = geo.landmarks.find(landmark => landmark.id === id);
  const [longitude,latitude] = geo.origin;
  const lat = latitude - z / 111132;
  const lon = longitude + x / (111320 * Math.cos(latitude * Math.PI / 180));
  return `https://www.google.com/maps/@${lat.toFixed(6)},${lon.toFixed(6)},19z/data=!3m1!1e3`;
}

function roomLink(building, room, label = room.name) {
  const params = new URLSearchParams({inside:building.id, room:room.id});
  const inside=link('../../?' + params, label);
  const approach=roomEntrance(building.id,room.id);
  if(!approach)return inside;
  const outside=new URLSearchParams({outside:building.id,room:room.id});
  return inside+' · '+link('../../?'+outside,approach.approachLabel||'Walk to the entrance');
}

function refs(room) {
  if(room.sourceLabel)return room.sourceLabel;
  if(room.source.endsWith('/investment-office'))return 'College Investment Office';
  if(room.evidence==='exhibit')return 'Campus map';
  if (room.evidence==='resident-photo') return 'College housing guide';
  if (room.basis.startsWith('2018 campus study')) return room.basis;
  if (/Photographed in/.test(room.basis)) return room.basis;
  if (room.photoPage) return 'Photographic reference';
  if (room.kind === 'conservatory') return '2021 visitor guide';
  if (room.basis.includes('2022 teaching guide')) return '2022 teaching guide';
  if (room.source.includes('/lts/')) return 'College technology record';
  if (room.source.includes('/class_schedule/')) return 'College listing · campus network';
  if (room.evidence === 'room-type' || room.evidence === 'named-space' || room.evidence === 'historic-use') return room.basis;
  if (room.kind === 'residence') return room.basis;
  return 'Published room record';
}

function designNote(record) {
  const citations = record.sources.map(([name,url]) => link(url,name)).join(' · ');
  return `<p>${escape(record.text)}</p><p>${citations}</p>`;
}

// What the state historic inventory records, in its own words. Its year stands beside the guide's, not in place of it.
function historyNote(fact) {
  if(!fact)return '';
  const all=items=>items.join('; ');
  const sentences=['The Massachusetts Historical Commission inventory lists this building as “'+fact.name+'”, number '+fact.mhc+(fact.year?', built in '+fact.year:'')+'.'];
  if(fact.styles.length)sentences.push('Style recorded: '+all(fact.styles)+'.');
  if(fact.makers.length)sentences.push('Architects and makers recorded: '+all(fact.makers)+(/\.$/.test(fact.makers.at(-1))?'':'.'));
  sentences.push('The inventory gives one year for a building and lists designers, builders and artists together. MassGIS received this copy in July 2020.');
  return '<p>'+escape(sentences.join(' '))+'</p><p>'+link(inventoryRecord(fact.mhc),'MHC inventory record '+fact.mhc)+' · '+link(inventoryCopy(fact.mhc),'MassGIS copy of the record')+'</p>';
}
const historyFor=new Map(buildingHistory.map(fact=>[fact.building,fact]));

function numberedRooms(building, rooms) {
  const numbers = rooms.map(room => `<li>${roomLink(building,room,room.number)}</li>`).join('');
  return `<details class="guide-number-list"><summary>Historical room identifiers (${rooms.length})</summary><div class="guide-room-numbers"><ul aria-label="Room identifiers in the simulator">${numbers}</ul></div></details>`;
}

function buildingSection(building) {
  const rooms = roomsIn(building.id);
  const historical = rooms.filter(room => room.evidence === 'historic-room');
  const named = rooms.filter(room => room.evidence !== 'historic-room');
  const residence = building.category === 'residence';
  const links = named.map(room => residence ? `<li>${roomLink(building,room)}</li>` :
    `<li>${roomLink(building,room)} <small>${room.sourceLabel&&room.geometryBasis?escape(room.geometryBasis)+' · ':''}${link(room.source,refs(room))}</small></li>`
  ).join('');
  const sheets=!residence && drawings[building.id]?.map(([page,floor])=>
    link(collegeReport+'#page='+page,floor==='Ground'?'Ground floor':(floor.includes('–')?'Floors ':'Floor ')+floor)
  );
  const plans=sheets ? '<p>College floor drawings, 2018 · '+sheets.join(' · ')+'</p>' : '';
  return `<section class="guide-building" id="${escape(building.id)}"><h2>${escape(building.name)}</h2>${designNote(designForBuilding(building))}${historyNote(historyFor.get(building.id))}${plans}
<ul class="guide-room-list">${links}</ul>${historical.length ? numberedRooms(building,historical) : ''}
<a class="guide-return" href="#buildings">Back to buildings</a></section>`;
}

function page({title, description, route, fromRoot, content, roomGuide = false}) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"><meta name="referrer" content="strict-origin-when-cross-origin"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${site}${route}"><link rel="icon" href="${fromRoot}assets/crest.svg"><link rel="stylesheet" href="${fromRoot}styles.css">
</head><body class="field-guide${roomGuide ? ' directory-guide' : ''}"><header><a class="brand" href="${fromRoot}"><img src="${fromRoot}assets/crest.svg" alt=""><span>Wellesley <i>Simulator</i></span></a>${roomGuide ? '<a class="guide-back" href="../">Field guide</a>' : '<a class="guide-back" href="../?place=galen-stone-tower">Campus atlas</a>'}</header><main>${content}</main><footer class="guide-credit"><a href="https://x.com/katswint">Made by Kat Swint</a></footer></body></html>\n`;
}

const landmarkRooms = {
  'houghton-chapel':[['houghton-chapel','houghton-chapel-sanctuary','Upper sanctuary'],['houghton-chapel','houghton-chapel-multifaith-worship-hall','Lower Multifaith Center worship hall']],
  'tower-court':[['tower-court','tower-court-great-hall','Great Hall'],['tower-court','tower-court-princess-suite','Princess Suite']],
  'hazard-quadrangle': [
    ['beebe-hall', '', 'Beebe Hall rooms'],
    ['beebe-hall','beebe-hall-bedroom-and-hall','Beebe bedroom'],
    ['cazenove-hall', 'cazenove-hall-drawing-room', 'Cazenove drawing room'],
    ['pomeroy-hall', 'pomeroy-hall-living-room', 'Pomeroy living room'],
    ['shafer-hall', '', 'Shafer Hall rooms']
  ],
  'campus-center': [
    ['campus-center', 'campus-center-main-stair', 'Main stair'],
    ['campus-center', 'campus-center-tishman-commons', 'Tishman Commons'],
    ['campus-center', 'campus-center-dining-seating', 'Lulu dining seating room']
  ]
};
// A landmark that is also a directory building carries the same inventory note as its entry in the building guides.
const cards = places.map(place => {
  const photo=landmarkReferences[place.id];
  const figure='<p>'+photo.links.map(([url,label])=>link(url,label)).join(' · ')+'</p>';
  const references = [];
  if (photo.panorama) {
    const {id, at, heading, pitch, date} = photo.panorama;
    const params = new URLSearchParams({api:1, map_action:'pano', pano:id, viewpoint:at, heading, pitch, fov:85});
    references.push(link('https://www.google.com/maps/@?' + params, 'Street View · ' + date));
  }
  if (photo.plans) references.push(link(photo.plans, 'Architectural Record plans and photographs'));
  const roomLinks = landmarkRooms[place.id]?.map(([building, room, label]) => {
    const query = new URLSearchParams(room ? {inside:building,room} : {building});
    return link('../?' + query, label);
  });
  if(place.id==='hazard-quadrangle')roomLinks.push(link('../?visit=beebe-hallway','Start in the Beebe hallway'));
  return `<section id="${place.id}"><p class="kind">${escape(place.category)}</p><h2>${escape(place.name)}</h2><p>${escape(place.description)}</p>${historyNote(historyFor.get(place.id))}${figure}${references.length ? '<p>'+references.join(' · ')+'</p>' : ''}<p>${link('../?visit='+place.id+'&light=day','Walk here in daylight')} · ${link('../?place='+place.id,'Find on the atlas')} · ${link(satelliteAt(place.id),'Satellite view')} · ${link(place.source,'College source')}</p>${roomLinks ? '<p>Explore '+roomLinks.join(' · ')+'</p>' : ''}</section>`;
}).join('\n');
const interiors = `<section id="interiors"><h2>Inside Wellesley</h2>
<p>Open the ${link('structures/#checklist','campus structure checklist')} to walk to a building or enter it directly.</p><p>Visit ${link('../?inside=severance-hall&room=severance-hall-212','Severance Hall room 212')}, explore the printing presses and type cabinets in the ${link('../?inside=clapp-library&room=clapp-library-book-arts','Clapp Library Book Arts Lab')}, or walk through the ${link('../?inside=global-flora&room=global-flora-wet','Global Flora Conservatory')}.</p>
<p>At Founders, walk up to the ${link('../?visit=founders-entry-window','open leaded casement by the main door')} or visit the ${link('../?visit=founders-classroom','five-window classroom')}. At Whitin, follow the ${link('../?visit=whitin-corridor','glass corridor')} and look around the ${link('../?visit=whitin-seminar','terracotta seminar room')}.</p>
<p>At Beebe, visit the ${link('../?visit=beebe-common','piano common room')}, the ${link('../?visit=beebe-corridor','cranberry-carpeted hall')}, and three unnumbered bedrooms. The ${link('../?visit=beebe-double','string-lit double')} also opens from the ${link('../?visit=beebe-double-prints','pennant and photo-wall side')}. The other bedrooms feature ${link('../?visit=beebe-pipes','exposed pipes and a blue quilt')} and ${link('../?visit=beebe-eaves','a sloping ceiling above a bookcase')}. These visits follow alum photographs from different years.</p>
<p>The ${link('../?visit=tower-common-room','Great Hall with claret upholstery')} and ${link('../?visit=tower-dining','Tower Court dining room')} follow an alum’s photographs. The ${link('../?visit=great-hall','renovated Great Hall')} follows the architect’s photographs. Down at the lake, walk a plank beside the rowing shells in ${link('../?visit=butler-wet-bay','Butler’s wet bay')}.</p>
<ul class="guide-directory-links"><li>${link('residences/','Residence halls and rooms')}</li><li>${link('learning-spaces/','Classrooms, studios and gardens')}</li><li>${link('societies/','Society houses')}</li><li>${link('structures/#checklist','Campus structure checklist')}</li></ul></section>`;

const exteriorGroups = new Map();
const directoryFootprints = new Set(buildings.map(building => building.footprint));
for (const [index, footprint] of geo.buildings.entries()) {
  if (!footprint.name || directoryFootprints.has(index)) continue;
  const record = designByFootprint.get(index);
  if (!exteriorGroups.has(record)) exteriorGroups.set(record,[]);
  exteriorGroups.get(record).push(footprint.name);
}
const exteriorNotes = [...exteriorGroups].sort((a,b) => a[1][0].localeCompare(b[1][0])).map(([record,names]) =>
  `<div class="guide-building"><h3>${escape(names.join(' · '))}</h3>${designNote(record)}</div>`
).join('');
const exteriorIndex = `<section id="architecture"><h2>Campus architecture</h2><p>For design credits, restoration photographs and common-room references, select a building in the ${link('residences/#buildings','residence guide')}, ${link('learning-spaces/#buildings','academic guide')} or ${link('societies/#buildings','society guide')}.</p><details><summary>Other buildings in the campus atlas</summary>${exteriorNotes}</details></section>`;

const satellite = `<details id="satellite" class="satellite-reference"><summary>Compare satellite views of Wellesley</summary>
<p>${link('../?place=galen-stone-tower','Open the drawn campus atlas')}</p>
<p>${link('https://www.google.com/maps/@42.2932,-71.3055,17z/data=!3m1!1e3','Google Maps satellite view')} · ${link('https://earth.google.com/web/search/Wellesley+College,+MA','View in Google Earth')}</p></details>`;

const roofComparison = `<section id="roof-survey"><h2>Tower Court in the laser survey</h2>
<figure class="guide-photo"><a href="../assets/tower-court-roof-survey.webp" aria-label="Enlarge the Tower Court roof comparison"><img loading="lazy" decoding="async" width="1000" height="531" src="../assets/tower-court-roof-survey.webp" alt="Two north-up views show Tower Court’s roof elevations. Both show a high central tower, sloped wings around the lawn and a lower eastern wing enclosing a small courtyard."></a>
<figcaption>Each dot on the left is a building return from the 2021 USGS laser survey. The right shows the roof triangles used in the simulator. Both views use the same coordinates and elevation scale. Footprints include © OpenStreetMap contributors.</figcaption></figure>
<p>${link('../?visit=tower-court&light=day','Walk into the courtyard')} · ${link('https://www.fisheries.noaa.gov/inport/item/69417','Survey record and downloads')} · ${link('https://www.openstreetmap.org/copyright','Map attribution')}</p></section>`;

const featuredInteriors=[
  ['el-table','El Table in Founders Hall','Counter, red El Table letters and café seating in the simulator.','College dining photograph','https://www.wellesley.edu/life-at-wellesley/campus-dining'],
  ['great-hall','Tower Court Great Hall','Timber gallery, stone fireplace and seating in the modeled Great Hall.','Renovation photographs','https://www.designlabarch.com/wellesleytowercourt']
];
const interiorComparisons='<section id="interior-views"><h2>Inside Founders and Tower Court</h2><div class="field-views">'+featuredInteriors.map(([id,name,alt,credit,source])=>
  '<figure><a href="../?visit='+id+'"><img loading="lazy" decoding="async" width="768" height="432" src="../assets/inside-'+id+'.webp" alt="'+escape(alt)+'"></a><figcaption>'+link('../?visit='+id,name)+' · '+link(source,credit)+'</figcaption></figure>'
).join('')+'</div></section>';

const walks = `<section id="campus-walks"><h2>Walk the campus passages</h2>
<p>${link('../?visit=davis-to-lulu&light=day','Walk from the Davis courtyard to Lulu')}. Take the stairs beneath the Davis–Collins bridge, turn right along the museum drive, then left along College Road. Follow the raised entrance bridge into Lulu. The marked walk covers 201 metres. ${link('https://www1.wellesley.edu/art/events/node/202791','College directions and map')}</p>
<p>On Lulu’s dining floor, the ${link('../?visit=lulu-dining','Bae Pao Lu Chow seating room')} looks into the tree canopy through tall black-framed glass. Round wood tables fill the room, and smaller tables line the windows. An alum’s winter photograph supplies the view and furnishings. The food stations occupy a separate space on the same level. ${link('https://www.wellesley.edu/life-at-wellesley/campus-dining','College dining guide')}</p>
<p>${link('../?visit=tower-court-drive&light=day','Visit the Tower Court drive-through')}. Look for the upper windows above the carriage drive and the two-faced figure in the stone basin. ${link('../?visit=princess-suite','Visit the Princess Suite')} · ${link('https://theswellesleyreport.com/artsentertainment/wellesley-outdoor-art-gallery/','Photographs of the figure')}</p>
<p>${link('../?visit=green-hall-drive&light=day','Walk the drive behind Green Hall')}, ${link('../?visit=harris-courtyard-arch&light=day','approach Harris Courtyard through the eastern arch')}, or ${link('../?visit=harris-courtyard&light=day','start inside the garden')}.</p>
<p>${link('../?visit=founders-terrace&light=day','Climb the south stair at Founders Hall')}. From the lower path, follow the stone steps to the landing. Turn right and climb the last steps to the green second-floor door. The terrace extends to your left.</p>
<p>${link('../?outside=keohane-sports-center&light=day','Start outside Keohane Sports Center')}. Walk east through the courtyard beneath two elevated corridors. The architect’s published photographs show how the route connects to the Alumnae parking side. ${link('https://www.usmodernist.org/AR/AR-1987-08.pdf#page=46','Architectural Record, August 1987')}</p>
<details><summary>How the passages were checked</summary><p>The December 2026 audit compared 258 mapped ways with campus building outlines. Eight ways carried a covered or building-passage tag. Published photographs, College directions and the 2025 aerial imagery helped distinguish through routes from paths that end at a building. Both walking modes were tested across the eight tagged ways and the documented stairs at Davis and Jewett. ${link('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')} · ${link('https://www.mass.gov/info-details/massgis-data-2025-aerial-imagery','MassGIS imagery')}</p></details></section>`;

const societyHouse = `<section id="tze"><h2>Inside Tau Zeta Epsilon</h2>
<p>An alum’s photographs document the timber-trussed parlor and the iron gallery above the curtained stage.</p>
<div class="field-views"><figure><a href="../?visit=tze-parlor"><img loading="lazy" decoding="async" src="../assets/inside-tze-parlor.webp" width="560" height="379" alt="Leather sofas, a piano, string lights and dark timber trusses in the modeled TZE parlor."></a><figcaption>${link('../?visit=tze-parlor','Enter the parlor')}</figcaption></figure>
<figure><a href="../?visit=tze-stage"><img loading="lazy" decoding="async" src="../assets/inside-tze-stage.webp" width="560" height="379" alt="The raised timber stage, its burgundy curtains and the recessed gallery with diamond-pattern railing."></a><figcaption>${link('../?visit=tze-stage','Face the stage and gallery')}</figcaption></figure></div>
<p>The ${link('../?visit=tze-dining','dining room')}, ${link('../?visit=tze-kitchen','industrial kitchen')} and ${link('../?visit=tze-storage','storage room')} illustrate spaces the alum remembers. Their layouts and fittings are estimates. ${link('https://www.tauzetaepsilon.org/','Tau Zeta Epsilon Society')}</p></section>`;

const gemsGuide = `<section id="extraordinary-gems"><h2>Extraordinary Gems</h2><p>Walk the eight places in the Paulson Initiative’s ${link('https://storymaps.arcgis.com/stories/f68a522666724cf4ae3e6e9e23b5b7eb','campus photo tour')}. Each link opens the simulator at that stop.</p><ol>${extraordinaryGems.map(([id,name,description])=>`<li>${link('../?visit='+id+'&light=day',name)}. ${escape(description)}</li>`).join('')}</ol></section>`;
const gardenGuide = '<section id="outdoor-planting"><h2>Outdoor Botanic Gardens</h2><p>'+link('../?visit=botanic-gardens&light=day','Walk into the Edible Ecosystem Teaching Garden')+' to see the stone-edged beds. '+link('../?outside=global-flora','Walk to the green visitor-center door')+' or compare its canopy and climbing plants in the '+link('structures/#visitor-center-planting','visitor-center checklist')+'. The outdoor model also includes the dwarf conifers at Creighton, the shrubs near Mirror Pond, Molly’s Garden, Rhododendron Dell and the Bog Garden. The beds follow the aerial and the College’s garden maps. Individual plant sizes and flowering stages are approximations.</p><p>'+link('../?visit=mirror-pond-cherry&light=day','Walk to the Shidare-Yoshino weeping cherry by Mirror Pond')+'. The College’s photographs show the long branches hanging down almost to the lawn. The model shows the tree in leaf. The stem position and diameter come from the 2022 garden inventory. '+link('https://storymaps.arcgis.com/stories/f68a522666724cf4ae3e6e9e23b5b7eb','College tree photographs')+' · '+link('https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services/WCBG_Map_26Oct2022_WFL1/FeatureServer/2/753','Garden inventory record')+'</p><p>'+link('https://wellesley.gardenexplorer.org/','College plant collections and map')+' · '+link('https://magazine.wellesley.edu/issues/fall-2025/gardens-without-borders','Teaching garden photographs')+'</p></section>';
const modelViews = `<section id="campus-details"><h2>At street level</h2><div class="field-views">${Object.entries(exteriorViews).map(([id,view])=>
  `<figure><a href="../?visit=${id}&amp;light=${view.light??'day'}"><img loading="lazy" decoding="async" src="../assets/view-${id}.webp" width="768" height="432" alt="${escape(view.name)} in the simulator"></a><figcaption>${link('../?visit='+id+'&light='+(view.light??'day'),view.name)}</figcaption></figure>`
).join('')}</div><p>On ${link('../?visit=beebe-college-road&light=dusk','College Road near Beebe')}, the black crook curls back over a hanging lantern on a square base. ${link('https://magazine.wellesley.edu/issues/fall-2025/137-150-miscellany-and-lore','College Archives drawing of the Wellesley lantern (item 140)')} · ${link('https://www.wellesley.edu/news/wellesleys-beloved-lamps-continue-to-light-the-way','The history of the lamps')}</p><p>At ${link('../?facade=dower-orchard&light=dusk','Dower')}, five post locations come from the October 2025 ground survey. The survey records the poles’ positions. Their head shapes and orientation are approximate. ${link('https://wellesleyma.gov/DocumentCenter/View/50561/2026-07-Wellesley-College-106-Central-St-Resi-Hall-Swing-Space-spa-sp-wspd-final#page=12','Survey and landscape drawings')}</p>
<p>${link('../?visit=whitin-telescope','Whitin 12-inch telescope')} · ${link('../?visit=global-flora','Global Flora Wet Biome')} · ${link('../?visit=princess-suite','Tower Court Princess Suite')} · ${link('../?visit=beebe-bedroom','Beebe bedroom and hall')} · ${link('../?visit=faroll-focus','Faroll Focus')} · ${link('../?visit=science-lounge','Science Center study lounge')} · ${link('../?visit=tze-parlor','TZE visitor parlor')}</p></section>`;

const overview = page({
  title:'Wellesley College rooms and campus landmarks · Wellesley Simulator field guide',
  description:'Find Wellesley College residence halls, classrooms, gardens and campus landmarks to visit in the independent 3D campus simulator.',
  route:'/field-guide/', fromRoot:'../',
  content:'<h1>Wellesley College field guide</h1>'+comingSoon+'<p>Explore the rooms, gardens and landmarks of Wellesley College in Massachusetts. For photographic views on campus, visit the <a href="https://www.wellesley.edu/admission-aid/connect-with-wellesley/virtual-visits-and-sessions/virtual-tour">College’s virtual tour</a>.</p>'+walks+societyHouse+interiorComparisons+gemsGuide+modelViews+gardenGuide+satellite+interiors+cards+sculptureGuide()+exteriorIndex+roofComparison
});
const guides = new Map([['', overview]]);
const guideText = {
  campus:{
    title:'Wellesley College campus structures and interiors',
    subject:'campus rooms and architectural exhibits',
    intro:'Walk through a doorway to enter a campus building. Public photographs, archival records and design-team publications identify rooms and finishes. For a building with an unverified interior, a virtual exhibition room displays its scale model.',
    source:link('https://www.wellesley.edu/campus-map','College map')
  },
  residence:{
    title:'Wellesley College residence halls and rooms',
    subject:'residential spaces and room types',
    intro:'Explore the halls through their stained glass, drawing rooms and restoration photographs. Building records describe the public and shared spaces. The numbered entries in the simulator use historical identifiers from the 2018 campus study.',
    source:link('https://www.wellesley.edu/life-at-wellesley/housing','College housing guide')+' · '+link(collegeReport,'2018 campus study')
  },
  academic:{
    title:'Wellesley College classrooms, studios and gardens',
    subject:'teaching, campus center and conservatory spaces',
    intro:'Project galleries show the work of individual architects. Room references include College teaching and equipment records and the conservatory visitor guide. Drawings record conditions at publication.',
    source:link('https://www1.wellesley.edu/lts/techsupport/classtech/instructions','College classroom equipment index')
  },
  society:{
    title:'Wellesley College society houses',
    subject:'society spaces',
    intro:'Tau Zeta Epsilon’s public photographs and event description document the character of its shared gathering space. The simulator interprets the interior arrangement.',
    source:link('https://www.tauzetaepsilon.org/','Tau Zeta Epsilon')
  }
};
for (const [category, slug] of Object.entries(guideSlugs)) {
  const {title,subject,intro,source}=guideText[category];
  const selected = buildings.filter(building => building.category === category);
  const count = selected.reduce((total, building) => total + roomsIn(building.id).length, 0);
  const jumps = selected.map(building => `<li>${link('#'+building.id,building.name)}</li>`).join('');
  const content = `<h1>${title}</h1>${comingSoon}<p>${category === 'society' ? 'Select a visitor room to open it in the simulator.' : count+' '+subject+' across '+selected.length+' building entries in the simulator. Select a room to open it in the simulator.'}</p>
<p>${intro} ${source}.</p>

${category==='campus'?makeChecklist([...collegeBuildingIndex,...simpsonBuildings]):''}
<nav id="buildings" class="guide-jump" aria-label="Jump to a building"><h2>Buildings</h2><ul>${jumps}</ul></nav>
${selected.map(buildingSection).join('\n')}`;
  guides.set(slug, page({title:title+' · Wellesley Simulator', description:'Browse '+subject+' by building and select a room in the independent Wellesley campus simulator.', route:'/field-guide/'+slug+'/', fromRoot:'../../', content, roomGuide:true}));
}

// The recordings the soundscape plays, with their recordists and licences. The Menu links here.
{
  const used=recordingCredits.filter(c=>Object.values(recordings).flat().some(piece=>piece.source===c.id));
  const items=used.map(c=>`<li><b>${escape(c.voice)}.</b> <a href="${escape(c.page)}">${escape(c.title)}</a>, by ${escape(c.credit)}. <a href="${recordingLicences[c.licence]}">${escape(c.licence)}</a>.</li>`).join('\n');
  guides.set('sounds', page({title:'Sound credits · Wellesley Simulator', description:'The recordings of birds, frogs, insects, water, rain and traffic heard in the Wellesley Simulator, with their recordists and licences.', route:'/field-guide/sounds/', fromRoot:'../../', roomGuide:true, content:`<h1>Sound credits</h1>
<p>The birds, frogs and other sounds of the open air on campus are short pieces cut from these recordings, filtered, looped and set to a common loudness. The carillon, the train’s horn, the falling drops of rain and the water heard underwater are made in code, and so is any sound below whose recordings do not load. Pieces cut from a recording under CC BY-SA are shared under the same licence.</p>
<ul class="sound-credits">
${items}
</ul>`}));
}

for (const [slug, text] of guides) {
  const dir = new URL('../dist/field-guide/'+(slug ? slug+'/' : ''), import.meta.url);
  await mkdir(dir,{recursive:true});
  await writeFile(new URL('index.html',dir),text);
}
const urls = ['/', ...[...guides.keys()].map(slug => '/field-guide/' + (slug ? slug+'/' : ''))];
const sitemap = ['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...urls.map(path => `  <url><loc>${site}${path}</loc></url>`),'</urlset>',''].join('\n');
await writeFile(new URL('../dist/sitemap.xml',import.meta.url),sitemap);
