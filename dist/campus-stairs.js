import {mungerCourtPaving} from './munger-court.js';
import {davisStair} from './arts-campus-walk.js';

// Local, metre-scale profiles. An interval with n risers has n equal treads.
// The heights on the two open Jewett flights and Wang's exposed stair come
// from USGS 2021 returns. Covered intervals and riser counts are approximate.
function flight(name,x,z,dx,dz,width,rows,{cut=false,surface='#b7b3a4',sides='#918979'}={}) {
  const length=Math.hypot(dx,dz);
  return {name,x,z,dx:dx/length,dz:dz/length,width,rows,cut,surface,sides};
}
export const campusStairs=[
  // The architect's gallery passage fixes the east/west axis and clear width.
  flight('Jewett Academic Quad',-71.48,-12.68,-.94886,-.31570,10.17,[
    [-5,null,0],[-1.5,47.60,0],[.55,47.60,0],[5.12,45.44,13],
    [10.12,45.34,0],[11.84,44.60,5],[18.55,44.54,0],
    [24.4,44.54,0],[29.3,43.71,5],[35.1,43.71,0],[39.0,43.07,4],
    [47.0,42.92,0],[57,42.58,0],[64,null,0]
  ],{cut:true}),
  flight('East gate',565.8,-237.6,-6.4,9.2,2.2,[
    [-2.2,null,0],[0,44.18,0],[6.3,45.72,9],[7.7,45.96,2],
    [9.6,46.13,1],[11.21,46.50,2],[13.45,null,0]
  ],{cut:true,surface:'#858784',sides:'#676c68'}),
  // Axis fitted to the class 3/4 return band. The 46.17 m surface above
  // this door is the slate canopy in the architects' photograph.
  flight('Wang southwest entrance',-289.56,-129.76,-6.1,2.2,2.7,[
    [-2.0,41.23,0],[2.45,41.23,0],[6.60,39.25,12],[8.6,39.21,0]
  ],{surface:'#aba8a0',sides:'#787b76'}),
];
const wang=campusStairs[2];
// The lower plaza leads southwest to mapped valley footway 150. Its final
// interval meets the coarser campus terrain at the approaching path.
const bendX=wang.x+wang.dx*8.5,bendZ=wang.z+wang.dz*8.5;
const endX=-303.0,endZ=-120.1,approachLength=Math.hypot(endX-bendX,endZ-bendZ);
campusStairs.push(flight('Wang lower plaza',bendX,bendZ,endX-bendX,endZ-bendZ,2.7,[
  [-1.0,39.21,0],[2.1,39.18,0],[approachLength,null,0]
],{surface:'#aaa99d'}));
campusStairs.push(davisStair);
// The public south-side panorama shows a long stone flight from the path to
// Founders Terrace. The path and south facade fix its axis; the 18 risers and
// two elevations are estimated against the photograph and campus DEM.
// Panorama: https://www.google.com/maps/@?api=1&map_action=pano&panoid=sfsClFtDHjymJMvGPe5ytw
// College terrace plan: https://www1.wellesley.edu/sites/default/files/assets/departments/facilities/files/1998_landscape_master_planpt2.pdf#page=15
export const foundersTerraceStair=flight('Founders Terrace south stair',-9.7,82.5,0,1,3.45,[
  [-.7,42.05,0],[1.2,42.05,0],[16.2,39.15,18],[19.6,null,0]
],{cut:true,surface:'#aba9a2',sides:'#84817b'});
campusStairs.push(foundersTerraceStair);
// The alumni photograph shows a short buff-stone stair between two handrails.
// The relative rise and tread lengths are estimated against the double door.
campusStairs.push(flight('Beebe Quad doorway',-212.48,-211.7,1,0,2.78,[
  [-.1,47.25,0],[.55,47.25,0],[1.55,46.80,3],[1.90,null,0]
],{surface:'#c6bba7',sides:'#a39784'}));

