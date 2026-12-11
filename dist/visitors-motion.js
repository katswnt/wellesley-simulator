// Where another visitor is drawn between the updates that arrive for them. The figure is drawn a
// little in the past, between the two states either side of that moment; past the newest state it
// carries on along its heading at its speed for a short while, then waits for the next one.
const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;

// A track is a list of {t, s} in arrival order, t in seconds and s the fourteen numbers.
export function sampleTrack(track,t,ahead=1){
  if(!track.length)return null;
  const first=track[0],last=track[track.length-1];
  const read=({s})=>({x:s[0],y:s[1],z:s[2],h:s[3],v:s[4],m:s[5]});
  if(t<=first.t)return read(first);
  if(t>=last.t){
    const here=read(last),dt=Math.min(t-last.t,ahead);
    // Indoors or still, there is nothing to carry on.
    if(here.m!==3&&here.v>0){here.x+=Math.sin(here.h)*here.v*dt;here.z+=Math.cos(here.h)*here.v*dt;}
    return here;
  }
  let i=track.length-2;
  while(i>0&&track[i].t>t)i--;
  const a=read(track[i]),b=read(track[i+1]),k=(t-track[i].t)/Math.max(1e-6,track[i+1].t-track[i].t);
  // A change of mode (mounting, entering the water, going indoors) happens at the newer state, not halfway.
  return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k,h:turn(a.h,b.h,k),v:a.v+(b.v-a.v)*k,m:k<1?a.m:b.m};
}
// Drawn this far behind the newest news: one update interval and a little for a late packet.
export const renderDelay=paceMs=>Math.max(.5,paceMs/1000)+.15;
// A visitor last seen moving who has not been heard from since is fading by this many seconds
// after they were due. One last seen standing still sends nothing until they move, so stays.
export function silent(sample,heardAgo,paceMs){
  return sample.v>.15&&heardAgo>renderDelay(paceMs)+4;
}
