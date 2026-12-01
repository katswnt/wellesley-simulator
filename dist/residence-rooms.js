// Residential Life's "number of residents" is a headcount, not a room count.
// Room-type entries are illustrative interiors. Individually described spaces
// are separate records, with their own publications and architectural details.
const housing = 'https://www.wellesley.edu/life-at-wellesley/housing';
const admission = 'https://blogs.wellesley.edu/admission/ew127/my-dorms-at-wellesley/';
const rankedDorms = 'https://blogs.wellesley.edu/admission/wc102/ranking-the-dorm-rooms-that-i-have-lived-in/';
const smallHouses = 'https://thewellesleynews.com/wp-content/uploads/2015/05/Wellesley-News-4.15-1.pdf#page=6';
const recyclingStudy = 'https://www1.wellesley.edu/sites/default/files/assets/departments/environmentalscience/files/es300-2018-we-cycle.pdf';
const renovations = 'https://magazine.wellesley.edu/issues/fall-2022/this-old-hall';
const french = 'https://sites.google.com/wellesley.edu/maison-francaise-french-house/habiter-%C3%A0-la-mf';
const quint = 'Quint';
const tower = 'Tower Complex';
const east = 'East Side';
const languages = 'Language Houses';

export const residenceHalls = [
  ['beebe-hall', 'Beebe Hall', quint, 148, ['single','double','triple','apartment']],
  ['cazenove-hall', 'Cazenove Hall', quint, 167, ['single','double']],
  ['munger-hall', 'Munger Hall', quint, 149, ['single','double','quad']],
  ['pomeroy-hall', 'Pomeroy Hall', quint, 172, ['single','double']],
  ['shafer-hall', 'Shafer Hall', quint, 158, ['single','double','triple','apartment']],
  ['claflin-hall', 'Claflin Hall', tower, 133, ['single','double','triple']],
  ['lake-house', 'Lake House', tower, 66, ['single','double']],
  ['severance-hall', 'Severance Hall', tower, 165, ['single','double','triple']],
  ['tower-court', 'Tower Court', tower, 345, ['single','double','triple','three-person-suite']],
  ['bates-hall', 'Bates Hall', east, 132, ['single','double','apartment']],
  ['freeman-hall', 'Freeman Hall', east, 129, ['single','double']],
  ['mcafee-hall', 'McAfee Hall', east, 144, ['single','double','apartment']],
  ['stone-davis-hall', 'Stone-Davis Hall', east, 248, ['single','double','triple']],
  ['casa-cervantes', 'Casa Cervantes', languages, 9, ['single','double']],
  ['french-house', 'French House', languages, 16, ['single','double']]
].map(([id,name,neighborhood,residents,types]) => ({id,name,neighborhood,residents,types,source:housing}));

const types = {
  single: ['Single',1], double: ['Double',2], triple: ['Triple',3], quad: ['Quad',4],
  'three-person-suite': ['Three-person suite',3], apartment: ['Apartment',null]
};
const furnishings = ['twin-xl-bed','desk','chair','dresser'];
const describeType = (hall,type) => ({
  id: hall.id + '-' + type,
  buildingId: hall.id,
  name: types[type][0],
  kind: 'residence',
  roomType: type,
  occupancy: types[type][1],
  features: [...furnishings],
  source: housing,
  evidence: 'room-type',
  accuracy: 'illustrative',
  basis: 'Published housing type',
  description: 'Residential Life lists this housing type at ' + hall.name + '. Its standard furniture includes a twin XL bed, desk, chair, and dresser.'
});

// Photographs were studied for permanent fabric and supplied furniture only.
// The player enters authored scenes, with no occupant data or current occupancy claims.
function photographed(buildingId,key,name,type,details,features,number,publication=admission,year=2025) {
  return {
    id: buildingId + '-' + key, buildingId, name, kind:'residence', roomType:type,
    occupancy: types[type]?.[1] ?? null, features:[...furnishings,...features], source:publication,
    evidence:'published-room', accuracy:'illustrative', basis:'Photographed in '+year, description:details,
    ...(number ? {number} : {})
  };
}
function gathering(buildingId,key,name,source,description,features,dimensions) {
  return {
    id:buildingId+'-'+key, buildingId, name, kind:'residence', roomType:features.includes('kitchen') ? 'kitchen' : 'common-room',
    occupancy:null, features, source, description, evidence:'named-space',
    accuracy:'illustrative', basis:'Documented shared space', ...(dimensions ? {dimensions} : {})
  };
}

