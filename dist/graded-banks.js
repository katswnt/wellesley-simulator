// Banks that the 2 m survey stands too high against a wall, graded down to the ground the
// photographs show. Each bank is a ramp measured off the foot of its wall: `s` runs along the
// wall from its first corner, `o` out from the face. The grid is only ever lowered to the
// ramp, so the survey wins wherever it already lies below it; a bank marked `raise` is the
// survey's void fill against a wall, and is only ever raised to its ramp.

// Alumnae Hall's north-west block (footprint 44, edge 12, the north face of the block).
// The July 2017 panorama from the north drive (42.2949902,-71.3101852, heading 190) shows
// the block's three-light ground-floor window (sill 39.2 m) whole, with brick and a stone
// base course under it, over a mulched bed that falls evenly from the drive's path to the
// wall. The survey holds the wall's foot at 38.2 m but keeps a shelf of 40-41 m from 2 m
// out, so the bed's crest hid the window's lower half from the drive. The bed is graded
// as an even 0.3 m-a-metre slope from the foot (38.25 m) until it meets the survey at the
// path, about 15 m out; east of the window it steepens back up to the forecourt.
const alumnaeNorthwest={
  from:[-396.8,-183.3],to:[-388.6,-181.2],
  along:[-3,10],out:[.5,18],
  level:(s,o)=>38.25+.3*Math.max(0,o-.5)+1.2*Math.max(0,s-7.5)
};

// Founders' south face east of the green-door flight (Green Hall footprint, edge 50, run here
// from its east corner west to the flight). The survey's eight nodes along the wall's foot from
// x 6 to 14 read 39.1-39.2 m: the lidar has no returns against the wall and the gap was filled
// from the lower lawn to the east. The July 2017 panorama from the head of the south stair
// (42.2924284,-71.3055077, heading 30) shows grass falling east from the flight's stone cheek
// wall to the stone base of the two oriel bays, with no areaway, and the bays' lowest lights
// (sills 42.1 m, dist/green-hall.js) just over it. So this bank is raised, never lowered: the
// foot holds 41.85 m along both bays, so the ground and the sill clearance stay under their
// sills at every jamb, climbs toward the cheek wall, and falls off at the block's east corner
// to the lawn; out from the wall it falls 0.6 m a metre until it meets the survey. The row of
// nodes just inside the wall is raised too, so the ground at the face is the foot's.
const foundersSouthEast={
  from:[17.5,80.1],to:[1.3,74.2],
  along:[-1,15.2],out:[-2.5,4.5],raise:true,
  // Held at 41.0 m for now: the quad pass reads the lowest oriel sills as possibly 41.1-41.4 m
  // and the face line as possibly 2 m further north; the photographed grass waits on both.
  level:(s,o)=>Math.min(41.0,Math.min(41.85+.14*Math.max(0,s-11.5),42.3)-1.2*Math.max(0,1.6-s))-.6*Math.max(0,o-.8)
};

export const gradedBanks=[alumnaeNorthwest,foundersSouthEast].map(bank=>{
  const [ax,az]=bank.from,[bx,bz]=bank.to,length=Math.hypot(bx-ax,bz-az);
  const dx=(bx-ax)/length,dz=(bz-az)/length,nx=dz,nz=-dx;
  const frame=(x,z)=>[(x-ax)*dx+(z-az)*dz,(x-ax)*nx+(z-az)*nz];
  const [s0,s1]=bank.along,[o0,o1]=bank.out;
  const corners=[[s0,o0],[s1,o0],[s0,o1],[s1,o1]].map(([s,o])=>[ax+dx*s+nx*o,az+dz*s+nz*o]);
  const xs=corners.map(c=>c[0]),zs=corners.map(c=>c[1]);
  return {...bank,frame,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
});

export function gradeBanks(grid){
  const {x,z,step,cols,rows,heights}=grid;
  for(const {frame,box:[w,n,e,south],along:[s0,s1],out:[o0,o1],level,raise} of gradedBanks){
    for(let r=Math.max(0,Math.ceil((n-z)/step));r<rows&&z+r*step<=south;r++)
      for(let c=Math.max(0,Math.ceil((w-x)/step));c<cols&&x+c*step<=e;c++){
        const [s,o]=frame(x+c*step,z+r*step);
        if(s<s0||s>s1||o<o0||o>o1)continue;
        const i=r*cols+c;
        heights[i]=raise?Math.max(heights[i],level(s,o)):Math.min(heights[i],level(s,o));
      }
  }
}
