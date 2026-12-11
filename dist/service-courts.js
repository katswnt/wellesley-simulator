import {contains} from './campus-passages.js';
import {stoneDavisEntryPoint} from './stone-davis-site.js';
import {jewettPassagePlanter,planterFaceAtZ} from './jewett-planter-site.js';

// Exterior paving traced approximately from the 2025 orthophoto and ground views.
// Keep the shared French House drive and the two separate plant approaches local.
export const carriageCourt=[[662.9,541.2],[669.3,537.6],[683.8,538.7],[687,538.4],
  [688,548.6],[695,557],[692,560.3],[683,554.6],[674.8,555],[670.7,549.2]];
export const plantNorthApron=[[-236.7,-106.8],[-228.7,-102.2],[-221,-99],[-216,-113.4],
  [-227,-119.2],[-237,-121],[-242,-111]];
export const plantWestApron=[[-274.9,-86.8],[-253.4,-75.3],[-250.3,-81.3],[-234.1,-72.7],
  [-236.8,-66],[-245,-68],[-251,-68],[-278.8,-81.9]];
// Cedar's assessor image shows pavement at the screened porch steps; the
// 2012 street view shows its drive and forecourt. Outer boundary is estimated.
export const cedarForecourt=[[628,282],[632,276],[639.5,278.2],[641.5,280.5],
  [641,283.6],[637,286.8],[635.7,285.1],[631.6,288.3]];
// Short estimated apron at the separately photographed gabled entrance;
// its outer edge overlaps the existing mapped drive, not a new portal.
export const cedarGabledApron=[[623.43,297.84],[628.91,293.48],[625.20,288.83],[619.72,293.19]];
// The Services Building's south apron, from its wall to the drive: the July 2017
// south-drive panorama (42.2950355,-71.3140076, heading 315) shows asphalt with
// marked accessible bays up to the storefront and the walk along the wall. The
// July 2017 view from the west (42.2949632,-71.3143082, heading 345) shows a
// curbed bed of shrubs along the west block's whole south face, about 3.5 m
// deep, with asphalt from its curb to the drive. That bed and the planted bed
// east of the walk stay ground, and the apron stops just short of
// the mapped car park beyond it so the two sheets do not overlap.
export const servicesSouthApron=[[-716.6,-208.4],[-717.5,-213.7],[-696.4,-218.0],[-695.8,-212.6],
  [-693.0,-211.6],[-689.9,-213.5],[-688.1,-207.1],[-730.0,-197.4],[-729.3,-202.1],[-716.2,-204.9]];
// Shafer Hall's service court under its east wing: the September 2012 panorama
// (42.2952217,-71.3069794, heading 270) shows asphalt from the loading platform
// to the camera, a stone wall on its north side and the green door at the
// east block. The court stops at the foot of that wall; the shaded corner
// beside the east block is left as ground. The same panorama at heading 0
// shows the wall curving north round a planted bed, with the asphalt running
// on to the drive; the court follows the wall's foot (dist/yard-walls.js).
export const shaferEastCourt=[[-135.6,-230.9],[-127.0,-230.7],[-121.0,-230.5],[-118.6,-230.75],
  [-116.7,-231.45],[-115.5,-232.75],[-114.95,-234.55],[-114.75,-237.0],[-110.0,-237.8],[-112.0,-232.0],
  [-112.5,-229.5],[-114.0,-224.0],[-115.5,-220.6],[-124.5,-220.3],[-124.6,-212.7],[-135.55,-212.7],
  // Notched round Shafer's loading platform and its steps, which stand on the court (dist/yard-walls.js).
  [-135.565,-218.04],[-133.2,-218.04],[-133.2,-227.45],[-135.59,-227.45]];
