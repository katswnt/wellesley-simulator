// East Lodge is still a gatehouse at the Washington Street entrance. The
// 1893 and circa-1908 photographs establish its two-storey, steep-roofed
// silhouette, grouped front windows and porch. A 2014 street view confirms
// that the taller, irregular mass survives behind trees. Small trim details
// and the precise current porch enclosure remain unverified.
import {lowestGround} from './landscape-kit.js';
import {eastLodgeGatewayPiers} from './east-lodge-site.js';
export function addEastLodge(b,hAt,{stone,trim,roofs,plainWindows,doors}){
  if(b.name!=='East Lodge')return false;
  const [a,c,d,e]=b.poly;
  const length=Math.hypot(c[0]-a[0],c[1]-a[1]);
  const width=Math.hypot(e[0]-a[0],e[1]-a[1]);
  const ux=(c[0]-a[0])/length,uz=(c[1]-a[1])/length;
  const vx=(e[0]-a[0])/width,vz=(e[1]-a[1])/width;
  const point=(u,v,y)=>[a[0]+u*ux+v*vx,y,a[1]+u*uz+v*vz];
  const ground=(u,v)=>hAt(...[point(u,v,0)[0],point(u,v,0)[2]]);
  const base=lowestGround(b.poly,hAt)-.25;
  const eaves=Math.max(...b.poly.map(p=>hAt(...p)))+6.1;
  const ridge=eaves+3.4;
  const wall='#9e9988',edge='#c4bdab',slate='#505861';
  const face=(batch,p,q,r,s,color)=>batch.quad(p,q,r,s,color);
  const wallU=(u,v0,v1)=>face(stone,point(u,v0,base),point(u,v1,base),point(u,v1,eaves),point(u,v0,eaves),wall);
  const wallV=(v,u0,u1)=>face(stone,point(u0,v,base),point(u1,v,base),point(u1,v,eaves),point(u0,v,eaves),wall);
  wallU(0,0,width);wallU(length,0,width);wallV(0,0,length);wallV(width,0,length);
  // The main roof follows the measured long axis, with visible end gables.
  const p=(u,v,y)=>point(u,v,y);
  face(roofs,p(-.25,-.3,eaves),p(length+.25,-.3,eaves),p(length+.25,width/2,ridge),p(-.25,width/2,ridge),slate);
  face(roofs,p(-.25,width/2,ridge),p(length+.25,width/2,ridge),p(length+.25,width+.3,eaves),p(-.25,width+.3,eaves),slate);
  for(const u of [0,length])stone.tri(p(u,0,eaves),p(u,width,eaves),p(u,width/2,ridge),wall);
  const windowU=(u,v0,v1,y0,y1)=>{
    face(trim,p(u,v0-.12,y0-.11),p(u,v1+.12,y0-.11),p(u,v1+.12,y1+.13),p(u,v0-.12,y1+.13),edge);
    face(plainWindows,p(u,v0,y0),p(u,v1,y0),p(u,v1,y1),p(u,v0,y1),0xffffff);
  };
  const windowV=(v,u0,u1,y0,y1)=>{
    face(trim,p(u0-.12,v,y0-.11),p(u1+.12,v,y0-.11),p(u1+.12,v,y1+.13),p(u0-.12,v,y1+.13),edge);
    face(plainWindows,p(u0,v,y0),p(u1,v,y0),p(u1,v,y1),p(u0,v,y1),0xffffff);
  };
  const lower=eaves-5.05,upper=eaves-2.35;
  // The grouped roadside windows are visible in the historical front view.
  // The lower three-light projection remains visible in the 1908 street view.
  const bayNear=5.15,bayFar=9.15,bayFront=width+.67,bayHead=lower+2.16;
  face(stone,p(bayNear,bayFront,base),p(bayFar,bayFront,base),p(bayFar,bayFront,bayHead),p(bayNear,bayFront,bayHead),wall);
  for(const u of [bayNear,bayFar])face(stone,p(u,width,base),p(u,bayFront,base),p(u,bayFront,bayHead),p(u,width,bayHead),wall);
  face(roofs,p(bayNear-.14,width,bayHead+.32),p(bayFar+.14,width,bayHead+.32),p(bayFar+.14,bayFront+.17,bayHead+.07),p(bayNear-.14,bayFront+.17,bayHead+.07),slate);
  for(const u of [5.55,6.65,7.75]){
    windowV(bayFront+.07,u,u+.76,lower,lower+1.8);
    windowV(width+.065,u,u+.76,upper,upper+1.65);
  }
  for(const u of [3.0,8.75]){
    windowV(-.065,u,u+.88,lower,lower+1.55);
    windowV(-.065,u,u+.88,upper,upper+1.45);
  }
  windowU(length+.065,1.1,2.1,lower,lower+1.8);
  windowU(length+.065,4.15,5.15,upper,upper+1.6);
  for(const v of [1.0,4.65])windowU(-.065,v,v+.8,upper,upper+1.55);
  // Retain the mapped walk-in doorway on the southwest end. The open porch
  // places it inside a recognizable gateway recess without moving the portal.
  const doorGround=ground(-.02,2.45),doorHead=doorGround+2.55;
  face(trim,p(-.09,1.53,doorGround-.05),p(-.09,3.47,doorGround-.05),p(-.09,3.47,doorHead+.16),p(-.09,1.53,doorHead+.16),edge);
  face(doors,p(-.11,1.66,doorGround),p(-.11,3.34,doorGround),p(-.11,3.34,doorHead),p(-.11,1.66,doorHead),0xffffff);
  const porchTop=doorHead+.46,front=-2.25;
  face(roofs,p(front-.25,.45,porchTop),p(.15,.45,porchTop),p(.15,3.15,porchTop+.52),p(front-.25,3.15,porchTop+.52),slate);
  face(roofs,p(front-.25,3.15,porchTop+.52),p(.15,3.15,porchTop+.52),p(.15,5.85,porchTop),p(front-.25,5.85,porchTop),slate);
  // Square stone posts and a shallow raised step echo the visible porch.
  const pillar=(u,v,y0,y1,w)=>{
    for(const [du,dv,eu,ev] of [[-w,-w,w,-w],[w,-w,w,w],[w,w,-w,w],[-w,w,-w,-w]])
      face(stone,p(u+du,v+dv,y0),p(u+eu,v+ev,y0),p(u+eu,v+ev,y1),p(u+du,v+dv,y1),wall);
  };
  for(const v of [.8,5.55])pillar(front,v,ground(front,v)-.07,porchTop,.16);
  const stepY=ground(front,2.45)+.04;
  face(trim,p(front-.38,1.26,stepY),p(front+.18,1.26,stepY),p(front+.18,3.7,stepY),p(front-.38,3.7,stepY),edge);
  // The historic gate and the 2014 street photograph both show substantial
  // masonry posts. Their plan positions follow the mapped pedestrian path.
  for(const {x,z} of eastLodgeGatewayPiers){
    const groundY=hAt(x,z),low=groundY-.13,shoulder=groundY+2.64;
    const q=(dx,dz,y)=>[x+dx,y,z+dz];
    const square=(batch,half,y0,y1,color)=>{
      const ring=[[-half,-half],[half,-half],[half,half],[-half,half]];
      for(let i=0;i<4;i++){
        const v0=ring[i],v1=ring[(i+1)%4];
        face(batch,q(...v0,y0),q(...v1,y0),q(...v1,y1),q(...v0,y1),color);
      }
    };
    square(stone,.54,low,shoulder,wall);
    square(trim,.67,shoulder-.09,shoulder+.17,edge);
    square(stone,.45,shoulder+.17,shoulder+.55,wall);
    for(let i=0;i<4;i++){
      const v0=[[-.48,-.48],[.48,-.48],[.48,.48],[-.48,.48]][i];
      const v1=[[-.48,-.48],[.48,-.48],[.48,.48],[-.48,.48]][(i+1)%4];
      roofs.tri(q(...v0,shoulder+.55),q(...v1,shoulder+.55),q(0,0,shoulder+1.08),slate);
    }
  }
  return {length,width,eaves,ridge,door:[point(0,2.45,0)[0],point(0,2.45,0)[2]]};
}
