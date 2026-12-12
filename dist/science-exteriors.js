// Science Hill, registered to the MassGIS exterior footprints. The long side of
// the 1977 L-Wing is about 93 m. Roof levels are metres NAVD88, from USGS 3DEP.
// https://www.som.com/projects/wellesley-college-new-building-and-science-center-renovations/
// https://magazine.wellesley.edu/issues/spring-2022/science-made-visible
// https://www1.wellesley.edu/sites/default/files/assets/departments/alumnae/files/global_flora_2021_.pdf#page=9
import {scienceCourtBay,scienceCourtWall} from './science-court-bay.js';
import * as T from './vendor/three.module.min.js';
import { Batch, seatedSill, seeded, triangles } from './landscape-kit.js';
import { drawGlobalFlora } from './global-flora-exterior.js';

const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
const up=(p,y)=>[p[0],y,p[1]];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const timber='#cfac7d', concrete='#bab7ab';

function finish(batch,scene,name,map,roof=false) {
  const mesh=batch.mesh(scene,map);
  if(mesh) {mesh.name=name;mesh.userData.walkableRoof=roof;}
  return mesh;
}

// The panel overlap is only a narrow folded hem. The broader light and dark
// areas in the architect's close-up are reflections in individually bowed zinc.
function paintZinc(c,w,h,random) {
  const course=h/12,cell=w/8;
  for(let j=0;j<12;j++)for(let i=-1;i<8;i++) {
    const x=(i+(j%2)*.5)*cell,y=j*course,s=191+17*random();
    const cx=.2+.6*random(),cy=.2+.65*random();
    const g=c.createRadialGradient(x+cx*cell,y+cy*course,0,x+cx*cell,y+cy*course,cell*.81);
    const rgb=(n)=>`rgb(${Math.round(n-4)},${Math.round(n+1)},${Math.round(n+8)})`;
    g.addColorStop(0,rgb(s+16));g.addColorStop(.46,rgb(s+4));g.addColorStop(1,rgb(s-12));
    c.fillStyle=g;c.fillRect(x,y,cell+1,course+1);
    c.fillStyle='rgba(240,245,248,.67)';c.fillRect(x,y,cell,1.4);
    c.fillStyle='rgba(56,64,73,.59)';c.fillRect(x,y+course-1.3,cell,1.3);
    c.fillStyle='rgba(77,87,99,.52)';c.fillRect(x,y,1.1,course);
  }
}

function paintReflection(c,w,h,random) {
  const sky=c.createLinearGradient(0,0,0,h);
  for(const [t,col] of [[0,'#799ec8'],[.42,'#abcce4'],[.65,'#c5d6d9'],[1,'#839995']])sky.addColorStop(t,col);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  for(let layer=0;layer<2;layer++) {
    const col=layer?'#293f3a':'#54695a';
    c.fillStyle=col;c.beginPath();c.moveTo(0,h);
    for(let x=0;x<=w;x+=3){const a=2*Math.PI*x/w;const y=h*(.70+layer*.13)+26*Math.cos(a*3)+10*Math.sin(a*9)+9*Math.cos(a*5);
      c.lineTo(x,y+random()*8);}
    c.lineTo(w,h);c.closePath();c.fill();
    for(let j=0;j<850;j++){
      const x=random()*w,a=2*Math.PI*x/w,y=h*(.7+layer*.13)+26*Math.cos(a*3)+10*Math.sin(a*9)+9*Math.cos(a*5)+(random()-.35)*30;
      c.fillStyle=j%4?col:layer?'#456058':'#718375';c.fillRect(x,y,2+random()*5,1+random()*5);
    }
  }
}

function surfaceTexture(kind) {
  const canvas=document.createElement('canvas'),w=512,h=256;
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d'),random=seeded(1475);
  if(kind==='zinc')paintZinc(c,w,h,random);
  else paintReflection(c,w,h,random);
  const tex=new T.CanvasTexture(kind==='windows'?teachingGlass(canvas):canvas);tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=T.RepeatWrapping;tex.wrapT=kind==='zinc'?T.RepeatWrapping:T.ClampToEdgeWrapping;
  tex.anisotropy=4;return tex;
}

function beam(batch,a,b,size,color,depth=size) {
  const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
  const side=new T.Vector3().crossVectors(d,Math.abs(d.y)>.98?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(size/2);
  const normal=new T.Vector3().crossVectors(d,side).normalize().multiplyScalar(depth/2);
  const pts=(p)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[
    p[0]+side.x*i+normal.x*j,p[1]+side.y*i+normal.y*j,p[2]+side.z*i+normal.z*j]);
  const u=pts(a),v=pts(b);
  for(let i=0;i<4;i++){const j=(i+1)%4;batch.quad(u[i],u[j],v[j],v[i],color);}
  batch.quad(...u,color);batch.quad(...v,color);
}

