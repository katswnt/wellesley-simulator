import {butlerDocks,butlerApproaches,butlerLandingHeight} from './butler-waterfront.js';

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
