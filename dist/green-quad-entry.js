// Edge 34 of Green Hall. Distances run out from the west doors into the Quad.
// Daderot's 2011 close-up and the restoration photograph show three risers;
// the 2025 aerial places the paving between the planting bed and Quad path 248.
const origin=[-1.374,23.8],length=Math.hypot(8.1,15);
const ux=-8.1/length,uz=15/length;
export const greenQuadPoint=(d,s)=>[origin[0]-uz*d+ux*s,origin[1]+ux*d+uz*s];
const side=(x,z)=>(x-origin[0])*ux+(z-origin[1])*uz;
const depth=(x,z)=>-(x-origin[0])*uz+(z-origin[1])*ux;
const near=(x,z)=>x>-16&&x<1&&z>13&&z<27;
export const greenQuadThreshold=48.15;
const rise=.11,half=2.55;
export const greenQuadPlinth={center:half+.14,width:.38,front:1.93,top:greenQuadThreshold+.18};
const ends=[.90,1.37,1.84],toe=ends.at(-1);
// Visible core of the forecourt; the two sides diverge around the planted edge.
const stations=[[toe,-half,half],[3.3,-2.8,1.25],[4.6,-3,.25],[8,-3,.62],[13.25,-2.75,1.55]];
const span=d=>{
  if(d<=toe)return [-half,half];
  const i=stations.findIndex(row=>row[0]>=d);
  const a=stations[i-1],b=stations[i],t=(d-a[0])/(b[0]-a[0]);
  return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
};
const maxDepth=stations.at(-1)[0];
export function onGreenQuadEntry(x,z){
  if(!near(x,z))return false;
  const d=depth(x,z);
  if(d<0||d>maxDepth)return false;
  const [l,r]=span(d),s=side(x,z);
  return s>=l&&s<=r;
}
function apronHeight(ground,x,z,d){
  const t=Math.min(1,Math.max(0,(d-toe)/(3.3-toe)));
  const base=greenQuadThreshold-3*rise;
  return base+(ground(x,z)+.044-base)*t;
}
export function greenQuadEntryHeight(ground,x,z){
  if(!onGreenQuadEntry(x,z))return null;
  const d=depth(x,z),i=ends.findIndex(e=>d<e);
  return i<0?apronHeight(ground,x,z,d):greenQuadThreshold-i*rise;
}
const railStart=.53,railEnd=2.09;
const railY=d=>greenQuadThreshold+.86-.33*Math.max(0,Math.min(1,(d-.90)/(railEnd-.90)));
export function greenQuadGuardTop(x,z){
  if(!near(x,z))return -Infinity;
  const d=depth(x,z),s=Math.abs(side(x,z));
  if(d>=0&&d<=greenQuadPlinth.front+.15&&Math.abs(s-greenQuadPlinth.center)<greenQuadPlinth.width/2+.15)
    return greenQuadPlinth.top;
  if(s>.22)return -Infinity;
  return d>=railStart-.12&&d<=railEnd+.12?railY(d)+.025:-Infinity;
}
export const greenQuadRail=[greenQuadPoint(railStart,0),greenQuadPoint(railEnd,0)];
// The contractor's frontage photo shows the fuller foundation bed to the
// right of the steps and a lower shrub behind the left stone flank.
export const greenQuadPlanting=[
  [1.35,3.82,.98,.70,1.18],[2.06,4.42,1.04,.84,1.05],[1.50,5.30,.94,.78,1.36],
  [1.42,-3.90,.92,.66,.84],[1.90,-4.53,.88,.72,.77]
].map(([d,s,...size])=>[...greenQuadPoint(d,s),...size]);
export const greenQuadTreads=ends.map(d=>[-half,half].map(s=>greenQuadPoint(d,s)));
export const greenQuadPlan=[greenQuadPoint(0,-half),...stations.map(([d,l])=>greenQuadPoint(d,l)),
  ...stations.slice().reverse().map(([d,,r])=>greenQuadPoint(d,r)),greenQuadPoint(0,half)];

export function addGreenQuadEntry(batch,ground){
  function p(d,s,y){const [x,z]=greenQuadPoint(d,s);return [x,y,z];}
  for(const [i,end] of ends.entries()){
    const start=i===0?0:ends[i-1],y=greenQuadThreshold-i*rise;
    batch.quad(p(start,-half,y),p(start,half,y),p(end,half,y),p(end,-half,y),'#bebbb0');
    batch.quad(p(end,-half,y),p(end,half,y),p(end,half,y-rise),p(end,-half,y-rise),'#a39f93');
    for(const s of [-half,half])
      batch.quad(p(start,s,y-.82),p(end,s,y-.82),p(end,s,y),p(start,s,y),'#aaa69b');
  }
  function row(d){
    const [l,r]=span(d);
    return Array.from({length:4},(_,i)=>{
      const s=l+(r-l)*i/3,[x,z]=greenQuadPoint(d,s);
      return [x,apronHeight(ground,x,z,d),z];
    });
  }
  let previous=row(toe);
  for(let k=1;k<stations.length;k++){
    const a=stations[k-1][0],b=stations[k][0],n=Math.ceil((b-a)/2);
    for(let j=1;j<=n;j++){
      const current=row(j===n?b:a+(b-a)*j/n);
      for(let i=1;i<current.length;i++)batch.quad(previous[i-1],previous[i],current[i],current[i-1],'#96958d');
      // The apron leaves the lowest tread up to 0.4 m over the bed beside it: its two sides go down to the ground.
      for(const [u,v] of [[previous[0],current[0]],[current[3],previous[3]]]){
        const low=([x,,z])=>[x,ground(x,z)-.1,z];
        if(u[1]-ground(u[0],u[2])>.02||v[1]-ground(v[0],v[2])>.02)batch.quad(low(u),low(v),v,u,'#aaa69b');
      }
      previous=current;
    }
  }
  // Slender dark iron tube, with an upright at each end and a short level grip.
  const iron='#41423f',railWidth=.027;
  for(const d of [railStart,railEnd]){
    const bottom=greenQuadEntryHeight(ground,...greenQuadPoint(d,0))-.02;
    const corners=[[-1,-1],[-1,1],[1,1],[1,-1]];
    corners.forEach(([v,s],i)=>{
      const [w,t]=corners[(i+1)%4];
      batch.quad(p(d+v*railWidth,s*railWidth,bottom),p(d+w*railWidth,t*railWidth,bottom),
        p(d+w*railWidth,t*railWidth,railY(d)),p(d+v*railWidth,s*railWidth,railY(d)),iron);
    });
  }
  for(const [a,b] of [[railStart,.90],[.90,railEnd]]){
    const y=railY(a),h=railY(b);
    batch.quad(p(a,-railWidth,y+.025),p(a,railWidth,y+.025),p(b,railWidth,h+.025),p(b,-railWidth,h+.025),iron);
    for(const s of [-railWidth,railWidth])batch.quad(p(a,s,y-.025),p(a,s,y+.025),p(b,s,h+.025),p(b,s,h-.025),iron);
  }
}
