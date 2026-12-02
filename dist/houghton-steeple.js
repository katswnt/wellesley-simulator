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

// The north, west and east gables photographed from the walks have a single large
// traceried window over the doors. The limestone buttresses rise in stages.
export function addHoughtonEntrance({vert,rect,len,threshold,top,trim,doors}){
  const mid=len/2,y=threshold,peak=top(mid),sand='#cabb9f',sill='#d7c9af',shade='#9b8e78';
  const point=(x,h,d)=>vert(mid+x,y+h,d);
  const panel=(l,r,lo,hi,c,d)=>rect(trim,mid+l,mid+r,y+lo,y+hi,c,d);
  // Two circular segments meet at the point of a Gothic arch.
  function arch(x,half,bottom,spring,rise,depth,glass,frame){
    const center=half*.42,radius=half+center,scale=rise/Math.sqrt(radius*radius-center*center);
    const head=u=>spring+scale*Math.sqrt(Math.max(0,radius*radius-(Math.abs(u)+center)**2));
    panel(x-half,x+half,bottom,spring,glass,depth);
    const width=.095;
    for(const side of [-1,1]){
      panel(x+side*half-width/2,x+side*half+width/2,bottom,spring,frame,depth+.02);
      for(let i=0;i<10;i++){
        const u=side*half*i/10,v=side*half*(i+1)/10,a=head(u),b=head(v);
        trim.tri(point(x+u,a,depth),point(x+v,b,depth),point(x+v,spring,depth),glass);
        trim.tri(point(x+u,a,depth),point(x+v,spring,depth),point(x+u,spring,depth),glass);
        trim.quad(point(x+u,a,depth+.02),point(x+v,b,depth+.02),point(x+v,b+.15,depth+.02),point(x+u,a+.15,depth+.02),frame);
      }
    }
  }
  const half=2.75,glass='#465451',spring=7.95,rise=2.65;
  arch(0,half+.14,4.0,spring,rise+.25,.17,shade,sand);
  arch(0,half,4.2,spring,rise,.205,glass,sill);
  for(let i=0;i<5;i++){
    const x=(i-2)*1.04,archSpring=7.75+1.38*(1-Math.abs(i-2)/2);
    arch(x,.46,4.3,archSpring,.62,.235,i%2?'#40514e':'#56635c',sand);
    panel(x-.45,x+.45,6.35,6.40,'#303c38',.26);
  }
  panel(-half-.16,half+.16,4.00,4.22,sill,.28);
  arch(0,half-.1,0,2.35,1.35,.17,'#373c35',sand);
  rect(doors,mid-half+.24,mid+half-.24,y+.03,y+2.28,'#71664f',.20);
  for(let i=0;i<4;i++)panel((i-1.5)*1.18-.018,(i-1.5)*1.18+.018,.05,2.25,'#b4a68c',.22);
  for(const side of [-1,1]){
    const x=side*(half+.64);
    for(const [lo,hi,w,d] of [[0,3.1,.58,.43],[3.1,7.2,.47,.33],[7.2,10.3,.36,.25]]){
      panel(x-w,x+w,lo,hi,sand,d);
      for(const edge of [x-w,x+w])trim.quad(point(edge,lo,.05),point(edge,lo,d),point(edge,hi,d),point(edge,hi,.05),shade);
      trim.quad(point(x-w,hi,d),point(x+w,hi,d),point(x+w,hi+.30,.12),point(x-w,hi+.30,.12),sill);
    }
    // Sloped coping over the tall surround with a cross at the gable peak.
    const ht=peak-y;
    trim.quad(point(x,ht-3.35,.24),point(0,ht-.22,.24),point(0,ht+.05,.24),point(x,ht-3.08,.24),sill);
  }
  const ht=peak-y;
  panel(-.085,.085,ht-.12,ht+.69,shade,.20);
  panel(-.31,.31,ht+.29,ht+.39,shade,.20);
}
