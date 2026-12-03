import {lowestGround} from './landscape-kit.js';
import {addSurveyRoof,addSurveyWalls} from './survey-roof.js';

// The two common roofs and paired projections are traced from the spring 2025
// state orthophoto. Distances run from the western corner along the garden face.
const rows=[
  {index:238,end:3,stations:[6.2,14.65,23.1,31.5,39.95,48.3],reach:3.5},
  {index:292,end:1,stations:[4.0,12.5,21.1,29.7],reach:4.35}
];

export function addWestonTerrace(building,buildings,height,{trim,roofs}) {
  const row=rows.find(r=>building===buildings[r.index]);
  if(!row||building.kind!=='terrace'||!building.roofSurvey||building.poly.length!==4)return false;
  const outside=building.poly[0],end=building.poly[row.end];
  const length=Math.hypot(end[0]-outside[0],end[1]-outside[1]);
  const dx=(end[0]-outside[0])/length,dz=(end[1]-outside[1])/length;
  function at(s,d,y){return [outside[0]+dx*s-dz*d,y,outside[1]+dz*s+dx*d];}
  const ground=lowestGround(building.poly,height)-.25;
  addSurveyWalls(trim,trim,building.roofSurvey,ground,'#a9a397','#b8b4a5');
  addSurveyRoof(roofs,building.roofSurvey,'#616567');
  for(const s of row.stations) {
    const station=at(s,0,0),grade=height(station[0],station[2]);
    // The paired edges are distinct in both aerials, including their flat
    // light caps and dark narrow return. Their vertical section is estimated.
    for(const offset of [-.48,.48]){
      const left=s+offset-.10,right=s+offset+.10;
      const near=grade+2.22,far=grade+1.72;
      const a=at(left,-.1,near),b=at(right,-.1,near),c=at(right,row.reach,far),d=at(left,row.reach,far);
      trim.quad(a,b,c,d,'#d1cbb8');
      const la=at(left,-.1,near-.34),lb=at(right,-.1,near-.34),lc=at(right,row.reach,far-.34),ld=at(left,row.reach,far-.34);
      trim.quad(a,d,ld,la,'#a9a28f');trim.quad(b,lb,lc,c,'#8a887d');
      trim.quad(c,lc,ld,d,'#ada894');
    }
  }
  return true;
}
