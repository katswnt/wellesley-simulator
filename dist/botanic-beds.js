import {chapelDellPlanting} from './chapel-dell-site.js';
import {studyPoint,studyMid} from './child-study-entry-site.js';
import {continuingEducationPoint} from './continuing-education-site.js';
import {ridgewayEntry,ridgewayPoint} from './ridgeway-entry-site.js';
import {distributionFrontPoint} from './distribution-front-site.js';

// Original planting masses in local metres. The state aerial locates the
// teaching garden islands and paths. The College's guides identify each
// collection. Individual plants and flowering dates are illustrative.
export const botanicCollections=[
  {id:'edible',name:'Edible Ecosystem Teaching Garden',x:193,z:-194,arrival:[195.5,-208.22],target:[194,-194]},
  {id:'creighton',name:'Creighton Educational Garden',x:326,z:-82,arrival:[326.4,-75.9],target:[324,-83]},
  {id:'mirror',name:'Mirror Pond shrub collections',x:191,z:-274},
  {id:'molly',name:'Molly’s Garden',x:45,z:-215},
  {id:'azalea',name:'Rhododendron Dell',x:345,z:-210},
  {id:'bog',name:'Bog Garden',x:75,z:-179},
  {id:'pool',name:'Ephemeral Pool',x:361,z:-174},
  {id:'hill',name:'Azalea Hill',x:390,z:-209}
];

// WCBG’s public 2022 outdoor inventory, feature 753, records a 23-inch
// trunk. The 2021 laser returns and the College's photographs inform the
// model's approximate height and spread. This is distinct from the nearby
// taller, inventory-matched ginkgo in the campus-wide canopy.
export const mirrorPondCherry={
  id:'mirror-pond-cherry',name:'Shidare-Yoshino weeping cherry',x:214.84,z:-280.21,
  trunkDiameter:.584,height:5.9,radius:5.35,
  source:'https://services1.arcgis.com/rYdMz5wrhDgWXPFk/arcgis/rest/services/WCBG_Map_26Oct2022_WFL1/FeatureServer/2/753',
  photoPage:'https://storymaps.arcgis.com/stories/f68a522666724cf4ae3e6e9e23b5b7eb'
};

// x, z, east/west radius, north/south radius, rotation (degrees).
// Fruit woodland beds follow the pale circulation paths in the state image.
// The other collections have generalized planting masses within their bounds.
const beds={
  edible:[
    ['orchard',184,-209.6,4.9,2.6,-26],['herbs',191.5,-211.6,3.7,1.75,43],
    ['edibles',189.6,-207.3,2.6,4.0,15],['flowers',194.5,-206.4,1.35,2.7,-36],
    ['herbs',193.1,-202.8,2.3,3.25,38],['flowers',196.6,-202.0,1.8,1.25,48],
    ['berries',186.9,-200.5,2.6,3.55,-14],['herbs',190.9,-196.9,1.75,3.4,29],
    ['flowers',196.4,-194.7,1.6,4.03,22],['berries',201.5,-195.1,1.86,3.55,-22],
    ['herbs',199.1,-188.6,1.2,1.45,-18],['flowers',194.4,-184.5,1.2,2.66,10],
    ['edibles',200.0,-181.24,2.3,3.35,22],['berries',185.6,-186.1,2.9,5.0,-7],
    ['native',213.9,-185.9,1.8,3.65,-22],['flowers',213.0,-192.5,2.2,2.5,11],
    ['herbs',212.9,-181.3,2.35,1.56,-18],['orchard',177.3,-195.6,3.5,5.6,-15],['flowers',204.55,-191.05,1.25,2.85,-20]
  ],
  creighton:[
    ['pollinator',314.5,-81.3,4.5,4.0,-12],['pollinator',308.2,-85.7,3.1,4.4,-30],
    ['conifers',322.9,-81.4,3.0,3.25,22],['conifers',328.0,-82.8,3.7,3.1,-17],
    ['juniper',334.0,-85.2,3.5,2.2,-19],['conifers',340.1,-88.7,2.93,2.31,3],
    ['juniper',346.2,-91.3,1.5,1.6,-19]
  ],
  mirror:[
    ['hydrangea',167.0,-271.1,3.8,1.9,-11],['hydrangea',174.5,-271.5,3.1,1.60,-8],
    ['deutzia',184.8,-272.8,3.8,2.0,-17],['smoke',193,-274.3,3.7,2.2,-18],
    ['holly',229.15,-288.2,3.1,3.4,-18],['holly',236.6,-283.6,3.4,2.4,36],
    ['native',205.15,-266.1,2.6,2.0,-18],['native',214.5,-276.1,2.4,1.8,26]
  ],
  molly:[
    ['perennial',44.8,-216.8,2.9,2.3,-25],['perennial',50.5,-221.2,4.9,2.4,-35],
    ['perennial',55.2,-225.2,2.15,3.0,39],['native',48.5,-231.4,3.8,2.3,19]
  ],
  azalea:[
    ['rhododendron',328,-211.1,5.1,4.0,-12],['rhododendron',341.4,-211.7,5.46,3.3,5],
    ['rhododendron',354.7,-207.0,5.9,3.5,18],['rhododendron',365,-202.2,3.8,2.55,-20],
    ['azalea',375.6,-218.2,5.6,4.1,-9],['azalea',387.3,-226.0,5.0,4.6,28],
    ['azalea',401,-224.3,6.0,3.6,20]
  ],
  bog:[['wetland',75.7,-179.0,2.05,1.96,-28]]
};
function plantingBeds(groups){
  return Object.entries(groups).flatMap(([collection,rows])=>rows.map(([kind,x,z,rx,rz,angle],i)=>{
    const a=angle*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a),phase=i*.8;
    const poly=Array.from({length:18},(_,j)=>{
      const b=j*Math.PI/9,r=1+.08*Math.sin(3*b+phase)+.035*Math.cos(5*b-phase);
      const u=rx*r*Math.cos(b),v=rz*r*Math.sin(b);
      return [x+u*cos-v*sin,z+u*sin+v*cos];
    });
    return {collection,kind,x,z,rx,rz,angle:a,poly};
  }));
}

