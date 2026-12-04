import {contains} from './campus-passages.js';
import {edgeDistance} from './walk-geometry.js';
import {shaferRack} from './fixture-data.js';

// The College's Quad photographs show both stair feet meeting paved frontage,
// with low brick at the ends where the lawn begins to fall away. The paving
// limits and the taper into the existing surveyed lawn are estimates.
const [rackX,rackZ]=shaferRack;
const forecourt=(rows,height,taper,curb)=>{
  const poly=rows.map(([z,left])=>[left,z]).concat(rows.toReversed().map(([z,,right])=>[right,z]));
  const bounds=[Math.min(...rows.map(([,x])=>x)),rows[0][0],Math.max(...rows.map(([,,x])=>x)),rows.at(-1)[0]];
  return {rows,poly,bounds,height,taper,curb};
};
const beebe=forecourt([
  [-213.12,-212.50,-208.72],[-209.60,-212.50,-208.68],
  [-205.00,-213.55,-208.68],[-199.24,-213.55,-209.12]
],48.50,4.6,'end');
const shafer=forecourt([
  [rackZ-2.71,rackX-2.74,rackX+.81],[rackZ-1.66,rackX-2.51,rackX+.81],
  [rackZ+.05,rackX-1.26,rackX+.81],[rackZ+2.04,rackX-1.26,rackX+.81]
],48.46,3.1,'side');
const sites=[beebe,shafer];
// The photographed tree and the plinth share a planted shelf behind the low
// brick edge. Read the lawn outside it from the terrain survey.
const shaferBayBed=forecourt([[-209.20,-151.46,-147],[-202.01,-151.54,-146.5]],48.46,3);
export const shaferBayPlanting=[
  [-148.93,-209.26,.43,.49,.62],[-149.36,-208.84,.38,.45,.51],[-148.70,-208.88,.37,.40,.48]
];
export const quadForecourtPlans=sites.map(site=>site.poly);
export const shaferRackHeight=shafer.height;

function within(site,x,z,pad=0){
  const [w,n,e,s]=site.bounds;
  return x>=w-pad&&x<=e+pad&&z>=n-pad&&z<=s+pad;
}

export function quadForecourtHeight(x,z){
  return sites.find(site=>within(site,x,z)&&contains(site.poly,x,z))?.height??null;
}

// Raise only the narrow shoulders beneath and beside the pavement. Leaving the
// 2 m surveyed points untouched here creates a 3 m cut next to each bay.
export function gradeQuadForecourts(grid){
  const {x,z,step,cols,rows,heights}=grid;
  for(const site of [...sites,shaferBayBed]){
    const {poly,bounds,height,taper}=site,[w,n,e,s]=bounds;
    for(let row=Math.max(0,Math.ceil((n-taper-z)/step));row<rows&&z+row*step<=s+taper;row++){
      for(let col=Math.max(0,Math.ceil((w-taper-x)/step));col<cols&&x+col*step<=e+taper;col++){
        const u=x+col*step,v=z+row*step,index=row*cols+col;
        const distance=contains(poly,u,v)?0:edgeDistance(poly,u,v);
        if(distance>=taper)continue;
        const blend=1-(distance/taper)**2;
        const level=height-.07-Math.min(.25,distance*.23);
        heights[index]+=Math.max(0,level-heights[index])*blend;
      }
    }
  }
}

export function addQuadForecourts(paint,surface,ground){
  addShaferBayEdge(paint,surface,ground);
  for(const {rows,height,curb} of sites){
    const point=(x,z,y=height)=>[x,y,z];
    const face=(a,b)=>{
      const [x,,z]=a,[u,,v]=b;
      paint.quad(a,b,point(u,v,Math.min(height-.10,ground(u,v)-.05)),
        point(x,z,Math.min(height-.10,ground(x,z)-.05)),'#8a7464');
    };
    for(let i=1;i<rows.length;i++){
      const [z,w,e]=rows[i-1],[v,left,right]=rows[i];
      const a=point(w,z),b=point(left,v),c=point(right,v),d=point(e,z);
      const corners=[a,b,c,d];
      paint.quad(...corners,'#a7a294');
      surface?.quad(...corners);
      face(a,b);
      face(c,d);
      if(i===1)face(d,a);
      if(i===rows.length-1)face(b,c);

      // The downslope edge is capped in pale stone, flush with the pavement.
      if(curb==='side')paint.quad(point(e-.15,z,height+.005),point(right-.15,v,height+.005),
        point(right,v,height+.005),point(e,z,height+.005),'#bcb29e');
      if(curb==='end'&&i===rows.length-1)
        paint.quad(point(left,v-.15,height+.005),point(left,v,height+.005),
          point(right,v,height+.005),point(right,v-.15,height+.005),'#bcb29e');
    }
  }
}

function addShaferBayEdge(paint,surface,ground){
  // The published view fixes the brick edge next to the stand. Blend its
  // far end down with the bank where the photographs lose sight of it.
  const n=18,start=-209.06,end=-202.01;
  const point=(i,side,lift)=>{
    const t=i/n,x=-151.59-.08*t+side,z=start+(end-start)*t;
    const height=ground(x,z);
    return [x,height+lift*Math.min(1,(n-i)/3),z];
  };
  for(let i=0;i<n;i++){
    const a=point(i,-.12,.28),b=point(i+1,-.12,.28),
      c=point(i+1,.12,.28),d=point(i,.12,.28);
    paint.quad(a,b,c,d,'#a49885');
    surface?.quad(a,b,c,d);
    for(const [side,l,r] of [[-.12,a,b],[.12,d,c]])
      paint.quad(l,r,point(i+1,side,-.1),point(i,side,-.1),i%3===1?'#795a4e':'#876a59');
  }
}
