import * as T from './vendor/three.module.min.js';
import {Batch} from './landscape-kit.js';
import {geo} from './map-data.js';

// The north porte cochere is the five-bay enclosed portico in Ann Beha's
// finished project and July 2017 north Street View. The low roof edge and
// wings fix the span. The individual stone dimensions are photo estimates.
// https://www.architectmagazine.com/project-gallery/wellesley-college-diana-chapman-walsh-alumnae-hall/
export const alumnaeNorth={face:0,start:7.0,end:26.55,height:4.57};
const width=(alumnaeNorth.end-alumnaeNorth.start)/5,radius=1.52,archSpring=2.55;
const [a,b]=geo.buildings[44].poly.slice(0,2),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
export const alumnaeNorthPlanting=[
  [3.05,.80,.55,.37,.68],[4.25,1.40,.72,.47,.76],[5.25,.70,.56,.44,.55],
  [27.45,.79,.54,.43,.46],[28.35,1.30,.67,.54,.68],[29.65,1.55,.85,.61,.93],[30.80,1.75,.62,.53,.72]
].map(([s,d,...form])=>[a[0]+ux*s+uz*d,a[1]+uz*s-ux*d,...form]);
export const alumnaeNorthFloor=(f,ground)=>{
  const [x,,z]=f.p((alumnaeNorth.start+alumnaeNorth.end)/2,0);
  return ground(x,z)+.035;
};

// A tiny atlas batches the repeated stone spindle profiles, glazed leaf
// muntins and upper fanlights. The arches and their reveals remain solid 3D.
function porticoDetails(){
  const cell=128,h=128,w=cell*4,pixels=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x%cell+.5)/cell,v=(y+.5)/h,part=Math.floor(x/cell);
    let color;
    if(part===0){
      const bay=u*9,spindle=Math.round(bay),off=Math.abs(bay-spindle);
      const radius=v<.13||v>.91?.26:v<.36?.23-.07*Math.cos(v*25):.14;
      if(spindle>0&&spindle<9&&off<radius)color=off<.055?[210,201,176]:[185,176,152];
    }else if(part===1){
      const stile=Math.abs(u*6-Math.round(u*6))<.082;
      const rail=Math.abs(v*5-Math.round(v*5))<.078;
      color=stile||rail||u<.055||u>.945||v<.06?[221,213,184]:[99,119,116];
    }else if(part===2){
      const dx=(u-.5)*2,r=Math.hypot(dx,v);
      if(r<1){
        const a=Math.atan2(v,dx);
        color=r>.80||Math.abs(dx)<.024||Math.abs(Math.sin(4*a))<.068?[208,198,173]:[101,126,131];
      }
    }else{
      const lateral=(u-.5)*width,up=v*alumnaeNorth.height;
      const r=Math.hypot(lateral,Math.max(0,up-archSpring));
      if(r>radius+.012){
        if(r<radius+.23){
          const course=up<archSpring?Math.floor(up/.43):Math.floor(Math.atan2(up-archSpring,lateral)*3.4);
          const tone=course%2?6:0;
          color=[207+tone,198+tone,176+tone];
        }else{
          const row=Math.floor(up*9.8),seam=(u*18+row*.5)%1<.035||up*9.8%1<.055;
          color=seam?[149,121,110]:[149+(row%3)*4,96+(row%3)*3,78+row%3];
        }
      }
    }
    if(color)pixels.set([...color,255],4*(y*w+x));
  }
  const map=new T.DataTexture(pixels,w,h),sampling=T.LinearFilter;
  map.colorSpace=T.SRGBColorSpace;map.magFilter=sampling;map.minFilter=sampling;map.needsUpdate=true;
  return map;
}