// An exterior panel can project forward in its own tangent/normal frame. Ring
// order is clockwise in geographic east/south coordinates.
function facade(a,b) {
  const length=dist(a,b),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  const at=(t,y,n=0)=>[a[0]+dx*t+dz*n,y,a[1]+dz*t-dx*n];
  function rect(batch,l,r,bottom,top,color,n=0,uv) {
    if(r-l>.01&&top-bottom>.01)batch.quad(at(l,bottom,n),at(r,bottom,n),at(r,top,n),at(l,top,n),color,uv);
  }
  return {length,at,rect};
}

function roof(batch,ring,y,color) {
  for(const [a,b,c] of triangles(ring))batch.tri(up(a,y),up(b,y),up(c,y),color);
}

function labFace(f,bottom,top,wall,windows,end) {
  const L=f.length,bays=Math.max(1,Math.round(L/5.5));
  f.rect(windows,0,L,bottom,top,'#dedfdb',-.045,[[0,0],[L/16,0],[L/16,1],[0,1]]);
  for(let y=41.6;y<top-.3;y+=4.55) {
    f.rect(wall,0,L,y-.46,y+.25,concrete,.17);
    f.rect(wall,0,L,y-.51,y-.46,'#777b71',.19);
    f.rect(wall,0,L,y+1.63,Math.min(top,y+1.74),'#595e58',.09);
  }
  for(let n=0;n<=bays;n++) {
    const mid=n*L/bays;
    f.rect(wall,mid-.22,mid+.22,bottom,top,concrete,.22);
    if(n<bays)f.rect(wall,mid+L/bays*.49,mid+L/bays*.49+.09,bottom,top,'#656e6b',.08);
  }
  if(end && L>12) {
    const width=5.25,left=Math.min(5,L*.14),right=left+width;
    f.rect(windows,left,right,bottom,top,'#98b4c0',.24);
    for(let i=0;i<4;i++) {
      const y=40.9+i*3.85;
      if(y+3.7>top)break;
      const l=i%2?right-.3:left+.3,r=i%2?left+.3:right-.3;
      beam(wall,f.at(l,y+.26,.32),f.at(r,y+3.4,.32),.24,'#b95335');
      beam(wall,f.at(l,y+1.15,.32),f.at(r,y+4.29,.32),.065,'#c86839');
      f.rect(wall,left,right,y,y+.16,'#42718a',.36);
    }
    for(let x=left;x<right+.15;x+=width/3)f.rect(wall,x-.055,x+.055,bottom,top,'#7895a0',.38);
  }
  f.rect(wall,0,L,top-.28,top+.08,'#c4c3b8',.28);
}

function zincFace(f,bottom,top,zinc,wall,windows,index,ground) {
  const L=f.length,pavilion=index>=10&&index<=18;
  const bays=index===20?13:Math.floor(L/(pavilion?6.9:3.7));
  // Rectangles touch along their zinc courses. The glass actually sits behind
  // four separately shaded folds, so jambs change width as the player moves.
  function sheet(l,r,y,t) {
    f.rect(zinc,l,r,y,t,'#f5f7fc',0,[[l/6.4,y/4.2],[r/6.4,y/4.2],[r/6.4,t/4.2],[l/6.4,t/4.2]]);
  }
  let cursor=bottom;
  for(let level=0;level<(pavilion?2:4);level++) {
    const y=pavilion?46.7+level*5.05:44.12+level*3.94;
    const h=pavilion?2.0:1.78;
    if(y+h>top-.48 || !bays)continue;
    sheet(0,L,cursor,y);cursor=y+h;
    let end=0;
    for(let n=0;n<bays;n++) {
      if(pavilion&&(n+2*index+level)%6===2)continue;
      const mid=(n+.5)*L/bays;
      const wide=pavilion?((n+level)%3===1?1.23:2.95):Math.min(2.03,L/bays-.62);
      const l=mid-wide/2,r=mid+wide/2;
      // The shared window rule: a light whose sill would sit in the ground
      // is raised clear of it, or left as zinc when too little glass remains.
      const sill=seatedSill(ground,y,y+h,f.at(l,y),f.at(r,y));
      if(sill===null)continue;
      sheet(end,l,y,y+h);sheet(l,r,y,sill);end=r;
      const cut=-.26,t=y+h,v0=(sill-y)/h;
      wall.quad(f.at(l,sill),f.at(l,sill,cut),f.at(l,t,cut),f.at(l,t),'#686e77');
      wall.quad(f.at(r,sill),f.at(r,t),f.at(r,t,cut),f.at(r,sill,cut),'#969da6');
      wall.quad(f.at(l,sill),f.at(r,sill),f.at(r,sill,cut),f.at(l,sill,cut),'#b4bac0');
      wall.quad(f.at(l,t),f.at(l,t,cut),f.at(r,t,cut),f.at(r,t),'#545a61');
      f.rect(wall,l,r,sill,t,'#41484b',cut);
      const v=.13+(level%4)*.13+v0*.40,u=.04+.131*n+index*.29+.17*level;
      f.rect(windows,l+.064,r-.064,sill+.055,t-.055,'#ecf3fb',cut+.012,[[u,v],[u+wide/9,v],[u+wide/9,.13+(level%4)*.13+.40],[u,.13+(level%4)*.13+.40]]);
    }
    sheet(end,L,y,y+h);
  }
  sheet(0,L,cursor,top);
  f.rect(wall,0,L,top-.09,top+.045,'#afb6be',.035);
}

