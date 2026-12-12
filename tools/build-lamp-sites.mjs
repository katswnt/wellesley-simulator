// Register surveyed posts, photographed verges and approximate lamps along walks.
// Run node tools/build-lamp-sites.mjs after tools/build-campus-walks.py.
// Survey and photographic sources and their different uncertainties are documented in DATA-SOURCES.md.
import {writeFileSync} from 'node:fs';
import {greenDriveAprons} from '../dist/green-drive.js';
import {kaoPoint} from '../dist/kao-site.js';
import {clappApproachHeight} from '../dist/library-and-sculpture.js';
import {roadOutline} from '../dist/road-widths.js';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance,extent,foot,Grid} from '../dist/landscape-kit.js';

const routes=new Grid(),buildings=new Grid(40),trees=new Grid(16),lamps=new Grid(20);
function expand([x,z,r,b],m){return [x-m,z-m,r+m,b+m];}
for(const b of geo.buildings)buildings.add(b,expand(extent(b.poly),45));
for(const [x,z] of geo.trees)trees.add([x,z],expand([x,z,x,z],1.1));
for(const path of geo.paths)for(let i=1;i<path.points.length;i++){
  const a=path.points[i-1],b=path.points[i];
  routes.add({a,b,width:path.width},expand(extent([a,b]),path.width/2+1));
}

const sites=[];
const minimumSeparation=15;
function add(x,z,yaw,pathId){
  x=+x.toFixed(1);z=+z.toFixed(1);
  const site=[x,z,+yaw.toFixed(2),pathId];
  sites.push(site);lamps.add(site,expand([x,z,x,z],minimumSeparation));
}
// Billings and the west side of Houghton Chapel are identifiable in the
// College's lamp photograph. The camera provides context but no survey point.
add(-248.9,-181.6,-.88,-1);
add(43,182.5,-1.31,-2);
// The town's Zeta Alpha photograph places a lantern on the verge beyond
// the right-hand wing, leaving the approach to the portico open.
add(-50.2,280.4,2.05,-3);
// James Ewing photographed a crook on the planted, cottage-side verge at
// the bend of the Kao Center's lower approach. Place its shaft relative to
// the photographed rail; the wall and rail are reconstructed, not surveyed.
// https://bensonwood.com/wp-content/uploads/2026/08/2-resized-wellesley.jpg
const kaoVerge=kaoPoint(-14.7,12.4);
const kaoRail=kaoPoint(-14.7,11.7);
add(...kaoVerge,Math.atan2(kaoRail[1]-kaoVerge[1],kaoVerge[0]-kaoRail[0]),-4);
// Houghton Chapel: a separate crook stands on the grass at the foot of the
// transept steps beside Peace Plaza. Daderot's July 2011 photograph shows its
// position relative to the steps; the 2025 state aerial locates the stair.
// Keep the shaft just outside the modeled walking surface, aiming over it.
// https://commons.wikimedia.org/wiki/File:Houghton_Memorial_Chapel_-_Wellesley_College_-_DSC09615.JPG
add(51.4,196.1,Math.PI-.26,-5);
const pathLength=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const [xmin,zmin,xmax,zmax]=geo.bounds;
function clear(x,z,own){
  if(x<xmin+4||z<zmin+4||x>xmax-4||z>zmax-4||!contains(geo.campus,x,z))return false;
  if(buildings.at(x,z).some(b=>(contains(b.poly,x,z)||edgeDistance(b.poly,x,z)<1.2)&&!b.holes?.some(h=>contains(h,x,z))))return false;
  if(geo.water.some(w=>contains(w.poly,x,z)||edgeDistance(w.poly,x,z)<1.2))return false;
  if(trees.at(x,z).some(p=>Math.hypot(x-p[0],z-p[1])<1.1))return false;
  if(lamps.at(x,z).some(p=>p!==own&&Math.hypot(x-p[0],z-p[1])<minimumSeparation))return false;
  return !routes.at(x,z).some(s=>{const p=foot(x,z,s.a,s.b);return Math.hypot(x-p[0],z-p[1])<s.width/2+.35;});
}

