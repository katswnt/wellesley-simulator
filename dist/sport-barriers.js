import {Grid} from './landscape-kit.js';
import {golfCourse} from './golf-course.js';
import {flagstick} from './golf-course-3d.js';
import {sportGrounds} from './sport-grounds.js';
import {fenceRuns} from './sport-ground-site.js';
import {fenceHeight,goalSites,netLine,soccer} from './sport-courts.js';

// What stands on the sport grounds and stops a walker: the court fences, the tennis
// nets, the soccer goals and the flagsticks. Each is a line or a post on the plan the
// courts are drawn from, so a gate drawn in a fence is a gate here.
// A thin thing is given the walker's own clearance to either side. That is also wider
// than the longest stride or turn of the pedals in one frame, so nothing carries across it.
export const barrierReach=.35,flagReach=.3;
// A net is lower than a jump is high. It stops a walker as if it stood above one:
// whoever came down on the line of the net would be held inside it.
const netStop=1.6,walkerHeight=1.7;
const things=new Grid(24);
function rail(a,b,top) {
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),r=barrierReach;
  things.add({a,ux:(b[0]-a[0])/length,uz:(b[1]-a[1])/length,length,top},
    [Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r]);
}
function post(a,top,radius) {
  things.add({a,radius,top},[a[0]-radius,a[1]-radius,a[0]+radius,a[1]+radius]);
}
for(const {poly} of sportGrounds.fences) {
  // A run ends square at a gate, to leave the whole opening. A corner is closed by a post.
  for(const [a,b] of fenceRuns(poly))rail(a,b,fenceHeight);
  for(const corner of poly)post(corner,fenceHeight,barrierReach);
}
for(const {poly} of sportGrounds.courts)rail(...netLine(poly),netStop);
for(const {poly} of sportGrounds.pitches.filter(pitch=>pitch.sport==='soccer'))for(const {mouth,back} of goalSites(poly)) {
  // The net slopes from the crossbar to the ground. It stops a walker where it comes down to head height.
  const part=1-walkerHeight/soccer.goalHeight+barrierReach/soccer.goalDepth;
  const stop=mouth.map((p,i)=>[p[0]+(back[i][0]-p[0])*part,p[1]+(back[i][1]-p[1])*part]);
  rail(mouth[0],back[0],soccer.goalHeight);rail(mouth[1],back[1],soccer.goalHeight);rail(stop[0],stop[1],soccer.goalHeight);
}
for(const green of golfCourse.greens)if(green.flag)post(green.flag,flagstick.height,flagReach);

// feet is the height of the walker's feet and ground the height of the land. Without
// them the barrier stands at every height, as it does for a place to arrive at.
export function sportBarrier(x,z,feet=-Infinity,ground) {
  for(const {a,ux,uz,length,radius,top} of things.at(x,z)) {
    const px=x-a[0],pz=z-a[1],along=px*ux+pz*uz;
    if(radius?px*px+pz*pz>=radius*radius:along<0||along>length||Math.abs(pz*ux-px*uz)>=barrierReach)continue;
    if(!ground||feet<ground(x,z)+top)return true;
  }
  return false;
}
