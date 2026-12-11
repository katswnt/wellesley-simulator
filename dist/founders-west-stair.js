import {contains} from './campus-passages.js';
import {walkLift} from './pavement-dimensions.js';
import {triangleFanHeight} from './walk-geometry.js';

// July 2017 views from below and above the planted west link show long
// shallow steps, then a compact group below the upper flagstone approach.
// Tie the layout to the mapped path and use its surveyed end grades. The
// separate, higher flight directly alongside Founders is outside this site.
const line=[[-69.1,73.9],[-65.5,68.9],[-63.7,67.5],[-54.9,63.9]];
const stations=[0];
const directions=line.slice(1).map(([x,z],i)=>{
  const dx=x-line[i][0],dz=z-line[i][1],len=Math.hypot(dx,dz);
  stations.push(stations[i]+len);
  return [-dz/len,dx/len];
});
function offset(i,v){
  const [x,z]=line[i],a=directions[Math.max(0,i-1)],b=directions[Math.min(directions.length-1,i)];
  const m=v/(1+a[0]*b[0]+a[1]*b[1]);
  return [x+(a[0]+b[0])*m,z+(a[1]+b[1])*m];
}
const mix=(a,b,t)=>a+(b-a)*t;
function point(s,v=0){
  const i=s<=stations[1]?0:s<=stations[2]?1:2;
  const t=(s-stations[i])/(stations[i+1]-stations[i]),a=offset(i,v),b=offset(i+1,v);
  return [mix(a[0],b[0],t),mix(a[1],b[1],t)];
}
const start=.34,end=10.25,stepEdges=[.93,2.01,3.10,4.19,5.28,6.43,7.24,7.60,7.96,8.32];
const width=s=>.94+.16*Math.max(0,1-Math.min(s-start,end-s)/.78);
const section=(s,extra=0)=>[-1,1].map(side=>point(s,side*(width(s)+extra)));
const divisions=[start,start+.78,...stations.slice(1,3),end-.78,end].sort((a,b)=>a-b);
const plan=(extra=0)=>divisions.slice(1).map((s,i)=>[...section(divisions[i],extra),...section(s,extra).reverse()]);
export const foundersWestStairPlan=plan();
export const foundersWestRibbonMask=plan(.46).map(poly=>poly.reverse());
export const foundersWestTreads=stepEdges.map(s=>section(s));
const railStarts=[1.04,2.78,4.45,stations[1],7.40,8.62];
const railLine=railStarts.map(s=>point(s,width(s)+.09));
export const foundersWestRail=railLine;
export const foundersWestBounds=[-71,64,-59,76];
const nearSite=(x,z)=>x>=-71&&x<=-59&&z>=64&&z<=76;
export function foundersWestPaving(x,z){
  return nearSite(x,z)&&foundersWestStairPlan.some(poly=>contains(poly,x,z));
}
export function foundersWestRibbon(a,b){
  return line.slice(1).some(([x,z],i)=>x===b[0]&&z===b[1]&&line[i][0]===a[0]&&line[i][1]===a[1]);
}
const number=n=>n.toFixed(6);
// A small overlap under the tread edges closes the shader cut at every terrain LOD.
export const foundersWestTerrainCut=plan(-.11).map(poly=>{
  const tests=poly.map(([x,z],i)=>{
    const [u,v]=poly[(i+1)%poly.length],a=v-z,b=x-u;
    return `dot(vec2(${number(a)},${number(b)}),p)>=${number(a*x+b*z)}`;
  });
  return `if(${tests.join('&&')})discard;`;
}).join('\n');

export function createFoundersWestStair(ground){
  const toward=s=>{
    const [a,b]=section(s);
    return [ground(...a)+walkLift,ground(...b)+walkLift];
  };
  const lo=toward(start),hi=toward(end);
  const low=lo.reduce((a,b)=>a+b)/2,high=hi.reduce((a,b)=>a+b)/2;
  const stations=[...new Set([...divisions,...stepEdges,8.88])].sort((a,b)=>a-b);
  const level=s=>low+(high-low)*stepEdges.filter(edge=>edge<=s).length/stepEdges.length;
  const slab=stations.slice(1).map((s,i)=>{
    const a=stations[i],b=section(a),c=section(s),y=level(a);
    const l=a===start?lo:[y,y],r=s===end?hi:[y,y];
    const vertex=([x,z],y)=>[x,y,z];
    return [vertex(b[0],l[0]),vertex(b[1],l[1]),vertex(c[1],r[1]),vertex(c[0],r[0])];
  });
  function height(x,z){
    if(!nearSite(x,z))return null;
    for(let i=slab.length-1;i>=0;i--){
      const y=triangleFanHeight(x,z,slab[i]);
      if(y!==null)return y;
    }
    return null;
  }
  const rail=railLine.map(([x,z],i)=>{
    const deck=level(railStarts[i]),cap=deck+.60;
    return {x,z,cap,deck};
  });
  function guardTop(x,z){
    if(!nearSite(x,z))return -Infinity;
    for(let i=1;i<rail.length;i++){
      const a=rail[i-1],b=rail[i],dx=b.x-a.x,dz=b.z-a.z;
      const t=((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz);
      if(t>=0&&t<=1&&Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<.18)return mix(a.cap,b.cap,t);
    }
    return -Infinity;
  }
  return {slab,height,rail,guardTop};
}
