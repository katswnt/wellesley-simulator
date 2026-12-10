// The Modular buildings' entrances, shared by the drawn exterior and the walker.
// The College's campus-map photograph from the east path shows the south block's east entrance:
// a deck four risers (about 0.75 m) over the path, a ramp running north along the wall past the
// block's corner, and the stair coming straight out toward the path. The second block's walk-in
// door has a landing and steps. The walker stands on all of them, and the rails stop it.
import {geo} from './map-data.js';

const building=geo.buildings.find(b=>b.name==='Modular buildings');
const ring=building?.poly??[];
// Roof bands by distance north along the west side (ring edge 0 to 1); see services-and-housing-exteriors.js.
export const modularBands=[[-1,23,47.2],[23,49,47.2],[49,72,47.2],[72,97,47.80]];
export const modularEntryFace=30,modularDoorFace=26;
export const modularRamp={length:9.6,width:1.5,deck:1.9,halfDeck:2.6,stairHalf:.95,tread:.28,riser:.18};

function frame(p,q,ground){
  const dx=q[0]-p[0],dz=q[1]-p[1],length=Math.hypot(dx,dz),tx=dx/length,tz=dz/length;
  const point=(s,y,n=0)=>[p[0]+s*tx+n*tz,y,p[1]+s*tz-n*tx];
  const sill=(s,n=0)=>{const r=point(s,0,n);return ground(r[0],r[2]);};
  // Plan coordinates of a map point: s along the wall, n out from it.
  const local=(x,z)=>[(x-p[0])*tx+(z-p[1])*tz,(x-p[0])*tz-(z-p[1])*tx];
  return {length,point,sill,local};
}
// The floor of the block a face belongs to: four risers over the face's grade, under its roof band.
export function modularFaceFloor(i,ground){
  const a=ring[0],b=ring[1],len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  const p=ring[i],q=ring[(i+1)%ring.length],mid=[(p[0]+q[0])/2,(p[1]+q[1])/2],t=(mid[0]-a[0])*ux+(mid[1]-a[1])*uz;
  const band=modularBands.findIndex(([lo,hi])=>t>=lo&&t<=hi),roof=modularBands[band][2];
  const w=frame(p,q,ground),grade=(w.sill(0)+w.sill(w.length))/2;
  return {band,roof,floor:Math.min(grade+.75,roof-2.75)};
}

const plans=new WeakMap();
export function modularEntryPlan(ground){
  if(!ring.length)return null;
  if(plans.has(ground))return plans.get(ground);
  const {length:rampLength,width:rw,deck:n,halfDeck,stairHalf,tread,riser}=modularRamp;
  const e=frame(ring[modularEntryFace],ring[(modularEntryFace+1)%ring.length],ground);
  const floor=modularFaceFloor(modularEntryFace,ground).floor,door=e.length*.62,left=door-halfDeck,right=door+halfDeck;
  const rampStart=left-rampLength,rampBase=Math.min(e.sill(rampStart,.1),e.sill(rampStart,rw))+.035;
  const steps=Math.max(1,Math.min(4,Math.round((floor-e.sill(door,n+.6))/riser)));
  // Each flight shares its fall evenly between its risers, so the last tread steps down onto the path.
  const share=(f,s,from,top,count)=>Math.max(.12,(top-f.sill(s,from+(count-1)*tread+.14))/count);
  const rise=share(e,door,n,floor,steps);
  const d=frame(ring[modularDoorFace],ring[(modularDoorFace+1)%ring.length],ground);
  const landing={door:4.6,floor:modularFaceFloor(modularDoorFace,ground).floor,depth:1.3,half:1.1,stairHalf:.8};
  landing.steps=Math.max(1,Math.min(4,Math.round((landing.floor-d.sill(landing.door,1.8))/riser)));
  landing.riser=share(d,landing.door,landing.depth,landing.floor,landing.steps);
  const plan={entry:e,landingFace:d,floor,door,left,right,rampStart,rampBase,rw,n,steps,stairHalf,tread,riser:rise,landing};
  plans.set(ground,plan);
  return plan;
}

// Height of the deck, ramp, stair treads and landing at a map point, or undefined off them.
export function modularEntryHeight(x,z,ground){
  if(x<398||x>425||z<-40||z>12)return undefined;
  const P=modularEntryPlan(ground);if(!P)return undefined;
  const [s,n]=P.entry.local(x,z);
  if(s>=P.left&&s<=P.right&&n>=0&&n<=P.n)return P.floor;
  if(s>=P.rampStart&&s<P.left&&n>=0&&n<=P.rw)return P.rampBase+(P.floor-P.rampBase)*(s-P.rampStart)/(P.left-P.rampStart);
  if(Math.abs(s-P.door)<=P.stairHalf&&n>P.n&&n<=P.n+(P.steps-1)*P.tread){
    const j=Math.min(P.steps-2,Math.floor((n-P.n)/P.tread));
    return P.floor-(j+1)*P.riser;
  }
  const L=P.landing,[ls,ln]=P.landingFace.local(x,z);
  if(Math.abs(ls-L.door)<=L.half&&ln>=0&&ln<=L.depth)return L.floor;
  if(Math.abs(ls-L.door)<=L.stairHalf&&ln>L.depth&&ln<=L.depth+(L.steps-1)*P.tread){
    const j=Math.min(L.steps-2,Math.floor((ln-L.depth)/P.tread));
    return L.floor-(j+1)*L.riser;
  }
  return undefined;
}

// The rails as thin walking blocks: the ramp's outer rail and the deck's front rail either side of the stair.
export function modularEntryBlocks(ground){
  const P=modularEntryPlan(ground);if(!P)return [];
  const {point}=P.entry,half=.06;
  const rail=(s1,s2,n,name)=>({name,poly:[point(s1,0,n-half),point(s2,0,n-half),point(s2,0,n+half),point(s1,0,n+half)].map(([x,,z])=>[x,z])});
  return [rail(P.rampStart,P.left,P.rw,'Modular buildings ramp rail'),
    rail(P.left+P.rw,P.door-P.stairHalf,P.n,'Modular buildings deck rail'),
    rail(P.door+P.stairHalf,P.right,P.n,'Modular buildings deck rail')];
}
