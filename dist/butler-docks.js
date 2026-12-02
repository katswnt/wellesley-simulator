import {butlerDocks,butlerApproaches,butlerBankAt,butlerBankHeight,butlerBankReach,butlerLandingHeight} from './butler-waterfront.js';

// Clip the original planking to each actual platform boundary. The open cut
// in the L and the water between North and South receive no mesh or footing.
export function addButlerDocks(batch,y,ground){
  const wood=['#b9b3a0','#b3ad9a','#bab5a4','#b6b0a0'];
  for(const [k,dock] of butlerDocks.entries()){
    const ring=dock.poly,angle=k===0?-.58:-.133;
    const c=Math.cos(angle),s=Math.sin(angle);
    const u=([x,z])=>[c*x+s*z,-s*x+c*z],point=([x,z])=>[c*x-s*z,y,s*x+c*z];
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[xx,zz]=ring[(i+1)%ring.length];
      batch.quad([x,y-.23,z],[xx,y-.23,zz],[xx,y,zz],[x,y,z],'#766e5d');
    }
    const local=ring.map(u),ends=local.map(p=>p[1]),low=Math.min(...ends),high=Math.max(...ends);
    const cuts=new Set(ends);
    for(let i=Math.ceil(low/.225);i*.225<high;i++)cuts.add(i*.225);
    const rows=[...cuts].sort((a,b)=>a-b);
    // Split where a plank or polygon corner starts. The sorted shoreline-edge
    // crossings then give each visible strip, including the notch in the L.
    for(let i=1;i<rows.length;i++){
      const z0=rows[i-1],z1=rows[i],middle=(z0+z1)/2,spans=[];
      for(let j=0;j<local.length;j++){
        const [x,z]=local[j],[xx,zz]=local[(j+1)%local.length];
        if((z>middle)===(zz>middle))continue;
        const slope=(xx-x)/(zz-z);
        spans.push([x+(middle-z)*slope,x+(z0-z)*slope,x+(z1-z)*slope]);
      }
      spans.sort((a,b)=>a[0]-b[0]);
      for(let j=1;j<spans.length;j+=2){
        const left=spans[j-1],right=spans[j];
        batch.quad(point([left[1],z0]),point([left[2],z1]),point([right[2],z1]),point([right[1],z0]),
          wood[Math.abs(Math.floor(middle/.225))%wood.length]);
      }
    }
  }
  // The bank made up to the boards along every landward edge, where the walker's footing rises to them.
  const earth=['#b3ab8c','#aca485'],R=butlerBankReach;
  const banked=(x,z)=>butlerBankAt(x,z)!==null,foot=(x,z)=>[x,butlerBankHeight(0,x,z,y,ground)-.013,z];
  for(const {poly:ring} of butlerDocks){
    const turn=Math.sign(ring.reduce((n,p,i)=>{const q=ring[(i+1)%ring.length];return n+p[0]*q[1]-q[0]*p[1];},0));
    const out=ring.map((a,i)=>{const b=ring[(i+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[1]-a[1])/len*turn*R,(a[0]-b[0])/len*turn*R,len];});
    for(const [i,a] of ring.entries()){
      const b=ring[(i+1)%ring.length],[nx,nz,len]=out[i],n=Math.ceil(len/.8),[mx,mz]=out.at(i-1);
      for(let k=0;k<n;k++){
        const [p,q]=[k,k+1].map(m=>[a[0]+(b[0]-a[0])*m/n,a[1]+(b[1]-a[1])*m/n]);
        if(banked((p[0]+q[0]+nx)/2,(p[1]+q[1]+nz)/2))batch.quad([p[0],y-.004,p[1]],[q[0],y-.004,q[1]],foot(q[0]+nx,q[1]+nz),foot(p[0]+nx,p[1]+nz),earth[(i+k)%2]);
      }
      // Round each outward corner between the banks of its two edges.
      if((mx*nz-mz*nx)*turn>0&&banked(a[0]+(mx+nx)/3,a[1]+(mz+nz)/3))batch.tri([a[0],y-.004,a[1]],foot(a[0]+mx,a[1]+mz),foot(a[0]+nx,a[1]+nz),earth[0]);
    }
  }
  for(const a of butlerApproaches){
    const [nearLeft,nearRight,farRight,farLeft]=a.poly;
    const vertex=(near,far,t)=>{
      const x=near[0]+(far[0]-near[0])*t,z=near[1]+(far[1]-near[1])*t;
      return [x,butlerLandingHeight(a,x,z,y,ground)+.012,z];
    };
    for(let i=0;i<12;i++){
      const u=i/12,v=(i+1)/12;
      batch.quad(vertex(nearLeft,farLeft,u),vertex(nearRight,farRight,u),vertex(nearRight,farRight,v),vertex(nearLeft,farLeft,v),wood[i%4]);
    }
  }
}
