import {porchRailFootZ,porchRailHeadZ,porchRailTop,porchRailX} from './childrens-center-porch-site.js';

// Operator's undated public approach photos show a gray gabled porch,
// white posts and dense plants framing the entrance. The porch depth and
// floor datum are estimated from the wall and the approach grade.
export function addChildrensCenterPorch(batch,ground){
 const wall=-197.14,front=-201.40, left=528.65,right=535.65;
 const floor=ground(532.35,wall), eave=floor+2.20, peak=eave+1.30;
 const p=(x,y,z)=>[x,y,z], quad=(a,b,c,d,color)=>batch.quad(a,b,c,d,color);
 const box=(x0,x1,y0,y1,z0,z1,color)=>{
  quad(p(x0,y0,z0),p(x1,y0,z0),p(x1,y1,z0),p(x0,y1,z0),color);
  for(const x of [x0,x1])quad(p(x,y0,z0),p(x,y0,z1),p(x,y1,z1),p(x,y1,z0),color);
  quad(p(x0,y1,z0),p(x1,y1,z0),p(x1,y1,z1),p(x0,y1,z1),color);
 };
 const white='#e8e6dc', gray='#9a9e92';
 // The column locations and shallow depth are proportional estimates only.
 for(const x of [left,right]){
  const base=ground(x,front);
  box(x-.22,x+.22,base,eave,front-.18,front+.18,white);
  box(x-.28,x+.28,base,base+.32,front-.23,front+.23,gray);
 }
 box(left-.3,right+.3,eave-.16,eave+.08,front-.22,front+.18,white);
 batch.tri(p(left-.25,eave+.08,front),p(right+.25,eave+.08,front),p((left+right)/2,peak,front),gray);
 for(const [x1,y1,x2,y2] of [[left,eave,(left+right)/2,peak],[right,eave,(left+right)/2,peak]]){
  const width=.12, dx=x2-x1,dy=y2-y1,n=Math.hypot(dx,dy),ox=-dy/n*width,oy=dx/n*width;
  quad(p(x1+ox,y1+oy,front-.03),p(x1-ox,y1-oy,front-.03),p(x2-ox,y2-oy,front-.03),p(x2+ox,y2+oy,front-.03),white);
  quad(p(x1,y1,front),p(x1,y1,wall),p(x2,y2,wall),p(x2,y2,front),'#737b75');
 }
 // Estimated white stair rails follow the six-tread profile.
 for(const x of porchRailX){
  for(let i=0;i<5;i++){
   const z=-201.50-i*.62,y=51.53-i*.245;
   box(x-.035,x+.035,y,y+.88,z-.035,z+.035,white);
  }
  const z0=porchRailHeadZ,z1=porchRailFootZ,y0=porchRailTop(z0)-.09,y1=porchRailTop(z1)-.09;
  for(const dx of [-.04,.04])quad(p(x+dx,y0,z0),p(x+dx,y1,z1),p(x+dx,y1+.09,z1),p(x+dx,y0+.09,z0),white);
 }
 // A visual door and side lights; the documented door colour has changed.
 box(531.72,532.98,floor+.05,floor+2.02,wall-.09,wall-.01,white);
 box(531.82,532.88,floor+.10,floor+1.94,wall-.12,wall-.095,'#717f79');
 for(const x of [531.48,533.22])box(x-.12,x+.12,floor+.17,floor+1.88,wall-.12,wall-.02,'#81908d');
}
