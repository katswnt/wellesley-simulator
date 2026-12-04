import {contains} from './campus-passages.js';
import {edgeDistance} from './walk-geometry.js';

// The crypt plan and the west ground photographs identify the lower return.
// Keep the original entrance pin and the surveyed wall above the opening.
export const peacePlazaDoor=[61.42,197.65];
export const peacePlazaArrival=[58.41,196.59];
const span=Math.hypot(1.9,5.4),ux=-1.9/span,uz=5.4/span;
function point(u,d=0){
  return [peacePlazaDoor[0]+u*ux-d*uz,peacePlazaDoor[1]+u*uz+d*ux];
}
function along(x,z){
  return (x-peacePlazaDoor[0])*ux+(z-peacePlazaDoor[1])*uz;
}
function out(x,z){
  return -(x-peacePlazaDoor[0])*uz+(z-peacePlazaDoor[1])*ux;
}

// The 2025 aerial fixes the paved plaza between the doorway and the two
// existing ribbons. The thin overlay follows the surveyed lower grade.
const apron=[
  [-.12,-1.25,1.16],[1.55,-.90,2.80],[2.45,-.62,5.15],[3.45,-.32,7.92],
  [5.95,.96,7.10],[8.21,2.32,6.68]
];
export const peacePlazaPlans=apron.slice(1).map(([d,l,r],i)=>{
  const [a,left,right]=apron[i];
  return [point(left,a),point(right,a),point(r,d),point(l,d)];
});
const edgeAxis=[[60.84,198.84],[59.12,199.67],[58.16,201.05],[57.60,203.68]];
const edgeWidth=.28;
const edgePlans=edgeAxis.slice(1).map(([x,z],i)=>{
  const [a,b]=edgeAxis[i],l=Math.hypot(x-a,z-b),dx=(z-b)*edgeWidth/(2*l),dz=(a-x)*edgeWidth/(2*l);
  return [[a+dx,b+dz],[x+dx,z+dz],[x-dx,z-dz],[a-dx,b-dz]];
});
export const peacePlazaEdge=edgePlans;
export const peacePlazaShrubs=[
  [59.50,201.49,.65,.68,1.03],[60.9,202.67,.94,.83,1.46],[61.24,204.35,1.22,1.06,2.32],
  [59.75,204.62,.76,.86,1.29],[59.00,205.67,.56,.60,.87]
];

export function peacePlazaPaving(x,z,margin=0){
  if(x<50-margin||x>63+margin||z<194-margin||z>206+margin)return false;
  return peacePlazaPlans.some(ring=>contains(ring,x,z)||(margin>0&&edgeDistance(ring,x,z)<margin));
}

export function peacePlazaBarrier(x,z,margin=0){
  if(x<57.6-margin||x>61.1+margin||z<198.6-margin||z>204+margin)return false;
  return edgePlans.some(ring=>contains(ring,x,z)||(margin>0&&edgeDistance(ring,x,z)<margin));
}

export const peacePlazaThreshold=ground=>ground(...peacePlazaDoor)+.095;
const apronLevel=(x,z,floor)=>floor-.011*out(x,z);
export function peacePlazaHeight(ground,x,z){
  return peacePlazaPaving(x,z)?apronLevel(x,z,peacePlazaThreshold(ground)):null;
}

export const peacePlazaBounds=[50,194,63,206];
export function peacePlazaTerrainCut(ground){
  const number=x=>x.toFixed(7);
  const inside=peacePlazaPlans.map(ring=>'('+ring.map(([x,z],i)=>{
    const [a,b]=ring[(i+1)%ring.length];
    return `(${number(a-x)}*(p.y-${number(z)})-(${number(b-z)})*(p.x-${number(x)}) >= 0.)`;
  }).join(' && ')+')').join(' || ');
  const floor=number(peacePlazaThreshold(ground));
  const [west,north,east,south]=peacePlazaBounds.map(number),[x,z]=peacePlazaDoor.map(number);
  return `if(p.x>${west}&&p.x<${east}&&p.y>${north}&&p.y<${south}){
    float depth=dot(p-vec2(${x},${z}),vec2(${number(-uz)},${number(ux)}));
    if(vCampusPosition.y>${floor}-.011*depth-.018&&(${inside}))discard;
  }`;
}

export function addPeacePlaza(paint,surface,ground){
  const floor=peacePlazaThreshold(ground);
  for(const ring of peacePlazaPlans){
    const corners=ring.map(([x,z])=>[x,apronLevel(x,z,floor),z]);
    paint.quad(...corners,'#a47b68');
    surface.quad(...corners);
  }
  for(const ring of edgePlans){
    const top=ring.map(([x,z])=>[x,apronLevel(x,z,floor)+.48,z]);
    paint.quad(...top,'#c7c0ac');
    for(let i=0;i<4;i++){
      const a=top[i],b=top[(i+1)%4],bottom=([x,,z])=>[x,Math.min(ground(x,z),apronLevel(x,z,floor))-.07,z];
      paint.quad(a,b,bottom(b),bottom(a),i%2?'#a49e8d':'#b4ac98');
    }
  }
}

