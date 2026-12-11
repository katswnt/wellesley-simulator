import {clubWing,clubRoofLevel,clubCrossing,crossingPoint,crossingLevel,clubClearHalf,clubWallWidth,clubStoneSpan} from './college-club-site.js';
import {CanvasTexture,RepeatWrapping,SRGBColorSpace} from './vendor/three.module.min.js';
import {Batch,seeded,triangles} from './landscape-kit.js';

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
      surface.quad(...corners,stone);
      // Earthen banks support the asphalt approaches. The short exposed
      // deck edge beneath the parapet follows the same rise as its flags.
      for(const side of [-1,1]){
        const edge=side*half;
        if(stone){
          batch.quad(pt(a,edge),pt(b,edge),pt(b,edge,-.35),pt(a,edge,-.35),'#77796d');
          if(row===0||row===rows-1){
            const base=t=>pointAt(crossingPoint(index,t,edge),ground(...crossingPoint(index,t,edge))-.07);
            batch.quad(pt(a,edge,-.34),pt(b,edge,-.34),base(b),base(a),'#747669');
          }
        }else{
          const foot=t=>{const p=crossingPoint(index,t,side*(half+.76));return pointAt(p,ground(...p)-.09);};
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
      // Owner photographs show large, irregular stones rather than four
      // even courses; retain the existing mortar core and wall profile.
      for(let course=0;course<3;course++){
        let s=0;
        while(s<clubStoneSpan-.001){
          const end=Math.min(clubStoneSpan,s+.36+random()*(course===2?.54:.42));
          const a=s/clubStoneSpan,b=end/clubStoneSpan,lo=course*.24,hi=lo+.24;
          const upperJitter=(random()-.5)*.10,lowerJitter=(random()-.5)*.08;
          const color=stones[Math.floor(random()*stones.length)];
          const cut=Math.min(.065,(end-s)*.12)/clubStoneSpan;
          // Project individual chipped faces just proud of the mortar core.
          for(const [edge,out] of [[inner,-side],[outer,side]]){
            const face=edge+out*(.012+random()*.025);
            const ring=[pt(a+cut,face,lo+.014),pt(b-cut,face,lo+.009),pt(b,face,lo+.045),
              pt(b-cut*.25,face,hi-.035+upperJitter),pt(b-cut,face,hi-.018+upperJitter),pt(a+cut,face,hi-.025-upperJitter),
              pt(a,face,hi-.044-upperJitter),pt(a,face,lo+.05+lowerJitter)];
            const center=pt((a+b)/2,face+out*.025,(lo+hi)/2);
            for(let j=0;j<ring.length;j++)masonry.tri(center,ring[j],ring[(j+1)%ring.length],color);
          }
          for(const t of [a,b])masonry.quad(pt(t,inner,lo),pt(t,outer,lo),pt(t,outer,hi-.018),pt(t,inner,hi-.018),color);
          if(course===2){
            const hump=random()*.02;
            masonry.quad(pt(a+.0003,inner-.012*side,hi+hump),pt(a+.0003,outer+.012*side,hi-.006),pt(b-.0003,outer+.012*side,hi+.003),pt(b-.0003,inner-.012*side,hi+hump),color);
          }
          s=end;
        }
      }
    }
  }
}

// Low bankside brush and emergent stems surround the asphalt. Most of the
// wetland lies east of the span, leaving the lake view open on the west.
export function addClubBanksidePlants(scene,ground,waterAt,nearPath){
  const batch=new Batch(),random=seeded(3432);
  const patches=[
    [281.2,428.7,1.7,4.1,140,.85,false],[286.6,430.9,2.0,4.4,170,1.12,false],
    [280.9,434.0,1.1,2.4,80,1.05,false],[287.3,437.4,2.2,2.7,165,1.60,true],
    [289.8,440.8,3.4,2.1,175,1.42,true],[292.8,443.2,4.1,2.5,122,1.2,true],
    [287.2,448.5,2.8,2.5,185,1.57,true],[284.6,450.6,1.5,1.5,125,1.26,false],
    [283.6,451.2,2.3,1.6,90,.87,false],
    [278.0,448.7,2.1,1.1,50,.60,false],[276.4,454.1,3.1,1.5,66,.69,false]
  ];
  const colors=['#776b54','#817358','#9a885e','#716b4b','#907655','#a6996b'];
  for(const [cx,cz,rx,rz,count,height,marsh] of patches){
    for(let i=0;i<count;i++){
      const angle=random()*Math.PI*2,r=Math.sqrt(random());
      const x=cx+Math.cos(angle)*r*rx,z=cz+Math.sin(angle)*r*rz;
      if(nearPath(x,z,.28))continue;
      const water=waterAt(x,z);
      if(water&&!marsh)continue;
      const floor=ground(x,z),y=Math.max(floor,(water?.surfaceElevation??floor)-.22);
      const h=height*(.38+.72*random()),lean=.08+.27*random();
      const dx=Math.cos(angle)*lean,dz=Math.sin(angle)*lean;
      const thick=.009+.013*random(),color=colors[Math.floor(random()*colors.length)];
      const tip=[x+dx,y+h,z+dz],mid=[x+dx*.46,y+h*.62,z+dz*.46];
      batch.tri([x-thick,y,z],[x+thick,y,z],tip,color);
      batch.tri([x,y,z-thick],[x,y,z+thick],tip,color);
      batch.tri([mid[0]-.012,mid[1]-.028,mid[2]],mid,
        [mid[0]+dz*1.65,mid[1]+h*.20,mid[2]-dx*1.65],color);
      if(!marsh&&i%4===0)batch.tri(mid,[x-dx*.64,y+h*.56,z+dz*.64],
        [x-dx*.72,y+h*.75,z+dz*.8],'#606e44');
    }
  }
  batch.mesh(scene);
}
