import {upperPlan,upperSlabs,upperWalls,upperCoping} from './harris-upper.js';
export {harrisUpperTreadLines,upperWalls} from './harris-upper.js';
import {contains} from './campus-passages.js';
import {edgeDistance,triangleFanHeight} from './walk-geometry.js';
import {walkLift} from './pavement-dimensions.js';

// OSM 1232826379 and its existing south approach. Keep both facade mouths
// and the 1.8 m covered width. The July 2017 ground views establish the
// separate foreflight and landing. Their elevations fit the existing ground
// endpoints, since the risers have no independent survey.
const line=[[43.3,41.8],[41.7,44.9],[39.2,49.7],[40.8,50.6],[47.8,54.4]];
const segments=line.slice(1).map((b,i)=>{
  const a=line[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  return {a,b,length,normal:[(b[1]-a[1])/length,(a[0]-b[0])/length]};
});
const mix=(a,b,t)=>a+(b-a)*t;
function join(i,v){
  const [x,z]=line[i],a=segments[i-1]?.normal??segments[i].normal,b=segments[i]?.normal??segments[i-1].normal;
  const den=1+a[0]*b[0]+a[1]*b[1];
  return [x+v*(a[0]+b[0])/den,z+v*(a[1]+b[1])/den];
}
function cross(i,t,v){
  const a=join(i,v),b=join(i+1,v);
  return [mix(a[0],b[0],t),mix(a[1],b[1],t)];
}
const width=(i,t)=>i<3?.90:mix(.90,1.10,Math.min(1,t/.15));
const edge=(i,t)=>[-1,1].map(side=>cross(i,t,side*width(i,t)));
const band=(i,a,b)=>[...edge(i,a),...edge(i,b).reverse()];

// Subdivide where the wide steps meet the covered jamb and at the bend.
// Each convex polygon is also used for the local terrain and map.
export const harrisStairPlan=[
  ...segments.slice(0,3).map((_,i)=>band(i,0,1)),
  band(3,0,.15),band(3,.15,1),...upperPlan(edge(0,0))
];
export const harrisStairBounds=[37,35,50,56];
const [west,north,east,south]=harrisStairBounds;
const nearHarris=(x,z)=>x>=west&&x<=east&&z>=north&&z<=south;
export function harrisStairPaving(x,z){
  return nearHarris(x,z)&&harrisStairPlan.some(poly=>contains(poly,x,z));
}
export function harrisStairRibbon({osmWay,kind,points}){
  return osmWay===1232826379||kind==='footway'&&points.length===2&&
    points[0][0]===40.8&&points[0][1]===50.6&&points[1][0]===47.8&&points[1][1]===54.4;
}

const shaderValue=n=>n.toFixed(6);
// Each edge is an oriented line. Keep the discard exactly underneath
// the tread outline, including the turn where the 15 m DEM obscured it.
export const harrisStairTerrainCut=harrisStairPlan.map(poly=>{
  const tests=poly.map(([x,z],i)=>{
    const [u,v]=poly[(i+1)%poly.length],a=v-z,b=x-u;
    return `dot(vec2(${shaderValue(a)},${shaderValue(b)}),p)<=${shaderValue(a*x+b*z)}`;
  });
  return `if(${tests.join('&&')})discard;`;
}).join('\n');

const landingEnd=.16,stairToe=.44;
const foreflight=5;
const lowerLandingRise=.16;
const breaks=[
  {i:0,a:.07,b:.92,count:4},
  {i:1,a:.08,b:.94,count:10},
  {i:2,a:.04,b:.91,count:4},
  {i:3,a:landingEnd,b:stairToe,count:foreflight}
];
export const harrisTreadLines=breaks.flatMap(({i,a,b,count})=>
  Array.from({length:count},(_,j)=>edge(i,mix(a,b,j/count))));

const cheek=(side,inset,t)=>cross(3,t,side*(1.1+inset));
export const harrisCheeks=[-1,1].map(side=>[
  cheek(side,0,.10),cheek(side,.42,.10),cheek(side,.42,.47),cheek(side,0,.47)
]);

// The left mulch bed and its low retaining cap frame the foreflight.
// The right edge keeps the photographed smaller tufts beside the paved route.
export const harrisLowerPlanting=[
  [39.95,52.62,.64,.58,.93],[40.70,53.05,.63,.53,.81],[41.30,53.40,.58,.49,.66],
  [42.08,54.07,.54,.47,.56],[42.76,54.33,.59,.49,.66],[43.40,54.61,.38,.34,.37]
];

export function createHarrisStair(ground){
  const upper=line.slice(0,4).map(([x,z],i)=>ground(x,z)+walkLift+(i===3?lowerLandingRise:0));
  const top=ground(42.3,37.1)+walkLift;
  const slabs=upperSlabs(top,upper[0],edge(0,0));
  const coping=upperCoping(top,upper[0]);
  const toe=ground(...cross(3,stairToe,0))+.01;
  const low=upper.concat(toe);
  const point=(i,t,side,y)=>{
    const [x,z]=cross(i,t,side*width(i,t));
    return [x,y,z];
  };
  function slab(i,a,b,up,down=up){
    const face=[point(i,a,-1,up[0]),point(i,a,1,up[1]),point(i,b,1,down[1]),point(i,b,-1,down[0])];
    const upFace=[face[0],face[3],face[2],face[1]];
    slabs.push({face:upFace,i});
  }
  for(const {i,a,b,count} of breaks){
    const top=low[i],bottom=low[i+1];
    if(i===3){
      slab(i,0,.15,[top,top]);
      slab(i,.15,a,[top,top]);
    }else slab(i,0,a,[top,top]);
    for(let j=0;j<count;j++){
      const y=mix(top,bottom,(j+1)/count);
      slab(i,mix(a,b,j/count),mix(a,b,(j+1)/count),[y,y]);
    }
    if(i<3)slab(i,b,1,[bottom,bottom]);
    else {
      const rows=[b,.56,.73,.87,1];
      const levelsAt=t=>edge(i,t).map(([x,z])=>
        mix(bottom,ground(x,z)+walkLift,Math.min(1,(t-b)/.24)));
      for(let j=1;j<rows.length;j++)slab(i,rows[j-1],rows[j],levelsAt(rows[j-1]),levelsAt(rows[j]));
    }
  }
  function height(x,z){
    if(!nearHarris(x,z))return null;
    // Descending sequence, so the upper tread owns the shared riser edge.
    for(const {face} of slabs){
      const y=triangleFanHeight(x,z,face);
      if(y!==null)return y;
    }
    return null;
  }
  const cheekTop=(x,z)=>{
    const {a,b,length}=segments[3];
    const t=((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/(length*length);
    return mix(upper[3]+.35,toe+.36,Math.max(0,Math.min(1,(t-.10)/.37)));
  };
  function guard(x,z,feet=-Infinity,margin=0){
    if(!nearHarris(x,z))return false;
    const near=poly=>contains(poly,x,z)||margin>0&&edgeDistance(poly,x,z)<Math.min(.17,margin);
    if(z<43)return upperWalls.some((poly,i)=>near(poly)&&
      feet<(triangleFanHeight(x,z,coping[i])??Math.min(...coping[i].map(p=>p[1]))));
    return z>48&&harrisCheeks.some(poly=>near(poly)&&feet<cheekTop(x,z));
  }
  return {slabs,height,guard,cheekTop,coping};
}
