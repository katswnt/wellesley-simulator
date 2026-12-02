// Street-level views of the simulator, also used as the fallbacks on devices
// that can run the walking map but cannot render the outdoor 3D world.
export const exteriorViews={
  'alumnae-valley-marsh':{name:'Alumnae Valley cattail marsh',mapZoom:1.55,arrival:[-323.4,-54.9],target:[-351,-56],pitch:-.035},
  'paintshop-pond-wetlands':{name:'Paintshop Pond Wetlands',mapZoom:1.45,arrival:[-637.0,67.07],target:[-658.9,73.4],pitch:.055},
  'lake-waban-spoonholders':{name:'Lake Waban Spoonholders',mapZoom:1.45,arrival:[-291.7,155.45],target:[-295.68,158.17],pitch:.12},
  'daffodil-hill':{name:'Daffodil Hill',mapZoom:1.45,arrival:[183.3,307.45],target:[185.8,282.4],pitch:.095},
  'stone-davis-rotundas':{name:'Stone–Davis dining rotundas',arrival:[241,194],target:[236,213],pitch:-.07},
  'butler-lakefront':{name:'Butler Boathouse from the south pier',light:'dusk',arrival:[-426.33,95.94],target:[-412.72,76],pitch:-.029},
  'whitin-house-2023':{name:'Whitin House in spring 2023',historicalWhitinHouse:true,arrival:[242.1,-146.7],target:[254.1,-154.5],pitch:-.185},
  'whitin-house-site':{name:'The present-day Whitin House garden site',arrival:[245.05,-144.12],target:[257.6,-161.4],pitch:.025},
  'science-center-exterior':{name:'Science Center timber entrance from the north',arrival:[262,-127],target:[250,-115],pitch:-.143},
  'betsys-garden-classroom':{name:'Betsy’s Garden Classroom',kind:'garden',mapZoom:2.8,arrival:[206.1,-194.6],target:[209.5,-186.7],pitch:.13},
  'mollys-garden':{name:'Molly’s Garden',kind:'garden',mapZoom:2.6,arrival:[39,-229.8],target:[47.2,-220.0],pitch:.12},
  'woodland-labyrinth':{name:'Woodland labyrinth in the 2020 tour',kind:'garden',historicalLabyrinth:true,mapZoom:3,arrival:[46.6,-234.6],target:[39.21,-237.3],pitch:.20},
  'botanic-gardens':{name:'The walled teaching garden',kind:'garden',mapZoom:2.2,arrival:[198.7,-204.4],target:[195.8,-200.9],pitch:.11},
  'mirror-pond-cherry':{name:'The weeping cherry beside Mirror Pond',kind:'garden',mapZoom:2.2,arrival:[218.1,-267.63],target:[214.84,-280.21],pitch:.070},
  'longfellow-fountain':{name:'Longfellow Fountain at Clapp Library',arrival:[-149.34,174.62],target:[-135.86,165.60],pitch:-.05968},
  'science-lab-court':{name:'Science Center east laboratory court',arrival:[300,-84],target:[258.5,-85.0641],pitch:-.0864},
  'tower-court-drive':{name:'Tower Court carriage entrance and two-faced figure',arrival:[-276.52,26.70],target:[-269.90,35.70],pitch:-.13515},
  'green-hall-drive':{name:'The drive behind Green Hall',arrival:[60.2,20.8],target:[68.75,2.71],pitch:-.06},
  'harris-courtyard-arch':{name:'Harris Courtyard through the eastern arch',kind:'courtyard',mapZoom:2.2,arrival:[70.65,-1.4],target:[61.8,14.8],pitch:.018},
  'harris-courtyard':{name:'Inside Harris Courtyard',kind:'courtyard',mapZoom:2.2,arrival:[49.9,23.5],target:[50.5,7],pitch:.045},
  'clapp-library-front':{name:'Clapp Library’s portico',arrival:[-52.53,145.87],target:[-59.88,161.98],pitch:-.235},
  'global-flora-exterior':{name:'Global Flora from the courtyard',arrival:[294,-55],target:[289,-37],pitch:-.14},
  'whitin-exterior':{name:'Whitin Observatory from the northwest',arrival:[211.8,-217.5],target:[228.2,-210.2],pitch:-.10},
  'hazard-quad-gate':{name:'Cazenove–Pomeroy gate from Central Street',arrival:[-183.964,-324.049],target:[-183.385,-293.579],pitch:-.066},
  'beebe-college-road':{name:'Beebe Hall from College Road',arrival:[-254.6,-180.5],target:[-222.5,-205.5],pitch:-.23},
  'bates-persephone':{name:'Persephone outside Bates Hall',arrival:[450.5,163],target:[444,155],pitch:-.06},
  'bates-persephone-side':{name:'Persephone beside Bates Hall',arrival:[438,161.5],target:[444,155],pitch:-.06},
  'bates-persephone-close':{name:'Persephone stone detail',arrival:[447.5,159.2],target:[444,155],pitch:-.06},
  'founders-hall-entry':{name:'Founders Hall entrance',buildingId:'founders-hall',arrival:[-12.36,46.45],target:[-15.19,54.17],pitch:-.26},
  'shakespeare-house':{name:'Shakespeare Society House',arrival:[-186.90,-10.43],target:[-204.93,-19.04],pitch:-.09},
  'tze-house':{name:'Tau Zeta Epsilon House',arrival:[-114.33,345.43],target:[-93.99,348.92],pitch:-.065}
};

// This outdoor destination begins a marked walk in both renderers.
export const davisWalkId='davis-to-lulu';