// The broad north landing joins the two ends of the mapped chapel walk.
// The 2025 state aerial locates the paving. Riser count and levels are estimated
// from the street photographs and DEM. Outer ends meet the existing paths.
export const houghtonApproaches={
  2:flight('Houghton west entrance',60,187.45,-14.7,-5,4.8,[[-.1,38.84,0],[1.7,38.84,0],[3.4,38.55,2],[4.6,null,0]]),
  8:flight('Houghton east entrance',93.85,198.95,14.7,5.1,4.4,[[-.1,39.42,0],[2.8,39.42,0],[13.5,null,0]]),
  11:flight('Houghton north entrance',84.5,171.45,5.5,-15.8,8.2,[[-.1,39.66,0],[2.9,39.66,0],[5.5,38.94,5],[6.6,null,0]])
};
const houghtonFlights=Object.values(houghtonApproaches);
campusStairs.push(...houghtonFlights);
const point=(p,s,v)=>[p.x+p.dx*s-p.dz*v,p.z+p.dz*s+p.dx*v];
export function onHoughtonPaving(x,z,margin=0){
  if(x<50-margin||x>110+margin||z<163-margin||z>206+margin)return false;
  return houghtonFlights.some(p=>{
    const a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,v=-a*p.dz+b*p.dx;
    return s>=p.rows[0][0]-margin&&s<=p.rows.at(-1)[0]+margin&&Math.abs(v)<=p.width/2+margin;
  });
}
export const houghtonPaving=Object.values(houghtonApproaches).map(p=>{
  const near=p.rows[0][0],far=p.rows.at(-1)[0],w=p.width/2;
  return [point(p,near,-w),point(p,far,-w),point(p,far,w),point(p,near,w)];
});
export const foundersTerraceStairPlan=(()=>{
  const p=foundersTerraceStair,w=p.width/2,near=p.rows[0][0],far=p.rows.at(-1)[0];
  return [point(p,near,-w),point(p,near,w),point(p,far,w),point(p,far,-w)];
})();
export const foundersTerraceTreads=Array.from({length:18},(_,i)=>{
  const p=foundersTerraceStair,s=1.2+i*(16.2-1.2)/18,w=p.width/2;
  return [point(p,s,-w),point(p,s,w)];
});
export const foundersTerraceRails=[-1,1].map(side=>{
  const p=foundersTerraceStair,w=side*p.width/2;
  return [point(p,-.7,w),point(p,18.0,w)];
});
export function foundersTerraceRailAt(x,z){
  const p=foundersTerraceStair,a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,v=-a*p.dz+b*p.dx;
  return s>=-.25&&s<=18.25&&Math.abs(Math.abs(v)-p.width/2)<.24;
}
function at(x,z) {
  for(const p of campusStairs){
    const a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,v=-a*p.dz+b*p.dx;
    if(s>=p.rows[0][0]&&s<=p.rows.at(-1)[0]&&Math.abs(v)<=p.width/2)return {p,s,v};
  }
  return null;
}
export const campusStairPaving=(x,z)=>mungerCourtPaving(x,z)||at(x,z)!==null;
export function stairBarrier(ground,x,z,feet=-Infinity) {
  for(const p of campusStairs){
    const a=x-p.x,b=z-p.z,s=a*p.dx+b*p.dz,v=-a*p.dz+b*p.dx;
    if(s<p.rows[0][0]+.25||s>p.rows.at(-1)[0]-.25||Math.abs(Math.abs(v)-p.width/2)>.24)continue;
    const q=point(p,s,Math.sign(v)*(p.width/2-.02));
    const walked=campusStairHeight(ground,...q),land=ground(x,z);
    if(p===wang && s<6.6 && feet<walked+.88)return true;
    if(p===foundersTerraceStair&&feet<walked+.90)return true;
    if(p.cut && Math.abs(walked-land)>.48 && feet<Math.max(walked,land)-.15)return true;
  }
  return false;
}
const elevation=(p,row,v,ground)=>row[1]??ground(...point(p,row[0],v));
const sectionCount=(a,b)=>b[2]||Math.max(1,Math.ceil((b[0]-a[0])/2));
function surfaceLevel(p,a,b,v,t,ground){
  const lo=elevation(p,a,v,ground);
  return lo+(elevation(p,b,v,ground)-lo)*t+.025;
}

