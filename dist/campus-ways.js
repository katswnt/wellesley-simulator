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
