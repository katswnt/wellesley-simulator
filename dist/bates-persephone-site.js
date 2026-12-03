// The stone work sits on brick paving in the Bates court. The coordinate is
// approximate; this site is shared by the 3D and lightweight canvas walks.
export const persephoneSite={x:444,z:155,radius:.83};
export const persephoneBlocks=(x,z,margin=0)=>
  Math.hypot(x-persephoneSite.x,z-persephoneSite.z)<persephoneSite.radius+margin;
export const persephoneCourtContains=(x,z,margin=0)=>
  x>437.5-margin&&x<451.7+margin&&z>150.3-margin&&z<163.4+margin;
