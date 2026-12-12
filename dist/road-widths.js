// Reviewed pavement widths (m). Each observation is [metres from the first node,
// left reach, right reach], measured looking down the way in its stored order.
// A positive offset follows [dz,-dx] in the map's east/south coordinates.
// See DATA-SOURCES.md for the survey, clearance checks and uncertain ends.
function profile(width,run,sections,startOffset=0){
  const half=width/2;
  const knots=[[0,half+startOffset,half-startOffset],...sections,[run,half,half]];
  return {width,reach:Math.max(...knots.map(([,l,r])=>Math.max(l,r))),at(s){
    if(s<=0)return {half,offset:startOffset};
    if(s>=run)return {half,offset:0};
    let a=0,b=knots.length-1;
    while(b-a>1){
      const mid=(a+b)>>1;
      if(knots[mid][0]<=s)a=mid;else b=mid;
    }
    const [s0,l0,r0]=knots[a],[s1,l1,r1]=knots[b],t=(s-s0)/(s1-s0);
    const left=l0+(l1-l0)*t,right=r0+(r1-r0)*t;
    return {half:(left+right)/2,offset:(left-right)/2};
  }};
}
// Washington narrows west of Dover. Keep the two mouths, then leave the
// measured walks room on the southeast verge (especially by the service loop).
const washington=profile(12,512.75,[
  [15,4.5,5],[50,4.1,5.4],[75,4.1,5.9],[90,4.5,6.3],[105,6,6.7],
  [135,5.7,6.3],[180,5.6,6.3],[210,5.7,6.3],[240,6.5,5.25],
  [275,6.4,5.4],[325,6.4,5.5],[350,5.9,6.1],[390,6,6],[425,6.15,5.8],
  [455,5.7,6.3],[480,5.7,6.3],[500,5.9,6.1]
]);
// The same sidewalk continues southwest past the College Road entrance.
const washingtonApproach=profile(9.6,95.14,[
  [12,3.9,5.8],[23,4.3,5.3],[65,4.3,5.3],[82,4.2,5.5]
]);
// Keep the south walk open where the long straight at the east end
// converges with it. Allow for the west entry and the parking turnouts.
const central=profile(12.5,1576.41,[
  [12,7.3,5],[45,6.9,5.3],[80,6.2,5.9],[115,5.2,7],[145,5.2,7],
  [180,4.7,7.7],[225,5,7.3],[260,5.6,7.2],[290,5.6,6.8],[345,4.9,7.5],
  [400,5.5,7.1],[475,5.6,7.3],[545,5,7.8],[590,5.3,7.7],[625,5.4,7.8],
  [700,5.5,7.2],[735,5.4,7.5],[753,5.5,8.3],[780,5.7,6.9],[820,5.7,6.8],
  [845,5.7,7.5],[875,5.4,7.6],[900,5.2,7.1],[980,5.1,7.5],[1050,5.1,7.4],
  [1100,5,7.7],[1150,5.2,7.1],[1200,5.6,6.6],[1260,5.8,6.5],[1300,6.1,6.2],
  [1350,6.7,5.5],[1395,7.1,4.9],[1425,6.9,5.5],[1490,6.9,5.7],
  [1520,7,5.9],[1550,6.8,6.2]
],1.1); // Clipped by the west edge of the map. Carry the first offset to the boundary.
// College Road. The photographed post below the bend at 164 m and the
// surveyed Dower poles take precedence over the inferred pavement edge.
const college=profile(6.6,1205.42,[
  [15,4.3,4.3],[40,3.8,4.6],[65,3.2,3.7],[85,3.1,3.4],[117,3,3.8],
  [137,2.5,4],[155,3.7,2.7],[166,3.95,2.35],[180,3.1,3.5],[200,2.9,3.7],
  [223,2.5,3.7],[250,3.1,3.3],[284,3.3,4.1],[300,2.6,4.6],[330,2,4.1],
  [355,2,4.5],[380,3.2,3.7],[410,2.1,4.4],[435,2,4.5],[460,2.3,4.1],
  [500,3.4,3.8],[535,3.2,3.7],[575,3.4,3.8],[605,3.6,3.2],[640,3.4,3.2],
  [660,3.8,2.8],[685,3,3.6],[700,3.2,3.5],[715,2.4,4.2],[735,2.6,4.1],
  [790,2.4,4.5],[830,2.8,4.1],[865,2.7,4.2],[900,2.6,3.8],[935,3.2,4],
  [960,3,3.4],[985,3.2,3.1],[1005,3.5,2.6],[1015,3.5,2.6],[1035,2.7,3.6],
  [1065,2,4.3],[1100,2,4.6],[1135,2,4.5],[1165,2.4,5.6],[1185,3.5,5.4]
]);

