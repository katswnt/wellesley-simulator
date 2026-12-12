import {extraordinaryGems} from './extraordinary-gems.js';
import {exteriorViews} from './exterior-views.js';

// A view starts where the photographer stands. Let someone exploring
// without directions find the card at the subject of the picture too.
// These are *additional* discovery points, not intermediate route pins.
// Keep this table independent of the deferred campus map download.
const sites={
  // Both timber walks, sampled along ways 43840572 and 43840575.
  'paintshop-pond-wetlands':{radius:5,spots:[
    [-633.4,66.1],[-644.1,69],[-651.6,71.2],[-659.2,73.5],[-666.7,75.7],
    [-674.6,80.2],[-680.5,85.8],[-685.6,93.1],[-688.8,101.3],[-692,109.6],
    [-695.2,117.8],[-698.9,123.9],[-703.2,127.7],[-709.2,131.9],[-715.1,136.1],
    [-721.1,140.3],[-727.1,144.5],[-732,149.6],[-735.4,155.2],[-738.2,160.8],
    [-791.3,112],[-797,109.8],[-802.7,107.6]
  ]},
  // The bench on any of the three piers counts, even when seated.
  'lake-waban-spoonholders':{radius:3.8,spots:[[-315.3,152.9],[-295.55,157.3],[-275.5,161.9]]},
  'daffodil-hill':{radius:10,spots:[
    [166,278],[177,267],[191,265],[206,266],[219,275],
    [173,288],[185.8,282.4],[200,281],[213,286],[225,287],
    [183,296],[196,298],[210,299],[219,300],[208,311]
  ]},
  'harris-courtyard':{radius:5,spots:[[52.2,15.3],[50.5,7],[44,12],[43,20]]},
  'betsys-garden-classroom':{radius:5,spots:[[208.13,-187.86]]},
  'mirror-pond-cherry':{radius:6,spots:[[216.5,-274],[214.84,-280.21]]},
  // The nearest two sites are just 7.50 m apart. Leave a gap between
  // their discovery areas while covering the full 3.4 m arrival cue.
  'mollys-garden':{radius:3.6,spots:[[42,-225],[46,-221],[45,-216],[50.5,-221.2],[55.2,-225.2]]},
  'woodland-labyrinth':{radius:3.7,spots:[[39.21,-237.3],[35,-237],[39,-241],[43,-238]]}
};

export const huntStops=extraordinaryGems.map(([id,name])=>({
  id,name,target:exteriorViews[id].arrival,...sites[id]
}));
