// Banks that the 2 m survey stands too high against a wall, graded down to the ground the
// photographs show. Each bank is a ramp measured off the foot of its wall: `s` runs along the
// wall from its first corner, `o` out from the face. The grid is only ever lowered to the
// ramp, so the survey wins wherever it already lies below it.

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

export const gradedBanks=[alumnaeNorthwest].map(bank=>{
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
  for(const {frame,box:[w,n,e,south],along:[s0,s1],out:[o0,o1],level} of gradedBanks){
    for(let r=Math.max(0,Math.ceil((n-z)/step));r<rows&&z+r*step<=south;r++)
      for(let c=Math.max(0,Math.ceil((w-x)/step));c<cols&&x+c*step<=e;c++){
        const [s,o]=frame(x+c*step,z+r*step);
        if(s<s0||s>s1||o<o0||o>o1)continue;
        const i=r*cols+c;
        heights[i]=Math.min(heights[i],level(s,o));
      }
  }
}