const orchardRooms = [
  ['200','Orchard 200 living room','common-room',null,['lounge-seating','three-sofas'],
    'The 2015 profile describes three couches in Orchard’s common space and mentions the massage chair in apartment 200.'],
  ['single','Orchard single bedroom','single',1,furnishings,
    'In 2015, both Orchard apartments included a single bedroom and a double bedroom. This scene represents the single.'],
  ['double','Orchard double bedroom','double',2,furnishings,
    'The 2015 housing profile describes a double bedroom in each of the two Orchard apartments.'],
  ['kitchen','Orchard apartment kitchen','kitchen',null,['kitchen','worktables'],
    'Each apartment had its own kitchen where students could cook independently in 2015.']
].map(([key,name,roomType,occupancy,features,description]) => ({
  id:'dower-orchard-'+key, buildingId:'dower-orchard', name, kind:'residence', roomType,
  occupancy, features:[...features], source:smallHouses, description, evidence:'historic-use',
  accuracy:'illustrative', basis:'Historical residence, 2015'
}));

const hemlockApartments = ['A','B','C'].map(unit => ({
  id:'hemlock-apartments-'+unit.toLowerCase(), buildingId:'mcafee-hall', name:'Hemlock Apartment '+unit,
  kind:'residence', roomType:'apartment', occupancy:null, features:[...furnishings,'kitchen'],
  source:'https://www1.wellesley.edu/reslife/residencehalls/hemlock_hem_',
  evidence:'historic-use', accuracy:'illustrative', basis:'Archived Residential Life listing',
  description:'The College’s archived housing directory names Hemlock A, B and C. This model illustrates apartment furnishings. The directory gives no headcount.'
}));

