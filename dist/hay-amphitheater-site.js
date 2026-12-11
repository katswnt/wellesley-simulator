import {contains} from './campus-passages.js';

// Survey frame along Alumnae Hall's south face. The 2025 spring ortho shows
// the seat fronts and aisle breaks. Photographed details fix the division
// between pale caps over masonry seats and paired stair treads in each aisle.
const origin=[-406.4,-158.1],length=Math.hypot(35.7,9.1);
const ux=35.7/length,uz=9.1/length;
const bow=u=>.009*(u-27)**2;
export const hayTop=11.55,hayBottom=23.90,hayTiers=13;
const near=2.2,far=25.55,side=1.40;
const outerLeft=9.8,outerRight=49.2,westTaper=7.2,eastTaper=5.3;
const bounds=[-414,-157,-358,-118];
const clamp=t=>Math.max(0,Math.min(1,t));
const progress=d=>clamp((d-hayTop)/(hayBottom-hayTop));
const onSite=(x,z)=>x>bounds[0]&&z>bounds[1]&&x<bounds[2]&&z<bounds[3];
export function hayPoint(u,depth){
  const v=depth+bow(u);
  return [origin[0]+ux*u-uz*v,origin[1]+uz*u+ux*v];
}
export function hayLocal(x,z){
  const dx=x-origin[0],dz=z-origin[1],u=dx*ux+dz*uz;
  return [u,dz*ux-dx*uz-bow(u)];
}
// The September 2012 landing and July 2017 forecourt panoramas show dark
// asphalt rounding the east return. The last section joins the mapped footway.
const eastWalkSections=[
  ...[12,18,24,30,35,40,45,48].map(u=>[hayPoint(u,6.95),hayPoint(u,9.05)]),
  [[-361.25,-134.7],[-361.25,-132.35]],
  [[-359.55,-134.65],[-358.8,-132.75]],
  [[-356.35,-136.85],[-355.55,-134.9]],
  [[-350.65,-138.65],[-349.95,-136.55]]
];
export const hayEastWalk=[
  ...eastWalkSections.map(pair=>pair[0]),
  ...eastWalkSections.map(pair=>pair[1]).reverse()
];
// Leaf litter under the trees at the seat edge. Allow gaps at both stair heads.
export const hayTreeBeds=[
  [[10.2,9.55],[13.6,9.22],[16.2,9.68],[17.4,10.53],[14.5,11.14],[10.1,10.97]],
  [[19.95,9.22],[23.1,9.33],[26.35,10.04],[27.0,10.73],[21.1,11.10],[19.98,10.78]],
  [[35.6,9.62],[39.2,9.26],[43.3,9.24],[46.4,9.84],[47.2,10.65],[42.4,11.26],[38.1,10.99]]
].map(outline=>outline.map(([u,d])=>hayPoint(u,d)));
export function hayEdges(d){
  const t=progress(d);
  return [outerLeft+westTaper*t,outerRight-eastTaper*t];
}
const aisleSlope=.141;
export function hayAisles(d){
  const offset=(d-hayTop)*aisleSlope;
  return [18.87+offset,32.46+offset];
}
export const hayAisleHalf=.85;

export function hayHardscape(x,z){
  if(x>-364&&x<-349&&z>-140&&z<-132&&contains(hayEastWalk,x,z))return true;
  if(!onSite(x,z))return false;
  const [u,d]=hayLocal(x,z),[left,right]=hayEdges(d);
  return d>=near&&d<=hayBottom&&u>=left&&u<=right;
}
export function hayGroundCutContains(x,z){
  if(!onSite(x,z))return false;
  const [u,d]=hayLocal(x,z),[left,right]=hayEdges(d);
  return d>near&&d<far&&u>left-side&&u<right+side;
}
export const hayAmphitheaterBounds=bounds;
export const hayFaceStations=[8.1,13.2,18.3,23.4,28.5];
export const hayBench={center:26.85,depth:24.18,width:4.34,thickness:.64,height:1.08};

export function createHayAmphitheater(ground){
  const average=(d,stations)=>stations.reduce((sum,u)=>sum+ground(...hayPoint(u,d)),0)/stations.length;
  const upper=average(hayTop-1.20,[20,27,34])+.018;
  const lower=average(hayBottom+1.12,[23,28,35])+.016;
  const level=(n,count)=>upper+(lower-upper)*n/count;
  function crossfall(u,d){
    const y=ground(...hayPoint(u,d));
    if(d<=hayTop)return y+(upper-y)*clamp((d-near)/(hayTop-1.6-near));
    return lower+(y-lower)*clamp((d-hayBottom)/(far-hayBottom));
  }
  function height(x,z){
    if(!onSite(x,z))return null;
    const [u,d]=hayLocal(x,z),[left,right]=hayEdges(d);
    if(d<near||d>far||u<left-side||u>right+side)return null;
    const blend=clamp(Math.min((u-left+side)/side,(right+side-u)/side));
    let stone;
    if(d<hayTop||d>=hayBottom)stone=crossfall(u,d);
    else{
      const steps=hayAisles(d).some(a=>Math.abs(u-a)<hayAisleHalf)?hayTiers*2:hayTiers;
      stone=level(Math.floor(progress(d)*steps)+1,steps);
    }
    return blend<1?ground(x,z)+(stone-ground(x,z))*blend:stone;
  }
  const {center,depth,width,thickness,height:benchRise}=hayBench;
  const benchY=height(...hayPoint(center,depth))+.018;
  function barrier(x,z,feet=-Infinity,margin=.24){
    if(!onSite(x,z)||feet>benchY+benchRise)return false;
    const [u,d]=hayLocal(x,z);
    return Math.abs(u-center)<width/2+margin&&Math.abs(d-depth)<thickness/2+margin;
  }
  return {height,level,crossfall,benchY,barrier};
}

const stations=(left,right)=>Array.from({length:17},(_,i)=>left+(right-left)*i/16);
export const hayTerraceTrace=[
  ...stations(...hayEdges(hayTop)).map(u=>hayPoint(u,near)),
  ...stations(...hayEdges(hayBottom)).reverse().map(u=>hayPoint(u,hayBottom))
];
export const haySeatTrace=Array.from({length:hayTiers+1},(_,i)=>{
  const d=hayTop+(hayBottom-hayTop)*i/hayTiers;
  return stations(...hayEdges(d)).map(u=>hayPoint(u,d));
});
export const hayStairTrace=Array.from({length:hayTiers*2+1},(_,i)=>{
  const d=hayTop+(hayBottom-hayTop)*i/(hayTiers*2);
  return hayAisles(d).map(u=>[hayPoint(u-hayAisleHalf,d),hayPoint(u+hayAisleHalf,d)]);
}).flat();

export const hayTerrainCut=`
  if(p.x>${bounds[0]}.0&&p.y>${bounds[1]}.0&&p.x<${bounds[2]}.0&&p.y<${bounds[3]}.0){
    vec2 hay=p-vec2(${origin[0]},${origin[1]});
    float u=dot(hay,vec2(${ux},${uz}));
    float d=dot(hay,vec2(${-uz},${ux}))-.009*(u-27.)*(u-27.);
    float t=clamp((d-${hayTop})/${hayBottom-hayTop},0.,1.);
    if(d>${near}&&d<${far}&&u>${outerLeft}+${westTaper}*t-${side}&&u<${outerRight}-${eastTaper}*t+${side})discard;
  }
`;
export const haySkirt={near,far,side};
