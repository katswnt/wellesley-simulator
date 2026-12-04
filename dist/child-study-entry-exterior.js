import {studyPoint,studyMid,studyBase,studyBands} from './child-study-entry-site.js';
// Four estimated shallow risers and flanking stone cheeks; no inferred path.
export function addStudyEntry(batch,ground){
 const base=studyBase(ground),left=.75,right=2*studyMid-.75;
 const p=(t,d,y)=>{const [x,z]=studyPoint(t,d);return [x,y,z];};
 const land=(t,d)=>{const [x,z]=studyPoint(t,d);return ground(x,z);};
 for(const b of studyBands){
  const y=base+b.rise,lo=y-.18;
  batch.quad(p(left,b.front,y),p(right,b.front,y),p(right,b.back,y),p(left,b.back,y),'#aaa999');
  batch.quad(p(left,b.back,lo),p(right,b.back,lo),p(right,b.back,y),p(left,b.back,y),'#8f9082');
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