// Three independent, unnumbered studies. The photographs stay with their
// contributor; the College link documents residential life in general.
function beebePhotoRoom(key,name,features,description,entryPose,extra={}){
  return {id:'beebe-hall-'+key,buildingId:'beebe-hall',name,kind:'residence',roomType:'bedroom',
    beebeStudy:key,occupancy:null,features,entryPose,description,source:housing,sourceLabel:'College housing guide',
    evidence:'resident-photo',accuracy:'illustrative',geometryBasis:'Alum photographs · illustrative layout',
    basis:'Alum photographs of Beebe Hall. Dimensions and approach are illustrative. Wall prints are original illustrations.',...extra};
}
const documentedRooms = [
  beebePhotoRoom('string-light-double','String-light double',
    ['paired-desks','two-beds','sash-window','string-lights','postcard-wall','mirror'],
    'Two views of the same double show a bed at a divided sash window, a desk with a hutch and a second raised bed beside a wall of small prints. A wood-framed mirror and warm ceiling string lights mark the other end.',
    {x:.05,z:2.15,yaw:.07,pitch:-.085},{roomType:'double',occupancy:2,dimensions:{width:4.55,depth:5.4},views:{prints:{x:.61,z:.16,yaw:-2.08,pitch:.03}}}),
  beebePhotoRoom('pipe-bedroom','Bedroom with twin cream pipes',
    ['paired-pipes','string-lights','print-wall','blue-and-white-coverlet'],
    'Two cream-painted pipes rise beside a bed with a blue-and-white coverlet. A strand of lights curls around one pipe, next to a loose arrangement of prints.',
    {x:.27,z:1.83,yaw:-.195,pitch:-.055}),
  beebePhotoRoom('eaves-bedroom','Bedroom under the eaves',
    ['sloped-ceiling','bookcase','postcard-wall','spindle-back-chair','reading-lamp'],
    'A bed with dark-blue pillows sits at the end of the room. Small prints follow the sloping ceiling above a low bookcase. There is a spindle-back chair, an adjustable reading lamp and a rose-coloured rug.',
    {x:.17,z:1.92,yaw:-.15,pitch:-.045}),
  {id:'beebe-hall-bedroom-and-hall',buildingId:'beebe-hall',name:'Beebe bedroom and hall',kind:'residence',roomType:'bedroom',
    views:{hallway:{x:-1.32,z:3.77,yaw:0,pitch:-.13}},
    occupancy:null,preferredEntry:true,entryPitch:-.19,features:[...furnishings,'paired-desks','spindle-back-chairs','radiator','cranberry-carpet'],
    accuracy:'illustrative',evidence:'resident-photo',basis:'Finishes from alum photographs',source:housing,
    description:'An alum’s photographs show two honey-coloured desks, spindle-back chairs, a tall drawer chest, a cast-iron radiator, ivory walls and wine-red hall carpet. The vignette has an invented layout and no room number.'},
  {id:'beebe-hall-piano-common-room',buildingId:'beebe-hall',name:'Piano common room',kind:'residence',roomType:'common-room',
    occupancy:null,beebeSharedStudy:'common-room',dimensions:{width:8.8,depth:11.4,height:3.64},entryPose:{x:0,z:5.04,yaw:.008,pitch:-.10},
    features:['grand-piano','plaster-beams','globe-lights','rose-carpet','floral-sofas','striped-chair','round-ottoman','coffee-tables'],
    accuracy:'illustrative',evidence:'resident-photo',geometryBasis:'Alum photograph · illustrative common room',
    basis:'The photograph identifies the furnishings and finishes. Its room number, dimensions and connection to other Beebe spaces are unverified.',
    source:housing,sourceLabel:'College housing guide',
    description:'A grand piano stands at the back of a lounge with rose carpet, ivory plaster beams and hanging globes. Violet floral sofas, a blue striped chair and an olive ottoman surround low tables.'},
  {id:'beebe-hall-checkered-corridor',buildingId:'beebe-hall',name:'Cranberry-check corridor',kind:'residence',roomType:'hallway',
    occupancy:null,beebeSharedStudy:'corridor',dimensions:{width:2.73,depth:14.2,height:2.69},entryPose:{x:-.065,z:6.14,yaw:-.036,pitch:-.053},
    features:['cranberry-check-carpet','cream-trim','burgundy-doors','lay-in-ceiling','wall-mirror','drinking-fountain'],
    accuracy:'illustrative',evidence:'resident-photo',geometryBasis:'Alum photograph · illustrative corridor',
    basis:'The photograph documents the finishes, mirror and drinking fountain. The modeled length and closed door spacing are approximate.',
    source:housing,sourceLabel:'College housing guide',
    description:'A long, cream-painted hallway has cranberry checker carpet and burgundy doors under rectangular ceiling lights. A mirror and a silver drinking fountain line the right wall.'},
  photographed('severance-hall','212','Room 212','triple',
    'The 2025 student account identifies this as a rectangular triple facing Severance Green. Its photographs show wood-framed casement windows, and the account describes radiator heat.',
    ['rectangular','multiple-windows','mullioned-windows','radiator'], '212'),
  photographed('claflin-hall','bench-window-triple','Window-seat triple','triple',
    'A photographed triple has a built-in window seat overlooking Tower Court. The wide bank of panes brings light into the study area.',
    ['window-seat','large-window','mullioned-windows']),
  photographed('cazenove-hall','closet-double','Double with walk-in closet','double',
    'A summer resident describes a double with two desks, two chairs and a large walk-in closet. The photograph shows a wide multi-pane window.',
    ['walk-in-closet','large-window','mullioned-windows','wood-floor']),
  photographed('munger-hall','sash-window-single','Sash-window single','single',
    'The single in the final set of photographs has one multi-pane sash window, a radiator below the sill, wooden furniture and a wood floor.',
    ['mullioned-windows','radiator','wood-floor']),
  photographed('munger-hall','212','Room 212','single',
    'A former resident describes a single lit by indirect daylight, furnished with a bookcase as well as a bed and desk.',
    ['bookcases','indirect-daylight'], '212',rankedDorms,2026),
  photographed('stone-davis-hall','stone-202','Stone 202','triple',
    'The triple had a separate closet for each of its three residents. The photograph shows a sloping ceiling and a window at the end of the room.',
    ['three-closets','sloped-ceiling','wood-floor'], '202',rankedDorms,2026),
  photographed('severance-hall','232-a','Room 232-A','double',
    'This compact double had a broad bank of windows overlooking the green. Its former resident recalls roughly eight windows and plentiful daylight.',
    ['compact','multiple-windows','large-window','wood-floor'], '232-A',rankedDorms,2026),
  photographed('stone-davis-hall','stone-348','Stone 348','bedroom',
    'A former resident recalls a bright room with space for a group to gather. The number of beds is unrecorded.',
    ['large-window','gathering-space'], '348',rankedDorms,2026),

  {
    id:'shafer-hall-turret-room', buildingId:'shafer-hall', name:'Turret bedroom', kind:'residence',
    roomType:'turret-room', occupancy:null, features:[...furnishings,'turret','multi-sided-window-bay'],
    source:housing, evidence:'room-type', accuracy:'illustrative', basis:'Documented architectural variation',
    description:'Residential Life describes bedrooms in Shafer’s copper-roofed turrets. The room model illustrates a projecting, many-sided window bay.'
  },

  {
    ...gathering('tower-court','great-hall','Great Hall','https://www.designlabarch.com/wellesleytowercourt',
      'In Tower Court’s Great Hall, two oak galleries frame the Ellen Stebbins James memorial fireplace. Across the room, heraldic windows light the grand piano. Blue sofas, burgundy and cream lounge chairs, and high-backed study chairs gather on patterned rugs beneath the central chandelier.',
      ['oak-galleries','coffered-plaster','memorial-fireplace','stained-glass-medallions','iron-chandelier','grand-piano','lounge-seating','study-tables'],
      {width:15.5,depth:17.2,height:5.85}),
    parlorModel:'tower-great-hall',entryPitch:.175,entryPose:{x:4.05,z:0,yaw:Math.PI/2,pitch:.175},
    photoPage:'https://magazine.wellesley.edu/issues/fall-2024/the-grande-dame-of-res-halls-gets-a-lift',
    sources:[recyclingStudy+'#page=167','https://stoneandlime.com/project/wellesley-college-tower-court/',
      'https://magazine.wellesley.edu/issues/summer-2023/tower-court-rises'],
    basis:'The 2018 first-floor diagram shows the hall between the residential wings. The College’s 2024 photograph and designLAB’s completed renovation photographs guide the public room’s architecture and furnishings. Dimensions, ornament and furniture positions are approximate.',
    geometryBasis:'Great Hall after the 2024 restoration · approximate dimensions'
  },
  {
    ...gathering('tower-court','great-hall-claret','Great Hall · claret furnishings',
      'https://www.designlabarch.com/wellesleytowercourt',
      'A long runner leads between claret patterned sofas and high carved oak settles to a curtained doorway beneath the gallery. Red curtains and white sheers flank the tall windows. Small white signs on the gallery read “home♡” and “tower Love” beneath the ivory coffered ceiling and dark circular chandelier.',
      ['oak-galleries','coffered-plaster','iron-chandelier','claret-sofas','carved-settles','carpet-runner','hand-lettered-signs'],
      {width:15.5,depth:17.2,height:5.85}),
    parlorModel:'tower-great-hall',entryPose:{x:0,z:5.8,yaw:0,pitch:.10},
    views:{windows:{x:-4.82,z:5.05,yaw:-.69,pitch:.10}},
    evidence:'resident-photo',sourceLabel:'Great Hall architecture',
    basis:'The supplied photographs show this undated furnishing arrangement. The architecture follows the documented Great Hall. Furniture spacing, fabric patterns and carved ornament are approximate.',
    geometryBasis:'Great Hall · undated photograph of furnishings'
  },
  {
    ...gathering('tower-court','dining-room','Tower Court Dining Room','https://www.wellesley.edu/life-at-wellesley/campus-dining',
      'Cream square columns divide the long communal table from the smaller round tables. Dark wooden chairs bear shield-shaped crests, and circular chandeliers hang above the framed doorway and dining floor.',
      ['communal-table','round-dining-tables','crest-back-chairs','cream-square-columns','ring-chandeliers','framed-doorway'],
      {width:14.2,depth:16.4,height:4.35}),
    parlorModel:'tower-dining',entryPose:{x:.08,z:6.65,yaw:0,pitch:.045},
    evidence:'resident-photo',sourceLabel:'Wellesley College Dining',
    basis:'The supplied dining-room photographs guide the furniture, columns, chandeliers and doorway. The date, room dimensions and seating count are unconfirmed. The model approximates the spacing and the areas outside the camera view.',
    geometryBasis:'Tower dining room · undated photographs'
  },
  gathering('severance-hall','formal-living-room','Formal living room',renovations,
    'Webb Chappell’s renovation photograph shows a dark timber ceiling with arched braces, hanging ring lights, tall windows and a fireplace. Lounge chairs and a grand piano furnish the room.',
    ['timber-ceiling','ring-lights','large-window','fireplace','piano','lounge-seating']),
  gathering('severance-hall','dungeon-of-fun','Dungeon of Fun',renovations,
    'The College magazine documents this student common room and its tradition of hand-painted wall art.', ['wall-art','lounge-seating']),
  gathering('claflin-hall','living-room','Claflin living room',housing,
    'The housing guide describes carvings inspired by Alice in Wonderland. A student photograph shows a long group of multi-pane windows.',
    ['wood-carvings','mullioned-windows','large-window','lounge-seating']),
  gathering('freeman-hall','lounge','Freeman lounge',housing,
    'The College housing photograph shows timber-slat screens, circular ceiling lights, a grand piano, lounge chairs and small study tables along a banquette.',
    ['wood-slats','disc-lights','piano','wood-floor','large-window','lounge-seating','study-tables']),
  gathering('mcafee-hall','living-room','McAfee living room',housing,
    'A fifteenth-century French fireplace and an Austrian Gothic ceiling distinguish this East Side living room.',
    ['fireplace','timber-ceiling','lounge-seating']),
  gathering('lake-house','communal-kitchen','Communal kitchen',housing,
    'Lake House has a large shared kitchen used for baking classes.', ['kitchen','worktables']),
  gathering('munger-hall','common-room','Munger common room',housing,
    'The College’s housing profile describes an active common room where residents meet.',
    ['lounge-seating','study-tables']),
  {
    ...gathering('cazenove-hall','drawing-room','Cazenove drawing room',
      'https://wellesleyma.gov/DocumentCenter/View/42748/PlaqueProfile_Cazenove',
      'The large parlor has a nineteen-foot ceiling. A photograph by Ed B Flowers shows dark divided-light windows, a seat following the window bay, narrow paired sash beneath a shallow arch, and a grand piano. The green carpet and wing chairs reflect the photographed room.',
      ['high-ceiling','mullioned-windows','window-seat','piano','lounge-seating'], {width:13.1,depth:10.1,height:5.79}),
    parlorModel:'cazenove',photoPage:'https://www.flickr.com/photos/22069626@N06/9380916696/',
    basis:'Named photograph and historical ceiling measurement. Floor dimensions, furniture positions and the view through the windows are approximate.'
  },
  {
    ...gathering('pomeroy-hall','living-room','Pomeroy living room',
      'https://www.faainc.com/project/wellesley-college-residences',
      'Restoration photographs by Raj Das show exposed timber trusses above the wood floor, blue arched window recesses, a projecting window bay and a tapered wood fireplace hood. Sofas gather around a red rug, with study tables and a grand piano nearby.',
      ['high-ceiling','timber-trusses','large-window','fireplace','wood-floor','piano','lounge-seating','study-tables'], {width:14.4,depth:10.8,height:5.79}),
    parlorModel:'pomeroy',photoPage:'https://newenglanddiary.squarespace.com/blog/zu8rld1d8w6sn0ez3szhw46g2n44fq/12/22/2022',
    sources:['https://wellesleyma.gov/DocumentCenter/View/42748/PlaqueProfile_Cazenove'],
    basis:'Architect’s restoration photographs and historical ceiling measurement. Floor dimensions and furniture positions are approximate.'
  },
  gathering('stone-davis-hall','dining-room','Stone-Davis dining room',
    'https://visitour.io/wellesley-college/start-at-the-office-of-admission/stone-davis-residential-halls',
    'The admissions tour calls out the circular dining room at Stone-Davis.',
    ['rounded-room','dining-tables']),
  gathering('french-house','library','French House library',french,
    'La Maison Française lists a resident library among its shared French-speaking spaces.', ['bookcases','reading-tables']),
  gathering('french-house','living-room','French House living room',french,
    'The French House handbook identifies this shared living room as a place for French conversation.', ['lounge-seating','study-tables']),
  gathering('french-house','kitchen','French House kitchen',french,
    'Residents describe cooking and conversing in the house kitchen.', ['kitchen','worktables']),
  gathering('french-house','dining-room','French House dining room',french,
    'Residents describe gathering for meals in the house dining room.', ['dining-tables']),
  {
    ...gathering('homestead-instead','homestead-dining','Homestead co-op dining space',smallHouses,
      'The Sustainability Co-op held weekly vegetarian group dinners at Homestead in 2015. The model illustrates a shared table for these meals.', ['dining-tables']),
    basis:'Historical co-op, 2015', evidence:'historic-use'
  },
  {
    ...gathering('homestead-instead','instead-common','Instead co-op gathering space',smallHouses,
      'The Wellesley News describes Instead as a feminist cooperative in 2015. This scene imagines a shared gathering space for its events.', ['lounge-seating','study-tables']),
    basis:'Historical co-op interpretation', evidence:'historic-use'
  },
  {
    id:'cedar-lodge-davis-bedroom', buildingId:'cedar-lodge', name:'Davis Scholar bedroom', kind:'residence',
    roomType:'bedroom', occupancy:null, features:[...furnishings], source:'https://www1.wellesley.edu/advising/classdeans/davis/housing',
    evidence:'room-type', accuracy:'illustrative', basis:'Davis Scholars housing guide',
    description:'Academic Advising lists eleven rooms for Davis Scholars at Cedar Lodge. This example represents the twelve-month housing program documented in its guide.'
  },
  ...[
    ['beebe-hall','2018-living-room-126','Living room 126',152,'The 2018 drawing identifies this large living room and shows projecting polygonal bays.',['multi-sided-window-bay','large-window','lounge-seating']],
    ['dower-orchard','2018-lounge-102','Lounge 102',174,'The 2018 plan identifies this space as Lounge 102.',['lounge-seating']],
    ['mcafee-hall','2018-first-floor-living-room','First-floor living room',174,'The 2018 drawing identifies this shared first-floor space as Living.',['lounge-seating']],
    ['mcafee-hall','2018-first-floor-kitchen','First-floor kitchen',174,'The 2018 study identifies this first-floor shared kitchen.',['kitchen','worktables']],
    ['tower-court','tv-room-west','TV room A',167,'The 2018 drawing labels two communal TV rooms. This study represents one of them.',['lounge-seating']],
    ['tower-court','tv-room-east','TV room B',167,'The 2018 drawing also identifies a second communal TV room.',['lounge-seating']]
  ].map(([hall,id,name,page,description,features])=>({
    ...gathering(hall,id,name,recyclingStudy+'#page='+page,description,features),
    basis:'2018 floor drawing. The room and its short approach are illustrative.'
  })),
  ...orchardRooms,
  ...hemlockApartments,
  ...residenceHalls.flatMap(hall => hall.types.map(type => describeType(hall,type)))
];

