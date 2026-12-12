import {pendletonQuadWays} from './pendleton-front-site.js';
import {publicShoreWays,tupeloTrail} from './landscape-sites.js';
import {stoneDavisTreadLines} from './stone-davis-site.js';
import {slaterTreadLines} from './slater-entry-site.js';
import {acornsLawnApproach,acornsTerraceTreads} from './acorns-lakeside-site.js';
import {harrisStairBounds,harrisStairRibbon,harrisTreadLines,harrisUpperTreadLines} from './harris-stair.js';
import {towerLakeRails,towerLakeLowerStair,campusStairs} from './campus-stairs.js';
import {jewettStairPoint} from './jewett-stair-site.js';
import {wangNorthEntry} from './wang-north-entry.js';
import {stopRibbonAtYard} from './service-courts.js';
import {artsApproaches} from './arts-campus-walk.js';
import {quadResidenceWalks} from './quad-plan.js';
import {continuingEducationWalk} from './continuing-education-site.js';
import {schneiderEntryWalks} from './schneider-entry-site.js';

// Every way drawn on the ground: the mapped ways, less the yards drawn as paving of their own,
// and the short walks seen in the aerial survey. The grounds pave these, and directions follow them.
export function campusWays(geo){
  return [...pendletonQuadWays(geo.paths).map(stopRibbonAtYard),...artsApproaches,...quadResidenceWalks,continuingEducationWalk,...schneiderEntryWalks,tupeloTrail]
    .filter(p=>p.points.length>1);
}

// These survey lines describe paving, including the lower walk below Wang.
// Directions have to follow the connected level instead. Match the tie-ins
// by coordinate, independent of survey order, and leave the source ways intact.
export function routingWays(ways){
  const at=([x,z]=[],a,b)=>x===a&&z===b;
  const driveAt=(x,z)=>ways.some(w=>w.kind==='service'&&w.points.some(p=>at(p,x,z)));
  const landing=jewettStairPoint(-2,0);
  const lane=(a,b)=>(towerLakeRails[a][0][0]+towerLakeRails[b][0][0])/2;
  const east=lane(0,1),west=lane(1,2);
  return ways.flatMap(publicShoreWays).flatMap(way=>{
    const p=way.points;
    // Directions across open ground only. Leave the shoreline path at
    // its north bend, follow the contour, then face the Acorns stair.
    if(way.kind==='path'&&p.some(q=>at(q,...acornsLawnApproach[1])))
      return [way,{kind:'link',points:acornsLawnApproach}];
    // Round the northern corner of Science Center to reach the drive.
    // Cross from the end of its parking strip to the garden drive, clear
    // of the steep eastern bank. Neither crossing adds surveyed paving.
    if(way.aerialWalk==='science-north-loop'&&at(p.at(-1),216.4,-135)&&driveAt(243.2,-142.3))
      return [way,{kind:'link',points:[p.at(-1),[232,-141.5],[243.2,-142.3]]}];
    if(way.kind==='service'&&at(p.at(-1),295.1,-86.3)&&driveAt(271.6,-127.7))
      return [way,{kind:'link',points:[[271.6,-127.7],p.at(-1)]}];
    // From the south, skirt the steep cut below the garden entrance
    // before turning up between the greenhouse and Science Center.
    if(way.aerialWalk==='flora-entrance'&&at(p.at(-1),255.5,-33.3)&&driveAt(240.6,-15.6))
      return [way,{kind:'link',points:[[240.6,-15.6],[252.5,-16.5],[250,-23.5],p.at(-1)]}];
    // A grass crossing, not new paving. The direct line between the Wang
    // and Alumnae walks drops over a cut. Traverse the gentler bank west of it.
    if(way.aerialWalk==='alumnae-north'&&at(p[2],-332,-165)&&ways.some(w=>at(w.points[1],-329.3,-185.2)))
      return [way,{kind:'link',points:[[-329.3,-185.2],[-341.25,-175.25],[-336.25,-167.75],p[2]]}];
    // The upper garden turn continues through the covered Harris stair.
    if(way.kind==='footway'&&at(p.at(-3),42.3,37.1)&&at(p.at(-2),45,38.4)&&at(p.at(-1),43.3,41.8))
      return [{...way,points:p.slice(0,-2)},{...way,kind:'steps',points:p.slice(-3)}];
    if(harrisStairRibbon(way))return {...way,kind:'steps'};
    if(way.kind==='footway'&&p.length===2&&at(p[0],-172.6,-19.5)&&at(p[1],-138.2,-18)){
      // South half of the 2.2 m path, clear of the Davis facade and its collision margin.
      return {...way,points:[p[0],[-168.3,-18.71],[-142.5,-17.56],p[1]]};
    }
    // Travel down the middle of one stair lane, then turn beyond the rail.
    // Share the east lane's foot with the Lake Waban path so a visitor
    // heading east doesn't have to double back to the original junction.
    if(way.kind==='path'&&p.length===9&&at(p[3],-266.5,124.2)&&at(p[4],-264.4,138.6)&&at(p[5],-261.2,124.6)){
      return {...way,points:[...p.slice(0,4),[west,126.2],[west,138.7],p[4],[east,138.8],[east,126.2],...p.slice(5)]};
    }
    if(way.kind==='path'&&at(p.at(-2),-259.9,139)&&at(p.at(-1),-264.4,138.6)){
      const {x,z}=towerLakeLowerStair;
      const lake={...way,points:[...p.slice(0,-1),[east,138.8],p.at(-1)]};
      // Leave the turning landing through the gap in the stone posts.
      // The boathouse walk connects at the foot of this nine-riser stair.
      return [lake,{kind:'footway',points:[p.at(-1),[x,140.8],[x,z],[x,z+4.8],[x,z+6.1],[-271.6,150.5]]}];
    }
    if(way.aerialWalk==='chapel-west'&&at(p[0],56.4,184.4)&&at(p[1],55.5,187.7)){
      // Turn around the end of the west stair's center rail and join the
      // landing on its south side instead of walking through the railing.
      return [{...way,points:p.slice(1)},{kind:'footway',points:[[59,185.2],[59,188.7],p[1]]}];
    }
    if(way.kind==='footway'&&at(p[0],-323,-210.2)&&at(p.at(-1),-299.8,-175.4)){
      const {at:bridge,arrival}=wangNorthEntry;
      return [{...way,points:p.slice(0,-1)},{...way,points:[bridge(0,-4.5),bridge(0,0),arrival]}];
    }
    // Both arms of this loop cut through retaining walls at Jewett.
    if(way.kind==='footway'&&at(p[0],8.5,-45.5)&&at(p.at(-1),-62.6,-5.7)){
      const fork=p.findIndex(q=>at(q,-60.2,-15.4));
      if(fork>0)return {...way,points:p.slice(0,fork+1)};
    }
    if(way.kind==='footway'&&at(p[0],-61.1,-11.2)&&at(p.at(-1),-71,-14.1))
      return {...way,points:[p[0],landing]};
    if(way.kind==='steps'&&at(p[0],-71,-14.1)&&at(p.at(-1),-85.7,-18.8))
      return {...way,points:[landing,jewettStairPoint(12,0),p.at(-1)]};
    return way;
  });
}