export const botanicBeds=plantingBeds(beds);

// Leave the open grass on the west side of the walk. Wetland plants
// follow the contour at the edge of the seasonal depression.
export const arboretumBeds=plantingBeds({
  pool:[
    ['wetland',361.3,-185.4,2.7,1.23,-14],['wetland',365.5,-181.6,3.7,1.25,63],
    ['wetland',366.7,-176.7,3.25,1.4,103],['strappyLeaves',359,-180,2.55,.84,98],
    ['wetland',355.1,-171.7,2.35,.91,105],['wetland',357.4,-165.4,3.42,1.1,-25],
    ['wetland',364.1,-166.9,2.84,.94,114],['native',371.6,-173.1,3.6,2.5,118],
    ['native',370.4,-186.3,3.46,2.38,52]
  ],
  hill:[
    ['azalea',366.5,-196,2.46,1.6,-47],['azalea',370.7,-200.3,3.65,2.3,-34],
    ['azalea',376,-204.5,3.8,2.37,-42],['azalea',383.5,-206.6,5.6,3.27,-38],
    ['rhododendron',395.5,-213.9,4.8,3.31,-25],['azalea',401,-217.1,4.2,2.72,-50]
  ]
});

// Beds follow the visible masses in the approach photographs. Their individual
// stems and the spread behind the photographed bank are approximate.
export const approachBeds=plantingBeds({
  'Founders Dell':[
    ['rhododendron',-51,71.1,5.2,2.0,22],['rhododendron',-42,74.3,6,2.1,24],
    ['rhododendron',-33,78.0,5.7,2.4,22],['rhododendron',-24,82.2,5.5,2,22],
    ['rhododendron',-16,86.5,5.4,2.15,25],['rhododendron',-42.3,79.2,3.8,1.7,20],
    ['rhododendron',-27.5,84.6,4.9,1.6,19]
  ],
  // Rounded masses frame the photographed steps; species are not resolved.
  'Wellesley Community Children’s Center':[
    ['leafyShrub',526.9,-199.2,1.1,.8,0],
    ['leafyShrub',537.4,-199.2,1.1,.8,0]
  ],
  'Child Study Center':[
    ['leafyShrub',...studyPoint(-1.5,1.7),1.1,.9,0],
    ['leafyShrub',...studyPoint(2*studyMid+1.5,1.7),1.1,.9,0]
  ],
  'Continuing Education':[
    ['leafyShrub',...continuingEducationPoint(.18,3.85),1.16,1.60,-28],
    ['leafyShrub',...continuingEducationPoint(4.53,3.67),1.17,1.61,-28],
    ['floweringShrub',...continuingEducationPoint(-2.14,3.75),1.95,1.25,-28],
    ['floweringShrub',...continuingEducationPoint(6.76,3.82),1.92,1.26,-28]
  ],
  // Two planted pockets along the west row's public walk, July 2017.
  'Weston west':[
    ['leafyShrub',579.61,-144.62,1.65,.65,14],
    ['leafyShrub',596.13,-140.59,1.65,.65,14]
  ],
  // July 2022 Norfolk Terrace view: low foundation planting and shrubs
  // beside the recessed porch. The stair, rails and approach stay open.
  'Ridgeway Apartments':[
    ['leafyShrub',737.75,-19.12,5.0,.85,-48],
    ['leafyShrub',751.0,-33.57,5.0,.85,-48],
    ['leafyShrub',...ridgewayPoint(.65,5.7),.75,1.0,-48],
    ['leafyShrub',...ridgewayPoint(ridgewayEntry.width-.65,5.7),.75,1.0,-48]
  ],
  // Foundation shrubs at the east door, paired masses around the west stair.
  // The leafy ground photographs establish their position and approximate spread.
  'Houghton Chapel':[
    ['leafyShrub',93.12,204.60,2.2,1.05,109],
    ['leafyShrub',55.30,189.80,2.8,1.4,19],
    ['leafyShrub',58.10,181.98,2.8,1.4,19]
  ],
  // Low leafy understory at the wooded side of the Cedar drive (2012 view).
  // Its exact species and individual plant positions are not resolved.
  'Cedar Lodge':[
    ['leafyShrub',644.9,277.7,1.6,.9,-30],
    ['leafyShrub',645.8,284.1,1.5,.9,-30]
  ],
  // The west ground photos show a low flowering border by the plaza edge.
  'Houghton Peace Plaza':[
    ['flowers',58.95,203.66,.64,1.12,23],
    ['floweringShrub',60.6,205.10,1.12,1.06,19]
  ],
  // Owner's winter view shows loose understory on the west bank of the lake stair.
  // Patches stay outside the stair and its lower turning landing.
  'Tower lake bank':[
    ['leafyShrub',-270.2,129.9,1.05,1.25,15],
    ['leafyShrub',-271.1,132.4,1.35,1.25,-20],
    ['leafyShrub',-270.3,135.2,1.05,1.5,12],
    ['leafyShrub',-271.5,137.5,1.30,1.05,-25]
  ],
  'Founders west stair':[
    ['westNeedles',-68.98,69.73,4.05,1.63,-52],
    ['westNeedles',-65.01,72.15,4.15,1.74,-51],
    ['westNeedles',-65.15,66.43,2.62,1.54,-31],
    ['westNeedles',-62.58,69.14,2.56,1.57,-33],
    ['rhododendron',-61.88,65.79,2.48,2.10,-41],
    ['rhododendron',-62.27,71.09,2.65,1.66,-26]
  ],
  // NIOST and Town driveway photographs show low masses beside the porch
  // and the front bay; individual plants and species are approximate.
  'Waban House':[
    ['leafyShrub',230.8,733.0,1.05,.8,12],
    ['leafyShrub',231.3,739.7,1.2,1.0,-20],
    ['leafyShrub',231.5,742.2,1.2,1.1,8],
    ['leafyShrub',232.2,745.0,1.2,1.1,20],
    ['leafyShrub',235.1,748.4,1.35,.85,-10],
    ['leafyShrub',238.0,748.6,1.25,.85,8]
  ],
  // Near-door shrub and low wall-side strip in the College road photograph.
  'Distribution Center': [
    ['leafyShrub',...distributionFrontPoint(6.8,.8),1.25,.58,-14],
    ['leafyShrub',...distributionFrontPoint(14,.55),3.8,.34,-14]
  ],
  // The two 2017 views locate a mulched inside wedge and a lower bed
  // below the projecting crown. Keep the grass shoulder beside the lane.
  [chapelDellPlanting]: [
    ['leafyShrub',13.35,107.1,2.35,3.15,25],
    ['floweringShrub',14.45,105.15,1.04,2.28,8],
    ['strappyLeaves',15.0,109.55,.83,1.85,-36],
    ['leafyShrub',20.1,106.45,1.65,1.76,10],
    ['strappyLeaves',19.21,110.26,1.05,1.72,21]
  ],
  'Tupelo Point':[
    ['native',-49,406.4,4.8,2.3,42],['strappyLeaves',-37.8,418,3.9,1.45,48],
    ['native',-31,415.4,3.1,1.94,50],['native',-20.15,425.9,2.91,1.1,41],
    ['wetland',-28.2,436.4,3.8,1.1,34],['strappyLeaves',-26,432,2.7,1.1,59],
    ['wetland',-13,438.2,3.04,1.1,92],['wetland',-15,443.4,1.45,.56,-35]
  ],
});
