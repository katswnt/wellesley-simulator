import {classColour} from './class-colours.js';

// The key is the Paulson inventory's original ObjectID, stored with each
// matched LiDAR crown. The live ArcGIS layer uses ObjectId2 for record links.
// Final columns are the simulator stone's bearing in degrees and distance
// from the stem. The inventory gives a tree location, not a stone survey.
const records={
  125:[125,1890,'Oak','Acorns House',345,1.32],
  76:[6,1899,'Horse chestnut','Severance Green',255,1.13],
  121:[121,1905,'Cucumber magnolia','Severance Hill',300,1.16],
  4:[10,1914,'Purple beech','Longfellow Pond',150,1.33],
  128:[128,1919,'Japanese larch','Munger Hall',105,1.21],
  43:[15,1926,'Scarlet oak','Houghton Chapel hillside',270,1.33],
  91:[26,1940,'American beech','Science Center walk',15,.9],
  // Neither 1945 crown is drawn in the walk. Keep the atlas references.
  116:[116,1945,'American beech','Science Center'],
  35:[30,1945,'Oak','Bates walk'],
  42:[33,1948,'Scarlet oak','Houghton Chapel stairs',270,1.32],
  70:[34,1949,'Scarlet oak','Green Hall',45,1.44],
  52:[37,1952,'Red maple','Lake Waban',300,1.52],
  40:[50,1966,'Purple beech','Science Center walk',225,.9],
  65:[55,1971,'Tulip tree','Munger Meadow',300,1.31],
  26:[58,1975,'American yellowwood','College Club walk',225,.98],
  98:[98,2000,'Black tupelo','Paramecium Pond walk',225,1.24],
  23:[78,2002,'Douglas fir','Stone-Davis Hall',345,.9]
};
export function classTreeRecord(id){
  const data=records[id];
  if(!data)return null;
  const [record,year,species,location,angle,distance]=data;
  return {record,year,species,location,angle,distance,colour:classColour(year),
    visitUrl:distance?'?classTree='+year:null};
}

// Only existing stems. The Green Hall crown is fitted back from the walk
// when the grounds are built. Its stone follows that same shift.
const cache=new WeakMap();
export function classTrees(geo){
  if(cache.has(geo))return cache.get(geo);
  const sites=[];
  for(const [index,[source,id,taxon]] of Object.entries(geo.treeInventory??{})){
    if(source!=='class')continue;
    const info=classTreeRecord(id);
    if(!info?.distance)continue;
    const [x,z,height]=geo.trees[index];
    const stem=[x,id===70?z-.9:z],angle=info.angle*Math.PI/180;
    const dx=Math.sin(angle),dz=Math.cos(angle);
    const point=d=>[stem[0]+dx*d,stem[1]+dz*d];
    const marker=point(info.distance);
    const target=point(info.distance+.7);
    // On Severance Hill, approach across the slope from the south. A
    // straight shortcut from the north climbs a bank steeper than 1 in 2.
    const bend=info.year===1899?[-177,100.5]:info.year===1905?[-177,108]:null;
    const approach=bend?[[-166.1,23.4],bend,target]:null;
    sites.push({...info,id,stem,marker,dx,dz,height,taxon:geo.treeTaxa[taxon],
      target,approach,arrival:point(3.7),name:'Class of '+info.year+' tree'});
  }
  sites.sort((a,b)=>a.year-b.year);
  cache.set(geo,sites);return sites;
}

export function nearbyClassTree(geo,x,z){
  let nearest=null,distance=4.25;
  for(const tree of classTrees(geo)){
    const d=Math.hypot(tree.marker[0]-x,tree.marker[1]-z);
    if(d<distance){nearest=tree;distance=d;}
  }
  return nearest;
}
