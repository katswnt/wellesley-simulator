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
  return [...geo.paths.map(stopRibbonAtYard),...artsApproaches,...quadResidenceWalks,continuingEducationWalk,...schneiderEntryWalks]
    .filter(p=>p.points.length>1);
}

// These survey lines describe paving, including the lower walk below Wang.
// Directions have to follow the connected level instead. Match the tie-ins
// by coordinate, independent of survey order, and leave the source ways intact.
export function routingWays(ways){
  const at=([x,z]=[],a,b)=>x===a&&z===b;
  const landing=jewettStairPoint(-2,0);
  return ways.flatMap(way=>{
    const p=way.points;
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
