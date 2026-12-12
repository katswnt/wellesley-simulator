// Geometry shared by the period shell and its indoor court. Keep repeated
// components instanced. All surface art is drawn here, without downloaded assets.
import * as T from './vendor/three.module.min.js';
import {Batch,Instances,seeded} from './landscape-kit.js';

export function pattern(type){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas'),n=512;
  canvas.width=canvas.height=n;
  const g=canvas.getContext('2d'),random=seeded(917);
  function fill(color,x=0,y=0,w=n,h=n){g.fillStyle=color;g.fillRect(x,y,w,h);}
  if(type==='brick'||type==='slate'||type==='boards'){
    const brick=type==='brick',wood=type==='boards',h=wood?32:brick?16:32,w=wood?256:brick?48:32;
    fill(wood?'#746457':brick?'#d1bda5':'#767679');
    for(let y=0;y<n;y+=h){
      for(let x=(y/h%2)*w*.5-w;x<n;x+=w){
        const t=200+Math.floor(random()*48);
        fill('rgb('+t+','+(t-3)+','+(t-9)+')',x+.6,y+.65,w-1.2,h-1.3);
        if(!wood)fill('rgba(26,20,17,.14)',x,y+1,w,1.2);
        if(wood)for(let j=0;j<18;j++)fill('rgba(92,43,15,.08)',x+random()*100,y+random()*h,random()*150,.8);
      }
    }
  }else if(type==='iron'){
    g.clearRect(0,0,n,n);
    g.strokeStyle='#fffaeb';g.lineWidth=20;
    for(const sign of [-1,1]){
      g.beginPath();g.arc(256+sign*80,248,146,0,2*Math.PI);g.stroke();
      for(const y of [48,464]){
        g.beginPath();g.arc(256+sign*188,y,64,0,2*Math.PI);g.stroke();
      }
    }
    g.beginPath();g.moveTo(256,0);g.lineTo(256,512);g.stroke();
  }else if(type==='shade'){
    const fade=g.createRadialGradient(256,256,0,256,256,256);
    fade.addColorStop(0,'rgba(255,255,255,.56)');fade.addColorStop(.58,'rgba(255,255,255,.24)');fade.addColorStop(1,'rgba(255,255,255,0)');
    fill(fade);
  }else if(type==='light'){
    const fade=g.createLinearGradient(0,0,0,n);
    fade.addColorStop(0,'#c4e5f7');fade.addColorStop(.6,'#fff9d9');fade.addColorStop(1,'#d4bf92');
    fill(fade);
    for(let x=0;x<n;x+=128)fill('#a0967e',x,0,3,n);
    for(let y=0;y<n;y+=128)fill('#a0967e',0,y,n,3);
  }else if(type==='grass'){
    fill('#e7ead7');
    for(let i=0;i<7200;i++){
      fill(random()<.6?'rgba(37,65,30,.19)':'rgba(255,243,180,.31)',random()*n,random()*n,1+random()*3,2+random()*5);
    }
  }else if(type==='gravel'){
    fill('#f1ecdc');
    for(let i=0;i<4000;i++){
      fill(random()<.65?'rgba(75,47,36,.23)':'rgba(255,255,255,.65)',random()*n,random()*n,random()*5,random()*5);
    }
  }else if(type==='art'){
    const fade=g.createLinearGradient(0,0,0,512);
    fade.addColorStop(0,'#88999b');fade.addColorStop(.47,'#fce6b5');fade.addColorStop(.5,'#687471');fade.addColorStop(1,'#af855a');
    fill(fade);
    for(let i=0;i<180;i++){
      const x=random()*512,y=185+60*random()-34*Math.sin(x*.017);
      g.fillStyle=i<100?'#6f7148':'#424d3e';g.beginPath();g.ellipse(x,y,18,25*random()+10,0,0,2*Math.PI);g.fill();
    }
    for(let i=0;i<2400;i++)fill('rgba(239,198,124,.13)',random()*512,random()*512,random()*26,random()*4);
  }
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function hallKit(root){
  const batches=new Map(),components=new Map();
  function batch(type='stone'){
    if(!batches.has(type))batches.set(type,new Batch());
    return batches.get(type);
  }
  function instance(type){
    if(!components.has(type)){
      const geom=type==='blocks'?new T.BoxGeometry():type==='foliage'?new T.DodecahedronGeometry(1):
        type==='round'?new T.SphereGeometry(1,8,6):type==='pines'?new T.ConeGeometry(1,1,8):new T.CylinderGeometry(1,1,1,6);
      components.set(type,new Instances(geom,new T.MeshLambertMaterial()));
    }
    return components.get(type);
  }
  const box=(x,y,z,w,h,d,color,angle=0)=>instance('blocks').add(x,y,z,w,h,d,color,angle);
  const post=(x,y,z,r,h,color)=>instance('posts').add(x,y,z,r,h,r,color);
  const ball=(x,y,z,a,b,c,color)=>instance('round').add(x,y,z,a,b,c,color);
  function rod(a,b,r,color){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=Math.hypot(dx,dy,dz);
    if(h<1e-5)return;
    instance('posts').add(a[0]+dx*.5,a[1]+dy*.5,a[2]+dz*.5,r,h,r,color,Math.atan2(dx,dz),0,Math.acos(dy/h));
  }
  function horizontal(x,y,z,w,d,color,type='stone',tile=1){
    const uv=type==='shade'?[[0,0],[1,0],[1,1],[0,1]]:[[0,0],[w/tile,0],[w/tile,d/tile],[0,d/tile]];
    batch(type).quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],color,uv);
  }
  // Each face has a horizontal local axis, a height, and a projection distance.
  function face(x,z,nx,nz){
    const point=(u,y,d=0)=>[x-nz*u+nx*d,y,z+nx*u+nz*d];
    function panel(u,y,w,h,color,depth=.01,type='stone',repeat=1){
      batch(type).quad(point(u-w/2,y,depth),point(u+w/2,y,depth),point(u+w/2,y+h,depth),point(u-w/2,y+h,depth),color,
        [[0,0],[w/repeat,0],[w/repeat,h/repeat],[0,h/repeat]]);
    }
    function trim(u,y,w,h,depth,color,d=0){
      const p=point(u,y,d);
      box(...p,w,h,depth,color,Math.atan2(-nx,-nz));
    }
    // The same curve outlines glazing, masonry surrounds and open arches.
    function arch(u,spring,r,rise,width,depth,color,mode='ring',top=0,steps=10){
      for(let i=0;i<steps;i++){
        const arc=(n,dy)=>point(u+(r+dy)*Math.cos(n*Math.PI/steps),spring+(rise+dy)*Math.sin(n*Math.PI/steps),depth);
        const a=arc(i,0),b=arc(i+1,0);
        if(mode==='fill')batch().tri(point(u,spring,depth),a,b,color);
        else if(mode==='wall')batch().quad(a,b,[b[0],top,b[2]],[a[0],top,a[2]],color);
        else if(mode==='soffit')batch().quad(a,b,[b[0]-nx*width,b[1],b[2]-nz*width],[a[0]-nx*width,a[1],a[2]-nz*width],color);
        else batch().quad(a,b,arc(i+1,width),arc(i,width),color);
      }
    }
    return {point,panel,trim,arch};
  }
  function finish(){
    for(const [type,b] of batches){
      const mesh=b.mesh(root,type==='stone'?null:pattern(type));
      if(!mesh)continue;
      mesh.name='College Hall · '+type;
      const mat=mesh.material;
      if(type==='iron'){mat.alphaTest=.45;}
      if(type==='shade'){mat.transparent=true;mat.depthWrite=false;}
      if(type==='light'){mat.emissive.setHex(0xffefcc);mat.emissiveIntensity=.38;}
    }
    for(const [type,b] of components){
      const mesh=b.mesh(root);
      mesh.name='College Hall · '+type;
    }
  }
  return {box,post,rod,ball,horizontal,batch,instance,face,finish};
}
