// July 2017 west walk. Two runs share a landing and a central iron handrail.
// The 2 m ground grid resolves the lower bank at 4–9 m from the west door.
const axisLength=Math.hypot(14.7,5);
export const houghtonWestStair={
  name:'Houghton west entrance',x:60,z:187.45,dx:-14.7/axisLength,dz:-5/axisLength,
  width:4.8,cut:true,surface:'#b2afa8',sides:'#898783',
  rows:[[-.1,39.35,0],[1.7,39.35,0],[3.4,39.06,2],[4.35,39.06,0],[8.6,37.59,9],[9.8,null,0]]
};
const p=houghtonWestStair;
function plan(s,v=0){return [p.x+p.dx*s-p.dz*v,p.z+p.dz*s+p.dx*v];}
export const chapelWestTreads=p.rows.flatMap(([end,,n],i)=>{
  if(!n)return [];
  const start=p.rows[i-1][0];
  return Array.from({length:n+1},(_,j)=>{
    const s=start+(end-start)*j/n;
    return [plan(s,-p.width/2),plan(s,p.width/2)];
  });
});
// Heights on the rail follow the pitch of each flight, including the flat landing.
const profile=p.rows.slice(1,-1);
const top=level=>level+1.0;
export const chapelWestRail=[plan(profile[0][0]),plan(profile.at(-1)[0])];
export function chapelWestRailTop(x,z){
  const dx=x-p.x,dz=z-p.z,s=dx*p.dx+dz*p.dz,v=dz*p.dx-dx*p.dz;
  if(Math.abs(v)>.22||s<profile[0][0]-.15||s>profile.at(-1)[0]+.15)return -Infinity;
  for(let i=1;i<profile.length;i++){
    const [s0,y0]=profile[i-1],[s1,y1]=profile[i];
    if(s<=s1)return top(y0+(y1-y0)*Math.max(0,(s-s0)/(s1-s0)));
  }
  return top(profile.at(-1)[1]);
}
export function addChapelWestRail(batch){
  const metal='#454845',radius=.032;
  const pt=(s,v,h)=>{const [x,z]=plan(s,v);return [x,h,z];};
  function post(s,y){
    const square=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[s+a*radius,b*radius]);
    for(let i=0;i<4;i++){
      const a=square[i],b=square[(i+1)%4];
      batch.quad(pt(...a,y-.10),pt(...b,y-.10),pt(...b,top(y)),pt(...a,top(y)),metal);
    }
  }
  for(const [s,y] of profile)post(s,y);
  for(let i=1;i<profile.length;i++){
    const [s0,y0]=profile[i-1],[s1,y1]=profile[i];
    const ring=(s,y)=>Array.from({length:6},(_,k)=>{
      const a=k*Math.PI/3;
      return pt(s,radius*Math.cos(a),top(y)-radius+radius*Math.sin(a));
    });
    const a=ring(s0,y0),b=ring(s1,y1);
    for(let k=0;k<6;k++)batch.quad(a[k],a[(k+1)%6],b[(k+1)%6],b[k],metal);
    if(s1-s0>3)post((s1+s0)/2,(y0+y1)/2);
  }
}
