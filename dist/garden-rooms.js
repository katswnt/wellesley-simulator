const guide='https://www1.wellesley.edu/sites/default/files/assets/departments/alumnae/files/global_flora_2021_.pdf';
const architecture='https://www.kvarch.net/projects/wellesley-college-global-flora';
const photographs='https://www.holcimfoundation.org/media/news/projects/a-temple-of-biodiversity';
const common={buildingId:'global-flora',kind:'conservatory',evidence:'published-room',accuracy:'illustrative',
  basis:'Wellesley’s 2021 photographic tour and the architects’ drawings document the public route and collections. Ramp elevations, individual plant locations, furnishings and mural details are approximate.'};
export const gardenRooms=[
  {id:'global-flora-wet',name:'Wet Biome',features:['palms','tree-fern','bromeliads','slipper-orchids','canopy-bridge','mezzanine','mangrove-tank','paludarium','Gilboa fossil stump'],
    description:'Follow the high path beside the planted masonry wall to the bridge and mezzanine. The lower walk passes tree ferns, palms, slipper orchids and aquatic collections. Wellesley also exhibits a 380-million-year-old fossil tree stump from Gilboa, New York.',source:guide+'#page=15',sources:[guide+'#page=17',guide+'#page=18',architecture]},
  {id:'global-flora-dry',name:'Dry Biome',features:['rosette-succulents','rock-garden','switchback','dragon-tree','lithops','planting-benches'],
    description:'The dry-biome ramp doubles back between raised beds on its way to the southern planting benches. Look for the forked crown of the dragon tree and for tiny paired Lithops leaves in gravel beside larger succulent rosettes.',source:guide+'#page=13',sources:[guide+'#page=14',photographs,architecture]},
  {id:'global-flora-camellia',name:'Durant Camellia Pavilion',features:['camellia','curved-bench','visitor-link','botanical-models'],
    description:'Henry and Pauline Durant donated this camellia in the 1870s. Its pavilion was built around it, with indirect daylight and a curved bench. The visitor link holds restored botanical teaching models and a mural by David Teng Olsen and his students.',source:guide+'#page=12',sources:[guide+'#page=11',architecture]}
].map(room=>({...common,...room}));
