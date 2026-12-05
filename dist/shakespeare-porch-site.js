import {geo} from './map-data.js';
import {triangleFanHeight} from './walk-geometry.js';

// The June 2006 front and October 2014 oblique both show the brick walk
// connecting the front porches and turning out toward the lawn on the east.
const [a,b]=geo.buildings[287].poly,len=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
export const shakespearePoint=(s,d)=>[a[0]+ux*s-uz*d,a[1]+uz*s+ux*d];
export const shakespeareEast={left:15.05,right:18.96,wall:9.88,front:11.48,edge:11.63,
  stairLeft:15.13,stairRight:17.61,tread:.29,count:3};
const e=shakespeareEast;
export const shakespeareFoot=e.edge+(e.count-1)*e.tread;
const walkRows=[
  [3.23,11.89,12.97],[4.42,11.89,13.00],[5.70,11.89,13.01],[7.30,11.89,13.05],
  [8.62,12.04,13.20],[10.15,12.12,13.31],[11.72,12.15,13.35],[13.18,12.22,13.47],
  [14.45,12.24,13.61],[15.13,shakespeareFoot,13.77],[16.36,shakespeareFoot,14.17],[17.61,shakespeareFoot,14.74],
  [18.28,13.10,15.49],[18.84,14.01,16.10],[19.51,15.05,16.69],[20.13,15.94,17.14]
];
const near=(x,z)=>x> -211.5&&x< -189&&z> -25&&z< -10;
const local=(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,-(x-a[0])*uz+(z-a[1])*ux];
const onDeck=(s,d)=>s>=e.left-.07&&s<=e.right+.07&&d>=e.wall-.08&&d<=e.edge;
const onTreads=(s,d)=>s>=e.stairLeft&&s<=e.stairRight&&d>e.edge&&d<=shakespeareFoot;
function alongWalk(s,d){
  if(s<walkRows[0][0])return -1;
  const i=walkRows.findIndex(([station],index)=>index>0&&station>=s);
  if(i<0)return -1;
  const [l,inner,outer]=walkRows[i-1],[r,innerEnd,outerEnd]=walkRows[i],u=(s-l)/(r-l);
  return d>=inner+u*(innerEnd-inner)&&d<=outer+u*(outerEnd-outer)?i:-1;
}
export function shakespearePaving(x,z){
  if(!near(x,z))return false;
  const [s,d]=local(x,z);
  return onDeck(s,d)||onTreads(s,d)||alongWalk(s,d)>0;
}

export const shakespeareWalkPlan=walkRows.map(([s,d])=>shakespearePoint(s,d))
  .concat(walkRows.slice().reverse().map(([s,,d])=>shakespearePoint(s,d)));
const stairRect=(l,r,back,front)=>[[l,back],[r,back],[r,front],[l,front]].map(([s,d])=>shakespearePoint(s,d));
export const shakespeareStairPlan=stairRect(e.left,e.right,e.wall,e.edge);
export const shakespeareStepPlan=stairRect(e.stairLeft,e.stairRight,e.edge,shakespeareFoot);
export const shakespeareTreads=Array.from({length:e.count},(_,i)=>
  [e.stairLeft,e.stairRight].map(s=>shakespearePoint(s,e.edge+i*e.tread)));

export function createShakespearePorch(ground){
  const center=(e.stairLeft+e.stairRight)/2;
  const foot=ground(...shakespearePoint(center,shakespeareFoot))+.065;
  const deck=foot+.36;
  const rise=(deck-foot)/e.count;
  const heightAt=(s,d)=>{
    const [x,z]=shakespearePoint(s,d);
    const fade=Math.min(1,Math.min(s-walkRows[0][0],walkRows.at(-1)[0]-s)*1.25);
    const blend=s>=e.stairLeft&&s<=e.stairRight?Math.max(0,1-Math.abs(d-shakespeareFoot)/.59):0;
    const grade=ground(x,z)+.046*Math.max(.16,fade);
    return grade+(foot-grade)*blend;
  };
  const rows=walkRows.map(([s,inner,outer])=>[inner,(inner+outer)/2,outer].map(d=>{
    const [x,z]=shakespearePoint(s,d);
    return [x,heightAt(s,d),z,s,d];
  }));
  const walkFaces=rows.slice(1).map(([a,b,c],i)=>{
    const [d,e,f]=rows[i];
    return [[d,a,b,e],[e,b,c,f]];
  });
  function height(x,z){
    if(!near(x,z))return null;
    const [s,d]=local(x,z);
    if(onDeck(s,d))return deck;
    if(onTreads(s,d))return deck-rise*Math.min(e.count-1,1+Math.floor((d-e.edge)/e.tread));
    const row=alongWalk(s,d);
    if(row<1)return null;
    for(const face of walkFaces[row-1]){
      const y=triangleFanHeight(x,z,face);if(y!==null)return y;
    }
    return null;
  }
  return {foot,deck,rise,height,walkFaces:walkFaces.flat()};
}
