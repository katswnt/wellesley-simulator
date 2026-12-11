// Two pier centers straddle the mapped Washington Street footway. The historic
// and 2014 images establish the gateway, but its precise modern setting is
// approximate on the imported path.
export const eastLodgeGatewayPiers=[
  {x:599.48,z:244.47,radius:.56},
  {x:595.52,z:247.83,radius:.56}
];
export const eastLodgePorchPosts=[
  {x:595.0,z:239.97,radius:.23},
  {x:598.34,z:243.33,radius:.23}
];
export const eastLodgeObstacles=[...eastLodgeGatewayPiers,...eastLodgePorchPosts];
// The ground-floor three-light bay projects beyond the imported rectangle at the
// south-west end of the street face (Street View, August 2023).
const origin=[596,237.8],u=[.702,.712*-1],v=[.707,.707],bay=[.9,3.5,6.50,7.18];
const at=(along,across)=>[origin[0]+along*u[0]+across*v[0],origin[1]+along*u[1]+across*v[1]];
export const eastLodgeBayOutline=[at(bay[0],bay[2]),at(bay[1],bay[2]),at(bay[1],bay[3]),at(bay[0],bay[3])];
export const eastLodgePorchOutline=[at(-2.50,.45),at(.15,.45),at(.15,5.85),at(-2.50,5.85)];
export const eastLodgeBlocks=(x,z,margin=0)=>{
  const dx=x-origin[0],dz=z-origin[1],along=dx*u[0]+dz*u[1],across=dx*v[0]+dz*v[1];
  return (along>bay[0]-margin&&along<bay[1]+margin&&across>bay[2]-margin&&across<bay[3]+margin)||
    eastLodgeObstacles.some(p=>Math.hypot(x-p.x,z-p.z)<p.radius+margin);
};