// Intersect a route segment with individual flights, excluding landings.
// Work in each flight's own length and width axes. A path on a higher
// bridge is clear of the steps underneath, even at the same map coordinate.
const flights=campusStairs.flatMap(p=>p.rows.flatMap(([end,y1,count],i)=>{
  if(!count||!i)return [];
  const [start,y0]=p.rows[i-1],mid=(end+start)/2,r=(end-start+p.width)/2;
  return [{p,start,end,y0,y1,x:p.x+p.dx*mid,z:p.z+p.dz*mid,r}];
}));
// A mapped path can end before a hand-built flight. Check the actual tread
// lines on the final link too, including when leaving the landing.
function treadGroup(lines){
  const points=lines.flat(),xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  return {lines,bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
}
const treadGroups=[
  {lines:[...harrisUpperTreadLines,...harrisTreadLines],bounds:harrisStairBounds},
  treadGroup(slaterTreadLines),treadGroup(acornsTerraceTreads),treadGroup(stoneDavisTreadLines)
];
export function stairIntervals(a,b,height){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),out=[];
  const left=Math.min(a[0],b[0]),right=Math.max(a[0],b[0]),north=Math.min(a[1],b[1]),south=Math.max(a[1],b[1]);
  for(const {p,start,end,y0,y1,x,z,r} of flights){
    if(x+r<left||x-r>right||z+r<north||z-r>south)continue;
    const u=a[0]-p.x,v=a[1]-p.z,along=u*p.dx+v*p.dz,run=dx*p.dx+dz*p.dz;
    let lo=0,hi=1;
    const clip=(pos,change,l,h)=>{
      if(Math.abs(change)<1e-9)return pos>=l&&pos<=h;
      const s=(l-pos)/change,t=(h-pos)/change;
      lo=Math.max(lo,Math.min(s,t));hi=Math.min(hi,Math.max(s,t));
      return lo<hi;
    };
    if(!clip(along,run,start,end)||!clip(v*p.dx-u*p.dz,dz*p.dx-dx*p.dz,-p.width/2,p.width/2))continue;
    if((hi-lo)*len<.05)continue;
    const t=(hi+lo)/2,y=y0+(y1-y0)*(along+run*t-start)/(end-start);
    if(height&&Math.abs(height(a[0]+dx*t,a[1]+dz*t)-y)>.45)continue;
    out.push([lo,hi]);
  }
  for(const {lines,bounds:[w,n,e,s]} of treadGroups){
    if(right<w||left>e||south<n||north>s||len<=.05)continue;
    let first=Infinity,last=-Infinity;
    for(const [[x,z],[u,v]] of lines){
      const ex=u-x,ez=v-z,det=dx*ez-dz*ex;
      if(Math.abs(det)<1e-8)continue;
      const t=((x-a[0])*ez-(z-a[1])*ex)/det,h=((x-a[0])*dz-(z-a[1])*dx)/det;
      if(t<0||t>1||h<0||h>1)continue;
      first=Math.min(first,t);last=Math.max(last,t);
    }
    if(first<=last)out.push([Math.max(0,first-.1/len),Math.min(1,last+.1/len)]);
  }
  return out.sort((a,b)=>a[0]-b[0]);
}
