import {schneiderDoor,schneiderArrival} from './schneider-entry-site.js';
import {peacePlazaDoor,peacePlazaArrival} from './houghton-peace-plaza.js';
import {golfEntrance} from './golf-porch-site.js';
import {kaoLobby} from './kao-site.js';
import {slaterDoor,slaterArrival} from './slater-entry-site.js';
import {continuingEducationDoor,continuingEducationArrival} from './continuing-education-site.js';
import {ridgewayDoor,ridgewayArrival} from './ridgeway-entry-site.js';

// Entries reviewed against College and Town maps, with walkable virtual approaches.
// Coordinates describe the simulation. Unnamed source footprints retain their map index.
export const additionalBuildings=[
  ["alumnae-hall","Diana Chapman Walsh Alumnae Hall",44,[-377.15,-164.56],[-353.95,-156.3],[-350.85,-155.51],"diana-chapman-walsh-alumnae-hall","Wheelchair access 34"],
  ["houghton-chapel","Houghton Memorial Chapel",65,[77.7,190.94],peacePlazaDoor,peacePlazaArrival,"houghton-chapel-and-multifaith-center","Wheelchair access 23"],
  ["keohane-sports-center","Keohane Sports Center",53,[-501.37,-254.0],[-485.98,-241.2],[-485.59,-238.02],"keohane-sports-center","Wheelchair access 30"],
  ["butler-boathouse","Butler Boathouse",56,[-404.46,69.14],[-393.97,68.62],[-390.80,68.21],"boathouse",null],
  ["harambee-house","Harambee House",62,[-95.6,255.05],[-90.5,250.5],[-89.33,247.52],"harambee-house","Wheelchair access 3"],
  ["slater-international-center","Slater International Center",63,[-120.24,283.98],slaterDoor,slaterArrival,"slater-international-center","Wheelchair access 46"],
  ["shakespeare-house","Shakespeare Society House",287,[-207.36,-22.27],[-206.57,-29.67],[-208.38,-32.31],"shakespeare-house",null],
  ["college-club","Wellesley College Club",67,[343.09,382.06],[354.02,380.32],[357.14,379.6],"wellesley-college-club","Wheelchair access 11"],
  ["zeta-alpha","Zeta Alpha House",61,[-62.83,274.89],[-59.87,279.71],[-58.49,282.60],"zeta-alpha-house",null],
  ["acorns-house","Acorns House",58,[-138.75,220.59],[-145.52,223.84],[-147.97,225.9],"acorns",null],
  ["billings-hall","Billings Hall",64,[25.41,216.71],[23.14,210.54],[24.2,207.52],"billings","Wheelchair access 22"],
  ["schneider-center","Schneider Center",64,[11.17,236.01],schneiderDoor,schneiderArrival,"schneider","Wheelchair access 45"],
  ["davis-garage","Davis Parking Facility",38,[-355.2,-263.7],[-333.0,-248.93],[-332.4,-245.78],"davis-parking-facility","Wheelchair access 21"],
  ["continuing-education","Continuing Education",60,[-96.06,291.49],continuingEducationDoor,continuingEducationArrival,"continuing-education","Wheelchair access 4"],
  ["physical-plant","Physical Plant",45,[-231.6,-90.06],[-258.77,-78.17],[-260.28,-75.35],"physical-plant-building",null],
  ["services-building","Services Building",54,[-716.66,-235.49],[-720.42,-207.55],[-719.76,-204.42],"service-building",null],
  ["distribution-center","Distribution Center",55,[-713.33,-173.58],[-725.02,-193.19],[-725.79,-196.3],"distribution-center","Wheelchair access 26"],
  ["weaver-house","Weaver House",69,[267.34,291.56],[265.38,281.48],[265.42,278.28],null,"Wheelchair access 1"],
  ["east-lodge","East Lodge",71,[602.43,235.94],[597.7,239.5],[595.44,241.76],null,null],
  ["health-services","Vivian A. Kao ’04 Health and Counseling Center",77,[309.9,17.14],kaoLobby.door,kaoLobby.arrival,"health-service","Wheelchair access 42"],
  ["stone-center","Simpson Cottage · Wellesley Centers for Women",77,[324.29,40.35],[324.0,50.7],[325.53,53.51],"wcw",null],
  ["fiske-house","Fiske House",78,[496.52,-252.93],[502.05,-244.0],[502.61,-240.85],null,null],
  ["child-study-center","Child Study Center",79,[553.27,-252.07],[565.8,-250.7],[568.96,-251.23],"child-study-center",null],
  ["childrens-center","Wellesley Community Children’s Center",80,[533.33,-186.4],[532.35,-197.07],[532.4,-200.27],"day-care-center",null],
  ["presidents-house","President’s House",282,[230.36,523.06],[233.6,531.9],[236.22,533.73],"presidents-house","Wheelchair access 12"],
  ["campus-police","Campus Police",291,[-312.45,-271.85],[-311.62,-253.0],[-311.04,-249.85],"campus-police",null],
  ["science-modulars","Modular buildings",310,[392.99,-37.2],[413.93,-29.9],[417.11,-29.52],"modulars",null],
  ["nehoiden-golf-house","Nehoiden Golf House",263,[466.82,461.71],golfEntrance.door,golfEntrance.arrival,null,null,.23],
  ["nehoiden-house","Nehoiden House",311,[891.06,972.22],[887.74,976.55],[887.04,979.67],null,null],
  ["french-carriage-house","French House Carriage House",222,[662.9,548.97],[666.8,545.2],[669.09,542.97],null,null],
  ["cheever-house","Cheever House",16,[182.28,1046.58],[173.68,1045.4],[170.62,1044.43],null,"Wheelchair access 13"],
  ["waban-house","Waban House",15,[241.78,734.62],[235.1,735.9],[231.9,735.9],null,null],
  ["whitin-house","Whitin House",74,[260.11,-155.42],[253.0,-155.35],[249.8,-155.35],null,null],
  ["west-lodge","West Lodge",295,[-620.06,-277.67],[-618.23,-282.52],[-618.97,-285.64],null,null],
  ["horton-house","Horton House",218,[671.61,246.08],[692.75,234.35],[695.15,232.24],null,null],
  ["shepard-house","Shepard House",206,[708.92,262.14],[712.49,256.25],[714.18,254.87],null,null],
  ["hallowell-house","Hallowell House",181,[721.04,306.23],[708.02,320.28],[705.6,322.37],null,null],
  ["ridgeway-apartments","Ridgeway Apartments",159,[751.35,-20.16],ridgewayDoor,ridgewayArrival,null,null],
  ["structure-35","Lakeside · mapped structure 35",35,[-692.37,905.03],[-694.35,900.57],[-695.74,897.69],null,null],
  ["structure-238","Weston Terrace · west row",238,[580.54,-139.35],[588.0,-141.29],[588.76,-144.4],null,null],
  ["structure-284","Observatory Hill · mapped structure 284",284,[136.26,-117.87],[133.82,-114.33],[133.72,-111.13],null,null],
  ["structure-285","Lakeside · mapped structure 285",285,[126.28,621.46],[127.18,616.67],[127.1,613.48],null,null],
  ["structure-286","Academic Quad · mapped structure 286",286,[-113.68,260.21],[-117.3,260.88],[-120.4,260.06],null,null],
  ["structure-288","West campus · mapped structure 288",288,[-793.43,-111.66],[-788.41,-108.04],[-785.35,-107.09],null,null],
  ["structure-292","Weston Terrace · east row",292,[643.63,-121.32],[646.55,-124.85],[648.48,-127.4],null,null],
  ["structure-304","Lakeside · mapped structure 304",304,[163.32,621.63],[162.92,618.13],[162.71,614.94],null,null],
  ["structure-305","Observatory Hill · mapped structure 305",305,[482.85,-136.06],[480.96,-128.94],[479.36,-126.17],null,null],
  ["structure-307","West campus · mapped structure 307",307,[-945.61,-159.06],[-945.01,-161.15],[-946.35,-164.05],null,null],
  ["structure-308","Observatory Hill · mapped structure 308",308,[358.72,-72.38],[363.23,-72.19],[364.61,-69.3],null,null],
  ["structure-309","West campus · mapped structure 309",309,[-885.98,-188.86],[-882.34,-189.73],[-881.17,-192.71],null,null]
];