const openingHalf=.93,spring=1.53;
const archHeight=u=>spring+Math.sqrt(Math.max(0,openingHalf**2-u*u));

// Two consecutive lidar spans straddle the established crypt entrance.
// Rebuild only these pieces, cutting the true arch into their lower edge.
export function cutPeacePlazaWall(a,b,wall,trim,base,color,floor){
  if(![
    [61.9,196.3,61.4,197.6],
    [61.4,197.6,61,199]
  ].some(([ax,az,bx,bz])=>a[0]===ax&&a[2]===az&&b[0]===bx&&b[2]===bz))return false;
  const start=along(a[0],a[2]),end=along(b[0],b[2]),steps=16;
  const bounds=[start,...Array.from({length:steps+1},(_,i)=>openingHalf*Math.cos(Math.PI*(1-i/steps)))
    .filter(u=>u>start&&u<end),end];
  const vertex=(u,y)=>{
    const t=(u-start)/(end-start);
    return [a[0]+(b[0]-a[0])*t,y??a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  };
  for(let i=1;i<bounds.length;i++){
    const l=bounds[i-1],r=bounds[i],opening=Math.abs((l+r)/2)<openingHalf;
    const height=u=>opening?floor+archHeight(u):base;
    wall.quad(vertex(l,height(l)),vertex(r,height(r)),vertex(r),vertex(l),color,
      [[l/3.5,height(l)/3.5],[r/3.5,height(r)/3.5],[r/3.5,vertex(r)[1]/3.5],[l/3.5,vertex(l)[1]/3.5]]);
  }
  // Retain the existing survey drip strip above these replacement spans.
  const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
  for(const side of [-1,1]){
    const ox=side*dz/length*.055,oz=-side*dx/length*.055;
    const offset=([x,y,z],h)=>[x+ox,y+h,z+oz];
    trim.quad(offset(a,-.15),offset(b,-.15),offset(b,.02),offset(a,.02),'#aaa08f');
  }
  return true;
}

export function addPeacePlazaDoor(trim,doors,floor){
  const vertex=(u,y,d)=>{const [x,z]=point(u,d);return [x,floor+y,z];};
  const rect=(batch,l,r,lo,hi,d,color,uv)=>batch.quad(vertex(l,lo,d),vertex(r,lo,d),vertex(r,hi,d),vertex(l,hi,d),color,uv);
  const face=.30,leaf=-.025,stone='#d2cab5',shadow='#91897a',dark='#45443d',cap=2.88;
  const uv=[[.22,.31],[.38,.31],[.38,.59],[.22,.59]];
  // The outer face and straight coping stand proud of the shadowed leaf.
  for(const side of [-1,1]){
    const l=side<0?-1.36:openingHalf,r=side<0?-openingHalf:1.36;
    rect(trim,l,r,0,cap,face,stone);
    const u=side*openingHalf;
    trim.quad(vertex(u,0,leaf),vertex(u,0,face),vertex(u,spring,face),vertex(u,spring,leaf),shadow);
    trim.quad(vertex(side*1.36,0,0),vertex(side*1.36,0,face),
      vertex(side*1.36,cap,face),vertex(side*1.36,cap,0),stone);
  }
  rect(trim,-1.40,1.40,cap-.12,cap+.02,face+.055,'#d9d1ba');
  trim.quad(vertex(-1.40,cap+.02,0),vertex(1.40,cap+.02,0),
    vertex(1.40,cap+.02,face+.055),vertex(-1.40,cap+.02,face+.055),'#d9d1ba');
  rect(doors,-openingHalf,openingHalf,0,spring,leaf,'#96988b',uv);
  for(let i=0;i<16;i++){
    const a=Math.PI*i/16,b=Math.PI*(i+1)/16;
    const u=openingHalf*Math.cos(a),v=openingHalf*Math.cos(b);
    const top=spring+openingHalf*Math.sin(a),next=spring+openingHalf*Math.sin(b);
    trim.quad(vertex(u,top,face),vertex(v,next,face),vertex(v,cap,face),vertex(u,cap,face),stone);
    trim.quad(vertex(u,top,leaf),vertex(v,next,leaf),vertex(v,next,face),vertex(u,top,face),shadow);
    const outer=t=>vertex((openingHalf+.115)*Math.cos(t),spring+(openingHalf+.115)*Math.sin(t),face+.014);
    trim.quad(vertex(u,top,face+.014),vertex(v,next,face+.014),outer(b),outer(a),i%3===1?'#c9c0aa':'#dcd3bd');
    trim.tri(vertex(0,spring,leaf),vertex(u,top,leaf),vertex(v,next,leaf),dark);
  }
  rect(trim,-.022,.022,.025,spring+.82,leaf+.014,'#504b40');
  for(const u of [-.11,.11])rect(trim,u-.027,u+.027,.91,1.03,leaf+.021,'#b2a58c');
  rect(trim,-.93,.93,-.025,.020,face-.03,'#b7afa0');
}
