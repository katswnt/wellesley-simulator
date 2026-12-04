// Original foliage cards share a texture with the Visitor Center door sign.
// Five cells hold camellia, palm, upright shrub, rosettes, and climbing leaves.
import * as T from './vendor/three.module.min.js';
import { seeded } from './landscape-kit.js';

export function leafCard(batch,slot,p,angle,width,height,color) {
  const dx=Math.cos(angle)*width/2,dz=Math.sin(angle)*width/2;
  const corner=(d,h)=>[p[0]+dx*d,p[1]+h,p[2]+dz*d];
  batch.quad(corner(-1,0),corner(1,0),corner(1,height),corner(-1,height),color,
    [[2+slot,0],[2+slot+.99,0],[2+slot+.99,1],[2+slot,1]]);
}

export function plantingTexture(batch) {
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=256;
  const c=canvas.getContext('2d'),rand=seeded(1879);
  c.fillStyle='#ffffff';c.fillRect(0,0,10,10);
  function line(x,y,u,v,color,width) {
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function leaf(x,y,dx,dy,width,color) {
    const length=Math.hypot(dx,dy)||1,nx=-dy*width/length,ny=dx*width/length;
    c.fillStyle=color;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+dx*.54+nx,y+dy*.54+ny,x+dx,y+dy);
    c.quadraticCurveTo(x+dx*.54-nx*.62,y+dy*.54-ny*.62,x,y);c.fill();
  }
  const greens=['#789653','#5e843e','#749447','#859d63','#567746','#94aa70'];
  for(let j=0;j<33;j++){
    const angle=(j*2.399+.17*rand()),r=35+Math.sqrt(rand())*70;
    const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r*.85;
    const x=128+dx,y=126+dy;
    line(124,160,x,y,'#59633f',1.7);
    for(let i=0;i<13;i++){
      const t=.35+rand()*.65,d=(rand()-.5)*19,a=angle+(rand()-.5)*2.9,size=6+rand()*8;
      leaf(124+(x-124)*t+d,160+(y-160)*t+(rand()-.5)*15,
        Math.cos(a)*size,Math.sin(a)*size,size*.30,greens[Math.floor(rand()*greens.length)]);
    }
  }
  for(let j=0;j<18;j++){
    const a=j/18*Math.PI*2,dx=Math.cos(a)*(80+rand()*32),dy=Math.sin(a)*(64+rand()*28);
    let last=[384,123];
    for(let k=1;k<=18;k++){
      const t=k/18,x=384+dx*t,y=123+dy*t-33*Math.sin(Math.PI*t);
      line(...last,x,y,'#779053',k<9?2:1);
      for(const side of [-1,1]){
        const l=(3+16*Math.sin(t*Math.PI))*(.8+rand()*.3);
        leaf(x,y,dx*.095+side*(-Math.sin(a))*l,dy*.095+side*Math.cos(a)*l+6,l*.16,greens[(k+j)%greens.length]);
      }
      last=[x,y];
    }
  }
  for(let j=0;j<20;j++){
    const bottom=247,x=636+(rand()-.5)*45;
    const y=28+rand()*115,dx=(rand()-.5)*83;
    line(x,bottom,x+dx,y,'#526837',2.4);
    for(let i=0;i<76;i++){
      const t=rand(),spread=(9+Math.sin((t*.93+.04)*Math.PI)*28)*(y/230+.38);
      const ox=(rand()-.5)*spread*2,leafX=x+dx*t+ox,leafY=bottom+(y-bottom)*t;
      leaf(leafX,leafY,(rand()-.5)*8,-4-rand()*9,2.75,greens[(j+i)%greens.length]);
    }
  }
  const sage=['#91a689','#90a989','#829b7e','#a0b098','#769773'];
  for(let k=0;k<3;k++)for(let i=0;i<18;i++){
    const a=i*2.4+.21*k,r=94-18*k,dx=r*Math.cos(a),dy=-74-61*k+.38*r*Math.sin(a);
    leaf(897,221,dx,dy,7+rand()*7,sage[(i+k)%sage.length]);
    line(897,221,897+dx*.89,221+dy*.89,'#889d85',1);
  }
  // A branch with layered lobed leaves. Silhouette, stems and folded leaf
  // surfaces live in this shared alpha texture, not in individual meshes.
  c.save();c.beginPath();c.rect(1024,0,256,256);c.clip();
  const leafColors=['#91a957','#68883f','#aab566','#729346','#829e4b'];
  // Smaller leaves under the foreground shoots give the return its dense
  // center while the perimeter and individual trailing stems stay open.
  for(let i=0;i<370;i++){
    const a=rand()*Math.PI*2,r=Math.sqrt(rand()),x=1152+Math.cos(a)*91*r;
    const y=146+Math.sin(a)*81*r-.18*(x-1152),len=8+rand()*12;
    leaf(x,y,(rand()-.5)*len,len,len*.44,leafColors[i%5]);
  }
  for(let j=0;j<11;j++){
    const angle=-Math.PI*.87+j*Math.PI*.076,r=123+rand()*64;
    const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;
    const x=1152+(rand()-.5)*69,y=234-rand()*33;
    line(x,y,x+dx,y+dy,'#7c704b',2.0);
    for(let k=1;k<=7;k++){
      const t=k/8,u=x+dx*t+(rand()-.5)*17,v=y+dy*t+(rand()-.5)*14;
      const w=8+rand()*8,lean=(rand()-.5)*1.75;
      c.save();c.translate(u,v);c.rotate(lean);
      c.fillStyle=leafColors[Math.floor(rand()*5)];
      c.beginPath();c.moveTo(0,0);c.lineTo(-w,-w*.26);c.lineTo(-w*.66,w*.36);
      c.lineTo(-w*.80,w*.51);c.lineTo(0,w*1.40);c.lineTo(w*.77,w*.41);
      c.lineTo(w*.57,w*.28);c.lineTo(w*.89,-w*.23);c.closePath();c.fill();
      line(0,0,0,w*1.30,'#849857',.8);c.restore();
    }
  }
  c.restore();
  c.fillStyle='#f4f1dd';
  c.fillRect(1280,0,256,256);
  c.fillStyle='#495f4a';
  c.textAlign='center';
  c.font='600 22px system-ui';
  c.fillText('Wellesley College',1408,40);
  c.fillText('Botanic Gardens',1408,69);
  c.font='bold 56px system-ui';
  c.fillText('Visitor',1408,146);
  c.fillText('Center',1408,220);
  for(let i=0;i<batch.uv.length;i+=2){
    const u=batch.uv[i];
    if(u<2){batch.uv[i]=5/canvas.width;batch.uv[i+1]=.981;continue;}
    const slot=Math.floor(u)-2,s=u-Math.floor(u);
    batch.uv[i]=(slot+(s*.95+.025))/6;
    batch.uv[i+1]=.015+.97*batch.uv[i+1];
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
