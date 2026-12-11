// The College's visitor photo shows the signed arbor leaf. The conservatory's
// separate opening is described as being to its right, with no surveyed point.
// https://www.wellesley.edu/about-us/offices-departments/wellesley-college-botanic-gardens/visit
const door=[311.65,-57.42],arrival=[312.51,-60.51];
const distance=Math.hypot(arrival[0]-door[0],arrival[1]-door[1]);
const nx=(arrival[0]-door[0])/distance,nz=(arrival[1]-door[1])/distance;
export const floraVisitorCenter={
  door,arrival,
  approachLabel:'Botanic Gardens Visitor Center',
  exteriorOnly:true,
  approachOwns(x,z){
    const dx=x-door[0],dz=z-door[1];
    const depth=dx*nx+dz*nz;
    return depth>=-.30&&depth<4.7&&Math.abs(dx*nz-dz*nx)<2.65;
  }
};
