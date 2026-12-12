import {geo} from './map-data.js';
import {studyPoint,studyMid,studyBase,studyBands,studyRise} from './child-study-entry-site.js';
// Four estimated shallow risers and flanking stone cheeks; no inferred path.
export function addStudyEntry(batch,ground){
 const base=studyBase(ground),left=.75,right=2*studyMid-.75;
 const p=(t,d,y)=>{const [x,z]=studyPoint(t,d);return [x,y,z];};
 const land=(t,d)=>{const [x,z]=studyPoint(t,d);return ground(x,z);};
 for(const b of studyBands){
  const y=base+b.rise,lo=y-.18;
  batch.part('pavement').quad(p(left,b.front,y),p(right,b.front,y),p(right,b.back,y),p(left,b.back,y),'#aaa999');
  batch.quad(p(left,b.back,lo),p(right,b.back,lo),p(right,b.back,y),p(left,b.back,y),'#8f9082');
 }
 // The landing runs past the ends of the cheeks to the recessed door.
 const landing=studyBands.at(-1);
 for(const t of [left,right]){
  const {front,back}=landing,top=base+landing.rise;
  batch.quad(p(t,front,land(t,front)-.08),p(t,back,land(t,back)-.08),p(t,back,top),p(t,front,top),'#929489');
 }
 // Stone cheeks slope down beside the stair, clear of its walking surface.
 for(const [l,r] of [[left-.48,left],[right,right+.48]]){
  const top=(d)=>base+.12+(2.6-d)*.30;
  batch.quad(p(l,1,top(1)),p(r,1,top(1)),p(r,2.65,top(2.65)),p(l,2.65,top(2.65)),'#aaa99d');
  for(const t of [l,r])batch.quad(p(t,1,land(t,1)-.05),p(t,2.65,land(t,2.65)-.05),p(t,2.65,top(2.65)),p(t,1,top(1)),'#929489');
 }
 // Only the paving immediately at the toe appears in the photograph.
 for(let i=0;i<4;i++){
  const l=left-.48+(right-left+.96)*i/4,r=left-.48+(right-left+.96)*(i+1)/4;
  const q=(t,d)=>p(t,d,land(t,d)+.025);
  batch.quad(q(l,2.65),q(r,2.65),q(r,3.15),q(l,3.15),'#777a73');
 }
 // Two threshold planters visible in the photo. Fronds are illustrative and
 // sit outside the central doorway's walking space.
 const floor=base+.72;
 for(const t of [studyMid-1.75,studyMid+1.75]){
  const d=-.26, pot='#524c3a';
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
   const q=(angle,r,h)=>p(t+Math.cos(angle)*r,d+Math.sin(angle)*r,floor+h);
   batch.quad(q(a,.17,.01),q(b,.17,.01),q(b,.24,.28),q(a,.24,.28),pot);
   for(let j=0;j<2;j++){
    const angle=a+j*.21,dx=Math.cos(angle),dz=Math.sin(angle),color=j?'#718b50':'#557746';
    batch.tri(p(t,d,floor+.25),p(t+dx*.50-dz*.08,d+dz*.50+dx*.08,floor+.48),p(t+dx*.16+dz*.08,d+dz*.16-dx*.08,floor+.74),color);
   }
  }
 }

}

// The 2022 Google Earth top view (42.2954766,-71.2987979, heading 0, tilt 0) shows a one-storey porch with a flat
// roof along the middle of the south wall (edge 1), about 13 m long and 3 m deep. The ground there falls about 2 m
// below the main floor, so the porch stands at the lower ground with its roof at the main floor. Its posts and floor
// are not resolved in the mesh; the stair the top view shows south of it is not drawn.
export const studySouthPorch={from:6.8,to:20,depth:3,posts:4};
const southWall=(()=>{const b=geo.buildings[79],a=b.poly[1],c=b.poly[2],len=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;
  return (t,d,y)=>[a[0]+ux*t-uz*d,y,a[1]+uz*t+ux*d];})();
const porchPosts=()=>{const {from,to,depth,posts}=studySouthPorch;return Array.from({length:posts},(_,k)=>[from+.15+(to-from-.3)*k/(posts-1),depth-.15]);};
// The porch posts stop a walker, as walking blocks.
export const studySouthPorchPosts=porchPosts().map(([t,d])=>({name:'Child Study Center porch post',
  poly:[[t-.1,d-.1],[t+.1,d-.1],[t+.1,d+.1],[t-.1,d+.1]].map(([u,v])=>{const q=southWall(u,v,0);return [q[0],q[2]];})}));
export function addStudySouthPorch(batch,ground){
  const p=southWall;
  const land=(t,d)=>{const q=p(t,d,0);return ground(q[0],q[2]);};
  const {from,to,depth}=studySouthPorch,top=studyBase(ground)+studyRise-.04,under=top-.26,white='#e8e6dc';
  // Roof slab and fascia, a soffit underneath.
  batch.quad(p(from,0,top),p(to,0,top),p(to,depth,top),p(from,depth,top),'#9b9a92');
  batch.quad(p(from,depth,under),p(to,depth,under),p(to,depth,top),p(from,depth,top),white);
  for(const t of [from,to])batch.quad(p(t,0,under),p(t,depth,under),p(t,depth,top),p(t,0,top),white);
  batch.quad(p(from,depth,under),p(to,depth,under),p(to,0,under),p(from,0,under),'#c9c7bd');
  // Square posts on the front, from the ground to the soffit.
  for(const [t,d] of porchPosts()){
    const r=.1;
    for(const [t0,d0,t1,d1] of [[t-r,d+r,t+r,d+r],[t+r,d+r,t+r,d-r],[t+r,d-r,t-r,d-r],[t-r,d-r,t-r,d+r]])
      batch.quad(p(t0,d0,land(t0,d0)-.05),p(t1,d1,land(t1,d1)-.05),p(t1,d1,under),p(t0,d0,under),white);
  }
  // A paved floor following the ground.
  const n=Math.ceil((to-from)/1.5),m=2;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const t0=from+(to-from)*i/n,t1=from+(to-from)*(i+1)/n,d0=depth*j/m,d1=depth*(j+1)/m;
    batch.quad(p(t0,d1,land(t0,d1)+.02),p(t1,d1,land(t1,d1)+.02),p(t1,d0,land(t1,d0)+.02),p(t0,d0,land(t0,d0)+.02),'#8c8d85');}
}
