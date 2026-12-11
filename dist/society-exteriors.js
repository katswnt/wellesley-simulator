// Exterior studies of the 1898 Shakespeare House and Raymond, Perrin and
// Parsons' brick Tau Zeta Epsilon House. The houses use separate 2021 roof
// sections and independent photographic elevations (see DATA-SOURCES.md).
import * as T from './vendor/three.module.min.js';
import {Batch,seeded,seatedSill} from './landscape-kit.js';
import {addZetaAlpha} from './zeta-alpha-exterior.js';
import {createShakespearePorch,shakespeareEast} from './shakespeare-porch-site.js';
import {tzeShed} from './tze-shed-site.js';

const wood='#4b3933',woodEdge='#68564a',plaster=new T.Color('#fff0d8').multiplyScalar(1.45),foundation='#a08e7d';
const brick='#b87962',brickEdge='#c58d77',shutter='#7c2f27',windowFrame='#ece9df';

function surfaceTexture(kind) {
  const size=128, pixels=new Uint8Array(size*size*4),random=seeded(1898);
  const slate=[[103,110,120],[139,133,125],[112,119,132],[133,118,119],[110,127,133],[151,144,137],[142,127,112],[133,132,135]];
  const clay=[[170,119,97],[186,133,108],[171,123,107],[154,112,97],[176,132,114],[172,125,108]];
  const brickPaving=[[157,109,88],[150,103,86],[166,117,97],[169,126,107],[149,111,94],[159,113,101]];
  const swatches=kind==='slate'?slate:kind==='paving'?brickPaving:clay;
  const rowH=kind==='slate'?6.4:kind==='paving'?12.8:5.12, tileW=kind==='slate'?11.64:kind==='paving'?25.6:9.85;
  const tiles=Array.from({length:26},()=>Array.from({length:26},()=>swatches[Math.floor(random()*swatches.length)]));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4,row=Math.floor(y/rowH),sx=x+(row%2)*tileW*.5;
    let tone;
    if(kind==='leaded'){
      const light=(Math.floor(x/16)+Math.floor(y/32))%3;
      const a=(x+y*.5)%32,b=(x-y*.5+256)%32;
      tone=Math.min(a,32-a,b,32-b)<1.25?[40,46,46]:[94+light*5,112+light*7,114+light*7];
    }else{
      const base=tiles[row][Math.floor(sx/tileW)];
      const seam=y-row*rowH<1.25?-.20:sx%tileW<.75?-.09:0;
      const shade=1+seam+(random()-.5)*.10;
      tone=base.map(c=>c*shade);
    }
    pixels[i]=tone[0];pixels[i+1]=tone[1];pixels[i+2]=tone[2];pixels[i+3]=255;
  }
  const tex=new T.DataTexture(pixels,size,size,T.RGBAFormat);
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}

