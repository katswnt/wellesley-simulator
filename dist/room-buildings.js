import {pomeroyWingEntrance,shaferQuadEntrance} from './quad-plan.js';
import {cornerEntrances} from './quad-corner-porches.js';
import {towerRearDoor} from './tower-court-passages.js';
import {additionalBuildings} from './additional-buildings.js';
import {mungerNorthDoor,mungerNorthArrival} from './munger-north-entry.js';
import {wangNorthEntry} from './wang-north-entry.js';
import {lakeHouseEastPortal} from './lake-house-east-site.js';
import {davisPublicEntrance} from './davis-entry-site.js';
import {floraVisitorCenter} from './global-flora-visitor-site.js';
// Building wings, residence pins and ramp locations come from Wellesley's campus map.
// Coordinates use the simulator's surveyed footprint mesh (east / south metres).
// A portal is a simulated approach. The exterior point remains outside collision
// geometry even where the campus-map outlines and the rendered facades differ.
export const buildingMapSource = 'https://www.wellesley.edu/campus-map';

// id, display name, footprint index, building centre, facade, outside arrival,
// campus-map feature id, nearest campus-map ramp (null for a path-based approach).
// Homestead and Instead have one mapped exterior and separately identified historic rooms.
const residences = [
  ["cedar-lodge", "Cedar Lodge", 229, [633.69, 296.39], [635.36, 285.37], [633.39, 282.84], null, "Wheelchair access 10"],
  ["dower-orchard", "Dower Hall and Orchard Apartments (historic)", 70, [374.43, 223.25], [358.21, 237.01], [355.06, 237.61], null, null],
  ["homestead-instead", "Homestead and Instead (historic)", 68, [445.0, 338.62], [431.69, 334.46], [428.73, 335.68], null, null],
  ["beebe-hall", "Beebe Hall", 40, [-226.08, -215.78], [-212.48, -230.44], [-209.28, -230.46], "beebe-hall", "Wheelchair access 8"],
  ["cazenove-hall", "Cazenove Hall", 39, [-217.1, -284.38], cornerEntrances[0].door, cornerEntrances[0].arrival, "cazenove-hall", null],
  ["munger-hall", "Munger Hall", 52, [-28.12, -281.25], mungerNorthDoor, mungerNorthArrival, "munger-hall", "Wheelchair access 25"],
  ["pomeroy-hall", "Pomeroy Hall", 42, [-153.87, -287.15], pomeroyWingEntrance.door, pomeroyWingEntrance.arrival, "pomeroy-hall", null],
  ["shafer-hall", "Shafer Hall", 41, [-138.73, -219.36], shaferQuadEntrance.door, shaferQuadEntrance.arrival, "shafer-hall", null],
  ["claflin-hall", "Claflin Hall", 51, [-311.67, 102.85], [-320.58, 112.66], [-323.78, 112.56], "claflin-hall", "Wheelchair access 49"],
  ["lake-house", "Lake House", 50, [-364.8, 85.05], lakeHouseEastPortal.door, lakeHouseEastPortal.arrival, "lake-house", "Wheelchair access 50", lakeHouseEastPortal.walkInDepth],
  ["severance-hall", "Severance Hall", 51, [-219.39, 79.04], [-228.92, 43.2], [-228.83, 40.0], "severance-hall", "Wheelchair access 47"],
  ["tower-court", "Tower Court", 51, [-283.82, 65.91], towerRearDoor.door, towerRearDoor.arrival, "tower-court", "Wheelchair access 48", towerRearDoor.walkInDepth],
  ["bates-hall", "Bates Hall", 72, [432.77, 169.22], [436.44, 129.24], [435.99, 126.07], "bates-hall", null],
  ["freeman-hall", "Freeman Hall", 72, [393.9, 143.59], [387.45, 111.17], [387.69, 107.98], "freeman-hall", "Wheelchair access 9"],
  ["mcafee-hall", "McAfee Hall", 72, [467.74, 133.69], [458.7, 125.41], [457.94, 122.31], "mcafee-hall", "Wheelchair access 43"],
  ["stone-davis-hall", "Stone-Davis Hall", 66, [165.39, 239.77], [203.87, 216.7], [204.24, 213.53], "stonedavis-hall", "Wheelchair access 2"],
  ["casa-cervantes", "Casa Cervantes", 81, [-357.47, 9.2], [-365.24, 1.17], [-367.93, -0.56], "casa-cervantes", null],
  ["french-house", "French House", 215, [674.73, 561.23], [686.75, 568.21], [689.11, 566.05], "french-house", null],
];