// The dated floor-study illustrations establish room identifiers. Each row lists
// only labels read on the cited PDF page, including any gaps in the numbering.
// The printed page is one lower than the PDF page in the source link.
const historicRoomGroups = [
  ["beebe-hall",152,"bedroom","100_1 100_2 100_3 100_4 100_5 100_6 100_7 101 103 105 106 107 109 110 111 112 113 115"],
  ["beebe-hall",153,"bedroom","200 201 202 204 205 206 207 208 209 210 211 212 213 214 215 217 218 219 220 221 223 224 225 226 227 228 229 231"],
  ["beebe-hall",154,"bedroom","300 301 302 303 304 306 307 308 309 310 311 312 313 314 315 316 317 319 320 321 322 323 325"],
  ["beebe-hall",155,"bedroom","400 401 402 403 404 406 407 408 409 410 411 412 413 414 415 416 417 419 420 421 422 423 425"],
  ["beebe-hall",156,"bedroom","500 501 502 503 504"],
  ["pomeroy-hall",160,"bedroom","401 402 403 404 405 406 407 408 409 410 411 412 413 414 415 416 417 418 419 420 421 422 423 424 425 426 427 428 429"],
  ["pomeroy-hall",161,"bedroom","501 502 503 504 505"],
  ["shafer-hall",162,"bedroom","1 2 3 4 5 6 7 8 9 101 103 105 106 107 109 110 111 112 113 115"],
  ["shafer-hall",163,"bedroom","200 201 202 204 205 206 207 208 209 210 211 212 213 214 215 217 218 219 220 221 223 224 225 226 227 228 229 230 231 233"],
  ["shafer-hall",164,"bedroom","400 401 402 403 404 406 407 408 409 410 411 412 413 414 415 416 417 419 420 421 422 423 425"],
  ["shafer-hall",165,"bedroom","500 501 502 503 504"],
  ["tower-court",167,"bedroom","101 102 103 104 106 107 108 109 111 112 113 114 115 116 118 140 141 142 143 144 145 146 147 149 150 152 153 154 155"],
  ["tower-court",168,"bedroom","201 202 203 204 205 206 207 208 210 211 212 213 214 215 216 217 218 219 220 221 223 234 236 237 238 239 240 241 242 243 244 246 247 248 249 250 251 252 253 254 255 257 301 302 303 304 305 306 307 308 309 310 311 312 313 314 315 316 318 319 320 321 322 323 325 326 327 328 329 330 331 332 333 334 335 336 337 338 340 341 342 343 344 345 346 347 348 349 350 351 352 353 354 355"],
  ["claflin-hall",169,"bedroom","001 002 003 004 005 022 023 024 025"],
  ["lake-house",169,"bedroom","101 102 103 104 105 106 107 109 111 113 115 117 119 121 123 124 125 126 127 128 129 130"],
  ["lake-house",169,"double","108"],
  ["claflin-hall",170,"bedroom","102 103 104 105 106 108 109 110 111 112 113 114 115 116 117 118 119 120 121 122 201 202 203 204 205 206 208 209 210 211 212 213 214 215 216 217 218 219 220 221 222 222A 223 224 225 226 227 228 231 232"],
  ["claflin-hall",170,"triple","107 207"],
  ["claflin-hall",171,"bedroom","301 302 303 306 308 309 310 311 312 313 314 315 316 317 318 319 320 321 323 324 324A 325 327"],
  ["claflin-hall",171,"triple","307"],
  ["severance-hall",171,"bedroom","003 005 006 009 010 012 014 016 019 029 031 034 036 038 040 041 042"],
  ["severance-hall",171,"triple","008 033"],
  ["severance-hall",172,"bedroom","101 103 104 115 116 117 118 119 120 121 122 123 125 126 128 129 130 131 132 132a 133 134 135 136 137 138 139 140 141 142 201 202 207 209 210 211 213 215 216 217 218 219 220 221 222 223 225 226 227 228 229 230 231 232 232a 233 238 240 241 242 318 324 327 329 331 332"],
  ["severance-hall",172,"double","310 311"],
  ["severance-hall",172,"quad","234"],
  ["severance-hall",172,"triple","112 114 127 212 214 312 313 314 320"],
  ["bates-hall",173,"bedroom","101 102 103 104 105 106 107 108 109 110 112 113 115 117 118 119 120 121 122"],
  ["freeman-hall",173,"bedroom","101 102 103 104 105 106 107 108 109 110 112 113 115 116 117 118 119 120 121 122"],
  ["dower-orchard",174,"bedroom","101 101B 103 105 105B 107 109 110"],
  ["mcafee-hall",174,"bedroom","106"],
  ["mcafee-hall",174,"bedroom","101 103 104 105 107 108 109 110 111 112 113 114 118 119 120 121 122"],
  ["dower-orchard",175,"bedroom","201 201B 202 203 204 205 205B 206 206B 207 208 209 210 210B 211 212 213 214"],
  ["munger-hall",176,"bedroom","101 102 103 105 107 109 111 113 114 115 116 117 118 133 135 137 139 141 143 145 146 147"]
];

