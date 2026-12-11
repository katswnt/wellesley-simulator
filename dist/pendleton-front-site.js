// The middle footway ends at the tall gable where the straight and angled ranges meet.
// Local coordinates run along the wall and outward onto the Academic Quad.
function frontage(x,z,dx,dz){
  const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;
  return {
    point:(t,d)=>[x+ux*t-uz*d,z+uz*t+ux*d],
    local:(px,pz)=>[(px-x)*ux+(pz-z)*uz,-(px-x)*uz+(pz-z)*ux]
  };
}
export const westRange=frontage(-50.6,-76.3,38.9,-.2);
export const eastRange=frontage(-11.7,-76.5,31.8,17.7);
export const middleBay=frontage(-11.7,-76.5,14.2,4.3);
export const middleEntrance={door:middleBay.point(0,.84),arrival:middleBay.point(0,3.6)};
export const upperDoorPosition=21.8;
export const upperEntrance={door:eastRange.point(upperDoorPosition,.16),arrival:eastRange.point(upperDoorPosition,1.85)};
// The treads run to the wall's face. An 8 cm strip of lawn was left between them,
// and from it the flight's head showed 2.35 m of open air under the landing.
export const frontSteps={start:14.95,tread:.35,count:16,end:23.2,inner:0,outer:2.44};
// The door stands on the first floor of the range, 0.9 m under its window sills.
// The flight is counted down from it: sixteen risers reached the lawn of the
// 15 m grid. On the surveyed ground the lowest treads lie in the bank that
// falls from the upper lawn, and the ground covers them.
export const upperDoorLevel=48.71;
export function upperStepLevel(t){
  const {start,tread,count}=frontSteps;
  const step=Math.min(count,Math.max(1,Math.floor((t-start)/tread)+1));
  return upperDoorLevel-(count-step)*.166;
}
export function pendletonFrontHeight(x,z,ground){
  if(x<-.5||x>9.5||z< -70||z> -61)return null;
  const [t,d]=eastRange.local(x,z),s=frontSteps;
  if(t<s.start||t>s.end||d<s.inner||d>s.outer)return null;
  return Math.max(upperStepLevel(t),ground(x,z));
}
export function pendletonFrontBarrier(x,z,feet=-Infinity,ground){
  if(x>=-17.5&&x<=-6.8&&z>=-77.5&&z<=-73.1){
    const [t,d]=middleBay.local(x,z);
    // The arch is recessed between two brick piers. Its face clears both wings.
    if(Math.abs(t)<4.52&&d>=-.35&&d<(Math.abs(t)<1.14?1.09:2.02))return true;
  }
  if(x<-.5||x>9.6||z< -70||z> -61)return false;
  const [t,d]=eastRange.local(x,z),s=frontSteps;
  const side=t>=s.start&&t<=s.end&&Math.abs(d-s.outer)<.24;
  const end=Math.abs(t-s.end)<.20&&d>s.inner&&d<=s.outer;
  return (side||end)&&(!ground||feet<Math.max(upperStepLevel(Math.min(t,s.end)),ground(x,z))+.62);
}
