import {geo} from './map-data.js';
import {paveSurvey} from './paving-clip.js';
import {Batch,seeded} from './landscape-kit.js';
import {collinsBed as bed,collinsTables,collinsSeats,davisPavingLift,davisPlantingIsland} from './davis-plaza-site.js';

// MassGIS 2025: fit to the visible circular cut-out in the café forecourt.
// The College's 1998 landscape plan and Moneo's court photograph identify
// this as a planted bed. Neither fixes the species or count of today's trees.

export function addCollinsTerrace(batch,ground,scene){
  const {x,z,r}=bed,random=seeded(1993);
  // A single fan spanning the bed dipped up to 8 cm below the stems.
  // Follow the same survey triangles as the aggregate and the garden floor.
  const at=(u,v,lift=0)=>[u,ground(u,v)+bed.lift+lift,v];
  for(const face of paveSurvey(davisPlantingIsland,geo.dem,ground,bed.lift))
    batch.tri(...face,'#59633b');
  // Low mixed foliage is visible in the courtyard photograph. Use tiny,
  // irregular sprouts in the pavement batch; measured trees render separately.
  const greens=['#72854e','#829058','#5b7442','#687949'];
  for(let j=0;j<84;j++){
    const theta=random()*Math.PI*2,radius=Math.sqrt(random())*(r-.40);
    const u=x+Math.cos(theta)*radius,v=z+Math.sin(theta)*radius;
    const foot=at(u,v,-.003),tone=greens[j%greens.length];
    for(let k=0;k<3;k++){
      const angle=theta+k*2.1,dx=Math.cos(angle),dz=Math.sin(angle);
      const reach=.13+random()*.18;
      batch.tri(foot,at(u+dx*reach*.55-dz*.07,v+dz*reach*.55+dx*.07,.075),
        at(u+dx*reach,v+dz*reach,.07+.075*random()),tone);
    }
  }
  // The College café photograph shows black tables and chairs behind the
  // plaza bollards. These two groups stay outside the bed and covered stair.
  if(!scene)return;
  const furniture=new Batch(),metal='#303633';
  const box=(cx,cy,cz,w,h,d)=>{
    const x0=cx-w/2,x1=cx+w/2,y0=cy-h/2,y1=cy+h/2,z0=cz-d/2,z1=cz+d/2;
    furniture.quad([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],metal);
    furniture.quad([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],metal);
    furniture.quad([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],metal);
    furniture.quad([x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1],metal);
    furniture.quad([x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],metal);
  };
  const floor=(u,v)=>ground(u,v)+davisPavingLift;
  for(const [cx,cz] of collinsTables){
    const y=floor(cx,cz);
    box(cx,y+.72,cz,.72,.045,.72);
    box(cx,y+.35,cz,.045,.72,.045);
    for(const [dx,dz] of collinsSeats){
      const sx=cx+dx,sz=cz+dz,sy=floor(sx,sz);
      box(sx,sy+.43,sz,.39,.045,.39);
      box(sx+dx*.25,sy+.725,sz+dz*.25,dx?.035:.39,.56,dz?.035:.39);
      for(const ox of [-.15,.15])for(const oz of [-.15,.15]){
        const foot=floor(sx+ox,sz+oz)-.008,top=sy+.43;
        box(sx+ox,(foot+top)/2,sz+oz,.035,top-foot,.035);
      }
    }
  }
  furniture.mesh(scene).name='Collins café terrace tables and chairs';
}
