import {addSurveyRoof} from './survey-roof.js';
import {
  golfCornerStart,golfDepth,golfEave,golfPoint,golfPorchDepth,
  golfPostDepth,golfPosts,golfRoof,golfWallFront,golfWestDoor,golfWidth
} from './golf-porch-site.js';

// The club's November 2017 course photograph shows a stone west wall with one
// door, then the curved shoulders of these posts, two dark recesses and an
// open bay at the fairway's right edge.
export function addGolfPorch(ground,trim,roofs){
  addSurveyRoof(roofs,golfRoof,'#59535a');
  const p=(u,y,d)=>{const [x,z]=golfPoint(u,d);return [x,y,z];};
  const grade=(u,d)=>ground(...golfPoint(u,d));
  function wall(u,d,v,e,lo,hi,color){
    trim.quad(p(u,lo,d),p(v,lo,e),p(v,hi,e),p(u,hi,d),color);
  }
  const soffit=golfEave-.21,beamBottom=soffit-.18;
  const wallTone='#705e50',shadow='#443e3b',timber='#51413a';
  const front=golfPorchDepth,corner=golfCornerStart;
  const flush=golfWallFront,west=golfPosts[0];
  const footprint=[[.38,flush],[west,flush],[west,front],[corner,front],[corner,golfDepth-.38],[.38,golfDepth-.38]];
  for(let i=0;i<footprint.length;i++){
    const [u,d]=footprint[i],[v,e]=footprint[(i+1)%footprint.length];
    wall(u,d,v,e,Math.min(grade(u,d),grade(v,e))-.16,soffit,wallTone);
  }
  const ring=[[0,0],[golfWidth,0],[golfWidth,golfDepth],[0,golfDepth]];
  for(let i=0;i<4;i++){
    const [u,d]=ring[i],[v,e]=ring[(i+1)%4];
    wall(u,d,v,e,soffit,golfEave+.015,'#665e57');
  }
  trim.quad(...ring.map(([u,d])=>p(u,soffit,d)),'#605448');
  for(const [l,r] of [[5.0,6.75],[7.42,9.4]]){
    const base=grade((l+r)/2,front);
    wall(l,front-.018,r,front-.018,base+.03,beamBottom-.40,shadow);
  }
  const [doorL,doorR]=golfWestDoor,doorBase=grade((doorL+doorR)/2,flush);
  wall(doorL,flush-.018,doorR,flush-.018,doorBase+.03,doorBase+2.02,shadow);
  // A small light rectangle appears between the dark openings. Its text
  // and the function of either opening cannot be read in the photograph.
  const base=grade(7.02,front);
  wall(6.91,front-.023,7.19,front-.023,base+.65,base+1.65,'#9b9990');

  wall(.25,.16,golfWidth-.25,.16,beamBottom,soffit,'#524840');
  wall(golfWidth-.24,.17,golfWidth-.24,golfDepth-.25,beamBottom,soffit,'#55493f');
  function post(u,depth){
    const a=u-.122,b=u+.122,d=depth-.122,e=depth+.122,lo=grade(u,depth)-.12;
    wall(a,d,b,d,lo,beamBottom,timber);wall(b,d,b,e,lo,beamBottom,timber);
    wall(b,e,a,e,lo,beamBottom,timber);wall(a,e,a,d,lo,beamBottom,timber);
  }
  const radii=[0,.12,.29,.53,.72],drops=[.77,.41,.21,.08,0];
  post(golfPosts.at(-1),golfDepth-.37);
  for(const u of golfPosts){
    post(u,golfPostDepth);
    for(const side of [-1,1]){
      if((side<0&&u===golfPosts[0])||(side>0&&u===golfPosts.at(-1)))continue;
      for(let j=1;j<radii.length;j++){
        const l=u+side*(.105+radii[j-1]),r=u+side*(.105+radii[j]);
        const y=beamBottom-drops[j-1],z=beamBottom-drops[j];
        for(const depth of [golfPostDepth-.092,golfPostDepth+.092])
          trim.quad(p(l,y,depth),p(r,z,depth),p(r,beamBottom+.015,depth),p(l,beamBottom+.015,depth),timber);
        trim.quad(p(l,y,golfPostDepth-.092),p(r,z,golfPostDepth-.092),p(r,z,golfPostDepth+.092),p(l,y,golfPostDepth+.092),timber);
      }
    }
  }
  // The photo shows turf at the porch. Leave the surveyed ground continuous
  // beneath the timber frame because no paving or raised deck is identifiable.
}
