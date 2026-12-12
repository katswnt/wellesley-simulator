import {acornsPoint,acornsFloor,acornsTerrace as site} from './acorns-lakeside-site.js';

// Original game geometry after the College campus-map and Studio Luz images.
export function addAcornsLakeside(f,ground,trim,roofs){
  const floor=acornsFloor(ground),roof=floor+2.17;
  const at=(s,d,y)=>{const [x,z]=acornsPoint(s,d);return [x,y,z];};
  const quad=(s0,s1,d0,d1,y,tone)=>trim.quad(at(s0,d0,y),at(s1,d0,y),at(s1,d1,y),at(s0,d1,y),tone);
  const beam=(s0,s1,d0,d1,lo,hi,tone)=>{
    trim.quad(at(s0,d0,lo),at(s1,d0,lo),at(s1,d0,hi),at(s0,d0,hi),tone);
    trim.quad(at(s0,d0,hi),at(s1,d0,hi),at(s1,d1,hi),at(s0,d1,hi),tone);
    trim.quad(at(s0,d1,lo),at(s1,d1,lo),at(s1,d1,hi),at(s0,d1,hi),tone);
  };
  // The paved platform carries over the falling lawn, with a visible stone edge.
  trim.part('pavement').quad(at(.02,.03,floor),at(site.length-.02,.03,floor),at(site.length-.02,site.front,floor),at(.02,site.front,floor),'#a9a89e');
  // The slab had only an edge beam under it: where the lawn falls away it showed up to 1.6 m of open air.
  // The stone edge now runs down to the ground along the front and both ends. The real base is not
  // photographed. One quad to each run, its foot level under the lowest ground along it, and the beam's
  // hidden inner face is given up for them: the merged scenery batches are within a few triangles of full.
  const edge=site.front+.09,stone='#898b83';
  const carry=(s0,d0,s1,d1)=>{
    const foot=Math.min(...[0,.25,.5,.75,1].map(k=>ground(...acornsPoint(s0+(s1-s0)*k,d0+(d1-d0)*k))))-.2;
    trim.quad(at(s0,d0,foot),at(s1,d1,foot),at(s1,d1,floor),at(s0,d0,floor),stone);
  };
  carry(.02,edge,site.length-.02,edge);carry(.02,.03,.02,edge);carry(site.length-.02,edge,site.length-.02,.03);
  // The short return by the wall is visible in the slight gap beside the brick.
  carry(site.length-.02,.03,.02,.03);
  quad(.02,site.length-.02,site.front,edge,floor,stone);
  for(let s=.2;s<site.length;s+=1.52)
    quad(s,Math.min(s+.025,site.length-.05),.07,site.front-.1,floor+.012,'#85877f');
  for(let d=.12;d<site.front;d+=1.12)
    quad(.08,site.length-.08,d,Math.min(d+.025,site.front-.08),floor+.014,'#85877f');
  // Four broad treads leave a clear opening through the terrace guard.
  const step=(site.stairEnd-site.front)/4;
  for(let i=0;i<4;i++){
    const d0=site.front+i*step,d1=d0+step;
    const y=floor-site.rise*(i+1)/4;
    quad(site.stairLeft,site.stairRight,d0,d1,y,'#b2b0a5');
    trim.quad(at(site.stairLeft,d1,y-.13),at(site.stairRight,d1,y-.13),at(site.stairRight,d1,y),at(site.stairLeft,d1,y),'#888982');
  }
  const metal='#59615e',wire='#8c9892';
  const post=(s,d,lo,hi,r=.055)=>{
    trim.quad(at(s-r,d,lo),at(s+r,d,lo),at(s+r,d,hi),at(s-r,d,hi),metal);
    trim.quad(at(s,d-r,lo),at(s,d+r,lo),at(s,d+r,hi),at(s,d-r,hi),metal);
  };
  for(const [left,right] of [[site.screenEnd,site.stairLeft],[site.stairRight,site.length-.08]]){
    for(let s=left;s<=right+.01;s+=1.44)post(Math.min(s,right),site.front,floor,floor+.98);
    post(right,site.front,floor,floor+.98);
    for(const h of [.18,.38,.58,.78])beam(left,right,site.front-.012,site.front+.012,floor+h-.013,floor+h+.013,wire);
    beam(left,right,site.front-.055,site.front+.055,floor+.94,floor+1.015,'#a8ada7');
  }
  // The recessed glazed wall remains behind a vertical dark porch screen.
  const screenLeft=.22,screenRight=site.screenEnd,screenDepth=2.26;
  quad(screenLeft,screenRight,.10,.12,floor+.02,'#5e6b69');
  f.rect(screenLeft,screenRight,floor+.16,roof-.20,'#4f6160',.10);
  for(let s=screenLeft;s<screenRight;s+=.20)
    trim.quad(at(s,screenDepth,floor+.08),at(s+.035,screenDepth,floor+.08),at(s+.035,screenDepth,roof-.10),at(s,screenDepth,roof-.10),metal);
  for(const h of [.08,roof-floor-.12])beam(screenLeft,screenRight,screenDepth-.04,screenDepth+.04,floor+h-.045,floor+h+.045,metal);
  // Deep eave over the terrace and a low pale gable over the screened bay.
  roofs.quad(at(-.13,-.04,roof),at(site.length+.13,-.04,roof),at(site.length+.13,site.front+.12,roof-.07),at(-.13,site.front+.12,roof-.07),'#777b77');
  beam(-.13,site.length+.13,site.front+.08,site.front+.17,roof-.20,roof-.07,'#646966');
  for(const s of [.12,site.length-.12])post(s,site.front-.03,floor,roof-.16,.075);
  const apex=(screenLeft+screenRight)/2;
  trim.tri(at(screenLeft,site.front+.19,roof+.04),at(screenRight,site.front+.19,roof+.04),at(apex,site.front+.19,roof+.67),'#e2dfd6');
  for(let y=roof+.12;y<roof+.45;y+=.11){
    const half=(screenRight-screenLeft)/2*(1-(y-roof)/.67)-.20;
    beam(apex-half,apex+half,site.front+.20,site.front+.23,y,y+.025,'#9ca39f');
  }
  // Handrails make the stair opening legible from the lawn.
  for(const s of [site.stairLeft,site.stairRight]){
    for(const d of [site.front+.06,site.stairEnd-.05])post(s,d,d<site.front+.2?floor-.14:floor-site.rise,floor+.80-(d-site.front)*site.rise/(site.stairEnd-site.front));
    trim.quad(at(s-.025,site.front+.06,floor+.79),at(s+.025,site.front+.06,floor+.79),
      at(s+.025,site.stairEnd-.05,floor+.79-site.rise),at(s-.025,site.stairEnd-.05,floor+.79-site.rise),metal);
  }
}