const spacing=30.48;
for(const source of ['mapped','model'])for(const [pathId,path] of geo.paths.entries()){
  if(path.lampRoute!==source||path.bridge)continue;
  const points=path.points,lengths=points.slice(1).map((p,i)=>pathLength(points[i],p));
  const distance=lengths.reduce((a,b)=>a+b,0);
  if(distance<8)continue;
  const count=Math.max(1,Math.round(distance/spacing));
  for(let sample=0;sample<count;sample++){
    let s=(sample+.5)*distance/count,i=0;
    while(i<lengths.length-1&&s>lengths[i])s-=lengths[i++];
    const len=lengths[i];if(!len)continue;
    const a=points[i],b=points[i+1],dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
    const cx=a[0]+dx*s,cz=a[1]+dz*s;
    // Untagged woodland trails, public streets and parking aisles have no
    // basis for campus-style lighting. Limit inferred sites to building walks
    // and the central College Road approach.
    if(source==='model'&&path.name!=='College Road'&&!path.aerialWalk&&!buildings.at(cx,cz).some(b=>edgeDistance(b.poly,cx,cz)<42))continue;
    const side=(pathId%2===0?1:-1),verge=path.width/2+1;
    let placed=false;
    // Shift a candidate off a junction, away from the building or a real tree.
    for(const slide of [0,-3,3,-6,6])for(const sign of [side,-side]){
      if(placed)break;
      const x=cx+dx*slide+dz*sign*verge,z=cz+dz*slide-dx*sign*verge;
      if(clear(x,z)){
        // The fixture arm points along local -X, toward the walked centreline.
        add(x,z,Math.atan2(dx*sign,dz*sign),pathId);placed=true;
      }
    }
  }
}
// VHB's October 2025 survey (sheet SV001, PDF page 12) and Offshoots' L101
// show the same five existing poles. These are centers of the marked circles,
// in PDF points from the upper left of SV001. The scale is 1 inch = 20 ft.
// Twenty-seven parking stripes registered the check fit; thirteen withheld
// endpoints differed by a median 0.10 m, P90 1.25 m. The final transform uses
// all forty. The shafts are approximate to 1–2 m in campus coordinates.
// https://wellesleyma.gov/DocumentCenter/View/50561#page=12
// Yaw is illustrative. Four heads face a nearby mapped verge. The remote
// east shaft keeps neutral yaw because its adjacent walk is absent from OSM.
const dowerPosts=[
  [766.62,1210.26,.66],[632.58,912.06,-2.66],[1595.34,353.58,0],
  [445.26,533.82,-2.65],[923.94,576.06,-2.56]
].map(([u,v,yaw])=>[
  +(265.2623245+.0846666180*u-.0000907539*v).toFixed(1),
  +(177.49580205+.0000907539*u+.0846666180*v).toFixed(1),
  yaw,-6
]);

