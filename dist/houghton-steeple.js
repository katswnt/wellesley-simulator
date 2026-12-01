// The spire registers as class 5 above the class 6 roof in the 2021 USGS survey.
// The width, lantern openings, corner turrets and finial follow Daderot's July 2011 photographs.
export function addHoughtonSteeple(trim,roofs){
  const cx=77.7,cz=193.5,cos=.944,sin=.330;
  const point=(u,y,v)=>[cx+cos*u-sin*v,y,cz+sin*u+cos*v];
  const square=(r,y,u=0,v=0)=>[[-r,-r],[r,-r],[r,r],[-r,r]].map(([a,b])=>point(u+a,y,v+b));
  function taper(batch,lower,upper,color){
    for(let side=0;side<4;side++){
      const next=(side+1)%4;
      batch.quad(lower[side],lower[next],upper[next],upper[side],color);
    }
  }
  const copper='#4c605e',molding='#647a74',tile='#985e56';
  taper(trim,square(2.37,52.7),square(2.37,60.0),copper);
  taper(trim,square(2.48,55.0),square(2.50,55.25),molding);
  // Paired pointed apertures on all four sides, within projecting corner posts.
  for(let side=0;side<4;side++){
    const s=Math.sin(side*Math.PI/2),c=Math.cos(side*Math.PI/2);
    const face=(x,y,d)=>point(c*x-s*d,y,s*x+c*d);
    for(const mid of [-1.15,0,1.15]){
      const edge=(x,y)=>face(mid+x,y,-2.4);
      trim.quad(edge(-.4,55.45),edge(.4,55.45),edge(.4,58.8),edge(-.4,58.8),'#293732');
      trim.tri(edge(-.4,58.8),edge(.4,58.8),edge(0,59.27),'#293732');
    }
    for(const u of [-2.21,-.57,.57,2.21])trim.quad(face(u-.09,55.15,-2.45),face(u+.09,55.15,-2.45),face(u+.09,59.85,-2.45),face(u-.09,59.85,-2.45),molding);
  }
  taper(trim,square(2.6,59.85),square(2.66,60.17),molding);
  taper(roofs,square(2.78,60.15),square(2.18,60.72),tile);
  taper(roofs,square(2.18,60.72),square(.10,68.52),tile);
  for(const u of [-2.13,2.13])for(const v of [-2.13,2.13])taper(roofs,square(.26,60.5,u,v),square(.02,62.05,u,v),tile);
  taper(trim,square(.09,68.5),square(.015,69.6),'#454b45');
}
