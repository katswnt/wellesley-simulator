// The Faroll Focus, Wellesley Science Center. Independent geometry and painted
// materials after SOM's renovation photographs and ASCE's July 2023 account.
// Local +x is toward the preserved Sage wall, -z toward the west end glazing.
import * as T from './vendor/three.module.min.js';
import {doorHalf} from './indoor-architecture.js';

const blue='#127cbc',blueLight='#419fce',blueDark='#105994',concrete='#b5aea1',rail='#353e48';
const galleryY=5.15,galleryEdge=-5.58,stairMin=-8.88,stairMax=-6.42;
const topZ=7.2,bottomZ=-3.5,bridgeZ=15.3,bridgeWidth=2.12;
const upperZ=4.9,upperY=10.2,upperStair=[-4.52,-2.72],upperStart=upperZ+.90,upperEnd=bridgeZ-bridgeWidth/2;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

// The first bridge and the inside run of the L-Wing make a continuous level.
// One flight returns to the ground floor. Both camera and treads follow it.
function walkHeight(x,z){
  if(x>galleryEdge-.10 && x<7.25 && Math.abs(z-upperZ)<=.90)return upperY;
  if(x>upperStair[0] && x<upperStair[1] && z>=upperStart && z<=upperEnd)
    return upperY+(galleryY-upperY)*(z-upperStart)/(upperEnd-upperStart);
  if(x<7.25 && Math.abs(z-bridgeZ)<=bridgeWidth/2)return galleryY;
  if(x<galleryEdge && z>=topZ && z<bridgeZ+bridgeWidth/2)return galleryY;
  if(x>stairMin && x<stairMax && z>bottomZ && z<topZ)
    return galleryY*(z-bottomZ)/(topZ-bottomZ);
  return 0;
}
function surfaceBatch(group,name,map,unlit=false){
  const pos=[],colors=[],uv=[];
  function vertex(p,tint,tc){pos.push(...p);colors.push(tint.r,tint.g,tint.b);uv.push(...tc);}
  function quad(a,b,c,d,color,coords=[[0,0],[1,0],[1,1],[0,1]]){
    const tint=new T.Color(color),points=[a,b,c,d];for(const i of [0,1,2,0,2,3])vertex(points[i],tint,coords[i]);
  }
  function finish(){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    const material=unlit?T.MeshBasicMaterial:T.MeshLambertMaterial;
    const m=new T.Mesh(g,new material({vertexColors:true,side:T.DoubleSide,map:map||null}));m.name=name;group.add(m);
  }
  return {quad,finish};
}
function raster(w,h,paint){
  const data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,c=paint(x,y);data[i]=c[0];data[i+1]=c[1];data[i+2]=c[2];data[i+3]=255;
  }
  const tex=new T.DataTexture(data,w,h);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;return tex;
}
function noise(x,y){let n=Math.imul(x+7,342157)^Math.imul(y+9,159733);n=Math.imul(n^(n>>>15),3266489917);return (n^(n>>>16))>>>0;}
function masonry(isStone){
  return raster(256,256,(x,y)=>{
    const row=Math.floor(y/(isStone?32:8)),shift=row%2*(isStone?13:8),w=isStone?64:18,sx=(x+shift)%w;
    const h=isStone?32:8,sy=y%h,seed=noise(Math.floor((x+shift)/w),row),grain=(noise(x,y)%11)-5;
    if(sx<1||sy<1)return isStone?[146+grain,141+grain,131+grain]:[111+grain,94+grain,88+grain];
    if(isStone){const shade=seed%28-13;return [175+shade+grain,160+shade+grain,140+shade+grain+(seed%5)];}
    const shade=(seed%35)-16;
    return [128+shade+grain,70+shade*.63+grain,55+shade*.71+grain];
  });
}
function beam(b,a,c,w,h,color){
  const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2],L=Math.hypot(dx,dy,dz);
  b.box((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,w,h,L,color,Math.atan2(dx,dz),-Math.asin(dy/L));
}
function railRun(b,x1,z1,x2,z2,y){
  const dist=Math.hypot(x2-x1,z2-z1),posts=Math.ceil(dist/1.95);
  for(let i=0;i<=posts;i++){const t=i/posts;b.box(x1+(x2-x1)*t,y+.52,z1+(z2-z1)*t,.057,1.04,.057,rail);}
  for(const h of [.26,.54,.81,1.04])beam(b,[x1,y+h,z1],[x2,y+h,z2],.052,h>1?.067:.04,rail);
}
// Independent painted daylight views carry room depth through the glass in
// both the WebGL and software renderers. No source photographs are sampled.
function windowPainting(study){
  const w=640,h=288;
  if(typeof document==='undefined')return raster(4,4,(x,y)=>[167+x*6,181+y*3,186]);
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  if(!g?.createLinearGradient||!g.createLinearGradient(0,0,0,h)?.addColorStop)return raster(4,4,()=>[180,188,188]);
  function poly(points,col){g.fillStyle=col;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}
  function rect(x,y,width,height,color){g.fillStyle=color;g.fillRect(x,y,width,height);}
  const back=g.createLinearGradient(0,0,0,h);back.addColorStop(0,'#758992');back.addColorStop(.35,'#c5ccbd');back.addColorStop(.74,'#e4d4b8');back.addColorStop(1,'#9da6a0');g.fillStyle=back;g.fillRect(0,0,w,h);
  if(study){
    poly([[0,0],[w,0],[w-96,74],[88,74]],'#d5d9cf');
    poly([[0,0],[88,74],[88,203],[0,h]],'#cbbfa9');
    poly([[w,0],[w-96,74],[w-96,203],[w,h]],'#b9b3a8');
    for(const y of [20,49]){rect(139,y,w-278,4,'#f7f5df');}
    for(const x of [100,349]){rect(x,77,178,100,'#a4b6b4');rect(x+12,83,150,76,'#d6dac9');rect(x+85,82,4,81,'#84918c');}
    for(const x of [58,160,321,500]){
      rect(x,183,70,7,'#b19878');rect(x+7,190,4,34,'#8b8271');rect(x+59,190,4,34,'#8b8271');
      rect(x+24,167,33,19,'#798c85');rect(x+23,188,35,4,'#a89a81');
    }
    for(const x of [105,250,407]){rect(x+6,195,28,20,'#83928b');rect(x+4,214,31,5,'#647a76');rect(x+8,218,3,17,'#646c67');rect(x+29,218,3,17,'#646c67');}
  }else{
    const stripe=g.createLinearGradient(0,0,w,h);stripe.addColorStop(0,'#a5c1cb');stripe.addColorStop(.30,'#91aab5');stripe.addColorStop(.58,'#6b8599');stripe.addColorStop(.76,'#a0b7bd');stripe.addColorStop(1,'#859aa9');g.fillStyle=stripe;g.fillRect(0,0,w,h);
    for(let x=-160;x<w+120;x+=180)poly([[x,0],[x+14,0],[x+138,h],[x+124,h]],'#7396aa');
    for(const y of [110,202])rect(0,y,w,5,'#758f9d');
    poly([[0,270],[176,224],[332,222],[w,253],[w,h],[0,h]],'#9eaaa6');
  }
  g.globalAlpha=study?.11:.09;poly([[0,0],[w*.6,0],[w*.25,h],[0,h]],'#e7eff4');g.globalAlpha=1;
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
function westView(foliage=false){
  return raster(384,256,(px,py)=>{
    const x=px/384,y=py/256,grain=(noise(px,py)%11)-5;
    if(foliage){
      const canopy=.74+.10*Math.sin(x*22)+.09*Math.cos(x*37);
      if(y<canopy){
        const d=noise(Math.floor(px/4),Math.floor(py/3))%43+grain;
        if(Math.abs((px+.16*py)%72-36)<1.5 && y<.7)return [100,104,93];
        return [79+d*.9,111+d,84+d*.63];
      }
    }
    const horizon=.20+.035*Math.sin(x*17)+.025*Math.cos(x*21);
    if(y<horizon){const tree=noise(Math.floor(px/4),Math.floor(py/3))%19-9;return [103+tree+grain,122+tree+grain,95+tree+grain];}
    const k=clamp((y-horizon)*1.2,0,1);return [206-48*k,222-26*k,228+5*k];
  });
}
function sageFacade(group,b,W,D,H){
  const brick=surfaceBatch(group,'Sage Hall · red brick',masonry(false)),stone=surfaceBatch(group,'Sage Hall · buff stone plinth',masonry(true));
  function face(batch,x,y0,y1,z0,z1,freq){batch.quad([x,y0,z1],[x,y0,z0],[x,y1,z0],[x,y1,z1],'#fff',[[z1/freq,y0/freq],[z0/freq,y0/freq],[z0/freq,y1/freq],[z1/freq,y1/freq]]);}
  face(stone,W,0,3.65,-D,D,3.2);face(brick,W,3.63,H,-D,D,3.4);
  brick.finish();stone.finish();
  const clerestory=surfaceBatch(group,'Focus · north clerestory',null,true);
  clerestory.quad([W-.09,H-2.22,D],[W-.09,H-2.22,-D],[W-.09,H-.40,-D],[W-.09,H-.40,D],'#cddce3');clerestory.finish();
  b.box(W-.14,H-2.23,0,.24,.16,D*2,'#ceccbb');
  for(let j=0;j<=18;j++)b.box(W-.15,H-1.28,-D+j*D/9,.08,1.93,.077,'#536c7b');
  b.box(W-.105,3.62,0,.25,.22,2*D,'#bcb2a2');b.box(W-.07,H-.36,0,.14,.26,2*D,'#b4a397');
  const windows=surfaceBatch(group,'Sage Hall · reflected windows',windowPainting(false),true);
  const studies=surfaceBatch(group,'Sage Hall · study rooms beyond the windows',windowPainting(true),true);
  const bayCount=9,pitch=2*D/bayCount;
  for(let k=0;k<bayCount;k++){
    const z=-D+(k+.50)*pitch,wide=2.83,edge=W-.075;
    // Stepped brick jambs, two tiers of set-back glazing and a blind pointed
    // arch. The full glass has rectangular sashes under the brick tympanum.
    for(const y of [5.55,9.57]){
      b.box(edge,y,z,.13,3.32,wide+.16,'#684f45');
      const xx=edge-.10,zz=wide/2-.07;
      (y<8?studies:windows).quad([xx,y-1.50,z+zz],[xx,y-1.50,z-zz],[xx,y+1.50,z-zz],[xx,y+1.50,z+zz],y<8?'#e3ded0':'#e0ebf4');
      b.box(edge-.11,y+.62,z,.045,.15,wide-.10,'#48525b');
      b.box(edge-.12,y-1.53,z,.22,.16,wide+.14,'#d1c5ae');
    }
    for(const side of [-1,1])b.box(edge-.055,7.89,z+side*(wide/2+.115),.19,7.95,.20,'#99604b');
    const spring=11.78,r=wide/2+.18,rise=2.02;
    for(let rib=0;rib<3;rib++)for(const side of [-1,1]){
      const start=r+rib*.14;
      let prev=[edge-.115+rib*.015,spring,z+side*start];
      for(let j=1;j<=5;j++){
        const t=j/5,point=[prev[0],spring+(rise+rib*.13)*t,z+side*start*(1-Math.pow(t,1.52))];
        beam(b,prev,point,.10,.11,rib===1?'#703d32':'#9b5c4c');prev=point;
      }
    }
    b.box(edge-.06,13.01,z,.12,.26,.23,'#c5b5a7',0,0,.75);
    b.box(edge,15.67,z,.12,1.49,.56,'#584c46');b.box(edge-.073,15.65,z,.055,1.32,.43,'#506978');
    b.box(edge-.1,14.98,z,.16,.12,.67,'#c3b5a1');
    const doors=k%3!==1;
    b.box(W-.12,1.57,z,.21,2.95,2.58,'#bdac90');b.box(W-.239,1.50,z,.055,2.68,2.27,doors?'#a2764e':'#767b72');
    const glassColor=doors?'#8d9f9f':'#d1bea0';
    b.box(W-.28,1.63,z,.04,2.31,1.97,glassColor);
    b.box(W-.31,1.56,z,.04,2.58,.055,'#886a51');b.box(W-.31,2.49,z,.045,.065,2.17,'#8d6a48');
  }
  windows.finish();studies.finish();
}
function framing(group,b,W,D,H){
  const face=surfaceBatch(group,'Focus · skylights and western glazing',null,true);
  const glass=surfaceBatch(group,'Focus · western outlook',westView(),true);
  glass.quad([-W,0,-D],[W,0,-D],[W,H,-D],[-W,H,-D],'#fff');glass.finish();
  for(let i=0;i<=9;i++)b.box(-W+i*2*W/9,H/2,-D+.11,.10,H,.19,blue);
  for(let j=0;j<=8;j++)b.box(0,H*j/8,-D+.11,2*W,.10,.19,blue);
  // Blue folded roof deck and long strips of skylight appear between trusses.
  for(let k=0;k<9;k++){
    const z=-D+k*2*D/9,d=2*D/9;
    for(const [x0,x1,color] of [[-W,-W+1.7,'#c4e6f3'],[-W+1.7,-1.45,'#477fa3'],[-1.45,.12,'#d5ebf4'],[.12,W-1.36,'#44799a'],[W-1.36,W,'#b8deed']])
      face.quad([x0,H,z],[x1,H,z],[x1,H,z+d],[x0,H,z+d],color);
    const xStart=-W+.12,L=2*W-.24,top=H-.16,lower=H-1.66;
    for(const y of [top,lower])b.box(0,y,z+.18,L,.20,.23,blueLight);
    for(let i=0;i<8;i++){
      const x=xStart+i*L/8;beam(b,[x,i%2?top:lower,z+.18],[x+L/8,i%2?lower:top,z+.18],.118,.13,blue);
      b.box(x,(top+lower)/2,z+.18,.066,top-lower,.09,blue);
    }
    b.box(-W+.22,H/2,z,.24,H,.26,blueDark);
    b.box(W-.23,H-.90,z,.30,1.50,.25,blue);
  }
  for(const x of [-W+.3,-W+1.66,-1.49,.1,W-1.44,W-.26])b.box(x,H-.35,0,.115,.16,2*D,blueLight);
  face.finish();
}
function galleries(b,W,D){
  // Facing west, the 1970s concrete L-Wing occupies the left with stacked
  // open circulation balconies. The stone base at the floor stays unobstructed.
  b.box(-W,9.60,0,.28,19.2,2*D,'#9a9689');
  for(const y of [0,5.15,10.20,15.20]){
    for(let i=0;i<10;i++){
      const z=-D+(i+.5)*2*D/10;
      b.box(-W+.16,y+2.02,z,.09,3.55,3.8,i%3===1?'#9d8867':'#989c97');
      b.box(-W+.24,y+2.09,z,.036,2.72,3.31,i%3===1?'#aca18b':'#829598');
      b.box(-W+.265,y+2.08,z,.035,2.80,.07,'#645e53');
    }
    if(!y)continue;
    const edge=y===galleryY?galleryEdge:galleryEdge-.30,w=W+edge;
    // The exhibited lower balcony becomes a stair on its central portion.
    const spans=y===galleryY?[[-D,bottomZ],[topZ,D]]:[[-D,D]];
    for(const [a,c] of spans){
      b.box(-W+w/2,y-.23,(a+c)/2,w,.46,c-a,concrete);
      b.box(edge+.05,y-.12,(a+c)/2,.15,.53,c-a,'#aaa396');
      if(y===galleryY && a===topZ){railRun(b,edge,a,edge,bridgeZ-bridgeWidth/2,y);railRun(b,edge,bridgeZ+bridgeWidth/2,edge,c,y);}
      else railRun(b,edge,a,edge,c,y);
    }
  }
  for(const z of [-18.7,-9.2,.8,10.8,20.5])b.round(-W+1.32,7.7,z,.57,15.4,.57,'#aaa69a');
  // Five eastern and two western crossings are documented by ASCE. Their
  // offsets and widths here are estimates from project photography.
  const bridges=[[bridgeZ,galleryY,bridgeWidth],[upperZ,upperY,1.8],[22.1,10.2,1.62],[17.4,15.2,1.7],[21.3,15.2,1.65],[-D+3.6,5.15,1.72],[-D+3.12,10.2,1.80]];
  for(const [z,y,w] of bridges){
    const left=galleryEdge,right=W-.07;b.box((left+right)/2,y-.27,z,right-left,.54,w,concrete);
    for(const side of [-1,1]){
      const edge=z+side*w/2;
      if((y===upperY&&z===upperZ&&side===1)||(y===galleryY&&z===bridgeZ&&side===-1)){
        railRun(b,left,edge,upperStair[0],edge,y);railRun(b,upperStair[1],edge,right,edge,y);
      }else railRun(b,left,edge,right,edge,y);
    }
  }
  // A switchback from the higher overlook joins the lower bridge. Both
  // flights use smooth walking heights under their individual visible treads.
  const span=upperEnd-upperStart,highX=(upperStair[0]+upperStair[1])/2;
  for(let i=0;i<29;i++){
    const t=(i+.5)/29,y=upperY+(galleryY-upperY)*t;
    b.box(highX,y-.115,upperStart+t*span,upperStair[1]-upperStair[0],.23,span/29+.003,concrete);
  }
  for(const x of upperStair){
    for(const h of [.48,1.04])beam(b,[x,upperY+h,upperStart],[x,galleryY+h,upperEnd],.048,.055,rail);
    for(let i=0;i<=8;i++){const t=i/8;b.box(x,upperY+(galleryY-upperY)*t+.52,upperStart+t*span,.052,1.04,.052,rail);}
  }
  const n=29,run=topZ-bottomZ,step=run/n,ww=stairMax-stairMin,cx=(stairMax+stairMin)/2;
  for(let i=0;i<n;i++){const y=galleryY*(i+.5)/n;b.box(cx,y/2,bottomZ+(i+.5)*step,ww,y,step+.004,'#aba89a');}
  for(const x of [stairMin,stairMax]){
    for(const h of [.52,1.02])beam(b,[x,h,bottomZ],[x,galleryY+h,topZ],.055,.06,rail);
    for(let i=0;i<=9;i++){const t=i/9;b.box(x,galleryY*t+.51,bottomZ+run*t,.055,1.02,.055,rail);}
  }
}
function coffeeTables(b,solids,settings){
  for(const [x,z,seats=3,color='#86946c'] of settings){
    b.round(x,.74,z,1.0,.065,1.0,'#d8d2c2');b.round(x,.37,z,.105,.70,.105,'#66685f');b.round(x,.045,z,.51,.09,.51,'#797971');
    for(let j=0;j<seats;j++){
      const a=j*Math.PI*2/seats+.22,cx=x+.79*Math.sin(a),cz=z+.79*Math.cos(a);
      b.box(cx,.46,cz,.43,.09,.42,color,a);b.box(cx+.18*Math.sin(a),.68,cz+.18*Math.cos(a),.43,.40,.065,color,a);
      for(const off of [-.14,.14])b.box(cx+off*Math.cos(a),.22,cz-off*Math.sin(a),.035,.44,.20,'#7d7c70',a);
    }
    solids.push([x-.49,z-.49,x+.49,z+.49]);
  }
}
function curvedSeat(b,cx,cz,r,start,end,color,solids){
  const n=14;for(let i=0;i<n;i++){
    const a=start+(end-start)*(i+.5)/n,dx=Math.sin(a),dz=Math.cos(a),l=2*r*Math.sin((end-start)/n/2);
    b.box(cx+r*dx,.58,cz+r*dz,l+.04,1.16,.16,color,a);
    b.box(cx+(r-.3)*dx,.32,cz+(r-.3)*dz,l+.025,.59,.6,color,a);
    if(i%2===0)solids.push([cx+r*dx-.28,cz+r*dz-.27,cx+r*dx+.28,cz+r*dz+.27]);
  }
}
function overheadLights(group,b,W,D,H){
  const shades=surfaceBatch(group,'Focus · luminous pendant shades',null,true);
  for(const [x,z0] of [[-2.5,-16.7],[2.5,-13.4]]){
    const cableY=12.3;
    beam(b,[x,cableY,-D+.45],[x,cableY,D-.3],.022,.022,'#62686a');
    for(let i=0;i<5;i++){
      const z=z0+i*7.1,y=9.34+(i%2)*.30;
      b.round(x,(cableY+y+.60)/2,z,.022,cableY-y-.60,.022,'#6b6e67');
      b.round(x,y+.70,z,.46,.11,.46,'#53595a');
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6,c=(j+1)*Math.PI/6,dx=.225*Math.cos(a),dz=.225*Math.sin(a),ex=.225*Math.cos(c),ez=.225*Math.sin(c);
        shades.quad([x+dx,y+.07,z+dz],[x+ex,y+.07,z+ez],[x+ex,y+.65,z+ez],[x+dx,y+.65,z+dz],j%7<4?'#fffbea':'#faf7e7');
      }
    }
  }
  shades.finish();
}
function floorOfFocus(group,b,solids,W,D){
  // Bake skylight pools, carpet grain and contact darkening into the original
  // floor artwork; these details survive the low-resolution canvas renderer.
  const floorMap=raster(384,768,(u,v)=>{
    const x=(u/384-.5)*2*W,z=(v/768-.5)*2*D;
    const orange=(Math.abs((x-4.78)/4.58)**4.5+Math.abs((z+5.7)/6.47)**4.5)<1;
    const sx=(x+17.1+.12*z)%4.52,sz=(z+42.7-.18*x)%5.1;
    const sun=clamp(Math.min((sx-.34)*3.1,(1.84-sx)*3.1,(sz-.48)*2.9,(1.92-sz)*2.9),0,1)*clamp((x+4.4)/4.1,0,1);
    const shade=clamp((-x-3.8)/4.3,0,1)*.19+clamp((Math.abs(z)-17)/6.2,0,1)*.08;
    const noiseVal=(noise(u,v)%9-4)*.9;
    const rgb=orange?[216,132,78]:[166,169,171];return rgb.map((c,k)=>(c*(1-shade)*(1-sun*.65)+[246,237,211][k]*sun*.65)+noiseVal);
  });
  const floor=surfaceBatch(group,'Focus · curved orange café floor',floorMap,true);
  floor.quad([-W,0,-D],[W,0,-D],[W,0,D],[-W,0,D],'#fff');floor.finish();
  b.box(3.7,.65,-4,1.78,1.3,4.2,'#437a91');b.box(3.7,1.34,-4,2.00,.14,4.40,'#d4cec0');b.box(4.54,.68,-4,.12,1.23,4.18,'#a86e42');
  for(const z of [-5.6,-2.4])for(const x of [2.95,4.45])b.box(x,1.88,z,.054,1.10,.054,blue);
  for(const x of [2.87,4.55])b.box(x,2.42,-4,.086,.095,3.56,'#8aaab2');
  for(const z of [-5.75,-4.72,-3.35,-2.25])b.box(3.71,2.42,z,1.75,.08,.082,'#a1c1c7');
  b.box(3.55,1.62,-3.88,.64,.48,.79,'#555f64');b.box(3.55,1.91,-3.86,.71,.09,.83,'#adbbba');
  b.box(3.08,1.61,-5.25,.37,.39,.36,'#394752');
  for(const z of [-5.43,-4.87,-2.87])b.round(4.19,1.48,z,.15,.21,.15,'#e1dfce');
  solids.push([2.77,-6.20,4.68,-1.78]);
  curvedSeat(b,-4.55,-7.1,2.24,3.36,6.28,'#526581',solids);
  coffeeTables(b,solids,[[.62,3.9,2,'#91a072'],[-4.36,-7.28,2,'#969b84'],[-3.19,-2.6,2,'#828f9d'],[5.8,3.22,3,'#637f8b'],[3,7.7,3],[5.6,10.9,3],[-2.9,-9.1,3],[-.15,-12.1,3,'#758997'],[4.1,-14.4,2]]);
}
function focus(group,b,p){
  const W=p.width/2,D=p.depth/2,H=p.height,solids=[];
  sageFacade(group,b,W,D,H);framing(group,b,W,D,H);galleries(b,W,D);overheadLights(group,b,W,D,H);
  floorOfFocus(group,b,solids,W,D);
  // The open doorway in this cropped east wall connects to the game’s indoor
  // navigation. Its location is part of the simulation's interpretation.
  const end=surfaceBatch(group,'Focus · return wall',masonry(false));
  for(const [lo,hi,y0] of [[-W,-doorHalf,0],[doorHalf,W,0],[-doorHalf,doorHalf,2.6]]){
    end.quad([lo,y0,D],[hi,y0,D],[hi,H,D],[lo,H,D],'#e9decb',[[lo/3,y0/3],[hi/3,y0/3],[hi/3,H/3],[lo/3,H/3]]);
  }
  end.finish();
  for(const x of [-4.7,3.05,6.34]){
    b.box(x,7.4,D-.14,2.34,5.85,.29,'#69564f');b.box(x,7.4,D-.32,2.01,5.53,.09,'#94a6af');
  }
  return {solids,heightAt:walkHeight};
}
// A separate Science Center study lounge. The scene has its own entrance and
// camera, and makes no claim about a route between this room and the atrium.
function studyLounge(group,b,p){
  const W=p.width/2,D=p.depth/2,H=p.height,solids=[];
  const white='#dad9d3',wood='#b88f66',up=3.57;
  const contact=[[-2.65,.6,1.63,.68],[-1.0,2.75,1.61,.75],[-W+1.95,-1.9,.67,1.65],[1.22,-1.4,.68,1.15],[-W+2.1,D-3,.67,1.2]];
  const carpet=raster(192,192,(i,j)=>{
    const x=(i/192-.5)*2*W,z=(j/192-.5)*2*D;
    let shade=.06*clamp((Math.abs(x)/W-.67)*3,0,1);
    for(const [cx,cz,ww,dd] of contact)shade+=.21*Math.exp(-(((x-cx)/ww)**2+((z-cz)/dd)**2));
    const n=(noise(i,j)%15-7)*.58;return [162,166,168].map(c=>c*(1-shade)+n);
  });
  const floor=surfaceBatch(group,'Study lounge · carpet and seating shadows',carpet,true);
  floor.quad([-W,0,-D],[W,0,-D],[W,0,D],[-W,0,D],'#fff');floor.finish();
  b.box(0,H+.08,0,2*W,.16,2*D,'#b9b5a7');
  for(const side of [-1,1]){
    b.box(side*W,H/2,0,.18,H,2*D,white);
    b.box(side*(W+doorHalf)/2,H/2,D,W-doorHalf,H,.15,white);
  }
  b.box(0,(H+2.45)/2,D,2*doorHalf,H-2.45,.15,white);
  b.box(0,H/2,-D,2*W,H,.22,'#d1cec2');
  for(const x of [-W+.58,W-2.48])for(const z of [-D+.95,-D+6.0,D-2.16]){
    b.round(x,H/2,z,.61,H,.61,'#aba89a');
    solids.push([x-.27,z-.27,x+.27,z+.27]);
  }
  const studyGlass=surfaceBatch(group,'Study lounge · rooms beyond the glazing',windowPainting(true),true);
  for(const y of [0,up]){
    // Two levels of timber-framed interior glazing; dark metal sidelights
    // interrupt the warm frames. Furnished study tables are composed as
    // shallow interiors behind the open end frontage rather than reflections.
    for(let i=0;i<4;i++){
      const wx=(2*W-1.0)/4,x=-W+.5+(i+.5)*wx;
      b.box(x,y+1.72,-D+.13,wx-.05,3.09,.20,wood);
      const xx=wx/2-.13,zz=-D+.30;
      studyGlass.quad([x-xx,y+.29,zz],[x+xx,y+.29,zz],[x+xx,y+3.15,zz],[x-xx,y+3.15,zz],y===0?'#e3e8e2':'#f0e9d8');
      for(const u of [-.26,.25])b.box(x+u*wx,y+1.73,-D+.32,.052,2.88,.067,'#665d51');
      b.box(x,y+.81,-D+.34,wx-.19,.061,.07,'#746959');
      for(let j=0;j<2;j++){
        const a=x+(j-.5)*1.25;b.box(a,y+1.15,-D+.34,.86,.075,.09,'#ddd7c1');
        b.box(a-.30,y+.88,-D+.34,.042,.48,.09,'#77796b');b.box(a+.3,y+.88,-D+.34,.042,.48,.09,'#77796b');
      }
    }
  }
  for(let k=0;k<5;k++)for(const y of [0,up]){
    const cell=2*D/5,z=-D+(k+.5)*cell,xx=W-.20,dd=cell*.44;
    b.box(W-.10,y+1.72,z,.18,3.17,cell-.05,wood);
    studyGlass.quad([xx,y+.27,z+dd],[xx,y+.27,z-dd],[xx,y+3.15,z-dd],[xx,y+3.15,z+dd],'#d6ddd9');
    b.box(W-.24,y+1.72,z,.065,2.88,.046,'#71776e');
  }
  studyGlass.finish();
  const outlook=surfaceBatch(group,'Study lounge · wooded outlook',westView(true),true);
  outlook.quad([-W+.28,.24,-D+.22],[-W+.28,.24,D-1.10],[-W+.28,H-.69,D-1.10],[-W+.28,H-.69,-D+.22],'#fff');outlook.finish();
  for(let z=-D+.2;z<D-.9;z+=1.36)b.box(-W+.32,H/2-.3,z,.12,H-.72,.083,'#4e788b');
  for(const y of [1.9,3.62,5.20])b.box(-W+.32,y,-.44,.105,.082,2*D-1.35,'#48738b');
  b.box(0,up,-D+1.18,2*W,.36,2.38,concrete);
  b.box(-W+.70,up,0,1.4,.29,2*D,'#a8a69b');
  for(const z of [-D+2.2,-D+6.2,D-1.6])b.box(0,H-.27,z,2*W,.56,.36,concrete);
  const lights=surfaceBatch(group,'Study lounge · linear ceiling lights',null,true);
  for(const x of [-W+.9,-W+3.1,-1.1,.9,3.1,W-.8]){
    b.box(x,H-.49,0,.14,.1,2*D-.95,'#b2b2a4');
    const y=H-.555;lights.quad([x-.049,y,-D+.49],[x+.049,y,-D+.49],[x+.049,y,D-.49],[x-.049,y,D-.49],'#fffcec');
  }
  lights.finish();
  for(const x of [-W+1.86,W-1.33]){
    b.round(x,H-.79,0,.45,2*D-.70,.45,'#92938b',0,Math.PI/2);
    for(let z=-D+1;z<D-1;z+=2.08)b.round(x,H-.79,z,.48,.07,.48,'#777c76',0,Math.PI/2);
  }
  for(const z of [-D+3.3,-D+7.1,D-2.8]){
    b.box(-W+.14,2.23,z,.12,3.51,2.65,wood);b.box(-W+.22,2.23,z,.06,3.23,2.41,'#a9bdba');
  }
  function sofa(x,z,yaw,count,color){
    const dx=Math.cos(yaw),dz=-Math.sin(yaw),bx=Math.sin(yaw),bz=Math.cos(yaw),length=count*.86;
    b.box(x,.095,z,length-.12,.19,.78,'#38485f',yaw);
    b.box(x,.26,z,length,.32,.89,color,yaw);
    for(let i=0;i<count;i++){
      const a=(i-(count-1)*.5)*.86;b.box(x+dx*a-bx*.09,.46,z+dz*a-bz*.09,.84,.21,.70,color,yaw);
      b.box(x+dx*a+bx*.31,.73,z+dz*a+bz*.31,.83,.59,.20,color,yaw,-.11);
      b.box(x+dx*a-bx*.42,.39,z+dz*a-bz*.42,.81,.015,.025,'#415e80',yaw);
    }
    solids.push([x-Math.abs(dx)*length/2-Math.abs(bx)*.42,z-Math.abs(dz)*length/2-Math.abs(bz)*.42,
      x+Math.abs(dx)*length/2+Math.abs(bx)*.42,z+Math.abs(dz)*length/2+Math.abs(bz)*.42]);
  }
  sofa(-2.65,.6,0,3,'#4b6590');sofa(-1.0,2.75,Math.PI,3,'#526c94');
  sofa(-W+1.95,-1.9,Math.PI/2,3,'#526c94');sofa(1.22,-1.4,-Math.PI/2,2,'#435e86');
  sofa(2.85,.48,Math.PI/2,2,'#839caf');
  sofa(-1.15,-2.72,0,2,'#7890a0');sofa(4.62,-3.2,-Math.PI/2,3,'#405779');
  for(const [x,z] of [[-1.05,-1.84],[3.53,-3.10],[1.94,.39]]){
    b.box(x,.63,z,1.13,.055,.64,'#e5e5df');b.box(x,.31,z,.13,.59,.25,'#777970');
    solids.push([x-.50,z-.24,x+.50,z+.24]);
  }
  for(const [x,z] of [[-2.15,1.54],[-W+2.8,-1.75],[-1.44,-2.42]]){
    b.round(x,.63,z,.87,.052,.87,'#e9e7da');b.round(x,.32,z,.055,.60,.055,'#75766c');b.round(x,.05,z,.5,.07,.5,'#aaaca1');
    solids.push([x-.36,z-.36,x+.36,z+.36]);
  }
  b.box(-.8,.53,4.12,4.32,1.06,1.17,'#457396');b.box(-.8,1.11,4.12,4.43,.11,1.27,'#d87738');
  b.box(-.8,1.005,4.72,4.42,.16,.085,'#3580a5');
  for(const x of [-2.69,-1.43,-.10,1.04])b.box(x,.54,4.72,.041,.91,.05,'#be7847');
  solids.push([-2.96,3.49,1.36,4.75]);
  // Original abstract folded red form for the upright sculpture in the reference.
  const art=surfaceBatch(group,'Study lounge · red sculpture'),cx=-1.35,cz=-D+2.25;
  b.box(cx,up-.32,cz,3.82,.64,3.76,concrete);b.box(cx,up+.035,cz,.89,.07,.84,'#b2aca1');
  for(const [x1,y1,z1,x2,y2,z2,w,c] of [[-.44,.11,0,.08,1.27,.09,.32,'#b92d29'],[.48,.11,.14,-.08,1.35,-.06,.24,'#bd3027'],[.08,1.16,.09,-.25,2.40,-.16,.40,'#d03d2f'],[-.03,1.38,-.12,.21,2.55,-.05,.24,'#b32a27']]){
    art.quad([cx+x1-w/2,up+y1,cz+z1],[cx+x1+w/2,up+y1,cz+z1],[cx+x2+w/2,up+y2,cz+z2],[cx+x2-w/2,up+y2,cz+z2],c);
  }
  art.finish();
  // The reference is taken above the room. This compact gallery lets a
  // visitor descend to the seating and see the sculpture from both levels.
  const deck=2.26, lip=4.80,low=1.1,stairL=-5.68,stairR=-4.16;
  b.box(-2.75,deck-.14,5.97,6,.28,2.34,concrete);
  railRun(b,stairR,lip,.25,lip,deck);railRun(b,.25,lip,.25,7.14,deck);
  for(let i=0;i<14;i++){const t=(i+.5)/14,y=deck*t;b.box((stairL+stairR)/2,y/2,low+t*(lip-low),stairR-stairL,y,(lip-low)/14+.003,concrete);}
  for(const x of [stairL,stairR]){beam(b,[x,1.03,low],[x,deck+1.03,lip],.05,.065,rail);}
  const heightAt=(x,z)=>x>=-5.75&&x<=.25&&z>=lip&&z<=7.14?deck:
    x>stairL&&x<stairR&&z>low&&z<lip?deck*(z-low)/(lip-low):0;
  return {solids,heightAt};
}
export function buildScienceFocus(group,b,p,room){
  if(room.id==='science-center-focus')return focus(group,b,p);
  if(room.id==='science-center-study-lounge')return studyLounge(group,b,p);
  return null;
}