export function campusStairHeight(ground,x,z) {
  const hit=at(x,z);
  if(!hit)return ground(x,z);
  const {p,s,v}=hit;
  const i=Math.max(1,p.rows.findIndex(row=>row[0]>=s)),lo=p.rows[i-1],hi=p.rows[i];
  const h=elevation(p,lo,v,ground),fraction=(s-lo[0])/(hi[0]-lo[0]);
  if(houghtonFlights.includes(p)||p===foundersTerraceStair){
    // Use the precise section emitted by addCampusStairs, including the
    // diagonal on the apron triangles and the rise at each tread edge.
    const n=sectionCount(lo,hi);
    const section=Math.min(n-1,Math.floor(fraction*n)),f=fraction*n-section;
    const g=(v+p.width/2)/p.width;
    const near=hi[2]?(section+.5)/n:section/n;
    const far=hi[2]?near:(section+1)/n;
    const level=(side,t)=>surfaceLevel(p,lo,hi,side,t,ground);
    const a=level(-p.width/2,near),b=level(p.width/2,near);
    const c=level(p.width/2,far),d=level(-p.width/2,far);
    return g>=f?a*(1-g)+b*(g-f)+c*f:a*(1-f)+c*g+d*(f-g);
  }
  return h+(elevation(p,hi,v,ground)-h)*fraction;
}

// The 15 m terrain DEM bridges over the recessed Jewett court. The surveyed
// stair profiles cut narrow openings through the coarser terrain mesh.
const cutRoutes=campusStairs.filter(p=>p.cut);
const cutBounds=cutRoutes.map(p=>{
  const pts=[p.rows[0][0],p.rows.at(-1)[0]].flatMap(s=>[point(p,s,-p.width/2),point(p,s,p.width/2)]);
  return [Math.min(...pts.map(v=>v[0])),Math.min(...pts.map(v=>v[1])),
    Math.max(...pts.map(v=>v[0])),Math.max(...pts.map(v=>v[1]))];
});
export const terrainNeedsStairCut=(x0,z0,x1,z1)=>cutBounds.some(([l,n,r,s])=>l<=x1&&r>=x0&&n<=z1&&s>=z0);
export const stairTerrainCut=cutRoutes.map(p=>{
  const f=n=>n.toFixed(7);
  return `{vec2 d=p-vec2(${f(p.x)},${f(p.z)});vec2 a=vec2(${f(p.dx)},${f(p.dz)});
    float s=dot(d,a);if(s>=${f(p.rows[0][0])}&&s<=${f(p.rows.at(-1)[0])}
    &&abs(dot(d,vec2(-a.y,a.x)))<=${f(p.width/2)})discard;}`;
}).join('\n');

