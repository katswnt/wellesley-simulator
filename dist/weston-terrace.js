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
  if(row.index===238)addWestonWestPathFace(building,height,trim);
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

// The July 2017 public path view identifies the northwest-facing west-row
// wall (ring 1→2). Openings are approximate: no surveyed door stations are
// available. Keep the underlying building collision and surveyed roof intact.
export function addWestonWestPathFace(building,height,trim){
  const [a,b]=[building.poly[1],building.poly[2]],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
  const point=(s,y,n)=>[a[0]+s*dx+dz*n,y,a[1]+s*dz-dx*n];
  const face=(l,r,lo,hi,color,n=.05)=>trim.quad(point(l,lo,n),point(r,lo,n),point(r,hi,n),point(l,hi,n),color);
  const wall='#d8d8cf',trimColor='#f0f0e8',glass='#667b7b',shadow='#777c76';
  // Narrow gravel at the photographed planting pockets; leave the portal open.
  for(const [l,r] of [[22,27],[39,43]]){
    const groundPoint=(s,n)=>{const p=point(s,0,n);return [p[0],height(p[0],p[2])+.025,p[2]];};
    trim.quad(groundPoint(l,.1),groundPoint(r,.1),groundPoint(r,.72),groundPoint(l,.72),'#aaa99b');
  }
  // Limit detailing to the photographed path-facing part of the row; the
  // observed repeating units give approximate stationing, not entrance IDs.
  // The same panorama sees four boxes west of the nearest, so the units now
  // run the whole row, on the aerial's 8.45 m rhythm.
  for(const center of [5.6,14.05,22.5,31,39.5,48]){
    const [x,,z]=point(center,0,.8),grade=height(x,z);
    const low=grade+.08,upper=grade+3.05;
    const left=center-3.4,right=Math.min(len,center+3.4),depth=.68;
    face(left,right,upper,grade+5.65,wall,depth);
    // The upper cladding projects over the lower lattice, with real returns
    // and an underside instead of a floating painted sheet.
    trim.quad(point(left,upper,0),point(left,upper,depth),point(left,grade+5.65,depth),point(left,grade+5.65,0),'#babdb5');
    // Each box's east return is painted tan and has one tall narrow light.
    trim.quad(point(right,upper,depth),point(right,upper,0),point(right,grade+5.65,0),point(right,grade+5.65,depth),'#c9b994');
    const side=(n0,n1,lo,hi,color,out)=>trim.quad(point(right+out,lo,n1),point(right+out,lo,n0),point(right+out,hi,n0),point(right+out,hi,n1),color);
    side(.14,.56,grade+3.62,grade+5.2,trimColor,.02);side(.2,.5,grade+3.69,grade+5.13,glass,.04);
    trim.quad(point(left,upper,0),point(right,upper,0),point(right,upper,depth),point(left,upper,depth),'#b9bcb4');
    trim.quad(point(left,grade+5.65,depth),point(right,grade+5.65,depth),
      point(right,grade+5.65,0),point(left,grade+5.65,0),'#a4a59b');
    // Narrow vertical siding battens keep the broad light upper surface legible.
    for(let s=center-3.35;s<Math.min(len,center+3.4);s+=.30)face(s,s+.017,upper,grade+5.65,'#c2c4bc',.70);
    // Three tall upper lights in a projecting volume.
    face(center-.98,center+.98,grade+3.66,grade+5.24,trimColor,.73);
    face(center-.88,center+.88,grade+3.76,grade+5.14,glass,.75);
    for(const s of [center-.3,center+.3])face(s-.025,s+.025,grade+3.76,grade+5.14,trimColor,.77);
    // One visible door is aligned to the existing mapped portal at s≈32.94;
    // other doors are approximate repetitions, not surveyed unit entrances.
    const door=center===31?32.94:center-2.35,dl=door-.5,dr=door+.5;
    // Pale lattice, with a recessed door and a small glazed lower light.
    face(center-3.25,Math.min(len,center+3.25),low,upper,shadow,.035);
    face(center-3.20,Math.min(len,center+3.20),low+.04,upper-.06,'#d5d8cf',.055);
    for(let s=center-3.15;s<Math.min(len,center+3.16);s+=.18){
      if(s>dl-.05&&s<dr+.05)face(s,s+.035,low+2.40,upper-.07,trimColor,.075);
      else face(s,s+.035,low+.05,upper-.07,trimColor,.075);
    }
    for(let y=low+.13;y<upper-.1;y+=.18){
      if(y<low+2.4){face(center-3.16,dl-.05,y,y+.035,trimColor,.08);face(dr+.05,Math.min(len,center+3.16),y,y+.035,trimColor,.08);}
      else face(center-3.16,Math.min(len,center+3.16),y,y+.035,trimColor,.08);
    }
    face(dl,dr,low,low+2.36,trimColor,.06);
    face(dl+.10,dr-.10,low+.07,low+2.25,'#999f98',.065);
    face(dl+.19,dr-.19,low+1.24,low+2.12,glass,.07);
    const window=center===31?center-2.05:center+1.6;
    face(window-.65,window+.65,low+1.12,low+2.20,trimColor,.10);
    face(window-.56,window+.56,low+1.21,low+2.11,glass,.12);
  }
}
