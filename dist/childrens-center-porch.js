import {geo} from './map-data.js';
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

// The September 2012 panorama from the west shows the set-back north-west wing under a plain
// hip. The surveyed roof there rises to a 62 m spike along the wing's east wall, a return the
// height field drew from the taller block behind. Rebuild that wing as a hip on its 54.1 m
// eave, its ridge at the height of the surveyed ridges beside it, and close it to the main roof.
export const childrensWing={west:513.35,east:519.35,north:-199.4,south:-190.7,eave:54.1,ridge:57.0};
export function childrensCenterRoof(survey){
  const {west,east,north,south,eave,ridge}=childrensWing,v=[...survey.v],count=v.length/3;
  const at=k=>[v[k*3]/10,v[k*3+1]/10,v[k*3+2]/10];
  const inWing=([x,,z])=>x>west-.2&&x<east+.2&&z>north-.2&&z<south-.2;
  const rim=new Set(survey.edges.flat()),ids=[...Array(count).keys()];
  // The wing stands on its eave, as its measured west wall does; nothing inside it rises past the ridge.
  for(const k of ids)if(inWing(at(k)))v[k*3+1]=Math.round((rim.has(k)?eave:Math.min(at(k)[1],ridge))*10);
  const add=(x,y,z)=>{v.push(Math.round(x*10),Math.round(y*10),Math.round(z*10));return v.length/3-1;};
  const mid=(west+east)/2,hip=north+(east-west)/2,apex=add(mid,ridge,hip),joint=add(mid,ridge,south);
  const key=(a,b)=>a<b?`${a},${b}`:`${b},${a}`,kept=[],dropped=[];
  for(let j=0;j<survey.t.length;j+=3){
    const tri=survey.t.slice(j,j+3),p=tri.map(at);
    (inWing([(p[0][0]+p[1][0]+p[2][0])/3,0,(p[0][2]+p[1][2]+p[2][2])/3])?dropped:kept).push(tri);
  }
  const t=kept.flat();
  // Wind each new face as the survey winds its slopes: upward normal of the same sign.
  const sign=(a,b,c)=>{const [p,q,r]=[a,b,c].map(at);return (q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]);};
  const ref=Math.sign(sign(...survey.t.slice(0,3)))||1;
  const face=(a,b,c)=>{if(Math.abs(sign(a,b,c))<1e-6)return;t.push(...(Math.sign(sign(a,b,c))===ref?[a,b,c]:[a,c,b]));};
  // Each long slope runs from its rim to the ridge; the north end is the hip.
  const wingRim=ids.filter(k=>rim.has(k)&&inWing(at(k)));
  const northRun=wingRim.filter(k=>Math.abs(at(k)[2]-north)<.3).sort((p,q)=>at(p)[0]-at(q)[0]);
  for(const s of [-1,1]){
    const run=wingRim.filter(k=>!northRun.includes(k)&&Math.sign(at(k)[0]-mid)===s).sort((p,q)=>at(q)[2]-at(p)[2]);
    for(let i=1;i<run.length;i++){
      const a=run[i-1],b=run[i],ra=at(a)[2]>hip?joint:apex,rb=at(b)[2]>hip?joint:apex;
      face(a,b,rb);if(ra!==rb)face(a,rb,ra);
    }
    const corner=s<0?northRun[0]:northRun[northRun.length-1];
    if(!run.length)continue;
    face(corner,run[run.length-1],apex);
    // The slope's south end meets the rim corner where the wing joins the main range.
    const ring=survey.edges.find(r=>r.includes(run[0])),j=ring.indexOf(run[0]);
    const joinAt=[ring[(j+1)%ring.length],ring[(j+ring.length-1)%ring.length]].find(k=>!inWing(at(k)));
    if(joinAt!==undefined)face(run[0],joinAt,joint);
  }
  for(let i=1;i<northRun.length;i++)face(northRun[i-1],northRun[i],apex);
  // Edges the dropped faces shared with kept ones are the seam with the main roof: the slopes
  // reach them along the wall line, and the upright triangle under the ridge's end closes it.
  const keptEdges=new Set();for(const tri of kept)for(let i=0;i<3;i++)keptEdges.add(key(tri[i],tri[(i+1)%3]));
  for(const tri of dropped)for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3];if(keptEdges.has(key(a,b)))t.push(a,b,joint);}
  return {...survey,v,t};
}

// The 2022 Google Earth 3D view of the east end (42.2948917,-71.2987250, heading 271, tilt 40) shows a timber deck
// across the whole east wall (edge 15), about 3 m deep, with a railing and a ramp off its south-east corner, and about
// three openings in the wall behind it. The deck stands just over the highest ground along the wall; the ground falls
// away east of it. Its railing and ramp are not resolved in the mesh and are not drawn.
export const childrensEastDeck={face:15,from:.3,to:9.7,depth:2.8,openings:3};
const eastWall=(()=>{const b=geo.buildings[80],a=b.poly[15],c=b.poly[16],len=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;
  // Outward is to the east, to the left of the wall's run south to north.
  return {point:(t,d)=>[a[0]+ux*t-uz*d,a[1]+uz*t+ux*d],local:(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,-(x-a[0])*uz+(z-a[1])*ux]};})();
const deckLevels=new WeakMap();
const deckLevel=ground=>{
  if(!deckLevels.has(ground)){const {from,to}=childrensEastDeck;let top=-Infinity;
    for(let t=from;t<=to+.01;t+=.5)top=Math.max(top,ground(...eastWall.point(t,.2)));deckLevels.set(ground,top+.12);}
  return deckLevels.get(ground);
};
export function childrensEastDeckHeight(x,z,ground){
  if(x<558.5||x>563||z< -191||z> -179)return undefined;
  const [t,d]=eastWall.local(x,z),{from,to,depth}=childrensEastDeck;
  return t>=from&&t<=to&&d>=0&&d<=depth?deckLevel(ground):undefined;
}
export function addChildrensEastDeck(batch,ground){
  const {from,to,depth}=childrensEastDeck,y=deckLevel(ground);
  const p=(t,d,h)=>{const [x,z]=eastWall.point(t,d);return [x,h,z];},land=(t,d)=>ground(...eastWall.point(t,d));
  batch.quad(p(from,depth,y),p(to,depth,y),p(to,0,y),p(from,0,y),'#8a7a66');
  for(let k=1;k<8;k++){const d=depth*k/8;batch.quad(p(from,d-.012,y+.004),p(to,d-.012,y+.004),p(to,d+.012,y+.004),p(from,d+.012,y+.004),'#76685a');}
  // Skirt boards from the deck edge down to the falling ground, on its three open sides.
  const skirt=(t0,d0,t1,d1)=>batch.quad(p(t0,d0,Math.min(y,land(t0,d0))-.05),p(t1,d1,Math.min(y,land(t1,d1))-.05),p(t1,d1,y),p(t0,d0,y),'#7b6c5c');
  for(let k=0;k<4;k++)skirt(from+(to-from)*k/4,depth,from+(to-from)*(k+1)/4,depth);
  skirt(from,0,from,depth);skirt(to,depth,to,0);
}