const princessSuite={
  id:'tower-court-princess-suite',buildingId:'tower-court',name:'Princess Suite',kind:'residence',roomType:'suite',
  source:'https://www.wellesley.edu/news/bringing-a-little-silliness-to-the-community',
  sources:['https://blogs.wellesley.edu/admission/wc102/a-walk-around-tower-court/',housing],
  features:[...furnishings,'casement-windows','window-seat','house-council-writing-desk'],
  evidence:'named-space',accuracy:'illustrative',basis:'Wellesley documents the suite’s name and history. A resident’s account of Tower Court supplies furnishing references. The suite’s layout, finishes and courtyard outlook are an interpretation.',
  description:'Tower Court’s Princess Suite was once home to Mayling Soong Chiang, class of 1917. The College later described it as the Tower house president’s room. The writing desk includes a small nod to House Council.',
  entryPose:{x:2.38,z:2.66,yaw:.48,pitch:-.11},entryPitch:-.11
};
export const residenceRooms = [...documentedRooms,princessSuite];
// These room outlines show a projecting bay with angled exterior faces.
const bayRooms = {
  'beebe-hall': new Set(['200','201','300','301','400','401','500','501']),
  'pomeroy-hall': new Set(['425','426','502','503']),
  'shafer-hall': new Set(['200','201','400','401','500','501'])
};

