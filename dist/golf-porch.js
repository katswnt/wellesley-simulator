import {addSurveyRoof} from './survey-roof.js';
import {seeded} from './landscape-kit.js';
import {
  golfCornerStart,golfDepth,golfEave,golfEndPosts,golfPoint,golfPorchDepth,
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
  const wallTone='#5b5049',shadow='#443e3b',timber='#51413a';
  const front=golfPorchDepth,corner=golfCornerStart;
  const flush=golfWallFront,west=golfPosts[0];
  const footprint=[[.38,flush],[west,flush],[west,front],[corner,front],[corner,golfDepth-.38],[.38,golfDepth-.38]];
  // Fieldstone: the photograph shows mottled brown rubble to the soffit. Each
  // stone is one coloured quad laid a few millimetres proud of a dark joint.
  const rng=seeded(263),stones=['#7d6a59','#8c7764','#6f5e51','#958270','#66574d','#857261','#9a8a78','#74655a'];
  const [doorL,doorR]=golfWestDoor,doorBase=grade((doorL+doorR)/2,flush);
  const openings=[[0,doorL,doorR,doorBase+2.02],...[[5.0,6.75],[7.42,8.8]].map(([l,r])=>[2,l,r,beamBottom-.40])];
  for(let i=0;i<footprint.length;i++){
    const [u,d]=footprint[i],[v,e]=footprint[(i+1)%footprint.length],lo=Math.min(grade(u,d),grade(v,e))-.16;
    wall(u,d,v,e,lo,soffit,wallTone);
    const len=Math.hypot(v-u,e-d),du=(v-u)/len,dd=(e-d)/len,at=(t,y)=>p(u+du*t+dd*.008,y,d+dd*t-du*.008);
    const shut=(t0,t1,y)=>openings.some(([f,l,r,top])=>f===i&&y<top+.05&&Math.min(u+du*t1,u+du*t0)<r+.03&&Math.max(u+du*t1,u+du*t0)>l-.03);
    for(let y=lo+.1;y<soffit-.12;){
      const h=Math.min(.3+.14*rng(),soffit-.04-y);
      for(let t=.03+.25*rng();t<len-.08;){
        const w=Math.min(.42+.48*rng(),len-.03-t);
        if(w>.12&&!shut(t,t+w,y+h)){
          const j=()=>(rng()-.5)*.05;
          trim.quad(at(t,y+j()),at(t+w,y+j()),at(t+w,y+h+j()),at(t,y+h+j()),stones[Math.floor(rng()*stones.length)]);
        }
        t+=w+.035;
      }
      y+=h+.035;
    }
  }
  const ring=[[0,0],[golfWidth,0],[golfWidth,golfDepth],[0,golfDepth]];
  for(let i=0;i<4;i++){
    const [u,d]=ring[i],[v,e]=ring[(i+1)%4];
    wall(u,d,v,e,soffit,golfEave+.015,'#665e57');
  }
  trim.quad(...ring.map(([u,d])=>p(u,soffit,d)),'#605448');
  for(const [l,r] of [[5.0,6.75],[7.42,8.8]]){
    const base=grade((l+r)/2,front);
    wall(l,front-.018,r,front-.018,base+.03,beamBottom-.40,shadow);
  }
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
  // Curved shoulders either side of a post, along u on the front or along d on the end.
  function shoulders(u,d,alongEnd,sides){
    const at=(s,y,o)=>alongEnd?p(u+o,y,d+s):p(u+s,y,d+o);
    for(const side of sides)for(let j=1;j<radii.length;j++){
      const l=side*(.105+radii[j-1]),r=side*(.105+radii[j]);
      const y=beamBottom-drops[j-1],z=beamBottom-drops[j];
      for(const o of [-.092,.092])trim.quad(at(l,y,o),at(r,z,o),at(r,beamBottom+.015,o),at(l,beamBottom+.015,o),timber);
      trim.quad(at(l,y,-.092),at(r,z,-.092),at(r,z,.092),at(l,y,.092),timber);
    }
  }
  const end=golfPosts.at(-1);
  for(const e of golfEndPosts){
    post(end,e);
    shoulders(end,e,true,e===golfEndPosts.at(-1)?[-1]:[-1,1]);
  }
  shoulders(end,golfPostDepth,true,[1]);
  for(const u of golfPosts){
    post(u,golfPostDepth);
    shoulders(u,golfPostDepth,false,u===golfPosts[0]?[1]:u===end?[-1]:[-1,1]);
  }
  // The photo shows turf at the porch. Leave the surveyed ground continuous
  // beneath the timber frame because no paving or raised deck is identifiable.
}
