// The stone work sits in the grass outside Bates's north entrance, off the
// service drive. Shared by the 3D walk and the lightweight canvas walk.
export const persephoneSite={x:444,z:155,radius:.83};
export const persephoneBlocks=(x,z,margin=0)=>
  Math.hypot(x-persephoneSite.x,z-persephoneSite.z)<persephoneSite.radius+margin;
export const persephoneCourtContains=(x,z,margin=0)=>
  x>437.5-margin&&x<451.7+margin&&z>150.3-margin&&z<163.4+margin;
