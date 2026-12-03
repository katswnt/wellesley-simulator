import {clubWing,clubRoofLevel,clubCrossing,crossingPoint,crossingLevel,clubClearHalf,clubWallWidth,clubStoneSpan} from './college-club-site.js';
import {CanvasTexture,RepeatWrapping,SRGBColorSpace} from './vendor/three.module.min.js';
import {seeded,triangles} from './landscape-kit.js';

function pointAt([x,z],y){return [x,y,z];}
export function addClubWing(ground,{bricks,roofs,trim}){
  const bottom=Math.min(...clubWing.map(p=>ground(...p)))-.3;
  function block(ring,lo,hi,wall,top,wallColor,topColor){
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      wall.quad(pointAt(a,lo),pointAt(b,lo),pointAt(b,hi),pointAt(a,hi),wallColor);
    }
    for(const tri of triangles(ring))top.tri(...tri.map(p=>pointAt(p,hi)),topColor);
  }
  block(clubWing,bottom,clubRoofLevel,bricks,roofs,'#946858','#666968');
  // Three light housings are visible on the east half in the 2025 aerial.
  for(const [x,z,w,l,h] of [[354.05,411.55,.65,.76,.6],[354.45,413.7,.68,.84,.85],[356.33,415.24,1.2,1.05,.82]]){
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+.973*u*w/2+.23*v*l/2,z-.23*u*w/2+.973*v*l/2]);
    block(ring,clubRoofLevel,clubRoofLevel+h,trim,roofs,'#898e8c','#b2b4ac');
  }
}

// Speckled granite grain also breaks up the broad flat faces of the flags.
export function clubStoneTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'),rng=seeded(437);
  ctx.fillStyle='#e3e3e1';ctx.fillRect(0,0,128,128);
  for(let i=0;i<7000;i++){
    const v=Math.floor(145+105*rng());
    ctx.fillStyle='rgb('+v+','+v+','+(v-3)+')';
    ctx.fillRect(rng()*128,rng()*128,1+rng()*2,.6+rng()*1.4);
  }
  for(let i=0;i<60;i++){
    ctx.fillStyle=i%2?'#d7dbcf':'#d4d4c5';
    const x=rng()*128,y=rng()*128;
    for(let j=0;j<6;j++)ctx.fillRect(x+rng()*5,y+rng()*3,1.2,1);
  }
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;
  texture.wrapS=texture.wrapT=RepeatWrapping;texture.anisotropy=4;return texture;
}

export function addClubCrossing(batch,masonry,surface,ground){
  const random=seeded(501767546);
  const stones=['#949b98','#a5a9a1','#999c92','#868d91','#a6a79b','#a2a6a1'];
  for(let index=0;index<clubCrossing.length-1;index++){
    const stone=index===1,half=stone?clubClearHalf+clubWallWidth:1.1;
    const pt=(t,v,h=0)=>pointAt(crossingPoint(index,t,v),crossingLevel(index,t,ground)+h);
    const rows=stone?17:8;
    for(let row=0;row<rows;row++){
      const a=row/rows,b=(row+1)/rows;
      const corners=[pt(a,-half),pt(a,half),pt(b,half),pt(b,-half)];
      batch.quad(...corners,stone?'#545853':'#66696a');
      surface.quad(...corners,true);
      // Earthen banks support the asphalt approaches. The short exposed
      // deck edge beneath the parapet follows the same rise as its flags.
      for(const side of [-1,1]){
        const edge=side*half;
        if(stone){
          batch.quad(pt(a,edge),pt(b,edge),pt(b,edge,-.35),pt(a,edge,-.35),'#77796d');
        }else{
          const foot=t=>{const p=crossingPoint(index,t,side*(half+1.2));return pointAt(p,ground(...p)-.12);};
          batch.quad(pt(a,edge),pt(b,edge),foot(b),foot(a),'#89856a');
        }
      }
      if(!stone)continue;
      const divide=(random()-.5)*.65,skew=(random()-.5)*.16;
      for(const [l,r,l2,r2] of [[-clubClearHalf,divide,-clubClearHalf,divide+skew],[divide,clubClearHalf,divide+skew,clubClearHalf]]){
        masonry.quad(pt(a+.0008,l+.009,.008),pt(a+.0008,r-.009,.008),pt(b-.0008,r2-.009,.008),pt(b-.0008,l2+.009,.008),stones[Math.floor(random()*stones.length)]);
      }
    }
    if(!stone)continue;
    for(const side of [-1,1]){
      const inner=side*clubClearHalf,outer=side*(clubClearHalf+clubWallWidth);
      for(let k=0;k<rows;k++){
        const a=k/rows,b=(k+1)/rows;
        for(const edge of [inner,outer]){
          batch.quad(pt(a,edge),pt(b,edge),pt(b,edge,.67),pt(a,edge,.67),'#6c706a');
        }
        batch.quad(pt(a,inner,.67),pt(a,outer,.67),pt(b,outer,.67),pt(b,inner,.67),'#777d75');
      }
      for(let course=0;course<4;course++){
        let s=0;
        while(s<clubStoneSpan-.001){
          const end=Math.min(clubStoneSpan,s+.36+random()*(course===3?.54:.42));
          const a=s/clubStoneSpan,b=end/clubStoneSpan,lo=course*.18,hi=lo+.18;
          const color=stones[Math.floor(random()*stones.length)];
          const cut=Math.min(.065,(end-s)*.12)/clubStoneSpan;
          // Project individual chipped faces just proud of the mortar core.
          for(const [edge,out] of [[inner,-side],[outer,side]]){
            const face=edge+out*(.012+random()*.025);
            const ring=[pt(a+cut,face,lo+.014),pt(b-cut,face,lo+.009),pt(b,face,lo+.045),
              pt(b-cut*.25,face,hi-.035),pt(b-cut,face,hi+.008),pt(a+cut,face,hi-.008),
              pt(a,face,hi-.044),pt(a,face,lo+.05)];
            const center=pt((a+b)/2,face+out*.025,(lo+hi)/2);
            for(let j=0;j<ring.length;j++)masonry.tri(center,ring[j],ring[(j+1)%ring.length],color);
          }
          for(const t of [a,b])masonry.quad(pt(t,inner,lo),pt(t,outer,lo),pt(t,outer,hi-.018),pt(t,inner,hi-.018),color);
          if(course===3){
            const hump=random()*.02;
            masonry.quad(pt(a+.0003,inner-.012*side,hi+hump),pt(a+.0003,outer+.012*side,hi-.006),pt(b-.0003,outer+.012*side,hi+.003),pt(b-.0003,inner-.012*side,hi+hump),color);
          }
          s=end;
        }
      }
    }
  }
}