// Transparent-looking shade, reflected sky and structural depth share the
// existing opaque draw batches. A recessed interior plane and deep timber
// columns stay legible through the reflected canopy in close walk-up views.
function lanternFace(f,bottom,top,wall,windows,{jambs=3,wood=false,stairs=false}={}) {
  const w=f.length;
  const frame=wood?'#685449':'#505c68';
  const g=wood?'#d8c195':'#b2b7b7';
  f.rect(windows,0,w,bottom,top,wood?'#e8ddd1':'#d1dfec',-.12,[[.08,(wood?20:0)+.05],[.08+w/13,(wood?20:0)+.05],[.08+w/13,(wood?20:0)+.98],[.08,(wood?20:0)+.98]]);
  if(stairs){
    for(let j=0;j<2;j++) {
      const base=bottom+(top-bottom)*(.13+j*.40),r=(top-bottom)*.24;
      const x=j?w-.34:.34,x2=j?.34:w-.34;
      wall.quad(f.at(x,base,-.06),f.at(x2,base+r,-.06),f.at(x2,base+r+.16,-.06),f.at(x,base+.16,-.06),'#738087');
      beam(wall,f.at(x,base+.75,-.05),f.at(x2,base+r+.75,-.05),.043,'#b2bcc4');
    }
  }
  for(let j=0;j<=jambs;j++){
    const x=j*w/jambs;
    if(wood)f.rect(wall,x+.04,x+.22,bottom+.13,top-.16,g,-.04);
    f.rect(wall,x-.045,x+.045,bottom,top,frame,.07);
  }
  for(const y of [bottom+.06,bottom+(top-bottom)*.51,top-.09])f.rect(wall,0,w,y-.041,y+.041,frame,.085);
}

function foldedCourtBay(wall,windows,roofs,height){
  const {face,back,head}=scienceCourtBay,frame='#55574f',cap='#5c605d';
  for(let i=0;i<2;i++){
    const f=facade(face[i],face[i+1]),count=4;
    const left=height(...face[i])+.07,right=height(...face[i+1])+.07;
    const floor=t=>left+(right-left)*t/f.length;
    const top=t=>head[i]+(head[i+1]-head[i])*t/f.length;
    const rail=t=>47.72+(top(t)-51.26)*.19;
    function strip(batch,l,r,bottom,upper,n,color,uv){
      batch.quad(f.at(l,bottom(l),n),f.at(r,bottom(r),n),
        f.at(r,upper(r),n),f.at(l,upper(l),n),color,uv);
    }
    strip(wall,0,f.length,t=>floor(t)-.24,t=>floor(t)+.08,0,'#73746c');
    for(let j=0;j<count;j++){
      const l=j*f.length/count,r=(j+1)*f.length/count,u=.08+j*.114+i*.32;
      strip(windows,l,r,floor,top,-.024,'#e5d5b9',[[u,20.05],[u+.114,20.05],[u+.114,20.98],[u,20.98]]);
    }
    for(let j=0;j<=count;j++){
      const t=j*f.length/count,l=Math.max(0,t-.044),r=Math.min(f.length,t+.044);
      strip(wall,l,r,floor,top,.032,frame);
      if(j>0&&j<count)strip(wall,l+.018,r+.062,floor,top,-.055,'#9d805a');
    }
    strip(wall,0,f.length,t=>floor(t)+.015,t=>floor(t)+.085,.048,frame);
    strip(wall,0,f.length,t=>rail(t)-.034,t=>rail(t)+.034,.043,frame);
    strip(wall,0,f.length,t=>top(t)-.105,top,.04,frame);
    roofs.quad(up(back[i],51.30),up(back[i+1],51.30),f.at(f.length,head[i+1]),f.at(0,head[i]),cap);
  }
  // The two draws meet at one visible, dark corner mullion.
  const point=face[1];
  beam(wall,up(point,height(...point)+.035),up(point,head[1]+.01),.10,frame);
}