// Filter the generated layout after positioning it so adding a survey point
// cannot displace other lamps down a path. Preserve photographed verges.
// The hand-built Clapp ramp and forecourt are not mapped ways, so a verge
// beside the front walk can land on them: keep the plinth off that paving.
const onClappApproach=(x,z)=>[[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]].some(([dx,dz])=>clappApproachHeight(()=>0,x+dx,z+dz)!==null);
const visible=sites.filter(([x,z,,source])=>
  !greenDriveAprons.some(poly=>contains(poly,x,z))&&(source<0||!onClappApproach(x,z))&&
  (source<0||!dowerPosts.some(([px,pz])=>Math.hypot(px-x,pz-z)<minimumSeparation))
);
// Preserve the published verge on path 111 and Tower Court's stair adjustment
// (e66b623) when rebuilding. Only apply these to the original candidate sites.
for(const site of visible){
  const [x,z,,source]=site;
  if(source===111&&x===145.8&&z===196.8)site.splice(0,3,143.9,193,2.03);
  if(source===232&&x===-266.7&&z===135.7)site[0]=-268.1;
}
// Keep the original candidate order and the 15 m exclusion. Only move inferred
// plinths covered by the wider College Road. Never move a surveyed or photographed
// lamp or the next candidate down the street to make a new site possible.
const road=roadOutline(geo.paths.find(path=>path.name==='College Road'));
const offRoad=(x,z)=>!contains(road,x,z)&&edgeDistance(road,x,z)>.64;
if(road)for(const site of visible){
  const [x,z,yaw,source]=site;
  if(source<0||offRoad(x,z))continue;
  const dx=Math.cos(yaw),dz=-Math.sin(yaw);
  let moved=false;
  for(const slide of [0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6]){
    for(const step of [1,2,3,4,5,6,7,8,9,10,-13,-14,-15,-16,-17,-18,-19,-20]){
      const u=+(x+dx*step*.5-dz*slide).toFixed(1),v=+(z+dz*step*.5+dx*slide).toFixed(1);
      if(!offRoad(u,v)||!clear(u,v,site))continue;
      if([...visible,...dowerPosts].some(s=>s!==site&&Math.hypot(s[0]-u,s[1]-v)<minimumSeparation))continue;
      site[0]=u;site[1]=v;if(step<0)site[2]=+(yaw+Math.PI).toFixed(2);moved=true;break;
    }
    if(moved)break;
  }
  if(!moved)throw new Error('Review lamp beside College Road at '+[x,z]);
}
// Reviewed adjustments from a full plinth check against the finished campus
// triangles, car parks, stair and Global Flora plans. Each row is the source
// way, previous x and z, and clear verge x and z. Apply them last to keep the
// placement sequence independent of rendering and of this generated module.
// A changed source should trigger review, never move the next post instead.
const vergeAdjustments=[
  [248,-32.6,23.9,-32.9,23.5],[248,-7.2,11.6,-7.6,11.3],
  [248,4.2,-16,3.7,-16.2],[248,8.9,-47.7,9,-48.5],
  [248,39.4,-42.9,40.4,-43.3],[250,-52.1,-15.6,-52,-15.8],
  [250,-17.7,-5.7,-17.6,-5.9],[73,-96.8,-117.7,-97.1,-117.8],
  [123,-270.3,-274.4,-270.1,-274.3],[124,-307.8,-194.7,-307.9,-194.9],
  [135,-989.9,-167.8,-990,-167.6],[135,-958.3,-170.7,-958.3,-170.5],
  [135,-928.1,-178.7,-928,-178.5],[135,-899.3,-190,-899.2,-189.8],
  [135,-873.8,-184.4,-874,-184.2],[135,-861.3,-157.1,-861.5,-157],
  [149,-405.3,4.5,-405.2,4.3],[157,-10.1,192.9,-10.3,192.9],
  [190,571.6,-238.9,568.8,-236.8],[227,214.7,201.4,218.4,204.4],
  [249,-36.8,7.6,-36.7,7.4],[249,-65.7,-1.1,-65.9,-1.1],
  [249,-51.7,25.2,-51.8,25.4],[254,-68.5,-17.5,-69.5,-17.8],
  [256,-131.2,-34.7,-131.9,-34.9],[263,-295.8,59.6,-295.6,59.6],
  [259,-50.3,-73.5,-50.3,-74.1], // Pendleton West’s Quad walk
  [405,-303.6,116,-304.1,115.5],[469,175.8,-113.7,175.9,-113.4],
];
for(const [id,x,z,u,v] of vergeAdjustments){
  const site=visible.find(s=>s[3]===id&&s[0]===x&&s[1]===z);
  if(!site||!clear(u,v,site)||[...visible,...dowerPosts].some(s=>s!==site&&Math.hypot(s[0]-u,s[1]-v)<minimumSeparation))
    throw new Error('Review lamp verge on way '+id+' at '+[x,z]);
  site[0]=u;site[1]=v;
}
const header=`// Local x, z, illustrative yaw and source: path index, photo verge −1…−5, or
// Dower survey −6 with the fifth field documenting evidence for each shaft.
// Generated by tools/build-lamp-sites.mjs. See DATA-SOURCES.md.
const dowerPostEvidence={
  position:'surveyed',surveyDate:'2025-10',uncertaintyMetres:[1,2],
  head:'illustrative campus crook',yaw:'illustrative'
};
export const lanternSites=[
`;
const rows=visible.map(site=>'  '+JSON.stringify(site));
for(const site of dowerPosts)rows.push('  ['+site.join(',')+',dowerPostEvidence]');
writeFileSync(process.argv[2]??new URL('../dist/lantern-sites.js',import.meta.url),header+rows.join(',\n')+'\n];\n');
console.log('Lanterns',rows.length,'including',dowerPosts.length,'surveyed shafts and',visible.filter(p=>p[3]>=0&&geo.paths[p[3]].lampRoute==='mapped').length,'on OSM lit routes');
