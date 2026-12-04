import {Grid,contains,extent} from './landscape-kit.js';
import {golfCourse} from './golf-course.js';
import {sportGrounds} from './sport-grounds.js';

// Where the golf course, the court yards and the track lie. Tall grass and
// benches keep off this ground. Walking is not changed by it.
const sheets=new Grid(40);
function claim(poly,holes=[]) {
  sheets.add({poly,holes},extent(poly));
}
for(const f of golfCourse.fairways)claim(f.poly,f.holes);
for(const f of [...golfCourse.greens,...golfCourse.tees,...golfCourse.bunkers,...sportGrounds.fences,...sportGrounds.courts])claim(f.poly);
for(const pitch of sportGrounds.pitches)claim(pitch.poly);
for(const track of sportGrounds.tracks)claim(track.poly);

export function onSportGround(x,z) {
  return sheets.at(x,z).some(({poly,holes})=>contains(poly,x,z)&&!holes.some(hole=>contains(hole,x,z)));
}