function timberDoor(f,grade,top,depth,wall,windows) {
  const w=f.length,sill=.12,post=.27;
  const dark='#302e2c',wood='#dfbd8b',end='#f1dcb1';
  wall.quad(f.at(0,top),f.at(w,top),f.at(w,top,depth),f.at(0,top,depth),'#a6a69d');
  wall.quad(f.at(0,top-.54),f.at(w,top-.54),f.at(w,top-.54,depth),f.at(0,top-.54,depth),'#ba966c');
  for(const x of [0,w]){
    const s=x?-.12:.12;
    wall.quad(f.at(x,grade),f.at(x,top),f.at(x,top,depth),f.at(x,grade,depth),'#947653');
    wall.quad(f.at(x+s,grade),f.at(x+s,top),f.at(x+s,top,depth),f.at(x+s,grade,depth),'#ad8b60');
    for(const y of [grade+.11,top-.08])wall.quad(f.at(x,y),f.at(x+s,y),f.at(x+s,y,depth),f.at(x,y,depth),'#b7a388');
    beam(wall,f.at(x,grade+.12,depth),f.at(x,top,depth),post,end,.31);
    f.rect(wall,x-.15,x+.15,grade,grade+.35,'#999b9a',depth+.18);
  }
  f.rect(wall,0,w,top-.7,top,'#b8bdba',depth-.045);
  f.rect(wall,0,w,top-1.12,top-.29,wood,depth+.015);
  f.rect(wall,0,w,top-1.14,top-1.09,'#715a42',depth+.03);
  f.rect(wall,0,w,top-.27,top-.22,'#dadbd2',depth+.035);
  f.rect(windows,0,w,grade,top-.42,'#d4d0c0',.08,[[.07,20.01],[.80,20.01],[.80,20.93],[.07,20.93]]);
  const doorCenter=w*.59,d=1.83;
  f.rect(wall,doorCenter-d/2-.09,doorCenter+d/2+.09,grade,grade+2.65,dark,.13);
  for(let j=0;j<2;j++) {
    const l=doorCenter+(j-1)*d/2+.095,r=doorCenter+j*d/2-.095;
    f.rect(windows,l,r,grade+.14,grade+2.42,'#bbb7a1',.148,[[.56,20.07],[.63,20.07],[.63,20.78],[.56,20.78]]);
    f.rect(wall,l,r,grade+.15,grade+.2,'#989c96',.156);
  }
  for(const x of [doorCenter-d/2,doorCenter+d/2])f.rect(wall,x-.085,x+.085,grade+sill,grade+2.61,end,.18);
  f.rect(wall,doorCenter-d/2,doorCenter+d/2,grade+2.48,grade+2.65,end,.19);
  f.rect(wall,doorCenter-.05,doorCenter+.05,grade+.16,grade+2.5,wood,.18);
  for(const x of [doorCenter-.12,doorCenter+.12])f.rect(wall,x-.02,x+.02,grade+.75,grade+1.17,'#ced0c7',.21);
  for(let k=1;k<4;k++){const x=w*k/4;if(Math.abs(x-doorCenter)>d/2+.15)f.rect(wall,x-.025,x+.025,grade,top-.62,'#61655b',.14);}
  f.rect(wall,0,w,grade,grade+sill,'#a8aaa3',.19);
  f.rect(wall,0,w,grade+2.67,grade+2.72,'#645d4e',.153);
  for(const x of [w*.25,w*.57,w*.80])f.rect(wall,x-.023,x+.023,grade+2.70,top-.42,'#a89a7a',.16);
  for(let j=1;j<=4;j++)f.rect(wall,0,w,top-.36-j*.119,top-.349-j*.119,'#cfa977',depth+.022);
}

function researchGlass(f,bottom,top,wall,windows,warm=false) {
  const L=f.length;
  f.rect(windows,0,L,bottom,top,'#e6eeea',.06,[[0,0],[L/18,0],[L/18,1],[0,1]]);
  const n=Math.max(1,Math.round(L/2.25));
  for(let i=0;i<=n;i++) {
    const at=L*i/n;f.rect(wall,at-.064,at+.064,bottom,top,warm?timber:'#7c898b',.13);
  }
  for(let y=bottom+2.7;y<top-.2;y+=2.85)f.rect(wall,0,L,y-.045,y+.045,warm?timber:'#819298',.13);
}

