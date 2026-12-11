// The 2021 USGS survey resolves the entire hip, including the end beyond the
// original mapped footprint. The November 2017 sixth-fairway photo identifies
// its open southeast frontage. Local u runs east along that face, d goes inside.
export const golfHouseIndex=263;
export const golfWidth=13.98,golfDepth=11.28,golfEave=48.0;
const ux=12.23/Math.hypot(12.23,6.78),uz=-6.78/Math.hypot(12.23,6.78);
export function golfPoint(u,d){
  return [463.43+ux*u+uz*d,470.03+uz*u-ux*d];
}
export const golfOutline=[[0,0],[golfWidth,0],[golfWidth,golfDepth],[0,golfDepth]].map(([u,d])=>golfPoint(u,d));
const vertices=[...golfOutline.map(([x,z])=>[x,golfEave,z]),[465.65,52.5,462.35],[467.97,52.5,461.06]];
export const golfRoof={
  v:vertices.flat().map(v=>Math.round(10*v)),
  t:[0,1,5,0,5,4,1,2,5,2,3,4,2,4,5,3,0,4],
  edges:[[0,1,2,3]]
};
// The below-roof dimensions follow the photograph's proportions. The east
// corner stays open to the turf through both faces. Recesses are approximate.
// West of the first post the photograph shows a flush stone wall with one
// door, not a porch bay, so the porch starts there.
// The 2017 photograph, enlarged, puts the third post near u 9, just past the
// second dark opening, with shade and trees seen through beyond it. It also
// shows a post near u 11 splitting the open corner; the porch visit's walk-out
// line passes east of it, between that post and the corner post. Google
// Earth's 3D view of the north-east end shows three more posts with curved
// shoulders between its corner posts.
export const golfPorchDepth=2.0,golfCornerStart=9.15,golfWallFront=.38;
export const golfPosts=[4.94,7.20,9.05,11.0,13.46],golfPostDepth=.37;
export const golfEndPosts=[3.0,5.64,8.27,golfDepth-.37];
export const golfWestDoor=[1.9,2.9];
export const golfEntrance={door:golfPoint(11.75,0),arrival:golfPoint(11.75,-3.2)};

export function golfPorchPassage(x,z,feet=0){
  if(x<457||x>477||z<452||z>471||feet+1.55>golfEave-.28)return false;
  const dx=x-463.43,dz=z-470.03,u=dx*ux+dz*uz,d=dx*uz-dz*ux;
  if(u<-.46||u>golfWidth+.46||d<-.46)return false;
  if(u>golfCornerStart+.33){
    if(d>golfDepth+.46)return false;
    if(Math.abs(u-golfPosts.at(-1))<.43&&golfEndPosts.some(e=>Math.abs(d-e)<.43))return false;
  }else if(d>(u<golfPosts[0]?golfWallFront:golfPorchDepth)-.33)return false;
  return !golfPosts.some(post=>Math.abs(u-post)<.43&&Math.abs(d-golfPostDepth)<.43);
}
