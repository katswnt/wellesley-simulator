import {geo} from './map-data.js';

// Jarred Stanley's WCW ground photo identifies the porch and paired rails.
// The wall plane follows the existing cottage footprint. Sizes are estimates.
export const simpsonPorch={face:6,center:3.76,half:1.665,landing:1.39,run:.28,rail:1.46,walkHalf:1.74,walkEnd:8.10};
const {face,center,half,landing,run,rail,walkHalf,walkEnd}=simpsonPorch;
const [a,b]=geo.buildings[77].poly.slice(face,face+2);
const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
const cx=a[0]+center*ux,cz=a[1]+center*uz;
export const simpsonPoint=(s,d=0)=>[cx+s*ux-uz*d,cz+s*uz+ux*d];
const local=(x,z)=>[(x-cx)*ux+(z-cz)*uz,-(x-cx)*uz+(z-cz)*ux];
const near=(x,z)=>x>322&&x<330&&z>49&&z<60;
export const simpsonStairFoot=landing+3*run;
export const simpsonStairBands=Array.from({length:4},(_,i)=>({
  start:i===0?0:landing+(i-1)*run,end:landing+i*run,rises:4-i
}));
export const simpsonWalkRows=[simpsonStairFoot,2.50,2.75,3,3.4,3.8,4.2,4.6,5,5.4,5.8,6.2,6.6,7,7.4,7.8,walkEnd];
const rectangle=(w,back,front)=>[simpsonPoint(-w,back),simpsonPoint(w,back),simpsonPoint(w,front),simpsonPoint(-w,front)];
export const simpsonStairPlan=rectangle(half,0,simpsonStairFoot);
export const simpsonWalkPlan=rectangle(walkHalf,simpsonStairFoot,walkEnd);
export const simpsonTreads=simpsonStairBands.map(({end})=>[-half,half].map(s=>simpsonPoint(s,end)));
export const simpsonRails=[-rail,rail].map(s=>[.24,simpsonStairFoot+.055].map(d=>simpsonPoint(s,d)));

export function simpsonPorchPaving(x,z){
  if(!near(x,z))return false;
  const [s,d]=local(x,z);
  return d>=0&&d<=walkEnd&&Math.abs(s)<=(d<simpsonStairFoot?half:walkHalf);
}

export function createSimpsonPorch(ground){
  const sill=ground(...simpsonPoint(length/2-center))+.23;
  const base=ground(...simpsonPoint(0,simpsonStairFoot))+.095;
  const rise=(sill-base)/4;
  function railTop(d){
    const fraction=Math.max(0,Math.min(1,(d-landing)/(simpsonStairFoot+.055-landing)));
    return sill+.84-(sill-base)*fraction;
  }
  const rowHeight=(s,d)=>{
    const blend=Math.min(1,(d-simpsonStairFoot)/.55);
    const lift=.095*Math.min(1,(walkEnd-d)/.90);
    return base+(ground(...simpsonPoint(s,d))+lift-base)*blend;
  };
  const rows=simpsonWalkRows.map(d=>[-walkHalf,0,walkHalf].map(s=>rowHeight(s,d)));
  // Interpolate on the same triangle split as the visible path.
  function walkAt(s,d){
    const i=simpsonWalkRows.findIndex(depth=>depth>=d);
    if(i<=0)return base;
    const col=s<0?0:1,u=s<0?(s+walkHalf)/walkHalf:s/walkHalf;
    const v=(d-simpsonWalkRows[i-1])/(simpsonWalkRows[i]-simpsonWalkRows[i-1]);
    const a=rows[i-1][col],b=rows[i-1][col+1],c=rows[i][col+1],e=rows[i][col];
    return u>=v?a+(b-a)*u+(c-b)*v:a+(c-e)*u+(e-a)*v;
  }
  function height(x,z){
    if(!simpsonPorchPaving(x,z))return null;
    const [s,d]=local(x,z);
    if(d>=simpsonStairFoot)return walkAt(s,d);
    return base+rise*simpsonStairBands.find(tread=>d<tread.end).rises;
  }
  function guard(x,z,feet=-Infinity){
    if(!near(x,z))return false;
    const [s,d]=local(x,z);
    return d>=.21&&d<=simpsonStairFoot+.08&&Math.abs(Math.abs(s)-rail)<.24&&feet<railTop(d);
  }
  return {base,sill,rise,rows,height,railTop,guard};
}
