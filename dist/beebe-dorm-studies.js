import * as T from './vendor/three.module.min.js';
import {Batch,seeded} from './landscape-kit.js';

const wood='#a47347',grain='#815733',edge='#bc905c',plaster='#ece4d4';
const globe=new T.SphereGeometry(.5,9,6).toNonIndexed();
const bulb=new T.OctahedronGeometry(.5);
const shade=new T.CylinderGeometry(.28,.5,1,12).toNonIndexed();

// Each postcard is an original miniature landscape, botanical or block print.
// One small atlas serves every paper surface including the wall of the eaves.
function paperAtlas(){
  const tile=48,w=tile*8,h=tile*4,pixels=new Uint8Array(w*h*4);
  const paper=[[229,216,183],[222,204,184],[229,217,193],[198,212,208]];
  const colors=[[86,132,160],[171,91,74],[91,123,98],[126,108,141],[208,151,89],[68,102,119]];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const id=(x/tile|0)+(y/tile|0)*8,u=(x%tile+.5)/tile,v=(y%tile+.5)/tile;
    const a=colors[(id*7+1)%6],b=colors[(id+4)%6],bg=paper[id%4];
    let c=bg;
    if(u>.045&&u<.955&&v>.085&&v<.955){
      if(id%5===0){
        c=v>.57+.10*Math.cos(u*5+.7*id)?paper[3]:v>.36+.12*Math.sin(u*6)?a:b;
        if(Math.hypot(u-.72,v-.74)<.095)c=[231,178,115];
      }else if(id%5===1){
        const t=u-.51+.055*Math.sin(v*6);
        if(Math.abs(t)<.016&&v>.12&&v<.84)c=b;
        for(let j=0;j<4;j++)if(((t-(j%2?.1:-.1))/.13)**2+((v-.27-j*.145)/.062)**2<1)c=a;
      }else if(id%5===2){
        if(v>.81||v<.16)c=a;
        if(Math.abs(v-.47-.15*Math.sin(u*8))<.085||Math.hypot(u-.35,v-.62)<.095)c=b;
      }else if(id%5===3){
        c=a;if(Math.hypot(u-.52,v-.61)<.22)c=bg;
        if(v<.30+.12*Math.sin(u*7+id))c=b;
      }else{
        const margin=.16+.08*Math.sin(v*7+id);
        if(v>.25&&v<.76&&(v*13%1)<.34&&u>margin&&u<.85)c=b;
      }
    }
    const n=2*Math.sin(3.1*x+5.7*y);
    pixels.set([c[0]+n,c[1]+n,c[2]+n,255],4*(x+y*w));
  }
  const tex=new T.DataTexture(pixels,w,h);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
