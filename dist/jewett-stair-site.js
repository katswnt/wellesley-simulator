import {sampleGrid} from './swimming.js';
import {contains} from './campus-passages.js';

// The owner's winter view from Jewett faces up the stair toward Galen Stone Tower.
// The 2025 MassGIS aerial fixes the landing outline and the fork around the Quad lawn.
export const jewettStair={
  name:'Jewett Academic Quad',x:-71.48,z:-12.68,dx:-.94886/Math.hypot(.94886,.31570),
  dz:-.31570/Math.hypot(.94886,.31570),width:10.17,cut:true,surface:'#b7b3a4',sides:'#918979',
  rows:[[-5,null,0],[-1.5,47.60,0],[.55,47.60,0],[5.12,45.44,13],
    [10.12,45.34,0],[11.84,44.60,5],[18.55,44.54,0],[24.4,44.54,0],
    [29.3,43.71,5],[35.1,43.71,0],[39.0,43.07,4],[47.0,42.92,0],[57,42.58,0],[64,null,0]]
};
const {x,z,dx,dz,width}=jewettStair;
export function jewettStairPoint(s,v){
  return [x+dx*s-dz*v,z+dz*s+dx*v];
}
const half=width/2;
export const jewettPosts=[-3.9,-2.34,-.78,.78,2.34,3.9].map(v=>jewettStairPoint(-.65,v));
export const jewettPostRadius=.158;
// The low posts need clearance for feet and pedals. Their tops sit below the handlebars.
const postCollisionRadius=jewettPostRadius+.24;
export const jewettWall={start:-.55,end:12};
export const jewettCheeks=[-1,1].map(side=>
  [jewettStairPoint(jewettWall.start,side*(half+.13)),jewettStairPoint(jewettWall.end,side*(half+.13))]);
export const jewettUpperPaving=[jewettStairPoint(-1.5,-half),jewettStairPoint(-1.5,half),
  [-68.6,-19.8],[-62.2,-18.7],[-59.2,-17.1],[-55.8,-15.5],[-51.6,-14.4],
  [-52.1,-12.3],[-54.2,-12.7],[-56.4,-12.6],[-57.5,-11.6],[-57.7,-10.2],
  [-57.0,-8.3],[-55.7,-6.1],[-53.4,-3.7],[-54.6,-2.0],[-59.6,-4.5],
  [-62.5,-5.1],[-66.6,-4.9],[-71.8,-6.3]];
export const jewettUpperFlight=[jewettStairPoint(-1.5,-half),jewettStairPoint(-1.5,half),
  jewettStairPoint(12,half),jewettStairPoint(12,-half)];
export const jewettTreads=[[.55,5.12,13],[10.12,11.84,5]].flatMap(([a,b,n])=>
  Array.from({length:n},(_,i)=>[jewettStairPoint(a+(b-a)*i/n,-half),jewettStairPoint(a+(b-a)*i/n,half)]));

export const jewettCopingHeight=s=>48.55-.035*(s+.55);
export function onJewettLanding(x,z){
  return x>-76&&x<-50&&z>-21&&z<0&&contains(jewettUpperPaving,x,z);
}
// Keep the rear edge flush with the surveyed stair and the far edges flush with the asphalt paths.
export function jewettLandingHeight(ground,px,pz){
  const s=(px-x)*dx+(pz-z)*dz;
  const blend=Math.min(1,Math.max(0,(-1.5-s)/5.5));
  return 47.625+(ground(px,pz)+.145-47.625)*blend;
}
export function jewettStairGuardTop(px,pz){
  if(px<-86||px>-66||pz<-24||pz>-6)return -Infinity;
  const s=(px-x)*dx+(pz-z)*dz,v=-(px-x)*dz+(pz-z)*dx;
  if(s>=-.75&&s<=12.2&&Math.abs(Math.abs(v)-(half+.13))<.40)return jewettCopingHeight(s);
  if(Math.abs(s+.65)<postCollisionRadius&&jewettPosts.some(([bx,bz])=>(px-bx)**2+(pz-bz)**2<postCollisionRadius**2))return 48.48;
  return -Infinity;
}

// The two-metre survey interpolates through the south retaining wall, pulling
// the upper path down into the stairwell. Carry the adjoining lawn's grade up
// to the wall. The stair cut still owns the recessed side and its treads.
export function gradeJewettWalk(grid){
  const {step,cols,rows,heights}=grid;
  if(step>2)return;
  const changes=[];
  for(let row=Math.max(0,Math.floor((-18-grid.z)/step));row<rows&&grid.z+row*step<0;row++)
    for(let col=Math.max(0,Math.floor((-96-grid.x)/step));col<cols&&grid.x+col*step< -70;col++){
      const u=grid.x+col*step-x,v=grid.z+row*step-z;
      const along=u*dx+v*dz,across=u*dz-v*dx;
      if(along<=0||along>=19||across<half-Math.SQRT2*step||across>=8.25)continue;
      const at=row*cols+col,bank=sampleGrid(grid,...jewettStairPoint(along,-8.25));
      const t=Math.min(1,along/4,(19-along)/3);
      if(heights[at]<bank)changes.push([at,heights[at]+(bank-heights[at])*t]);
    }
  for(const [at,y] of changes)heights[at]=y;
}