const academicBuildings = [
  ["global-flora", "Global Flora Conservatory", 76, [283.02, -28.18], floraVisitorCenter.door, floraVisitorCenter.arrival, null, null],
  ["collins-cinema", "Collins Cinema", 46, [-160.99, -31.63], [-149.25, -35.32], [-146.19, -34.38], "collins", "Wheelchair access 7"],
  ["clapp-library", "Clapp Library", 57, [-80.93, 185.85], [-61.70, 160.45], [-60.63, 157.43], "margaret-clapp-library", null],
  ["davis-museum", "Davis Museum", 46, [-147.43, -58.9], davisPublicEntrance.door, davisPublicEntrance.arrival, "davis-museum", "Wheelchair access 7"],
  ["founders-hall", "Founders Hall", 49, [-2.68, 59.49], [25.58, 55.31], [28.08, 57.31], "founders-hall", "Wheelchair access 17"],
  ["green-hall", "Green Hall", 49, [27.56, 5.08], [30.39, 1.85], [33.2, 3.37], "green-hall", "Wheelchair access 52"],
  ["jewett-arts-center", "Jewett Arts Center", 47, [-101.22, -34.05], [-124.54, 0.41], [-125.55, 3.45], "jewett-art-center", "Wheelchair access 51"],
  ["pendleton-east", "Pendleton East", 48, [13.97, -73.02], [13.65, -82.07], [15.21, -84.86], "pendleton-hall", "Wheelchair access 18"],
  ["pendleton-west", "Pendleton West", 48, [-52.6, -88.73], [-68.84, -82.62], [-72.04, -82.6], "pendleton-hall", "Wheelchair access 29"],
  ["science-center", "Science Center", 75, [219.03, -73.25], [241.17, -29.63], [243.43, -31.89], "science-center", "Wheelchair access 14"],
  ["campus-center", "Lulu Chow Wang Campus Center", 43, [-280.65, -148.62], wangNorthEntry.door, wangNorthEntry.arrival, "lulu-chow-wang-campus-center", "Wheelchair access 36"],
  ["whitin-observatory", "Whitin Observatory", 73, [242.73, -199.88], [237.71, -200.64], [234.51, -200.62], "whitin-observatory", "Wheelchair access 16"],
];

const societyHouses = [
  ["tau-zeta-epsilon", "Tau Zeta Epsilon House", 59, [-89.17, 348.63], [-96.15, 349.45], [-99.16, 350.52], null, null],
];

const additionalSources = {
  'nehoiden-golf-house': 'https://nehoidengolf.com/nehoidengolf?qt-course_tour=5',
  'tower-court': 'https://theswellesleyreport.com/artsentertainment/wellesley-outdoor-art-gallery/',
  'nehoiden-house': 'https://www.wellesley.edu/about-us/offices-departments/investment-office',
  'tau-zeta-epsilon': 'https://www.historicnewengland.org/explore/collections-access/gusn/303318',
  'cedar-lodge': 'https://www1.wellesley.edu/sites/default/files/assets/2024_arrival_planning_guide.pdf#page=4',
  'dower-orchard': 'https://www1.wellesley.edu/lts/techsupport/phones/abbrevs',
  'homestead-instead': 'https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services/Wellesley_College_Buildings/FeatureServer/0',
  'global-flora': 'https://www1.wellesley.edu/sites/default/files/assets/departments/alumnae/files/global_flora_2021_.pdf#page=10'
};

function makeBuilding(category, [id, name, footprint, center, door, arrival, mapFeature, mapRamp, walkInDepth]) {
  return {
    id, name, category, footprint, center, door, arrival, mapFeature, mapRamp,
    ...(walkInDepth===undefined?{}:{walkInDepth}),
    ...(id==='global-flora'?{approach:floraVisitorCenter}:{}),
    source: additionalSources[id] || buildingMapSource,
    yaw: Math.atan2(door[0] - arrival[0], door[1] - arrival[1])
  };
}

export const roomBuildings = [
  ...residences.map(row => makeBuilding('residence', row)),
  ...academicBuildings.map(row => makeBuilding('academic', row)),
  ...societyHouses.map(row => makeBuilding('society', row)),
  ...additionalBuildings.map(row => makeBuilding(['shakespeare-house','zeta-alpha'].includes(row[0])?'society':'campus',row))
];

export const roomBuildingById = new Map(roomBuildings.map(building => [building.id, building]));