export function addCampusStairs(batch,ground) {
  for(const p of campusStairs){
    const half=p.width/2;
    if(p.cut){
      for(const end of [p.rows[0][0],p.rows.at(-1)[0]]){
        const seam=v=>{const xy=point(p,end,v);return [xy[0],ground(...xy),xy[1]];};
        const [l,r]=[seam(-half),seam(half)],low=(v,t)=>[v[0],t,v[2]];
        for(let i=0;i<8;i++){
          const a=seam(-half+p.width*i/8),b=seam(-half+p.width*(i+1)/8);
          const h=l[1]+(r[1]-l[1])*i/8,k=l[1]+(r[1]-l[1])*(i+1)/8;
          batch.quad(low(a,h+.026),low(b,k+.026),low(b,b[1]-.15),low(a,a[1]-.15),p.sides);
        }
      }
    }
    for(let i=1;i<p.rows.length;i++){
      const a=p.rows[i-1],b=p.rows[i],steps=b[2];
      const n=sectionCount(a,b);
      const vertex=(s,v,t)=>{
        const [x,z]=point(p,s,v);
        return [x,surfaceLevel(p,a,b,v,t,ground),z];
      };
      if(p===wang && i<=2){
        for(const side of [-1,1]){
          const nearV=side*half,outerV=side*(half+.15);
          const face=[vertex(a[0],nearV,0),vertex(b[0],nearV,1)];
          const cap=[vertex(a[0],outerV,0),vertex(b[0],outerV,1)];
          const top=([x,y,z])=>[x,y+.90,z];
          batch.quad(...face,top(face[1]),top(face[0]),'#9a9b90');
          batch.quad(...cap,top(cap[1]),top(cap[0]),'#767b77');
          batch.quad(top(face[0]),top(face[1]),top(cap[1]),top(cap[0]),'#bcbeb3');
          batch.quad(face[1],cap[1],top(cap[1]),top(face[1]),'#96998e');
        }
      }
      for(let j=0;j<n;j++){
        const t=j/n,u=(j+1)/n,s=a[0]+(b[0]-a[0])*t,end=a[0]+(b[0]-a[0])*u;
        const t0=steps?(t+u)/2:t,t1=steps?t0:u;
        const al=vertex(s,-half,t0),ar=vertex(s,half,t0),bl=vertex(end,-half,t1),br=vertex(end,half,t1);
        batch.quad(al,ar,br,bl,p.surface);
        if(steps){
          const lowL=vertex(s,-half,t),lowR=vertex(s,half,t);
          batch.quad(lowL,al,ar,lowR,p.sides);
          batch.quad(bl,vertex(end,-half,u),vertex(end,half,u),br,p.sides);
          // A narrow, lighter nosing remains visible when descending in shade.
          const toe=Math.min(.027,(end-s)*.09);
          batch.quad(al,ar,vertex(s+toe,half,t0),vertex(s+toe,-half,t0),p===campusStairs[1]?'#95968d':'#b9b6a8');
        }
        for(const [top,far] of [[al,bl],[ar,br]]){
          const low=[top[0],ground(top[0],top[2])-.10,top[2]];
          const lowEnd=[far[0],ground(far[0],far[2])-.10,far[2]];
          batch.quad(top,far,lowEnd,low,p.sides);
        }
      }
    }
    if(p===foundersTerraceStair){
      // Narrow dark iron rails run between the low stone shoulders at the
      // terrace and the path. Posts follow the same tread heights as feet.
      const iron='#363d3a',sideOffsets=[-half+.08,half-.08];
      const location=(s,v,up=0)=>{
        const [x,z]=point(p,s,v);return [x,campusStairHeight(ground,x,z)+up,z];
      };
      for(const v of sideOffsets){
        for(let s=0;s<=18;s+=2){
          const foot=location(s,v,.03),head=location(s,v,.92),dv=.032;
          batch.quad(location(s,v-dv,.03),location(s,v+dv,.03),location(s,v+dv,.92),location(s,v-dv,.92),iron);
          batch.quad([foot[0]-.027,foot[1],foot[2]],[foot[0]+.027,foot[1],foot[2]],[head[0]+.027,head[1],head[2]],[head[0]-.027,head[1],head[2]],iron);
        }
        for(const up of [.55,.93])for(let s=0;s<18;s+=1){
          const a=location(s,v,up),b=location(s+1,v,up);
          batch.quad([a[0]-.03,a[1]-.03,a[2]],[b[0]-.03,b[1]-.03,b[2]],
            [b[0]+.03,b[1]+.03,b[2]],[a[0]+.03,a[1]+.03,a[2]],iron);
        }
      }
    }
  }
}
