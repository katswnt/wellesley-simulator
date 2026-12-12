// Local metres, east and south. Both views of the private Italian garden
// start on College land at Tupelo Point, looking out across Lake Waban.
export const landscapeStops=[
  {id:'tupelo-point',name:'Tupelo Point',kind:'Lakeshore',arrival:[-21,434],target:[-30,460],pitch:.05,
    aliases:['woodland point','tupelo trail']},
  {id:'hunnewell-arboretum',name:'H. H. Hunnewell Arboretum',kind:'Botanic Gardens',arrival:[358.9,-197.3],target:[366.5,-174],pitch:.07,
    aliases:['hunnewell arboretum','azalea hill','ephemeral pool','the kettle','vernal pool']},
  {id:'hunnewell-topiary',name:'Hunnewell topiary overlook',kind:'View from Tupelo Point',arrival:[-18,439],target:[-128,753],pitch:-.028,
    aliases:['hunnewell gardens','italian garden','estate garden','topiary garden']}
].map(s=>({...s,x:s.arrival[0],z:s.arrival[1]}));
export function landscapeVisit(id){
  const site=landscapeStops.find(s=>s.id===id);
  return site?{arrival:site.arrival,target:site.target,name:site.name,pitch:site.pitch,comparison:true}:null;
}

// The College access map shows the shore trail south of TZE. Canopy
// obscures the last stretch. Fit the centre to open, dry ground in the
// simulator. The wide dirt tread ends short of the water.
export const tupeloTrail={name:'Tupelo Point trail',kind:'path',width:1.82,points:[
  [-109.6,345.4],[-110.2,351.8],[-108.6,358.9],[-104.2,366],[-99.9,370.3],
  [-91.4,377.6],[-79.5,382.8],[-68.6,388.6],[-56.4,395.3],[-47.3,401.4],
  [-39.1,409.2],[-34.5,417.1],[-26.8,425.9],[-21,434],[-18,439]
]};

// The OSM path still traces the closed shore. Use conservative limits on
// either side of the estate, rather than treating the lake as a loop.
export function privateShore(x,z){
  return x> -196&&x<46&&z>620&&z<864;
}
export function publicShoreWays(way){
  const name=way.name==='Lake Waban Loop Trail'?'Lake Waban shore path':way.name;
  if(!way.points.some(p=>privateShore(...p)))return [name===way.name?way:{...way,name}];
  if(way.kind==='service')return [];
  // Split a way when it leaves the accessible area. Joining its two ends
  // would invent a shortcut straight across private land.
  const runs=[];
  let points=[];
  for(const p of way.points){
    if(!privateShore(...p))points.push(p);
    else if(points.length){runs.push(points);points=[];}
  }
  runs.push(points);
  return runs.filter(p=>p.length>1).map(points=>({...way,points,name}));
}

// The Ephemeral Pool lies east of the Kettle. Trace the hollow beside the
// mown walk under Azalea Hill. Its spring extent varies from year to year.
export const poolRim=[[359,-184],[362,-187],[365.6,-183],[368,-177],[365.8,-167],
  [361,-162.8],[355.8,-164],[354.3,-169],[356,-174.5],[358.3,-177.8]];

// Mown path viewing points, in the order used on the College map.
export const arboretumWalks=[
  {id:null,name:'The Kettle',target:[338.1,-175.9]},
  {id:null,name:'Ephemeral Pool',target:[355.8,-182.9]},
  {id:null,name:'Azalea Hill',target:[389.1,-214.2]}
];

const closed={id:'closed-shore',name:'Private shoreline'};
export function nearLandscape({x,z,swimming,wading,airborne}){
  if(swimming||wading||airborne)return null;
  if(x> -208&&x<58&&z>608&&z<876)return closed;
  if(x<0&&z>410&&Math.hypot(x+21,z-434)<20)return landscapeStops[0];
  if(x>320&&x<411&&z> -237&&z< -154&&
    (Math.hypot(x-358.9,z+197.3)<20||arboretumWalks.some(p=>Math.hypot(x-p.target[0],z-p.target[1])<21)))
    return landscapeStops[1];
  return null;
}
