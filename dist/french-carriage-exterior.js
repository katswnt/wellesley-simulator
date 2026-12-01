// Measured solid at the separate MassGIS address point 33R Dover Road. This
// original mesh uses the 2021 USGS triangles and spring 2025 state orthophoto.
// The finish palette is taken from the French residence study. The assessor
// lists stucco for the parcel, without a separate finish entry for its annex.
// Street panoramas are external comparison links only.
import {addSurveyRoof} from './survey-roof.js';

export function addFrenchCarriageHouse(building,ground,trim,roofs){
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
}