// In the court the teaching houses show closely spaced sash bars, planting
// benches and the gables of four small houses. A second strip in the window
// atlas carries their changing interior tones without another draw call.
function teachingGlass(base) {
  const atlas=document.createElement('canvas');atlas.width=512;atlas.height=768;
  const c=atlas.getContext('2d'),random=seeded(392);
  c.drawImage(base,0,512);
  // The glazed lobby looks into the timber spine. Its more lightly reflected
  // panes show the warm soffit, an interior frame, and daylight on the far side.
  c.save();c.translate(0,256);
  const room=c.createLinearGradient(0,0,0,256);
  for(const [y,tone] of [[0,'#799ab1'],[.20,'#c3d1d1'],[.31,'#a28d72'],[.48,'#857661'],[.78,'#5d6057'],[1,'#929388']])room.addColorStop(y,tone);
  c.fillStyle=room;c.fillRect(0,0,512,256);
  const pane=c.createLinearGradient(0,68,0,216);
  pane.addColorStop(0,'#bad1d6');pane.addColorStop(.53,'#92a9a9');pane.addColorStop(1,'#748070');
  for(let n=0;n<6;n++){
    const x=26+n*83;
    c.fillStyle=pane;c.fillRect(x,111,44,70);
    c.fillStyle='#64716d';c.fillRect(x+24,111,2,70);c.fillRect(x,145,44,1.8);
    c.fillStyle='rgba(194,163,119,.85)';c.fillRect(x-5,39,6.5,162);
    c.fillStyle='#7f735e';c.fillRect(x+1.5,39,2.8,162);
    c.fillStyle='#b59871';c.beginPath();c.moveTo(x-5,51);c.lineTo(x-5,43);c.lineTo(x+45,4);c.lineTo(x+53,4);c.closePath();c.fill();
  }
  c.fillStyle='rgba(88,74,59,.58)';c.fillRect(0,92,512,7);
  c.globalAlpha=.38;c.drawImage(base,0,0);c.restore();
  const sky=c.createLinearGradient(0,0,0,256);
  for(const [t,tone] of [[0,'#a3bdc6'],[.36,'#8ca9b0'],[.62,'#6c837c'],[.82,'#677a67'],[1,'#495c4c']])sky.addColorStop(t,tone);
  c.fillStyle=sky;c.fillRect(0,0,512,256);
  const stroke=(x,y,u,v,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();};
  for(let x=-32;x<542;x+=64){
    stroke(x-32,68,x,38,'#a6b8b9',2);stroke(x,38,x+32,68,'#a6b8b9',2);
    stroke(x,40,x,204,'#a1adab',1.4);stroke(x,116,x+64,116,'#879f9b',1);
  }
  for(let k=0;k<145;k++){
    const x=random()*512,y=193+random()*18,h=7+random()**2*54;
    stroke(x,y,x-3,y-h,'#657657',1.5);
    for(let j=0;j<9;j++){
      const t=random(),side=j%2?1:-1;
      const u=x-3*t,v=y-t*h,r=1+random()*7;
      stroke(u,v,u+side*r,v-r*.58,j%3?'#728463':'#849475',2+random()*3);
    }
  }
  stroke(0,199,512,199,'#818f88',3);stroke(0,208,512,208,'#6b7976',2);
  for(let x=0;x<512;x+=36)stroke(x,199,x,233,'#8d9791',2);
  return atlas;
}

function teachingFacade(f,bottom,top,wall,windows) {
  const width=f.length,count=Math.max(1,Math.round(width/1.08));
  const sill=44.64;
  f.rect(wall,0,width,bottom,sill,'#aab3b0',.09);
  f.rect(windows,0,width,sill,top,'#f3f8fa',.055,[[0,10],[width/14,10],[width/14,11],[0,11]]);
  for(let i=0;i<=count;i++){
    const x=i*width/count;f.rect(wall,x-.038,x+.038,sill,top,'#a3b2b4',.12);
  }
  for(const y of [sill+.04,sill+1.72,top-.16])f.rect(wall,0,width,y-.041,y+.052,'#aeb9ba',.14);
}

