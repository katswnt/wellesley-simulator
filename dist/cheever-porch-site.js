// Cheever House's entrance porch on the drive front (footprint 16, edge 20).
// The 2015 drive photograph shows four Doric columns across its front in two
// pairs, one pair either side of the door. Drawing and collision share these
// stations; kept local so the Canvas bundle need not import map data.
const a=[169.4,1058.9],b=[175.1,1040.9];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
// The deck stands slabTop over the ground at the middle of the wall, out to
// slabDepth; three steps [front, top] run across its front, stepHalf either side.
export const cheeverPorch={center:length*.5,front:2.10,back:.45,columns:[-2.81,-1.66,1.66,2.81],radius:.159,
  width:6.7,slabTop:.165,slabDepth:2.59,stepHalf:2.881,steps:[[2.75,.10],[2.95,.005],[3.15,-.09]]};
// d is measured outward, toward the drive.
export const cheeverPorchPoint=(t,d)=>[a[0]+t*ux+d*uz,a[1]+t*uz-d*ux];
const half=.21;
// The four front columns, and the outer pair's partners at the wall.
const {center,front,back,columns}=cheeverPorch;
export const cheeverPorchColumns=[...columns.map(dx=>[center+dx,front]),...[-2.81,2.81].map(dx=>[center+dx,back])].map(([t,d])=>{
  return {name:'Cheever House porch column',poly:[
    cheeverPorchPoint(t-half,d-half),cheeverPorchPoint(t+half,d-half),cheeverPorchPoint(t+half,d+half),cheeverPorchPoint(t-half,d+half)]};
});

// The walker's footing on the deck and its steps; a step at the ground is the ground.
export const cheeverPorchBase=ground=>ground(...cheeverPorchPoint(cheeverPorch.center,0));
const local=(x,z)=>{const dx=x-a[0],dz=z-a[1];return [dx*ux+dz*uz,dx*uz-dz*ux];};
export function cheeverPorchHeight(x,z,ground){
  if(x<165||x>176||z<1043||z>1057)return null;
  const [t,d]=local(x,z),across=Math.abs(t-center),{width,slabTop,slabDepth,stepHalf,steps}=cheeverPorch;
  if(d<.05)return null;
  const base=cheeverPorchBase(ground);
  if(d<=slabDepth&&across<=width/2)return base+slabTop;
  if(across>stepHalf)return null;
  const step=steps.find(([front])=>d<=front);
  return step&&base+step[1]>ground(x,z)+.03?base+step[1]:null;
}
export function cheeverPorchPaving(x,z){
  if(x<165||x>176||z<1043||z>1057)return false;
  const [t,d]=local(x,z),across=Math.abs(t-center);
  return d>=.05&&(d<=cheeverPorch.slabDepth&&across<=cheeverPorch.width/2||d<=cheeverPorch.steps.at(-1)[0]&&across<=cheeverPorch.stepHalf);
}