// The frontage turrets on MassGIS roofprint 215814_893868 are about 12 m apart.
// Calibrating each study illustration separately gives about 0.056, 0.052,
// 0.052, 0.048 and 0.034 metres per source pixel on PDF pages 152–156.
// These half-metre envelopes span interior wall faces, including closet recesses.
// A room close to a rounding boundary can fall in either neighbouring size.
const beebeEnvelopes = new Map();
for (const [width, depth, numbers] of [
  // PDF page 152
  [3,4,'100_1 100_2 100_3 100_4 100_5'], [3.5,4,'100_6'],
  [3,5,'101 107 109 113'], [3.5,5,'103 105 106 111 112 115'],
  // PDF page 153
  [3,4,'226 228 229 231'], [3.5,4,'224 227'],
  [3,5,'205 209 215 217 221'], [3.5,5,'202 207 211 213 219 223'],
  [3,5.5,'206 212'], [3.5,5.5,'204 208 210 214 218 220'],
  // PDF page 154
  [3,5,'302 303 304 307 309 317 319 323'], [3.5,5,'311 313 315 321 325'],
  [3,5.5,'306 308 314'], [3.5,5.5,'310 312 316 320 322'],
  // PDF page 155
  [3,5,'402 403 404'], [3.5,5,'409 411 413 415 417 419 421 423'],
  [3.5,5.5,'408 410 412 414 416 420 422'],
  // PDF page 156
  [3,5,'502 503 504']
]) {
  for (const token of numbers.split(' ')) beebeEnvelopes.set(token,{width,depth});
}
const normalizedNumber = number => number.toUpperCase().replace(/[- ]/g,'');
const photographedNumbers = new Map(documentedRooms.filter(room => room.number)
  .map(room => [room.buildingId+'|'+normalizedNumber(room.number),room]));

