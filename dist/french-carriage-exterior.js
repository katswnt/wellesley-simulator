// Measured solid at the separate MassGIS address point 33R Dover Road. This
// original mesh uses the 2021 USGS triangles and spring 2025 state orthophoto.
// The finish palette is taken from the French residence study. The assessor
// lists stucco for the parcel, without a separate finish entry for its annex.
// Street panoramas are external comparison links only.
import {addSurveyRoof} from './survey-roof.js';

export function addFrenchCarriageHouse(building,ground,trim,roofs,faces){
  const survey=building.roofSurvey;
  // The high returns in the center of the hipped envelope are already present
  // in the survey. Keep each valley, eave and high point at its source height.
  addSurveyRoof(roofs,survey,'#6b6054');
  const point=k=>survey.v.slice(k*3,k*3+3).map(v=>v/10);
  for(const ring of survey.edges)for(let j=0;j<ring.length;j++){
    const a=point(ring[j]),b=point(ring[(j+1)%ring.length]);
    const bottom=p=>[p[0],ground(p[0],p[2])-.18,p[2]];
    trim.quad(bottom(a),bottom(b),b,a,'#e4dac1');
  }
  // The road view shows two adjoining elevations. The three narrow windows on
  // the southeast return stop at the corner before the forecourt loft doors.
  const front=faces[1],side=faces[2],dark='#433831',glass='#4d5556';
  const top=50.35,upper=top-.54,lower=upper-1.46;
  function window(face,s,width,lo,hi){
    const l=s-width/2,r=s+width/2;
    face.rect(l-.09,r+.09,lo-.09,hi+.09,dark,.095);
    face.rect(l,r,lo,hi,glass,.11);
    face.rect(l,r,lo+(hi-lo)*.62-.035,lo+(hi-lo)*.62+.035,dark,.12);
    face.rect(s-.025,s+.025,lo,hi,dark,.125);
  }
  // Frame the louvered lantern around the central high returns. Its shallow cap
  // meets the 53.7 m survey crown, with the measured hip continuing underneath.
  const lantern=(u,d,y)=>[663.55+.698*u+.716*d,y,548.4+.716*u-.698*d];
  const corners=[[-1.23,-1.23],[1.23,-1.23],[1.23,1.23],[-1.23,1.23]];
  for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4],at=(c,y,scale=1)=>lantern(c[0]*scale,c[1]*scale,y);
    trim.quad(at(a,52.4),at(b,52.4),at(b,53.52),at(a,53.52),'#453c32');
    for(const y of [52.95,53.13,53.31])trim.quad(at(a,y,1.015),at(b,y,1.015),at(b,y+.05,1.02),at(a,y+.05,1.02),'#615a4f');
    trim.tri(at(a,53.54,1.10),at(b,53.54,1.10),lantern(0,0,53.73),'#51473d');
  }
  for(const [i,face] of faces.entries()){
    const rim=survey.edges[0];
    const start=point(rim[i*4]),end=point(rim[(i*4+4)%rim.length]);
    trim.quad(face.p(-.15,start[1]-.18,.17),face.p(face.len+.15,end[1]-.18,.17),
      face.p(face.len+.15,end[1],.17),face.p(-.15,start[1],.17),dark);
  }
  for(const u of [.18,.5,.82])window(side,u*side.len,.9,lower,upper);
  for(const u of [.17,.82]){
    window(front,u*front.len,.93,lower,upper);
    for(const offset of [-.52,.52])window(front,u*front.len+offset,.83,lower-1.32,lower-.72);
  }
  const s=front.len*.5,q=front.p(s,0),floor=ground(q[0],q[2]);
  front.rect(s-1.48,s+1.48,floor-.12,lower+.01,dark,.106);
  for(const offset of [-.7,.7])front.rect(s+offset-.64,s+offset+.64,floor+.025,lower-.09,'#524237',.12);
  front.rect(s-.88,s+.88,lower-.04,upper+.13,dark,.109);
  for(const offset of [-.39,.39]){
    front.rect(s+offset-.34,s+offset+.34,lower+.06,upper-.39,'#59483b',.125);
    front.rect(s+offset-.32,s+offset+.32,upper-.36,upper-.02,glass,.128);
  }
}
