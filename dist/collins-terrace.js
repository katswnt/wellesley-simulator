import {seeded} from './landscape-kit.js';

// MassGIS 2025: fit to the visible circular cut-out in the café forecourt.
// The College's 1998 landscape plan and Moneo's court photograph identify
// this as a planted bed. Neither fixes the species or count of today's trees.
const bed={x:-139.69,z:-29.19,r:4.46};

export function addCollinsTerrace(batch,ground){
  const {x,z,r}=bed,random=seeded(1993);
  // The surrounding aggregate mesh is draped 0.175 m over the terrain DEM.
  // Keep the low groundcover and fine exposed soil edge flush with that plane.
  const at=(u,v,lift=0)=>[u,ground(u,v)+.203+lift,v];
  const edge=(i,radius)=>at(x+radius*Math.cos(i*Math.PI/16),z+radius*Math.sin(i*Math.PI/16));
  const center=at(x,z);
  for(let i=0;i<32;i++){
    const p=edge(i,r-.09),q=edge(i+1,r-.09);
    batch.tri(center,p,q,'#59633b');
    batch.quad(p,edge(i,r),edge(i+1,r),q,'#72674e');
  }
  // Low mixed foliage is visible in the courtyard photograph. Use tiny,
  // irregular sprouts in the pavement batch; measured trees render separately.
  const greens=['#72854e','#829058','#5b7442','#687949'];
  for(let j=0;j<84;j++){
    const theta=random()*Math.PI*2,radius=Math.sqrt(random())*(r-.40);
    const u=x+Math.cos(theta)*radius,v=z+Math.sin(theta)*radius;
    const foot=at(u,v,.012),tone=greens[j%greens.length];
    for(let k=0;k<3;k++){
      const angle=theta+k*2.1,dx=Math.cos(angle),dz=Math.sin(angle);
      const reach=.13+random()*.18;
      batch.tri(foot,at(u+dx*reach*.55-dz*.07,v+dz*reach*.55+dx*.07,.075),
        at(u+dx*reach,v+dz*reach,.07+.075*random()),tone);
    }
  }
}