// At the east corner of Central the walk continues onto the next way.
const centralEast=profile(13.3,174.39,[
  [10,5.8,7.5],[30,5.5,7.5],[40,5.7,7.5],[50,6.1,6.7],[60,5.7,6.2],
  [70,5.7,5.6],[80,4.5,5.5],[90,4.9,7],[100,5.8,7.7],[125,5.5,7.9],
  [150,5.4,8],[165,5.5,7.5]
]);
// The south end of Washington's sidewalk turns down Service Drive.
const service=profile(7,92.63,[
  [6,4.4,4.6],[15,3.6,4.2],[20,3.5,3.7],[30,3.4,3.7],[45,3.3,3.7],
  [55,3.4,3.5],[65,3.8,3.2],[75,3.7,3.3],[85,3.5,3.6]
]);

// These clipped ways have no osmWay id. Never identify them by array index.
export function roadProfile(p){
  if(!p?.points?.length||p.bridge||p.tunnel)return null;
  const [x,z]=p.points[0],[u,v]=p.points.at(-1);
  if(p.kind==='primary'&&p.width===18.3){
    if(p.name==='Washington Street'&&p.points.length===19&&x===443.1&&z===382.1&&u===830&&v===47.5)return washington;
    if(p.name==='Central Street'&&p.points.length===25&&x===-1020&&z===-171.4&&u===532.1&&v===-305.3)return central;
    if(p.name==='Central Street'&&p.points.length===12&&x===532.1&&z===-305.3&&u===705.6&&v===-316.6)return centralEast;
  }
  if(p.kind==='primary'&&p.width===15.2&&p.name==='Washington Street'&&p.points.length===6&&x===378.8&&z===452.2&&u===443.1&&v===382.1)return washingtonApproach;
  if(p.kind==='service'&&p.width===4.5&&p.name==='College Road'&&p.points.length===76&&x===-290.3&&z===-327.9&&u===443.1&&v===382.1)return college;
  if(p.kind==='residential'&&p.width===10.7&&p.name==='Service Drive'&&p.points.length===11&&x===381.6&&z===449.6&&u===398.5&&v===539)return service;
  return null;
}

// The same edges on the atlas, minimap and Canvas walk. These gentle
// bends use the chord normal, just like their ground ribbons. Cache the
// resulting outline on the Canvas feature, never on the map database.
export function roadOutline(p){
  const profile=roadProfile(p);
  if(!profile)return null;
  const left=[],right=[],points=p.points;
  const normals=points.map((q,i)=>{
    const [x,z]=points[i-1]??q,[u,v]=points[i+1]??q,len=Math.hypot(u-x,v-z);
    return [(v-z)/len,(x-u)/len];
  });
  let run=0;
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z),cuts=Math.ceil(len/4);
    const [nx,nz]=normals[i-1],[mx,mz]=normals[i];
    for(let j=i===1?0:1;j<=cuts;j++){
      const t=j/cuts,{half,offset}=profile.at(run+t*len);
      const at=d=>[x+(u-x)*t+(nx+(mx-nx)*t)*d,z+(v-z)*t+(nz+(mz-nz)*t)*d];
      left.push(at(offset+half));right.push(at(offset-half));
    }
    run+=len;
  }
  return left.concat(right.reverse());
}
