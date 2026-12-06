// Cheever House's entrance porch on the drive front (footprint 16, edge 20).
// The 2015 drive photograph shows four Doric columns across its front in two
// pairs, one pair either side of the door. Drawing and collision share these
// stations; kept local so the Canvas bundle need not import map data.
const a=[169.4,1058.9],b=[175.1,1040.9];
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
export const cheeverPorch={center:length*.5,front:2.10,back:.45,columns:[-2.81,-1.66,1.66,2.81],radius:.159};
// d is measured outward, toward the drive.
export const cheeverPorchPoint=(t,d)=>[a[0]+t*ux+d*uz,a[1]+t*uz-d*ux];
const half=.21;
// The four front columns, and the outer pair's partners at the wall.
const {center,front,back,columns}=cheeverPorch;
export const cheeverPorchColumns=[...columns.map(dx=>[center+dx,front]),...[-2.81,2.81].map(dx=>[center+dx,back])].map(([t,d])=>{
  return {name:'Cheever House porch column',poly:[
    cheeverPorchPoint(t-half,d-half),cheeverPorchPoint(t+half,d-half),cheeverPorchPoint(t+half,d+half),cheeverPorchPoint(t-half,d+half)]};
});