for (const [buildingId,page,roomType,numbers] of historicRoomGroups) {
  const source = recyclingStudy+'#page='+page;
  for (const token of numbers.split(' ')) {
    const number = token.replaceAll('_',' ');
    const photographedRoom = photographedNumbers.get(buildingId+'|'+normalizedNumber(number));
    if (photographedRoom) {
      photographedRoom.sources = [photographedRoom.source,source];
      continue;
    }
    const occupancy = types[roomType]?.[1] ?? null;
    const details = occupancy
      ? ' The figure records space for '+occupancy+' students.'
      : ' Its bed count is unrecorded.';
    const hasBay = bayRooms[buildingId]?.has(number);
    const architecture = hasBay ? ' The drawing shows a projecting, many-sided bay.' : '';
    const dimensions = buildingId==='beebe-hall' && beebeEnvelopes.get(token);
    const beebeStudy = buildingId==='beebe-hall' && token==='110';
    const finishes = beebeStudy?' This independent study uses resident-described ivory walls, honey-oak furniture and a grey cast-iron radiator.':'';
    const measuredSpan = dimensions
      ? ' Its wall-to-wall span is approximately '+dimensions.width+' × '+dimensions.depth+' m, including closet recesses. Allow about half a metre of uncertainty in each direction.'
      : '';
    residenceRooms.push({
      id:buildingId+'-2018-'+token.toLowerCase(), buildingId, name:'Room '+number,
      kind:'residence', roomType, number, occupancy,
      features:hasBay ? [...furnishings,'multi-sided-window-bay'] : [...furnishings],
      evidence:'historic-room', accuracy:'illustrative', basis:'2018 campus study · PDF page '+page,
      source, ...(dimensions ? {dimensions} : {}),
      ...(beebeStudy?{entryPitch:-.235}:{}),
      description:'This residence room appears in the College’s 2018 recycling study.'+measuredSpan+architecture+details+finishes
    });
  }
}