function modelFrame(building,ground,batches) {
  const [o,q]=building.poly,dx=q[0]-o[0],dz=q[1]-o[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
  const point=(x,y,z)=>[o[0]+ux*x-uz*z,y,o[1]+uz*x+ux*z];
  const terrain=(x,z)=>{const p=point(x,0,z);return ground(p[0],p[2]);};
  function tri(batch,a,b,c,color,uv){batch.tri(point(...a),point(...b),point(...c),color,uv);}
  function quad(batch,a,b,c,d,color,uv){batch.quad(point(...a),point(...b),point(...c),point(...d),color,uv);}
  function wall(a,b,normal){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/length,tz=(b[1]-a[1])/length;
    const at=(t,y,d=0)=>point(a[0]+tx*t+normal[0]*d,y,a[1]+tz*t+normal[1]*d);
    function rect(batch,l,r,lo,hi,color,d=0,uv){
      if(batch===batches.bricks)uv=[[l/3.2,lo/3.2],[r/3.2,lo/3.2],[r/3.2,hi/3.2],[l/3.2,hi/3.2]];
      batch.quad(at(l,lo,d),at(r,lo,d),at(r,hi,d),at(l,hi,d),color,uv);
    }
    function strip(t1,y1,t2,y2,w,color=wood,d=.07){
      const len=Math.hypot(y2-y1,t2-t1);if(len<.001)return;
      const s=-(y2-y1)*w/(2*len),h=(t2-t1)*w/(2*len);
      batches.trim.quad(at(t1-s,y1-h,d),at(t2-s,y2-h,d),at(t2+s,y2+h,d),at(t1+s,y1+h,d),color);
    }
    function curve(ax,ay,bx,by,cx,cy,w,d){
      let x=ax,y=ay;
      for(let i=1;i<=8;i++){const u=i/8,v=1-u,xx=v*v*ax+2*u*v*bx+u*u*cx,yy=v*v*ay+2*u*v*by+u*u*cy;strip(x,y,xx,yy,w,wood,d);x=xx;y=yy;}
    }
    return {length,at,rect,strip,curve};
  }
  function roofFace(points,color,scale=3.25){
    const [a,b,c]=points,ab=b.map((n,i)=>n-a[i]),ac=c.map((n,i)=>n-a[i]);
    const nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0];
    const run=Math.hypot(nx,nz)||1,len=Math.hypot(run,ny);
    const uv=points.map(([x,y,z])=>[(x*nz-z*nx)/run/scale,(y*run-(x*nx+z*nz)*ny/run)/len/scale]);
    if(points.length===4)quad(batches.tile,...points,color,uv);else tri(batches.tile,...points,color,uv);
  }
  function box(batch,x,z,w,d,lo,hi,color){
    const ring=[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
    for(let i=0;i<4;i++){
      const a=ring[i],b=ring[(i+1)%4],f=wall(a,b,[[0,-1],[1,0],[0,1],[-1,0]][i]);
      f.rect(batch,0,f.length,lo,hi,color);
    }
    quad(batch,...ring.map(([x,z])=>[x,hi,z]),color);
  }
  function block(x0,x1,z0,z1,bottom,top,color,batch){
    box(batch,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,bottom,top,color);
  }
  return {point,terrain,ground,tri,quad,wall,roofFace,box,block,...batches};
}

function windowGlass(m,f,t,y,w,h,n,style='leaded',depth=.14) {
  const timber=style!=='sash',frame=timber?wood:windowFrame;
  const x=t-w/2,s=w/n;
  const sill=seatedSill(m.ground,y,y+h,f.at(x,y),f.at(x+w,y));
  if(sill===null)return;
  h-=sill-y;y=sill;
  f.rect(m.trim,x-.08,x+w+.08,y-.08,y+h+.08,frame,depth);
  for(let i=0;i<n;i++){
    const l=x+i*s+.055,r=x+(i+1)*s-.055;
    if(style==='leaded')f.rect(m.glass,l,r,y+.045,y+h-.045,'#dfe6e4',depth+.013,[[0,0],[(r-l)/.65,0],[(r-l)/.65,h/1.12],[0,h/1.12]]);
    else{
      f.rect(m.trim,l,r,y+.045,y+h-.045,i%2?'#647475':'#536b70',depth+.013);
      f.rect(m.trim,(l+r)/2-.017,(l+r)/2+.017,y+.045,y+h-.045,frame,depth+.024);
      for(let j=1;j<4;j++)f.rect(m.trim,l,r,y+h*j/4-.014,y+h*j/4+.014,frame,depth+.025);
    }
  }
  if(style==='leaded'&&h>1.75)f.rect(m.trim,x,x+w,y+h*.50-.045,y+h*.50+.045,frame,depth+.036);
  f.rect(m.trim,x-.12,x+w+.12,y-.10,y-.045,timber?woodEdge:windowFrame,depth+.035);
}

function shakespeare(m,east) {
  const {trim,bricks,wall,roofFace}=m,eave=45.86,crest=50.53,base=40.43;
  const left=.42,right=19.17,back=1.64,front=9.8,ridge=5.74;
  const long=(z,n)=>wall([left,z],[right,z],[0,n]);
  const end=(x,n)=>wall([x,back],[x,front],[n,0]);
  const near=long(front,1),far=long(back,-1),surface=plaster;
  function courses(f,width,lo,hi){
    f.rect(trim,0,width,lo,hi,surface);
    f.rect(trim,0,width,lo,base+.24,foundation,.025);
    for(const y of [base+.23,base+2.34,base+3.42,eave-.13])if(y<hi)f.rect(trim,0,width,y,Math.min(hi,y+.15),wood,.064);
    const n=Math.round(width/1.32);
    for(let i=0;i<=n;i++){
      const t=Math.max(.08,Math.min(width-.08,width*i/n));
      f.rect(trim,t-.074,t+.074,base+.25,hi,wood,.052);
    }
  }
  courses(near,near.length,38.6,eave);courses(far,far.length,38.6,eave);
  const gableHalf=(front-back)/2;
  for(const [x,normal] of [[left,-1],[right,1]]){
    const f=end(x,normal);courses(f,f.length,38.6,eave);
    trim.tri(f.at(0,eave),f.at(f.length,eave),f.at(gableHalf,crest),plaster);
    f.strip(0,eave,gableHalf,crest,.17,wood,.095);f.strip(f.length,eave,gableHalf,crest,.17,wood,.095);
    f.strip(gableHalf,eave,gableHalf,crest-.08,.16,wood,.07);
    for(const d of [1.0,2.15])for(const side of [-1,1]){
      const h=crest-(crest-eave)*d/gableHalf-.13;
      f.curve(gableHalf+side*d*1.12,eave+.02,gableHalf+side*(d+.05),h-.95,gableHalf+side*d,h,.15,.07);
    }
    // The north-east gable (2006 photographs) has a three-light window, a
    // small stair light near the north corner and its chimney outside the wall.
    if(normal>0){
      windowGlass(m,f,gableHalf,eave-.84,2.05,.83,3);
      windowGlass(m,f,1.0,eave-1.30,.52,1.0,1);
    }else windowGlass(m,f,gableHalf,eave-.84,1.46,.83,2);
    for(const t of [1.7,5.95])windowGlass(m,f,t,base+.85,1.55,1.39,3,'rect');
  }
  const a=left-.23,b=right+.23,backOver=back-.25,frontOver=front+.25;
  roofFace([[a,eave,backOver],[b,eave,backOver],[b,crest,ridge],[a,crest,ridge]],'#ffffff');
  roofFace([[a,crest,ridge],[b,crest,ridge],[b,eave,frontOver],[a,eave,frontOver]],'#ffffff');
  function crossGable(cx,w,faceZ,direction,top,peak,widePorch=false) {
    const l=cx-w/2,r=cx+w/2;
    const f=wall([l,faceZ],[r,faceZ],[0,direction]),faceBottom=widePorch?base+2.55:base+3.48;
    f.rect(trim,0,w,faceBottom,top,plaster,.03);
    trim.tri(f.at(0,top,.03),f.at(w,top,.03),f.at(w/2,peak,.03),plaster);
    f.strip(0,top,w/2,peak,.18,wood,.115);f.strip(w,top,w/2,peak,.18,wood,.115);
    f.strip(w/2,top,w/2,peak,.14,wood,.09);
    for(const s of [-1,1])f.curve(w/2,top+.04,w/2+s*w*.11,top+.62,w/2+s*w*.31,top+(peak-top)*.37,.13,.093);
    f.rect(trim,0,w,top-.14,top+.03,wood,.097);
    // The dormer lights are about as tall as they are wide, high under the gable.
    const lower=widePorch?top-1.06:top-1.67;
    windowGlass(m,f,w/2,lower,w-.45,top-lower-.12,widePorch?4:3,'leaded',.12);
    if(!widePorch)f.rect(trim,0,w,lower-.16,lower+.01,wood,.097);
    if(widePorch){
      f.rect(trim,0,w,faceBottom,faceBottom+.175,wood,.07);
      for(const t of [.1,w*.32,w*.66,w-.1])f.rect(trim,t-.08,t+.08,faceBottom,lower,wood,.076);
    }
    const join=Math.max(1.65,(peak-eave)/(crest-eave)*Math.abs(ridge-front));
    const rear=direction===1?Math.min(faceZ-1.7,front-join):Math.max(faceZ+1.7,back+join);
    const overlap=faceZ+direction*.21;
    roofFace([[l-.14,top+.04,overlap],[cx,peak+.055,overlap],[cx,peak+.055,rear],[l-.14,top+.04,rear]],'#fffcf8');
    roofFace([[cx,peak+.055,overlap],[r+.14,top+.04,overlap],[r+.14,top+.04,rear],[cx,peak+.055,rear]],'#fffcf8');
    if(widePorch){
      for(const [x,n]of [[l,-1],[r,1]]){
        const main=direction===1?front:back;
        const f=wall([x,main],[x,faceZ],[n,0]);f.rect(trim,0,f.length,faceBottom,top,plaster);
        f.rect(trim,0,f.length,faceBottom,faceBottom+.17,wood,.05);
        f.rect(trim,0,f.length,lower-.14,lower+.03,wood,.05);
        for(const t of [.1,f.length/2,f.length-.1])f.rect(trim,t-.076,t+.076,faceBottom,top,wood,.06);
      }
    }
  }
  function porch(l,r,zBack,zFront,ceiling,steps) {
    const w=r-l,deck=steps?.deck??Math.max(base+.05,m.terrain((l+r)/2,zFront)+.21);
    const f=wall([l,zFront],[r,zFront],[0,1]);
    m.block(l-.07,r+.07,zBack,zFront+.15,deck-(steps?.68:.34),deck,'#847a6c',trim);
    if(steps){
      const {stairLeft,stairRight,edge,tread,count}=shakespeareEast;
      for(let i=1;i<count;i++)m.block(stairLeft,stairRight,edge+(i-1)*tread,edge+i*tread,
        steps.foot-.12,deck-i*steps.rise,'#827b70',trim);
    }else m.block(l+.07,r-.07,zFront+.12,zFront+.46,deck-.27,deck-.14,'#948b78',trim);
    m.quad(trim,[l,ceiling,zBack],[r,ceiling,zBack],[r,ceiling,zFront],[l,ceiling,zFront],'#805f44');
    for(const t of [.1,w-.1])m.box(trim,l+t,zFront-.04,.18,.22,deck,ceiling,wood);
    f.rect(trim,0,w,ceiling-.2,ceiling,wood,.08);
    for(const sign of [-1,1]){const t=sign<0?.12:w-.12,dir=-sign;
      f.curve(t,ceiling-.99,t+dir*.13,ceiling-.23,t+dir*.83,ceiling-.15,.16,.075);}
    const rear=wall([l,zBack+.08],[r,zBack+.08],[0,1]);
    rear.rect(trim,0,w,deck,ceiling,'#cbbba2');
    const center=w*.58;
    rear.rect(trim,center-.49,center+.49,deck,Math.min(deck+2.04,ceiling-.20),'#513c2d',.045);
    for(const offset of [-.19,.19])rear.rect(trim,center+offset-.10,center+offset+.10,deck+.34,Math.min(deck+1.60,ceiling-.28),'#614a38',.06);
    if(w>4.2){
      rear.rect(trim,.16,1.05,deck+.78,deck+1.74,wood,.045);
      windowGlass(m,rear,.6,deck+.86,.69,.80,2,'leaded',.061);
      // The light slatted bench is visible within the half-timbered open porch.
      const mid=l+1.14,bz=zBack+.54,paint='#ece8ce';
      for(const dx of [-.62,.62])for(const dz of [-.18,.18])m.box(trim,mid+dx,bz+dz,.085,.085,deck,deck+.43,paint);
      for(const dz of [-.14,.04,.20])m.box(trim,mid,bz+dz,1.48,.14,deck+.42,deck+.48,paint);
      for(const dx of [-.64,.64])m.box(trim,mid+dx,bz-.17,.085,.08,deck+.40,deck+.91,paint);
      for(const dy of [.60,.79])m.box(trim,mid,bz-.19,1.48,.075,deck+dy,deck+dy+.11,paint);
    }
    for(const x of [l+.08,r-.08]){
      const side=wall([x,zBack],[x,zFront],[x<l+.2?-1:1,0]),span=side.length;
      side.rect(trim,0,span,ceiling-.17,ceiling+.02,wood,.063);
      side.curve(span-.13,ceiling-.90,span-.28,ceiling-.30,span-.81,ceiling-.15,.14,.065);
    }
  }
  crossGable(5.28,4.46,11.43,1,46.04,48.38,true);
  porch(3.05,7.51,front,11.43,base+2.55);
  for(const cx of [9.65,13.13])crossGable(cx,2.42,front+.28,1,eave+.94,48.23);
  crossGable(3.90,5.3,.04,-1,45.93,48.68,true);
  const rearBay=wall([1.25,.04],[6.55,.04],[0,-1]);
  courses(rearBay,rearBay.length,38.6,base+2.55);
  windowGlass(m,rearBay,2.64,base+.82,2.58,1.40,4,'rect');
  for(const [x,n]of [[1.25,-1],[6.55,1]]){
    const f=wall([x,.04],[x,back],[n,0]);
    f.rect(trim,0,f.length,38.6,base+2.55,surface);
    f.rect(trim,.02,.15,base+.15,base+2.55,wood,.065);
    f.rect(trim,0,f.length,base+.18,base+.31,wood,.074);
  }
  for(const cx of [9.0,13.1])crossGable(cx,2.52,back-.08,-1,eave+1.04,48.27);
  // The second front entrance is beneath a long sloping tiled hood.
  const {left:eastLeft,right:eastRight,front:eastFront}=shakespeareEast;
  porch(eastLeft,eastRight,front,eastFront,base+2.58,east);
  roofFace([[14.93,base+2.68,11.66],[19.10,base+2.68,11.66],[19.10,eave+.32,front-.17],[14.93,eave+.32,front-.17]],'#fff9f2');
  // Five separate casements with posts between them, not one strip.
  for(let k=-2;k<=2;k++)windowGlass(m,near,10.30+k*1.2,base+.97,.74,1.32,1,'rect');
  for(const t of [3.8,10.0,15.3])windowGlass(m,far,t,base+.84,2.7,1.44,4,'rect');
  m.box(bricks,9.62,5.1,1.06,.64,45.36,51.63,'#b07e69');m.box(bricks,9.62,5.1,1.22,.81,51.32,51.67,'#b78470');
  // The north-east chimney stands proud of its gable wall, south of the ridge.
  m.box(bricks,right-.30,7.55,.72,.98,39.9,51.05,'#b07e69');
  m.box(bricks,right-.30,7.55,.86,1.12,50.74,51.09,'#b78470');
  // Low planting beds frame the photographed porch. Tiny crown facets are
  // independent of the mapped tall-tree inventory.
  const random=seeded(909);
  for(const [lo,hi] of [[1.0,2.0],[7.8,9.38],[10.85,11.65],[13.55,14.5],[18.98,19.58]]){
    for(let x=lo;x<=hi;x+=.42+random()*.34){
      const z=front+.6+random()*.57,y=m.terrain(x,z),w=.34+random()*.32,h=.35+random()*.56;
      // Overlapping rounded leaf clusters keep the clipped hedge from reading as cones.
      for(let tuft=0;tuft<5;tuft++){
        const a=tuft*2.399,xx=x+Math.cos(a)*w*.48,zz=z+Math.sin(a)*w*.33,ww=w*(.53+random()*.23),hh=h*(.63+random()*.37);
        const leaves=['#53694a','#718953','#647c51','#839956','#596e4a'];
        const at=(i,rad,rise)=>[xx+Math.cos(i*.898+a)*ww*rad,y+hh*rise,zz+Math.sin(i*.898+a)*ww*.77*rad];
        for(let j=0;j<7;j++){
          const n=(j+1)%7;
          m.quad(trim,at(j,.73,.08),at(n,.73,.08),at(n,1,.48),at(j,1,.48),leaves[(j+tuft)%5]);
          m.quad(trim,at(j,1,.48),at(n,1,.48),at(n,.61,.85),at(j,.61,.85),leaves[(j+tuft+1)%5]);
          m.tri(trim,at(j,.61,.85),at(n,.61,.85),[xx,y+hh,zz],leaves[(j+tuft+2)%5]);
        }
      }
    }
  }
}

function tauZetaEpsilon(m) {
  const {wall,bricks,trim,roofFace}=m,base=34.7;
  // Roof profiles measured in the original USGS returns. The gathering wing
  // has a gable at its far end; the north and transverse blocks have hips.
  function hip(x0,x1,z0,z1,low,high,r0,r1){
    const p=[[x0,low,z0],[x1,low,z0],[x1,low,z1],[x0,low,z1]];
    const a=[r0[0],high,r0[1]],b=[r1[0],high,r1[1]];
    if(r0[0]===r1[0]){
      roofFace([p[0],p[1],a],'#ffffff');roofFace([p[1],p[2],b,a],'#ffffff');
      roofFace([p[2],p[3],b],'#ffffff');roofFace([p[3],p[0],a,b],'#ffffff');
    }else{
      roofFace([p[0],p[1],b,a],'#ffffff');roofFace([p[1],p[2],b],'#ffffff');
      roofFace([p[2],p[3],a,b],'#ffffff');roofFace([p[3],p[0],a],'#ffffff');
    }
  }
  function windows(f,centers,lo,h,w){
    for(const x of centers){
      windowGlass(m,f,x,lo,w,h,2,'sash',.077);
      for(const side of [-1,1]){
        const mid=x+side*(w*.5+.29);
        // Plain red board shutters, two boards and two battens.
        f.rect(trim,mid-.18,mid+.18,lo-.07,lo+h+.07,shutter,.094);
        f.rect(trim,mid-.008,mid+.008,lo-.07,lo+h+.07,'#61241e',.104);
        for(const k of [.2,.8])f.rect(trim,mid-.16,mid+.16,lo+h*k-.03,lo+h*k+.03,'#8b3a31',.108);
      }
    }
  }
  const north=wall([0,0],[11.37,0],[0,-1]),south=wall([1.36,22.41],[10.02,22.41],[0,1]);
  const west=wall([1.36,10.05],[1.36,22.41],[-1,0]),east=wall([10.02,10.05],[10.02,22.41],[1,0]);
  m.block(0,11.37,0,10.30,32.6,37.40,brick,bricks);
  hip(-.20,11.57,-.20,10.45,37.39,41.35,[4.6,5.52],[6.9,5.52]);
  windows(north,[2.35,5.65,9.02],35.97,1.02,1.30);
  windows(wall([0,0],[0,3.95],[-1,0]),[1.82],35.96,1.03,1.20);
  // The July 2017 trekker view of the north-east corner: the north block's
  // east end holds a recessed door, cream reveal and dark red door, over one
  // step. Beside it, in the inside corner, a white boarded lean-to shed stands
  // against the east block under a slate roof; tze-shed-site.js holds its
  // outline, which the walker also meets.
  {
    const f=wall([11.37,0],[11.37,3.95],[1,0]),t=1.75,half=.45,floor=Math.max(base,m.terrain(11.6,t))+.17,top=floor+2.0;
    f.rect(trim,t-half-.16,t+half+.16,floor-.02,top+.16,'#e6dcc4',.03);
    // The reveal reads as a shaded cream band inside the frame.
    f.rect(trim,t-half-.08,t+half+.08,floor,top+.08,'#c4b89d',.04);
    f.rect(trim,t-half,t+half,floor,top,'#6e2620',.05);
    f.rect(trim,t-half,t+half,top-.09,top,'#4d1c17',.055);
    for(const [lo,hi] of [[.15,.9],[1.05,1.8]])f.rect(trim,t-half+.1,t+half-.1,floor+lo,floor+hi,'#62221c',.056);
    m.box(trim,11.37+.25,t,.5,1.3,Math.min(floor-.2,m.terrain(11.62,t)-.05),floor-.02,'#b9b4a8');
  }
  {
    const {x0,x1,z0,z1,eave,top}=tzeShed,boards='#ecebe4',seam='#c9c7bd';
    const foot=Math.min(m.terrain(x0,z0),m.terrain(x1,z0),m.terrain(x1,z1))-.08;
    const low=Math.max(base,m.terrain(x0,z0),m.terrain(x1,z0))+eave,high=low+top-eave;
    const front=wall([x0,z0],[x1,z0],[0,-1]),side=wall([x1,z0],[x1,z1],[1,0]);
    front.rect(trim,0,front.length,foot,low,boards);
    for(let t=.15;t<front.length-.05;t+=.15)front.rect(trim,t-.008,t+.008,foot+.05,low-.05,seam,.006);
    m.quad(trim,[x1,foot,z0],[x1,foot,z1],[x1,high,z1],[x1,low,z0],boards);
    for(let t=.15;t<side.length-.05;t+=.15)side.rect(trim,t-.008,t+.008,foot+.05,low+(high-low)*t/side.length-.05,seam,.006);
    front.rect(trim,-.02,front.length+.02,low-.12,low,'#f6f4ee',.012);
    // The slate lean-to, with a small overhang at the front and the free side.
    roofFace([[x0,low-.03,z0-.18],[x1+.15,low-.03,z0-.18],[x1+.15,high+.02,z1],[x0,high+.02,z1]],'#ffffff');
  }
  // A small white dormer sits on the west slope against the tower; a dark
  // low light lies on the north slope toward the east end.
  {
    const lo=37.62,top=38.86,l=2.35,r=3.45,face=.55,back=2.05,mid=(l+r)/2,peak=39.32;
    m.block(face,back,l,r,lo,top,'#f1eee6',trim);
    const f=wall([face,r],[face,l],[-1,0]);
    windowGlass(m,f,f.length/2,37.95,.52,.62,2,'sash',.03);
    m.tri(trim,[face,top,l-.06],[face,top,r+.06],[face,peak,mid],'#f1eee6');
    roofFace([[face-.12,top,l-.12],[back,top,l-.12],[back,peak,mid],[face-.12,peak,mid]],'#ffffff');
    roofFace([[face-.12,peak,mid],[back,peak,mid],[back,top,r+.12],[face-.12,top,r+.12]],'#ffffff');
    const at=z=>37.39+(z+.2)*3.96/5.72+.05;
    m.quad(trim,[8.0,at(1.0),1.0],[8.95,at(1.0),1.0],[8.95,at(1.85),1.85],[8.0,at(1.85),1.85],'#3b4142');
  }
  m.block(1.36,10.02,9.92,22.41,32.4,37.58,brick,bricks);
  for(const f of [west,east])windows(f,[2.25,6.12,10.08],35.37,1.69,1.80);
  const ridge=5.15,peak=41.78;
  roofFace([[1.15,37.56,9.90],[ridge,peak,9.90],[ridge,peak,22.68],[1.15,37.56,22.68]],'#ffffff');
  roofFace([[ridge,peak,9.90],[10.23,37.56,9.90],[10.23,37.56,22.68],[ridge,peak,22.68]],'#ffffff');
  bricks.tri(south.at(0,37.58),south.at(south.length,37.58),south.at(ridge-1.36,peak),brick,[[0,0],[2.7,0],[1.19,1.3]]);
  windows(south,[1.54,7.0],35.4,1.62,1.48);
  // A real two-storey brick projection shelters the arched entrance. Its
  // upper opening, projecting eave blocks and side lights follow Davis's view.
  m.block(-1.12,6.25,3.77,10.10,32.6,40.95,brick,bricks);
  hip(-1.42,6.50,3.52,10.40,40.92,43.96,[1.50,7.20],[3.90,7.20]);
  m.block(7.6,12.86,4.05,10.35,32.7,38.74,brick,bricks);
  hip(7.34,13.06,3.84,10.55,38.73,41.49,[10.20,6.70],[10.20,7.60]);
  const entry=wall([-1.12,3.77],[-1.12,10.10],[-1,0]),frontT=3.09;
  const floor=Math.max(base,m.terrain(-1.12,6.86))+.05,r=.72,spring=floor+1.55;
  // The arch is an open porch: plastered reveals and soffit in shadow,
  // with the red panelled door set back inside it, left of centre.
  entry.rect(trim,frontT-r,frontT+r,floor,spring,'#cbbd9f',.074);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
    function arc(angle,R,d){return entry.at(frontT+Math.cos(angle)*R,spring+Math.sin(angle)*R,d);}
    trim.tri(entry.at(frontT,spring,.08),arc(a,r,.08),arc(b,r,.08),'#b6a789');
    trim.quad(arc(a,r,.105),arc(b,r,.105),arc(b,r+.24,.105),arc(a,r+.24,.105),i%3===0?'#c79174':'#ac6f52');
  }
  for(const side of [-1,1]){
    for(let j=0;j<8;j++)entry.rect(trim,frontT+side*.86-.098,frontT+side*.86+.098,floor+1.55*j/8,floor+1.55*(j+1)/8-.018,brickEdge,.10);
    windowGlass(m,entry,frontT+side*1.30,floor+.73,.31,.86,1,'sash',.12);
  }
  {
    const door=frontT-.17,half=.42,top=floor+2.05;
    entry.rect(trim,door-half-.07,door+half+.07,floor,top+.07,'#e3d8c2',.082);
    entry.rect(trim,door-half,door+half,floor+.02,top,'#7a2a22',.09);
    for(const [lo,hi] of [[.12,.92],[1.08,1.92]])for(const k of [-1,1])
      entry.rect(trim,door+k*.21-.15,door+k*.21+.15,floor+lo,floor+hi,'#6a231d',.097);
  }
  windows(entry,[frontT],38.74,1.32,1.12);
  const towerSide=wall([-1.12,3.77],[6.25,3.77],[0,-1]);windows(towerSide,[1.67],38.75,1.30,1.02);
  for(const f of [entry,towerSide]){
    f.rect(trim,-.12,f.length+.12,40.82,41.01,'#6f5846',.16);
    for(let t=.12;t<f.length;t+=.42)f.rect(trim,t,t+.13,40.69,40.90,'#8a6a52',.15);
  }
  const eFace=wall([12.86,4.05],[12.86,10.35],[1,0]);
  windows(eFace,[1.75,4.53],36.15,1.42,1.35);
  for(const [x,z,top]of [[5.67,5.12,45.88],[5.46,22.10,44.35]]){
    m.box(bricks,x,z,1.20,.76,37.0,top-.18,brick);
    m.box(bricks,x,z,1.29,.85,top-.38,top-.14,'#ab7761');
    for(const d of [-.29,.26])m.box(trim,x+d,z,.31,.37,top-.15,top+.13,'#9c7159');
  }
}

