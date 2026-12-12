import {seeded} from './landscape-kit.js';
import {harambeeEntryPoint,harambeeEntryBands,harambeeRailT,harambeeBeds,harambeePavingPlan,harambeeDeckBase,harambeeDeckRise} from './harambee-entry-site.js';

const iron='#363b36',masonry='#8f897b';

export function addHarambeeEntry(batch,ground){
  const base=harambeeDeckBase(ground);
  const point=(t,d,h)=>{const [x,z]=harambeeEntryPoint(t,d);return [x,h,z];};
  const land=(t,d)=>ground(...harambeeEntryPoint(t,d));
  const level=(l,r,a,b,h,color)=>batch.quad(point(l,a,h),point(r,a,h),point(r,b,h),point(l,b,h),color);
  const face=(l,r,d,lo,hi,color)=>batch.quad(point(l,d,lo),point(r,d,lo),point(r,d,hi),point(l,d,hi),color);
  const side=(t,a,b,lowA,lowB,h,color)=>batch.quad(point(t,a,lowA),point(t,b,lowB),point(t,b,h),point(t,a,h),color);
  for(const [i,b] of harambeeEntryBands.entries()){
    const {left:l,right:r,front:a,back:c,rise,tone}=b,y=base+rise;
    const prev=harambeeEntryBands[i-1],prevY=base+(prev?.rise??0);
    // The landing and treads are cleared after snow.
    batch.part('pavement').quad(point(l,a,y),point(r,a,y),point(r,c,y),point(l,c,y),tone);
    if(y>prevY){
      face(l,r,a,i===0?Math.min(land(l,a),land(r,a))-.02:prevY-.008,y,i<2?'#77746b':'#a8a08e');
      level(l,r,a-.013,a+.028,y+.006,i<2?'#b0a994':'#e0d9c9');
    }
    for(const t of [l,r])side(t,a,c,Math.min(y-.03,land(t,a)-.065),Math.min(y-.03,land(t,c)-.065),y,masonry);
    if(prev&&l<prev.left){
      face(l,prev.left,a,Math.min(land(l,a),land(prev.left,a))-.06,y,'#b2a998');
      face(prev.right,r,a,Math.min(land(prev.right,a),land(r,a))-.06,y,'#b2a998');
    }
  }
  const [outerLeft,outerRight,innerRight,innerLeft]=harambeePavingPlan[0];
  const pavement=(a,b,f)=>{
    const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;
    return [x,ground(x,z)+.042,z];
  };
  for(let i=0;i<4;i++){
    const a=i/4,b=(i+1)/4;
    batch.quad(pavement(outerLeft,outerRight,a),pavement(outerLeft,outerRight,b),
      pavement(innerLeft,innerRight,b),pavement(innerLeft,innerRight,a),'#77796f');
  }

  for(const t of harambeeRailT){
    for(const [d,rise] of [[-1.85,.30],[-1.03,.66],[.13,harambeeDeckRise]]){
      const y=base+rise;
      face(t-.024,t+.024,d,y,y+.87,iron);
      side(t,d-.024,d+.024,y,y,y+.87,iron);
    }
    const rail=(a,b,y,hi)=>batch.quad(point(t,a,y),point(t,b,hi),point(t,b,hi+.047),point(t,a,y+.047),iron);
    rail(-1.85,-1.67,base+1.17,base+1.17);
    rail(-1.67,-.32,base+1.17,base+harambeeDeckRise+.83);
    rail(-.32,.18,base+harambeeDeckRise+.83,base+harambeeDeckRise+.83);
    rail(-1.85,-.32,base+.81,base+harambeeDeckRise+.44);
  }

  const random=seeded(658);
  const foliage=['#63794f','#768954','#85965f','#566e47','#6b8652'];
  for(const [l,r,a,b] of harambeeBeds){
    const terrain=(t,d)=>point(t,d,land(t,d)+.043);
    for(let i=0;i<2;i++)for(let j=0;j<3;j++){
      const x=l+(r-l)*i/2,xx=l+(r-l)*(i+1)/2,d=a+(b-a)*j/3,dd=a+(b-a)*(j+1)/3;
      batch.quad(terrain(x,d),terrain(xx,d),terrain(xx,dd),terrain(x,dd),'#6e5841');
    }
    // Broad-leaved plants fill the existing beds in the College photograph;
    // their individual positions and species remain illustrative.
    for(let i=0;i<17;i++){
      const t=l+.21+random()*(r-l-.42),d=a+.22+random()*(b-a-.44),y=land(t,d)+.04;
      for(let j=0;j<5;j++){
        const angle=j*2*Math.PI/5+random()*.48,ux=Math.cos(angle),uz=Math.sin(angle);
        const length=.28+random()*.43,width=length*(.28+random()*.17),h=.18+random()*.22;
        const leaf=(along,across,high)=>point(t+ux*along-uz*across,d+uz*along+ux*across,y+high);
        batch.tri(leaf(0,-width*.52,0),leaf(length,0,h*.68),leaf(length*.38,width,h),
          foliage[(i+j)%foliage.length]);
      }
    }
  }
}
