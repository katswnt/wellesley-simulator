// Keohane Sports Center's walls inside the outline, which no street photograph
// reaches. Google Earth's 3D mesh (imagery July 2014) sees them from above the
// court: heading 270 from the east drive (42.295405,-71.310819, tilt 75) and
// heading 347 from the south lawn (42.294872,-71.310944, tilt 78). Places and
// heights come from the 2021 survey's laser points classed as building.
// No imports: the walk reads the tower's block from here.

// An octagonal brick stair tower at the court's west corner, laid in a diaper
// of darker brick, with white string courses, a white-coped parapet and
// three-light windows on its south-east and east faces at two levels. Its
// laser top is 60.1 m over the 57.1 m flat roof; the court's outline wraps its
// east half, 3.0 to 3.3 m from its centre. Faces square to the compass, as the
// mesh shows the east one; the outline's arc is not drawn as a wall of its own.
export const keohaneStairTower={x:-469.9,z:-244.0,apothem:3.1,roof:60.05,top:60.45,
  bands:[59.15,56.15],windows:[[57.0,58.4],[53.6,55.0]],windowFaces:[0,1],lights:3,width:1.5};
const towerRadius=keohaneStairTower.apothem/Math.cos(Math.PI/8);
// Corner k of the octagon (k=0 is the east face's south end; faces run
// clockwise from above: east, south-east, south, ...), pushed out by `grow`.
export const keohaneTowerCorner=(k,grow=0)=>{
  const a=(k-.5)*Math.PI/4,r=towerRadius+grow/Math.cos(Math.PI/8);
  return [keohaneStairTower.x+r*Math.cos(a),keohaneStairTower.z+r*Math.sin(a)];
};
export const nearKeohaneTower=(x,z)=>Math.hypot(x-keohaneStairTower.x,z-keohaneStairTower.z)<towerRadius+.3;
export const keohaneStairTowerBlock={name:'Keohane stair tower',poly:Array.from({length:8},(_,k)=>keohaneTowerCorner(-k,.02))};

// The old brick hall's south wall over the lower roof in front of it: seven
// tall two-sash windows in white frames between the white box at its west end
// and its east gable. Stations run east along the hall's north wall line
// (outline edge 3) from its west corner; `offset` is the wall's distance south
// of that line, just proud of the survey's step from the 60.5 to 61.2 m eave
// down to the 56.5 m valley.
export const keohaneHallWall={a:[-469.4,-288.3],b:[-441.8,-289.4],offset:23.08,from:1.28,to:27.9,foot:56.4,
  windows:{first:4.6,spacing:2.97,count:7,width:1.7,sill:57.0,head:60.25}};
// The brick gable over the flat roof west of the white box, facing south,
// with a round window of small square lights in white and white stone coping
// on its rakes. Its ridge runs north under the box. Stations run east from the ridge along the face.
// The laser roof falls 0.78 m a metre both ways from a ridge at x -481.7, so
// the rakes meet the flat roof 6.6 m either side at an apex of 62.2 m.
export const keohaneOculusGable={ridge:[-481.7,-252.14],half:6.6,foot:57.05,apex:62.2,oculus:{y:59.3,radius:.9}};