function drawScience(scene,building,height) {
  const p=building.poly,wall=new Batch(),zinc=new Batch(),windows=new Batch(),roofs=new Batch();
  const a=p[0],b=p[1],len=dist(a,b),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  const local=(u,v)=>[a[0]+u*ux-v*uz,a[1]+u*uz+v*ux];
  const vt=(p)=>(p[0]-a[0])*-uz+(p[1]-a[1])*ux;
  const cross=(i,j,v)=>mix(p[i],p[j],(v-vt(p[i]))/(vt(p[j])-vt(p[i])));
  const outerLeft=cross(0,28,10.7),outerRight=cross(1,2,10.7);
  const midLeft=cross(0,28,29.5),midRight=cross(1,2,29.5);
  const core=[local(25.6,29.5),local(85.7,29.5),p[3],p[4],local(55.4,55.3),local(25.6,42.3)];
  const back=[midLeft,midRight,p[2],...p.slice(3,11),p[20],p[21],p[26],p[27],p[28]];
  const wings=[
    [[a,b,outerRight,outerLeft],56.23,'#b9b4aa'],
    [[outerLeft,outerRight,midRight,midLeft],61.69,'#cbcdca'],
    [back,60.35,'#c7c9c9'],
    [core,64.12,'#6e7776'],
    [[p[10],...p.slice(11,21)],56.23,'#c7cac8'],
    [[p[21],p[22],p[23],p[24],p[25],p[26]],50.12,'#a6b3b0']
  ];
  // The 2021 survey separates the flat membranes at 56.2, 60.4, 61.7 and
  // 64.1 m. Its isolated high returns include narrow rooftop equipment. Build
  // those vertical screen walls explicitly instead of stretching the membrane
  // up to each fan or exhaust chimney as a conical roof.
  for(const [ring,level,color] of wings)roof(roofs,ring,level,color);
  function riser(m,n,y0,y1,color) {
    const f=facade(m,n);f.rect(wall,0,f.length,y0,y1,color);
  }
  riser(outerLeft,outerRight,56.23,61.69,'#a0a7a4');
  riser(midLeft,midRight,60.35,61.69,'#aab0af');
  for(let i=0;i<core.length;i++)riser(core[i],core[(i+1)%core.length],60.35,64.12,'#838b89');
  riser(p[10],p[20],56.23,60.35,'#a6acad');
  // The architect's registered overhead photograph shows the Innovation Hub
  // ridge crossing the two north pavilions and terminating above the approach.
  // The previous position at the garden end reversed the two entrance views.
  const northEnd=[[248.4,-115.3],[250.5,-112.3],[240.2,-105.1],[238.1,-108.1]];
  for(let k=0;k<northEnd.length;k++) {
    const f=facade(northEnd[k],northEnd[(k+1)%4]);
    lanternFace(f,56.20,60.35,wall,windows,{jambs:k%2?5:3,wood:k===0});
    f.rect(wall,0,f.length,60.23,60.41,'#b3bbc0',.055);
  }
  roof(roofs,northEnd,60.41,'#b8bdc0');
  // The north portal crosses the vertex between the two angled zinc wings.
  // Its front line and the clerestory above are separately visible in plan.
  const northDoor=facade([246.58,-117.99],[250.78,-114.18]);
  const doorGrade=height(250.0,-117.0)+.03;
  lanternFace(northDoor,doorGrade,56.29,wall,windows,{jambs:4,wood:true});
  timberDoor(northDoor,doorGrade,52.32,2.1,wall,windows);
  const aperture=facade(northEnd[0],northEnd[1]);
  lanternFace(aperture,52.27,56.26,wall,windows,{jambs:3,wood:true});
  // The overhead image resolves the light concrete apron widening into the
  // curved drop-off. Short strips keep its surface on the sloping terrain.
  const apron=[[[250,-118.1],[252.2,-115.9]],[[250.3,-121.8],[253.4,-116.7]],
    [[252.2,-123.3],[256.9,-117.9]],[[253.8,-123.4],[257.8,-118.1]],[[256.3,-122.9],[259.9,-119.9]]];
  const pave=p=>up(p,height(p[0],p[1])+.14);
  for(let n=1;n<apron.length;n++) {
    const [a,b]=apron[n-1],[c,d]=apron[n];
    wall.part('pavement').quad(pave(a),pave(b),pave(d),pave(c),n%2?'#c2bfb4':'#bdbbb0');
  }
  // At the garden entrance the long four-storey laboratory elevation ends in a
  // projecting glazed stair bay above the lower headhouse. Its perpendicular
  // curtain wall and side return read separately from the zinc window bands.
  const end=facade(p[21],p[26]),start=.28,stop=6.5,depth=1.28;
  const slab=end.at(start,0,depth),slab2=end.at(stop,0,depth);
  const frontage=facade([slab[0],slab[2]],[slab2[0],slab2[2]]);
  lanternFace(frontage,50.05,60.33,wall,windows,{jambs:5,stairs:true});
  for(const dist of [start,stop]) {
    const a=end.at(dist,0,0),b=end.at(dist,0,depth);
    const side=facade([a[0],a[2]],[b[0],b[2]]);lanternFace(side,50.05,60.33,wall,windows,{jambs:1});
  }
  for(const [y,col] of [[50.04,'#60676d'],[60.34,'#919ca1']]) {
    wall.quad(end.at(start,y),end.at(stop,y),end.at(stop,y,depth),end.at(start,y,depth),col);
    frontage.rect(wall,0,frontage.length,y-.07,y+.07,'#7a838a',.08);
  }
  // Its glazed screen stands on the higher of the two jambs' ground, so no
  // corner of the glass is sunk into the slope.
  const eastDoor=facade([274.92,-71.8],[278.21,-68.6]);
  timberDoor(eastDoor,Math.max(height(274.92,-71.8),height(278.21,-68.6))+.02,49.08,1.68,wall,windows);
  const footLevel=Math.min(...p.map(q=>height(...q)))-.27;
  for(let i=0;i<p.length;i++){
    const f=facade(p[i],p[(i+1)%p.length]);if(f.length<.15)continue;
    const isLab=i<2||i>=27,greenhouse=i>=21&&i<=25,pavilion=i>=10&&i<=19;
    const top=isLab?56.23:greenhouse?50.12:pavilion?56.23:60.35;
    if(isLab)labFace(f,footLevel,top,wall,windows,i!==0);
    else if(i===22||i===23)teachingFacade(f,footLevel,top,wall,windows);
    else if(greenhouse)researchGlass(f,footLevel,top,wall,windows);
    else if(i===scienceCourtWall){
      lanternFace(f,51.27,top,wall,windows,{jambs:Math.round(f.length/1.12),wood:true});
      foldedCourtBay(wall,windows,roofs,height);
    }else if(i===8 || i===9)lanternFace(f,footLevel,top,wall,windows,{jambs:Math.max(2,Math.round(f.length/1.12)),wood:true});
    else if(i!==15)zincFace(f,footLevel,top,zinc,wall,windows,i,height);
    // Timber circulation glazing at the far end of the four-storey court.
    // The north approach and the east garden have their own different doors.
    if(i===scienceCourtWall) {
      // Raised cross-link over the two-storey glazed court. The single window
      // in its metal cheek and recessed upper lights are visible from the east.
      const band=(l,r,y,t)=>f.rect(zinc,l,r,y,t,'#f5f7fc',.15,[[l/6.4,y/4.2],[r/6.4,y/4.2],[r/6.4,t/4.2],[l/6.4,t/4.2]]);
      const w=f.length;
      band(0,w,51.34,51.96);band(0,w*.51,51.96,53.42);band(w*.76,w,51.96,53.42);band(0,w,53.42,53.98);
      f.rect(windows,w*.51,w*.76,51.96,53.42,'#b7c3c8',.09,[[.15,.1],[.34,.1],[.34,.73],[.15,.73]]);
      f.rect(wall,0,w,51.27,51.34,'#8d9090',.23);
      for(const y of [51.27,54.04])f.rect(wall,0,w,y,y+.10,timber,.14);
    }
    if(i===8) {
      const v=f.at(f.length/2,0),grade=height(v[0],v[2]);
      timberDoor(f,grade+.02,grade+3.88,1.05,wall,windows);
    }
    if(i===0) {
      for(const [side,col] of [[0,'#65869a'],[1,'#af6a47']]) {
        f.rect(wall,4.5,f.length-4.5,42.13+side*.26,42.32+side*.26,col,.245);
      }
    }
    if(i===0) {
      // Upper concrete deck edges and projecting joists cast a dark horizontal
      // reveal even when approached from the extensively sloping meadow.
      for(let y=42.1;y<top;y+=4.55) {
        beam(wall,f.at(0,y,.22),f.at(f.length,y,.22),.77,'#a4a69d',.27);
        for(let x=2.3;x<f.length;x+=5.48) {
          beam(wall,f.at(x,y-.095,-.05),f.at(x,y-.095,.62),.21,'#b7b7aa',.42);
        }
      }
    }
    if(i===1||i===28) {
      const front=i===1?outerRight:outerLeft,back=i===1?midRight:midLeft;
      const extra=facade(i===1?front:back,i===1?back:front);
      researchGlass(extra,56.23,61.69,wall,windows);
      const end=facade(i===1?back:p[28],i===1?p[2]:back);
      end.rect(wall,0,end.length,56.23,60.35,concrete);
    }
    if(i===27)f.rect(wall,0,f.length,56.23,60.35,concrete);
    if(i===26)f.rect(wall,0,f.length,60.12,60.35,'#babfbb');
    if(i>=6&&i<=10 || i>=18&&i<=20) {
      // Two paved approaches fan out between the wings. Short panels follow
      // the surveyed grade rather than making a single floating entrance slab.
      const width=i===8||i===19?7:3.25,columns=Math.ceil(f.length/3.45);
      const paving=(t,n)=>{const v=f.at(t,0,n);v[1]=height(v[0],v[2])+.068;return v;};
      for(let k=0;k<columns;k++)for(let j=0;j<2;j++) {
        const a=k*f.length/columns,b=(k+1)*f.length/columns,l=j*width/2,r=(j+1)*width/2;
        wall.part('pavement').quad(paving(a,l),paving(b,l),paving(b,r),paving(a,r),k%3?'#b9b7aa':'#bbb9ac');
      }
    }
  }
  // Repeating row of exhaust housings above the original L-wing: a conspicuous
  // part of its skyline in the architect's aerial.
  for(let n=0;n<14;n++){
    const t=4.2+n*6.43,c=local(t,12.45),h=61.85;
    const base=[local(t-.75,11.8),local(t+.75,11.8),local(t+.75,13.4),local(t-.75,13.4)];
    for(let i=0;i<4;i++){const f=facade(base[i],base[(i+1)%4]);f.rect(wall,0,f.length,h,h+1.14,'#969e9b');}
    roof(wall,base,h+1.14,'#c5c9c3');
    beam(wall,up(c,h+1.12),up(c,h+2.5+(n%3)*.16),.36,'#a1a7a5');
  }
  // Shallow repeated glass ridges on the separate teaching/research houses.
  const g0=p[22],g1=p[23],g2=p[24],g3=p[25],rows=4;
  for(let n=0;n<rows;n++){
    const k=n/rows,j=(n+1)/rows,mid=(k+j)/2;
    const l=mix(g0,g1,k),r=mix(g3,g2,k),m=mix(g0,g1,mid),s=mix(g3,g2,mid);
    const v=mix(g0,g1,j),w=mix(g3,g2,j);
    const low=50.18,peak=51.35;
    windows.tri(up(l,low),up(v,low),up(m,peak),'#d6e9ee',[[0,10.87],[.49,10.87],[.245,11]]);
    wall.quad(up(l,low-.054),up(m,peak-.054),up(m,peak+.062),up(l,low+.062),'#b4c0c2');
    wall.quad(up(m,peak-.054),up(v,low-.054),up(v,low+.062),up(m,peak+.062),'#b4c0c2');
    roofs.quad(up(l,low),up(r,low),up(s,peak),up(m,peak),'#aabec1');
    roofs.quad(up(m,peak),up(s,peak),up(w,low),up(v,low),'#bfd0cd');
    for(let t=0;t<=1;t+=.125){
      beam(wall,up(mix(l,r,t),low),up(mix(m,s,t),peak),.078,'#e1e2d9');
      beam(wall,up(mix(m,s,t),peak),up(mix(v,w,t),low),.078,'#e1e2d9');
    }
  }
  finish(wall,scene,'Science Center · concrete frame, timber, and exposed services');
  finish(zinc,scene,'Science Center · ship-lapped zinc pavilions',surfaceTexture('zinc'));
  for(let i=1;i<windows.uv.length;i+=2){
    const v=windows.uv[i];
    windows.uv[i]=v>=20?.335+(v-20)*.330:v>=10?.668+(v-10)*.330:.002+Math.max(0,Math.min(1,v))*.329;
  }
  finish(windows,scene,'Science Center · lab and timber curtain walls',surfaceTexture('windows'));
  finish(roofs,scene,'Science Center · stepped laboratory, atrium, and greenhouse roofs',null,true);
}

export function buildScienceHill(scene,geo,height) {
  const built=new Set();
  const flora=geo.buildings.find(b=>b.name==='Global Flora Conservatory'&&b.poly.length===44);
  const annexIds=['global-flora-camellia-pavilion','global-flora-visitor-center'];
  // entries(), not a plain loop: the exterior checks tag every triangle with
  // the footprint the iteration is on, so the register can own these panes.
  for(const [,b] of geo.buildings.entries()) {
    // The profiles address the vertices of these two surveyed footprints.
    if(b.structureId==='216259_893723'&&b.poly.length===29)drawScience(scene,b,height);
    else if(b===flora)drawGlobalFlora(scene,b,height,beam,finish);
    else if(!flora||!annexIds.includes(b.structureId))continue;
    built.add(b);
  }
  return built;
}