function cardSheets(group){
  const batch=new Batch();
  return {
    put(plane,u,v,w,h,id,angle=0){
      const a=Math.cos(angle),s=Math.sin(angle),tx=id%8,ty=(id>>3)%4;
      const points=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>
        plane(u+x*w*a-y*h*s,v+x*w*s+y*h*a));
      const uv=[[.008,.008],[.992,.008],[.992,.992],[.008,.992]].map(([x,y])=>[(tx+x)/8,(ty+y)/4]);
      batch.quad(...points,'#ffffff',uv);
    },
    finish(){batch.mesh(group,paperAtlas()).name='Original Beebe wall prints';}
  };
}
function bar(b,a,c,width,color){
  const [x,y,z]=c.map((v,i)=>v-a[i]),length=Math.hypot(x,y,z);
  if(length<1e-7)return;
  b.box((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,width,length,width,color,
    Math.atan2(x,z),Math.acos(y/length));
}
function windsor(b,x,z,yaw=0){
  const point=(u,y,v)=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),y,z-u*Math.sin(yaw)+v*Math.cos(yaw)];
  b.shape(globe,x,.47,z,.51,.106,.47,edge,yaw);
  for(const u of [-.17,.17])for(const v of [-.16,.16])bar(b,point(u*1.22,.02,v*1.2),point(u,.47,v),.028,wood);
  const arc=i=>{const a=Math.PI*i/10;return point(.235*Math.cos(a),.515+.47*Math.sin(a)**.64,.165+.07*Math.sin(a));};
  for(let i=1;i<=10;i++)bar(b,arc(i-1),arc(i),.039,wood);
  for(let i=-2;i<=2;i++){
    const u=i*.073,t=Math.sqrt(1-(u/.235)**2);
    bar(b,point(u*.88,.49,.15),point(u,.515+.47*t**.64,.165+.07*t),.023,grain);
  }
}
function studyDesk(b,x,z,yaw=0,hutch=false){
  const box=(u,y,v,w,h,d,c)=>b.box(x+u*Math.cos(yaw)+v*Math.sin(yaw),y,z-u*Math.sin(yaw)+v*Math.cos(yaw),w,h,d,c,yaw);
  box(0,.78,0,1.23,.072,.62,edge);box(.40,.38,0,.385,.73,.56,wood);box(-.55,.375,0,.055,.73,.56,wood);
  box(-.15,.665,.15,.76,.13,.24,wood);
  for(let i=0;i<3;i++){box(.4,.155+i*.215,.293,.36,.194,.032,edge);box(.4,.175+i*.215,.313,.12,.018,.015,grain);}
  if(hutch){
    for(const u of [-.58,.58])box(u,1.15,-.11,.043,.73,.34,grain);
    for(const y of [1.23,1.51])box(0,y,-.11,1.20,.035,.34,edge);
    box(0,1.15,-.265,1.15,.73,.035,wood);
    for(let i=0;i<7;i++)box(-.43+i*.071,1.345,-.09,.062,.19+.014*(i%3),.16,['#655e56','#ad8b60','#738787'][i%3]);
  }
  box(-.17,.832,.06,.33,.02,.22,'#a5aaa7');
}
function bed(group,b,x,z,y,blanket,pillow,across=false){
  const yaw=across?Math.PI/2:0;
  function part(geom,u,cy,v,w,h,d,col){
    b.shape(geom,x+u*Math.cos(yaw)+v*Math.sin(yaw),cy,z-u*Math.sin(yaw)+v*Math.cos(yaw),w,h,d,col,yaw);
  }
  function board(u,cy,v,w,h,d,c){
    b.box(x+u*Math.cos(yaw)+v*Math.sin(yaw),cy,z-u*Math.sin(yaw)+v*Math.cos(yaw),w,h,d,c,yaw);
  }
  for(const u of [-.49,.49])for(const v of [-.97,.97])board(u,y/2+.02,v,.07,y+.04,.07,wood);
  board(0,y-.13,0,1.02,.17,2.03,wood);board(0,y,0,1.01,.19,2.01,'#ded8c9');
  board(0,y+.10,.16,1.026,.087,1.7,blanket);
  for(const u of [-.477,.477])part(globe,u,y+.095,.12,.13,.22,1.78,blanket);
  const fabric=new Batch();
  const point=(i,j)=>{
    const u=(i/12-.5)*1.13,v=-.59+j/19*1.62;
    const drop=Math.max(0,(Math.abs(u)-.44)*1.75)+Math.max(0,(v-.91)*1.16);
    const fold=(.017*Math.sin(8*u+6*v)+.012*Math.cos(18*u-7*v))*(1+.25*v);
    return [x+u*Math.cos(yaw)+v*Math.sin(yaw),y+.161+fold-drop,z-u*Math.sin(yaw)+v*Math.cos(yaw)];
  };
  for(let j=0;j<19;j++)for(let i=0;i<12;i++){
    const plaid=blanket==='#4c6069';
    const tint=plaid?(i%6===1||j%5===1?'#77868a':i%6===2||j%5===2?'#536574':'#465961'):blanket;
    fabric.quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),tint);
  }
  fabric.mesh(group).name='Folded bed cover';
  part(globe,0,y+.17,-.70,.84,.22,.43,pillow);
}
function lights(group,b,points,normal){
  const patches=new Batch();
  for(let i=1;i<points.length;i++){
    const a=points[i-1],c=points[i];bar(b,a,c,.009,'#797663');
    b.shape(bulb,...c,.033,.045,.033,'#fff0b5');
    const [nx,nz]=normal(c),x=c[0]+nx*.018,y=c[1],z=c[2]+nz*.018,side=.058;
    const corner=(u,v)=>[x+nz*u*side,y+v*side,z-nx*u*side];
    patches.quad(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),'#fff2bc');
  }
  const size=32,pixels=new Uint8Array(size*size*4);
  for(let v=0;v<size;v++)for(let u=0;u<size;u++){
    const r=Math.hypot((u+.5)/size-.5,(v+.5)/size-.5)*2;
    const alpha=r<.18?1:Math.max(0,1-r)**2*.68;
    pixels.set([255,240,165,alpha*255],4*(v*size+u));
  }
  const tex=new T.DataTexture(pixels,size,size);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  const glow=patches.mesh(group,tex);glow.material.dispose();
  glow.material=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,transparent:true,depthWrite:false});glow.renderOrder=1;
  glow.name='Warm string light points';
}
function shell(b,p,doorHalf,eaves){
  const w=p.width/2,d=p.depth/2,h=p.height;
  b.box(0,h/2,-d,p.width,h,.085,plaster);
  for(const side of [-1,1]){
    b.box(side*w,h/2,0,.085,h,p.depth,plaster);
    b.box(side*(w-.05),.065,0,.040,.13,p.depth,'#d0c3a7');
    b.box(side*(doorHalf+(w-doorHalf)/2),h/2,d,w-doorHalf,h,.085,plaster);
    b.box(side*(doorHalf+.046),1.06,d,.09,2.12,.16,'#b49f80');
  }
  b.box(0,(h+2.16)/2,d,2*doorHalf,h-2.16,.085,plaster);
  b.box(0,2.17,d,2*doorHalf+.18,.10,.16,'#ae997c');
  b.box(0,.068,-d+.05,p.width,.136,.047,'#d0c3a7');
  b.box(0,h+.04,0,p.width,.08,p.depth,'#edeadd');
  if(eaves){
    // The photograph shows prints following the pitch above a short knee wall.
    const start=.18,drop=1.60,slope=Math.atan2(drop,w-start);
    b.box((start+w)/2,h-drop/2,0,Math.hypot(w-start,drop),.065,p.depth,plaster,0,0,-slope);
  }
}
// Furnishings and decoration share the same authored metre coordinates as
// their solid footprints. Only the clear aisle is intended as a walk route.
export function buildBeebePhotoStudy(group,b,p,key,doorHalf){
  const w=p.width/2,d=p.depth/2,h=p.height,solids=[],art=cardSheets(group),random=seeded(973);
  const boxSolid=(x,z,width,depth)=>solids.push([x-width/2,z-depth/2,x+width/2,z+depth/2]);
  const back=(x,y)=>[x,y,-d+.052];
  const side=(u,y)=>[w-.052,y,u];
  shell(b,p,doorHalf,key==='eaves-bedroom');
  if(key==='string-light-double'){
    // The window-end bed and opposite print-covered wall appear in two views of one room.
    const wx=-.87,wy=1.72,ww=1.54,wh=1.77,frame='#63594a';
    b.box(wx,wy,-d+.056,ww,wh,.048,'#aec3c2');
    // The outlook is suggested by bare branches against muted blue-green glass.
    // Sky gets brighter above the treeline. Horizontal divisions align behind the sash.
    b.box(wx,wy+.22*wh,-d+.085,ww,.52*wh,.005,'#e7ece1');
    b.box(wx,wy-.12*wh,-d+.085,ww,.16*wh,.005,'#cdd9cb');
    for(let i=0;i<20;i++){
      const x=wx-ww*.44+random()*ww*.88,y=wy-wh*.44+random()*wh*.40;
      bar(b,[x,y,-d+.09],[x+random()*.23-.11,y+.19+random()*.20,-d+.09],.009,'#91a6a1');
    }
    for(const u of [-.5,-.25,0,.25,.5])b.box(wx+u*ww,wy,-d+.103,Math.abs(u)===.5?.085:u===0?.058:.024,wh+.10,.07,frame);
    for(const v of [-.5,-.25,0,.25,.5])b.box(wx,wy+v*wh,-d+.104,ww+.15,v===0?.067:Math.abs(v)===.5?.084:.024,.07,frame);
    b.box(wx,wy-wh/2-.045,-d+.16,ww+.25,.10,.21,'#9f937c');
    bed(group,b,wx,-d+1.15,.87,'#4c6069','#73838b');boxSolid(wx,-d+1.15,1.03,2.04);
    studyDesk(b,.48,-d+.44);boxSolid(.48,-d+.44,1.24,.64);
    windsor(b,.39,-d+1.1,-.14);boxSolid(.39,-d+1.1,.46,.48);
    studyDesk(b,-w+.45,.62,Math.PI/2,true);boxSolid(-w+.45,.62,.64,1.24);
    windsor(b,-w+1.07,.67,Math.PI/2-.2);boxSolid(-w+1.07,.67,.49,.48);
    b.round(-w+.46,.833,.94,.15,.036,.12,'#3c3a35');b.round(-w+.46,1.04,.94,.025,.39,.025,'#565449');
    b.shape(globe,-w+.46,1.245,.94,.094,.15,.075,'#fff0c4');
    const bedX=w-.65,bedZ=d-1.21;
    bed(group,b,bedX,bedZ,.9,'#b7a2ad','#d8c3bd');boxSolid(bedX,bedZ,1.04,2.06);
    b.shape(globe,bedX,1.06,bedZ+.54,1.07,.14,.85,'#e5e0cf');
    b.shape(globe,bedX-.11,1.085,bedZ+.20,.53,.13,.32,'#42615d');
    for(let i=0;i<3;i++)b.box(bedX,.15+i*.19,bedZ-.48,.66,.17,.56,'#b8bec0');
    b.box(w-.53,.73,-d+.55,.88,1.45,.77,wood);boxSolid(w-.53,-d+.55,.9,.79);
    for(let j=0;j<5;j++){b.box(w-.53,.18+j*.277,-d+.95,.82,.254,.03,edge);b.box(w-.53,.208+j*.277,-d+.97,.16,.02,.025,grain);}
    for(let i=0;i<8;i++)b.round(1.2+i*.044,.34,-d+.17,.043,.57,.14,'#a19e8f');
    for(let row=0;row<7;row++)for(let col=0;col<11;col++){
      if((col===0||col===10)&&random()<.35)continue;
      art.put(side,d-2.62+col*.216,1.39+row*.168+(random()-.5)*.042,.205,.155,Math.floor(32*random()),(random()-.5)*.21);
    }
    const fx=bedX,fz=d-.065;
    b.box(fx,1.64,fz,1.14,.75,.05,wood);b.box(fx,1.64,fz-.029,1.055,.66,.02,'#aeb7ae');
    const reflected=(x,y)=>[x,y,fz-.043];
    for(let j=0;j<3;j++)for(let i=0;i<5;i++)art.put(reflected,fx+.10+i*.069,1.59+j*.074,.064,.063,(i+j*9)%32);
    const banner=new Batch();banner.tri([fx-.45,2.10,fz],[fx-.45,2.40,fz],[fx+.48,2.38,fz],'#243747');banner.mesh(group).name='Navy pennant';
    const wire=[];
    for(const [ax,az,bx,bz,n] of [[-w+.08,d-.08,-w+.08,-d+.08,32],[-w+.08,-d+.08,w-.08,-d+.08,29],[w-.08,-d+.08,w-.08,d-.08,32],[w-.08,d-.08,-w+.08,d-.08,29]]){
      for(let j=0;j<=n;j++){const t=j/n;wire.push([ax+(bx-ax)*t,h-.12-.052*Math.sin(t*Math.PI),az+(bz-az)*t]);}
    }
    lights(group,b,wire,([x,,z])=>Math.abs(x)>w-.10?[-Math.sign(x),0]:[0,-Math.sign(z)]);
    b.box(.06,.017,.48,.84,.027,2.49,'#874e51');b.box(.06,.034,.48,.72,.008,2.37,'#774c53');
  }else if(key==='pipe-bedroom'){
    const x=w-.29,z=-d+.21;
    for(const u of [x-.17,x+.06]){b.round(u,h/2,z,.135,h,.135,'#d2c2a0');b.round(u,.12,z,.174,.13,.174,'#c8b997');}
    const spiral=[];
    for(let i=0;i<=46;i++){const a=i*.58;spiral.push([x-.17+.081*Math.cos(a),.48+i*(h-.57)/46,z+.081*Math.sin(a)]);}
    lights(group,b,spiral,()=>[0,1]);boxSolid(x,z,.44,.29);
    bed(group,b,-.15,-d+.68,.74,'#d9d7c8','#b6bfbb',true);boxSolid(-.15,-d+.68,2.04,1.06);
    b.box(-.15,.51,-d+1.213,1.96,.56,.026,'#e4e1d2');
    for(const [u,y,sz] of [[-.79,.51,.43],[-.49,.35,.22],[.04,.50,.39],[.57,.61,.26]]){
      b.shape(globe,u,y,-d+1.236,sz,sz,.016,'#738493');
      if(sz>.3)b.shape(globe,u,y,-d+1.249,sz*.72,sz*.72,.013,'#a7b4bb');
    }
    for(let j=0;j<4;j++)for(let i=0;i<8;i++){
      if(random()<.23)continue;
      const width=.11+random()*.177;
      art.put(back,-1.55+i*.326+(random()-.5)*.10,1.47+j*.21+(random()-.5)*.105,width,.15+random()*.20,Math.floor(32*random()),(random()-.5)*.23);
    }
    art.put(back,.94,2.61,.48,.47,13);
    art.put(side,-d+.91,1.91,.64,.85,17);art.put(side,-d+.95,2.68,.58,.48,19);
    // A low, soft surface and cushions are visible near the camera. Its use is unspecified.
    b.box(w-.57,.36,.6,.93,.66,1.84,'#74726b');b.shape(globe,w-.57,.68,.61,1.02,.22,1.92,'#9d9e93');
    b.shape(globe,w-.39,.89,.91,.43,.48,.45,'#d5a34e');boxSolid(w-.57,.6,1.01,1.85);
    b.box(-.38,.025,.46,1.48,.034,1.35,'#985968');
  }else{
    const bx=-.37,bz=-d+1.08;
    bed(group,b,bx,bz,.52,'#e0dbcd','#313f5b');boxSolid(bx,bz,1.03,2.06);
    b.shape(globe,bx-.23,.87,-d+.35,.63,.63,.28,'#26394b');
    b.shape(globe,bx+.18,.80,-d+.47,.69,.37,.34,'#394663');
    b.box(-w+.28,1.04,-.34,.53,2.08,2.38,plaster);boxSolid(-w+.28,-.34,.54,2.37);
    b.box(bx,2.13,-d+.086,1.04,1.02,.023,'#c57b5c');
    const print=new Batch();print.tri([bx-.32,1.69,-d+.105],[bx+.31,1.69,-d+.105],[bx-.13,2.34,-d+.105],'#615864');
    print.tri([bx-.01,1.69,-d+.107],[bx+.42,1.69,-d+.107],[bx+.17,2.10,-d+.107],'#876c76');print.mesh(group).name='Terracotta mountain print';
    const slope=(p.height-1.50)/(w-.18),s=Math.sqrt(1+slope*slope);
    const ceiling=(u,v)=>[w-.08-v/s,1.50+.08*slope+v*slope/s-.045,u];
    for(let row=0;row<4;row++)for(let i=0;i<8;i++){
      if((row===3||i===7)&&random()<.3)continue;
      art.put(ceiling,-1.59+i*.267,.24+row*.205+(random()-.5)*.05,.246,.188,Math.floor(32*random()),(random()-.5)*.14);
    }
    const sx=w-.244,sz=-.58;
    for(const dz of [-.78,.78])b.box(sx,.51,sz+dz,.44,1.02,.05,wood);
    for(const y of [.075,.47,.91])b.box(sx,y,sz,.44,.055,1.60,edge);
    b.box(sx+.19,.47,sz,.034,.92,1.56,grain);boxSolid(sx,sz,.46,1.62);
    const books=['#a96354','#708975','#3b5561','#d6b87f','#e1d9c7'];
    for(let row=0;row<2;row++)for(let i=0;i<19;i++){
      const hh=.19+.12*random();b.box(sx-.032,(row?.502:.104)+hh/2,sz-.71+i*.077,.25,hh,.058,books[(row*2+i)%5]);}
    windsor(b,-1.18,.94,.58);boxSolid(-1.18,.94,.57,.57);
    b.round(-1.34,.035,.13,.26,.064,.26,'#4e4d45');bar(b,[-1.34,.04,.13],[-1.34,1.50,.13],.027,'#514e43');
    bar(b,[-1.34,1.50,.13],[-1.02,1.72,.08],.028,'#514e43');b.shape(shade,-1.01,1.66,.08,.25,.16,.22,'#484b48',0,0,-.28);
    b.box(0,.016,.48,2.3,.029,2.78,'#c495a2');b.box(.03,.032,-.54,1.57,.015,1.68,'#42475d');
    boxSolid(w-.15,0,.30,p.depth); // Low edge beyond comfortable head clearance.
    b.shape(globe,-.41,h-.053,.43,.47,.104,.47,'#fff0ce');
  }
  art.finish();return solids;
}
