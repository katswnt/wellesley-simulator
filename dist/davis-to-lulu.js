import {davisWangWalk} from './arts-campus-walk.js';
import {createWalkingTrail} from './walking-trail.js';

export const davisToLulu={
  departure:{arrival:davisWangWalk[0],target:davisWangWalk[1],pitch:-.045},
  trail:createWalkingTrail(davisWangWalk,[
    {to:[-175.7,-46.4],onFoot:true,text:'Descend the steps under the Davis–Collins bridge.'},
    {to:[-162.1,-98.3],text:'Turn right and follow the drive behind Davis.'},
    {to:[-208.8,-129.52],text:'Turn left onto the College Road sidewalk.'},
    {to:[-213.55,-126.02],text:'Bear left toward Lulu’s entrance bridge.'},
    {to:davisWangWalk.at(-1),text:'Cross the bridge to Lulu’s east entrance.'}
  ])
};