// The yard north of the Davis Museum and west of Jewett: the July 2017 drive
// panorama (42.293899,-71.307037, headings 115 and 245) shows asphalt from the
// loading dock along the whole north wall, the small lot north of the drive
// with its curbed planted edge, and the strip beside Jewett's west wall. The lot
// stops at the foot of the bank to its north-east, which the photograph shows
// behind a retaining wall. The notch at the wall is the museum's raised service
// landing (davis-service-landing-site.js), which keeps its own paving. On the
// east the lot stops at the face of Jewett's loading dock and goes round the
// foot of its steps (dist/yard-walls.js), then runs along the face of the planter's
// kerb (dist/jewett-planter-site.js) from the dock to the seam under the link.
const passageSeam=planterFaceAtZ(-61.5),[,planterNorthFace,planterSouthFace]=jewettPassagePlanter.poly;
export const davisNorthYard=[[-155.9,-76.3],[-157.6,-81.0],[-160.8,-85.8],[-135.0,-77.9],[-133.0,-81.2],
  [-130.6,-83.0],[-129.4,-85.5],[-128.8,-88.8],[-124.5,-87.0],[-120.0,-86.0],[-117.0,-84.3],
  [-114.6,-83.0],[-112.57,-80.86],[-112.09,-80.71],[-112.60,-79.19],[-111.27,-78.74],[-115.15,-67.07],planterNorthFace,
  // The passage south (davisJewettPassage) meets the yard here and shares these corners.
  passageSeam,[-120.08,-61.5],[-121.5,-61.5],[-120.6,-65.3],
  [-124.78,-66.61],[-124.63,-67.60],[-128.57,-68.84],[-128.85,-67.87]];
// The car park along the Keohane Sports Center's west gable: the July 2017
// panorama (42.295482,-71.3128076, heading 82) shows asphalt with marked bays
// from the drive to a planted strip at the wall, and the apron round the
// south-west corner to the walk. The planted strip stays ground.
export const keohaneWestLot=[[-601.5,-268.5],[-588.4,-268.5],[-588.1,-241.8],[-583.4,-241.6],
  [-582.0,-232.2],[-582.0,-229.3],[-589.5,-229.0],[-593.5,-232.5],[-598.5,-237.0],[-601.5,-240.0]];
// The forecourt of the Davis Parking Facility and Campus Police, between their
// south walls and the drive and car park: the July 2017 panorama
// (42.2953479,-71.309297, heading 0) shows asphalt with hatched bays up to the
// police entrance. It stops short of the mapped car park.
export const policeForecourt=[[-333.0,-248.3],[-314.5,-251.9],[-304.0,-253.8],[-307.4,-247.9],
  [-316.9,-246.4],[-316.6,-241.6],[-332.0,-239.2],[-334.0,-246.0]];
// Fiske House's car park north of the house, off the drive from Central Street:
// the September 2012 panorama (42.2957828,-71.2997855, heading 150) shows the
// asphalt lot with parked cars to the right of the drive.
export const fiskeNorthLot=[[471.5,-288.6],[493.6,-290.0],[496.2,-276.2],[470.0,-273.2]];
// Claflin Hall's service court under the west range of Tower Court: the July 2017
// panorama from the drive past Lake House (42.2924866,-71.3097493, heading 90)
// shows asphalt from the drive to the range, a delivery truck and a compactor at
// the foot of its first bays, and a curbed bed of shrubs in front of the north
// pavilion's west face. The court runs along the range to the mapped service loop
// and back along the loop's north side to the drive; the bed and the inside of the
// loop, which no photograph shows, stay ground.
export const claflinWestCourt=[[-345.6,76.5],[-328.5,80.5],[-327.6,81.7],[-325.1,81.7],[-325.1,83.2],[-320.1,83.2],
  [-320.95,111.5],[-329.5,111.3],[-329.0,90.5],[-345.6,89.5]];
// Stone-Davis's north forecourt: the July 2017 panorama from College Road
// (42.2914762,-71.3030235, heading 180) shows the drive's asphalt running on into the
// pocket between the two fieldstone walls to the kerb of the setts and the concrete apron
// at the foot of the flight (dist/stone-davis-site.js). It starts at College Road's line and
// runs along the walls' faces (dist/yard-walls.js), round the east wall's corner onto the
// drive's edge; east of the setts it reaches the bed.
export const stoneDavisForecourtLot=[[195.4,192.0],[195.2,200.6],[195.0,203.0],[195.03,204.59],
  stoneDavisEntryPoint(9.5,11),stoneDavisEntryPoint(9.5,8),stoneDavisEntryPoint(11.46,8),[217.0,204.6],[219.0,202.0],
  [220.6,199.9],[218.3,198.0],[214.7,198.0],[208.0,196.8],[201.3,194.1]].map(([x,z])=>[+x.toFixed(2),+z.toFixed(2)]);
