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
  // Street View from Washington Street (August 2023) and the campus approach
  // (July 2017): a one-storey fieldstone cottage under a slate mansard, with a
  // shaped stone gable on the porch end and another on the street face, each
  // with coped scroll shoulders, a round top and a finial; a carved dormer
  // over the painted three-light bay; plain dormers on the slate elsewhere.
  const groundTop=Math.max(...b.poly.map(p=>hAt(...p)));
  const eaves=groundTop+3.6,curb=eaves+2.5,ridge=curb+.8,gableTop=eaves+3.9;
  const wall='#9e9988',edge='#c4bdab',slate='#505861',paint='#e8e4d8',copper='#7fa595';
  const face=(batch,p,q,r,s,color)=>batch.quad(p,q,r,s,color);
  const wallU=(u,v0,v1)=>face(stone,point(u,v0,base),point(u,v1,base),point(u,v1,eaves),point(u,v0,eaves),wall);
  const wallV=(v,u0,u1)=>face(stone,point(u0,v,base),point(u1,v,base),point(u1,v,eaves),point(u0,v,eaves),wall);
  wallU(0,0,width);wallU(length,0,width);wallV(0,0,length);wallV(width,0,length);
  const p=(u,v,y)=>point(u,v,y);
  // Mansard: steep slate from the eave to a curb set 1.1 m in, then a low hip.
  const o=.25,i=1.1,ring=[[-o,-o],[length+o,-o],[length+o,width+o],[-o,width+o]];
  const curbRing=[[i,i],[length-i,i],[length-i,width-i],[i,width-i]];
  for(let k=0;k<4;k++){
    const [a0,a1]=ring[k],[b0,b1]=ring[(k+1)%4],[c0,c1]=curbRing[(k+1)%4],[d0,d1]=curbRing[k];
    face(roofs,p(a0,a1,eaves),p(b0,b1,eaves),p(c0,c1,curb),p(d0,d1,curb),slate);
  }
  const half=width/2,r0=i+(half-i),r1=length-r0;
  face(roofs,p(i,i,curb),p(length-i,i,curb),p(r1,half,ridge),p(r0,half,ridge),slate);
  face(roofs,p(length-i,width-i,curb),p(i,width-i,curb),p(r0,half,ridge),p(r1,half,ridge),slate);
  roofs.tri(p(length-i,i,curb),p(length-i,width-i,curb),p(r1,half,ridge),slate);
  roofs.tri(p(i,width-i,curb),p(i,i,curb),p(r0,half,ridge),slate);
  face(trim,p(-o,-o,eaves-.14),p(length+o,-o,eaves-.14),p(length+o,-o,eaves),p(-o,-o,eaves),edge);
  face(trim,p(length+o,width+o,eaves-.14),p(-o,width+o,eaves-.14),p(-o,width+o,eaves),p(length+o,width+o,eaves),edge);
  // A face frame: s runs along the wall, d outward from it.
  const frame=(at)=>({at,rect:(batch,l,r,y0,y1,color,d=0)=>face(batch,at(l,y0,d),at(r,y0,d),at(r,y1,d),at(l,y1,d),color)});
  const endSW=frame((s,y,d)=>p(-d,s,y)),endNE=frame((s,y,d)=>p(length+d,width-s,y));
  const sideSE=frame((s,y,d)=>p(s,width+d,y)),sideNW=frame((s,y,d)=>p(length-s,-d,y));
  const sash=(f,s,y,w,h,d=.065)=>{
    f.rect(trim,s-w/2-.12,s+w/2+.12,y-.11,y+h+.13,edge,d-.02);
    f.rect(plainWindows,s-w/2,s+w/2,y,y+h,0xffffff,d);
  };
  // Shaped gable: bell-topped profile between scroll shoulders, stone coping.
  const shape=[[-1,0],[-1,.16],[-.84,.24],[-.8,.4],[-.62,.48],[-.58,.66],[-.44,.8],[-.26,.92],[0,1],[.26,.92],[.44,.8],[.58,.66],[.62,.48],[.8,.4],[.84,.24],[1,.16],[1,0]];
  const shapedGable=(f,c,hw,depth)=>{
    const H=gableTop-eaves,pts=shape.map(([x,y])=>[c+x*hw,eaves+y*H]);
    for(let k=1;k<pts.length;k++){
      const [l,y0]=pts[k-1],[r,y1]=pts[k];
      if(r>l)stone.quad(f.at(l,eaves,0),f.at(r,eaves,0),f.at(r,y1,0),f.at(l,y0,0),wall);
      stone.quad(f.at(l,y0-.16,.1),f.at(r,y1-.16,.1),f.at(r,y1+.04,-.12),f.at(l,y0+.04,-.12),edge);
    }
    f.rect(trim,c-.09,c+.09,gableTop,gableTop+.45,edge,0);
    // Cheeks and a slate saddle run back into the mansard.
    const sh=eaves+.48*H,top=gableTop-.25;
    for(const side of [-1,1]){
      const e=c+side*hw*.98;
      face(stone,f.at(e,eaves,0),f.at(e,eaves,-depth),f.at(e,sh,-depth),f.at(e,sh,0),wall);
      face(roofs,f.at(e+side*.08,sh,.02),f.at(c,top,.02),f.at(c,top,-depth),f.at(e+side*.08,sh,-depth),slate);
    }
    face(stone,f.at(c-hw*.98,sh,-depth),f.at(c+hw*.98,sh,-depth),f.at(c,top,-depth),f.at(c,top,-depth),wall);
  };
  const dormer=(f,c,hw,pair,ornate=false)=>{
    const front=-.55,h0=eaves+.15,h1=eaves+2.05,peak=h1+.85;
    f.rect(ornate?trim:stone,c-hw,c+hw,h0,h1,ornate?paint:wall,front);
    for(const side of [-1,1])face(ornate?trim:stone,f.at(c+side*hw,h0,front),f.at(c+side*hw,h0,-1.6),f.at(c+side*hw,h1,-1.6),f.at(c+side*hw,h1,front),ornate?paint:wall);
    roofs.tri(f.at(c-hw-.1,h1,front+.08),f.at(c+hw+.1,h1,front+.08),f.at(c,peak,front+.08),ornate?paint:slate);
    for(const side of [-1,1])face(roofs,f.at(c+side*(hw+.1),h1,front+.08),f.at(c,peak,front+.08),f.at(c,peak,-1.7),f.at(c+side*(hw+.1),h1,-1.7),slate);
    const lights=pair?[-hw*.45,hw*.45]:[0];
    for(const x of lights)sash(f,c+x,h0+.3,pair?hw*.7:hw*1.2,1.45,front+.07);
  };
  const lower=groundTop+.95;
  // Porch end: the gable over the porch, its paired upper sash, a single
  // window toward the north-west corner.
  shapedGable(endSW,3.3,2.7,2.2);
  for(const s of [2.75,3.85])sash(endSW,s,eaves+.4,.8,1.5);
  sash(endSW,.75,lower,.8,1.7);
  sash(endSW,4.75,lower,.75,1.7,.065);
  // Street face: the painted three-light bay with a carved dormer over it,
  // then the second shaped gable with a three-light window and a pair above.
  const bayNear=.9,bayFar=3.5,bayFront=width+.67,bayHead=lower+2.16;
  face(trim,p(bayNear,bayFront,base),p(bayFar,bayFront,base),p(bayFar,bayFront,bayHead),p(bayNear,bayFront,bayHead),paint);
  for(const u of [bayNear,bayFar])face(trim,p(u,width,base),p(u,bayFront,base),p(u,bayFront,bayHead),p(u,width,bayHead),paint);
  face(roofs,p(bayNear-.14,width,bayHead+.32),p(bayFar+.14,width,bayHead+.32),p(bayFar+.14,bayFront+.17,bayHead+.07),p(bayNear-.14,bayFront+.17,bayHead+.07),slate);
  face(stone,p(bayNear,bayFront+.01,base),p(bayFar,bayFront+.01,base),p(bayFar,bayFront+.01,lower-.25),p(bayNear,bayFront+.01,lower-.25),wall);
  for(const u of [1.3,2.2,3.1])sash(sideSE,u,lower,.7,1.8,.67+.07);
  dormer(sideSE,2.2,.85,true,true);
  shapedGable(sideSE,8.4,2.8,2.0);
  for(const u of [7.6,8.4,9.2])sash(sideSE,u,lower,.68,1.8);
  for(const u of [7.9,8.9])sash(sideSE,u,eaves+.4,.8,1.5);
  // Behind trees: the north-west side and the north-east end.
  for(const s of [3.0,8.75])sash(sideNW,length-s,lower,.88,1.55);
  for(const s of [3.3,8.6])dormer(sideNW,length-s,.6,false);
  sash(endNE,width-1.6,lower,.9,1.8);
  dormer(endNE,width/2,.6,false);
  // Retain the mapped walk-in doorway on the southwest end. The open porch
  // places it inside a recognizable gateway recess without moving the portal.
  const doorGround=ground(-.02,2.45),doorHead=doorGround+2.55;
  face(trim,p(-.09,1.53,doorGround-.05),p(-.09,3.47,doorGround-.05),p(-.09,3.47,doorHead+.16),p(-.09,1.53,doorHead+.16),edge);
  face(doors,p(-.11,1.66,doorGround),p(-.11,3.34,doorGround),p(-.11,3.34,doorHead),p(-.11,1.66,doorHead),0xffffff);
  const porchTop=doorHead+.46,front=-2.25;
  // The campus photograph shows a low green copper porch roof.
  face(roofs,p(front-.25,.45,porchTop),p(.15,.45,porchTop),p(.15,3.15,porchTop+.32),p(front-.25,3.15,porchTop+.32),copper);
  face(roofs,p(front-.25,3.15,porchTop+.32),p(.15,3.15,porchTop+.32),p(.15,5.85,porchTop),p(front-.25,5.85,porchTop),copper);
  face(trim,p(front-.25,.45,porchTop-.38),p(front-.25,5.85,porchTop-.38),p(front-.25,5.85,porchTop),p(front-.25,.45,porchTop),edge);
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