export function addAlumnaeNorthPortico(f,ground,trim,bricks,brick,scene){
  const {start,end}=alumnaeNorth,y=alumnaeNorthFloor(f,ground);
  const spring=y+archSpring,board=y+alumnaeNorth.height,screen=-.28;
  const stone='#d4cebb',shadow='#b5a991',light='#e0d7be',edge='#c4bca7',zinc='#555d5b';
  const glass=new Batch(),details=new Batch();
  const panel=(l,r,lo,hi,d)=>{
    bricks.quad(f.p(l,lo,d),f.p(r,lo,d),f.p(r,hi,d),f.p(l,hi,d),brick,
      [[0,0],[(r-l)/3.5,0],[(r-l)/3.5,(hi-lo)/3.5],[0,(hi-lo)/3.5]]);
  };
  const quad=(points,color,batch=trim)=>batch.quad(...points.map(p=>f.p(...p)),color);
  const topBand=(l,r,lo,hi,d,shade)=>{
    f.rect(l,r,lo,hi,shade,d);
    quad([[l,hi,-.17],[r,hi,-.17],[r,hi,d],[l,hi,d]],shade);
  };
  // The exterior arches pick out the original inner masonry and leaves.
  // The covered space stops at the existing exterior collider.
  const detail=(cell,l,r,lo,hi,d)=>{
    const a=(cell+.005)/4,b=(cell+.995)/4;
    details.quad(f.p(l,lo,d),f.p(r,lo,d),f.p(r,hi,d),f.p(l,hi,d),'#ffffff',
      [[a,0],[b,0],[b,1],[a,1]]);
  };
  const back=-2.42,upper=-6.61;
  panel(start,end,board-.07,y+8.52,upper);
  f.rect(start,end,y+8.22,y+8.34,edge,upper+.02);
  for(let i=0;i<5;i++){
    const x=start+(i+.5)*width;
    detail(2,x-.78,x+.78,y+6.85,y+7.64,upper+.045);
  }
  panel(start,end,y-.13,board,back);
  for(const t of [start,end])quad([[t,y,back],[t,y,.035],[t,board,.035],[t,board,back]],brick);
  quad([[start,y,back],[end,y,back],[end,y,.42],[start,y,.42]],'#b5b3a6');
  quad([[start,board-.14,back],[end,board-.14,back],[end,board-.14,.01],[start,board-.14,.01]],'#d1cabc');
  // Verge between the north wall and the existing service drive. The
  // outside edge follows the drive through its shallow bend at station 18 m.
  const driveEdge=[[7,3.85],[7.8,3.38],[11,2.93],[14,2.52],[18.1,1.94],
    [21,2.51],[24,3.15],[26.55,3.70]];
  for(let i=1;i<driveEdge.length;i++){
    const [l,leftDepth]=driveEdge[i-1],[r,rightDepth]=driveEdge[i];
    const apron=(s,d)=>{
      const [x,,z]=f.p(s,0,d);
      return [x,d===0?y:ground(x,z)+.064,z];
    };
    const nearLeft=apron(l,.5*leftDepth),nearRight=apron(r,.5*rightDepth);
    trim.quad(apron(l,0),apron(r,0),nearRight,nearLeft,'#c6c3b4');
    trim.quad(nearLeft,nearRight,apron(r,rightDepth),apron(l,leftDepth),'#c5c0ac');
  }
  for(let i=0;i<5;i++){
    const left=start+i*width,right=left+width,x=(left+right)/2,l=x-radius,r=x+radius;
    detail(3,left,right,y,board,.113);
    // The front jamb and barrel surround have actual depth at the oblique.
    for(const t of [l,r])quad([[t,y,screen],[t,y,.12],[t,spring,.12],[t,spring,screen]],shadow);
    const arc=(j,rad,d)=>f.p(x+rad*Math.cos(Math.PI*j/8),spring+rad*Math.sin(Math.PI*j/8),d);
    for(let j=0;j<8;j++){
      const a=arc(j,radius,screen+.004),b=arc(j+1,radius,screen+.004);
      const lo=arc(j,radius,.11),hi=arc(j+1,radius,.11);
      trim.quad(lo,hi,b,a,j%3?shadow:stone);
      glass.tri(f.p(x,spring,screen+.004),a,b,'#789497');
    }
    quad([[l,y+.025,screen+.004],[r,y+.025,screen+.004],[r,spring,screen+.004],[l,spring,screen+.004]],'#789497',glass);
    for(const [lo,hi,d] of [[y+.025,y+.13,screen+.035],[spring-.045,spring+.015,screen+.03]])
      f.rect(l,r,lo,hi,zinc,d);
    f.rect(x-.032,x+.032,y+.12,spring-.04,zinc,screen+.041);
    for(const side of [-1,1])f.rect(x+side*.11-.015,x+side*.11+.015,y+.93,y+1.37,'#b9b9ad',screen+.055);
    const door=back+.032;
    detail(1,x-1.03,x+1.03,y+.025,y+2.72,door);
    f.tri(x-1.12,y+2.75,x+1.12,y+2.75,x,y+3.15,stone,door+.034);
  }
  for(let i=0;i<=5;i++){
    const s=start+i*width,l=s-.26,r=s+.26;
    f.rect(l,r,y-.13,y+4.43,stone,.21);
    for(const t of [l,r])quad([[t,y-.13,.025],[t,y-.13,.21],[t,y+4.43,.21],[t,y+4.43,.025]],shadow);
    f.rect(l-.045,r+.045,y+2.32,y+2.46,light,.265);
  }
  topBand(start-.30,end+.30,y+4.39,y+4.52,.24,edge);
  topBand(start-.29,end+.29,y+4.52,y+4.72,.32,light);
  topBand(start-.17,end+.17,y+5.56,y+5.68,.25,light);
  for(let i=0;i<=5;i++){
    const t=start+i*width;
    f.rect(t-.22,t+.22,y+4.72,y+5.64,stone,.16);
    if(i===0||i===5){
      const s=t+(i===0?-.22:.22);
      quad([[s,y+4.72,-.16],[s,y+4.72,.16],[s,y+5.64,.16],[s,y+5.64,-.16]],shadow);
    }
    if(i<5)detail(0,t+.055,t+width-.055,y+4.73,y+5.56,.073);
  }
  if(scene){
    const carving=details.mesh(scene,porticoDetails());
    carving.name='Alumnae Hall north portico balusters and glazing details';
    carving.material.alphaTest=.38;
    const pane=glass.mesh(scene);
    pane.name='Alumnae Hall north portico glazing';
    pane.material.transparent=true;pane.material.opacity=.33;pane.material.depthWrite=false;
  }
}
