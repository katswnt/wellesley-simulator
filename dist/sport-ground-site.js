import {Grid,contains,extent} from './landscape-kit.js';
import {golfCourse} from './golf-course.js';
import {sportGrounds} from './sport-grounds.js';

// Where the golf course, the court yards and the track lie. Tall grass and
// benches keep off this ground. What stops a walker on it is in sport-barriers.js.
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

// OpenStreetMap maps each court fence as a closed ring and no gate in it. The fence
// stops a walker, so every side of 20 m or more opens at its middle: an assumption,
// to be confirmed by the owner. The mesh above the head of a gate carries on.
export const gate={width:1.2,head:2.1,side:20};
// Each gate as its two jambs, in the order of the ring.
export function fenceGates(poly) {
  return poly.flatMap((a,edge)=>{
    const b=poly[(edge+1)%poly.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const at=s=>[a[0]+(b[0]-a[0])*s/length,a[1]+(b[1]-a[1])*s/length];
    return length<gate.side?[]:[{edge,jambs:[at((length-gate.width)/2),at((length+gate.width)/2)]}];
  });
}
// The fence as it stands, for drawing it and for walking into it: each side of
// the ring, in two lengths where a gate opens.
export function fenceRuns(poly) {
  const gates=fenceGates(poly);
  return poly.flatMap((a,edge)=>{
    const b=poly[(edge+1)%poly.length],jambs=gates.find(g=>g.edge===edge)?.jambs;
    return jambs?[[a,jambs[0]],[jambs[1],b]]:[[a,b]];
  });
}