export function addSocietyExterior(scene,building,ground,batches){
  if(building.structureId==='215978_893380'){
    const tile=new Batch();
    const frame=modelFrame({poly:building.poly.slice(5,7)},ground,{...batches,tile});
    addZetaAlpha(frame);
    const roof=tile.mesh(scene);
    roof.name='Zeta Alpha House pediment and wings';
    roof.userData.walkableRoof=true;
    return true;
  }
  if(building.name!=='Shakespeare'&&building.name!=='Tau Zeta Epsilon (TZE) House')return false;
  const shakes=building.name==='Shakespeare',tile=new Batch(),glass=new Batch();
  const m=modelFrame(building,ground,{...batches,tile,glass});
  if(shakes){
    const east=createShakespearePorch(ground),paving=new Batch();
    shakespeare(m,east);
    for(const face of east.walkFaces)paving.quad(...face.map(p=>p.slice(0,3)),'#ffffff',
      face.map(p=>[p[3]/1.1,p[4]/1.1]));
    paving.mesh(scene,surfaceTexture('paving')).name='Shakespeare House brick porch walk';
  }else tauZetaEpsilon(m);
  const mesh=tile.mesh(scene,surfaceTexture(shakes?'clay':'slate'));
  mesh.name=shakes?'Shakespeare House clay tile roofs':'Tau Zeta Epsilon polychrome slate roofs';
  mesh.userData.walkableRoof=true;
  if(glass.pos.length){const windows=glass.mesh(scene,surfaceTexture('leaded'));windows.name='Shakespeare House leaded casements';}
  return true;
}