// The passage south of the Davis yard, between the Davis Museum and Jewett, under the
// gallery link: the July 2017 panorama from the Davis plaza (42.2936017,-71.3070099,
// heading 15) shows it paved in pale exposed-aggregate concrete from the plaza to the link,
// where the yard's asphalt begins, between the museum's raised walk
// (dist/davis-access-walk.js) and a raised planter along Jewett's wall
// (dist/jewett-planter-site.js, drawn in dist/yard-walls.js).
// The yard panorama (42.2930,-71.3068 area, heading 150) shows the same seam under the link.
export const davisJewettPassage=[[-120.08,-61.5],passageSeam,planterSouthFace,[-124.53,-47.2]];
export const passageConcrete='#b3afa4',passageConcreteEdge='#a29e94';
// The forecourt, its beds and its walls together: the footway OpenStreetMap draws across
// them to the flight stops at their edge, as the drive's service lines do at the Davis yard.
export const stoneDavisForecourtArea=[...stoneDavisForecourtLot.slice(0,4),stoneDavisEntryPoint(-9.8,8),stoneDavisEntryPoint(-9.8,3),
  stoneDavisEntryPoint(10.5,3),...stoneDavisForecourtLot.slice(6)].map(([x,z])=>[+x.toFixed(2),+z.toFixed(2)]);
export const serviceCourts=[carriageCourt,plantNorthApron,plantWestApron,cedarForecourt,cedarGabledApron,
  servicesSouthApron,shaferEastCourt,
  davisNorthYard,keohaneWestLot,policeForecourt,fiskeNorthLot,claflinWestCourt,stoneDavisForecourtLot].map(poly=>({poly})).concat(
  {poly:davisJewettPassage,color:passageConcrete,edge:passageConcreteEdge});

// OpenStreetMap maps the Davis yard's drive as two service lines that meet at a
// corner inside the yard: one up the passage between the museum and Jewett, one
// west along the museum's north wall. The July 2017 panoramas from the yard
// (42.293899,-71.307037, headings 60, 150 and 250) show one sheet of asphalt with
// painted bays and no drive edges, and the west line's ribbon would lie half over
// the kerbed bed north of the drive. The yard is drawn as a lot, so a service
// line with one end inside it is drawn only up to the yard's edge: it stops half
// a metre and a third of its half-width past where it first reaches the yard, so
// a square end that meets the edge on the slant still lies over the lot. The map
// data is unchanged.
// The Davis yard and the passage south of it are one paved run from the museum's dock to the plaza.
const davisYardAndPassage=[...davisNorthYard.slice(0,19),...davisJewettPassage.slice(2),...davisNorthYard.slice(19)];
const yardsThatStopRibbons=[{poly:davisYardAndPassage,kinds:['service']},{poly:stoneDavisForecourtArea,kinds:['footway']}];
export function stopRibbonAtYard(p){
  if(p.points.length<2)return p;
  // A way that lies wholly in a drawn yard is the yard's own paving, and is not drawn again.
  if(yardsThatStopRibbons.some(({poly,kinds})=>kinds.includes(p.kind)&&p.points.every(q=>contains(poly,...q))))return {...p,points:[]};
  const yard=yardsThatStopRibbons.find(({poly,kinds})=>kinds.includes(p.kind)&&contains(poly,...p.points[0])!==contains(poly,...p.points.at(-1)))?.poly;
  if(!yard)return p;
  const points=contains(yard,...p.points[0])?[...p.points].reverse():p.points,half=(p.width||2.3)/2;
  // Walk in from the outside end until the ribbon's cross-section first reaches the yard.
  const kept=[points[0]];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<1e-6)continue;
    const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
    for(let s=0;s<=len;s+=.05){
      const reaches=[-1,-.5,0,.5,1].some(k=>contains(yard,a[0]+ux*s-uz*k*half,a[1]+uz*s+ux*k*half));
      if(reaches){
        const stop=Math.min(len,s+.5+half/3);
        kept.push([+(a[0]+ux*stop).toFixed(2),+(a[1]+uz*stop).toFixed(2)]);
        return {...p,points:points===p.points?kept:kept.reverse()};
      }
    }
    kept.push(b);
  }
  return p;
}
