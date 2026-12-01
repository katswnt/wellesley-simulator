import * as T from './vendor/three.module.min.js';
import {doorHalf,groundFurniture} from './indoor-architecture.js';
import {grandPiano} from './parlor-furniture.js';

// Ed B Flowers, “Cazenove, Large Parlor--Wellesley.” The large and small
// parlors are separately identified in this collection. All surfaces below
// are original, including the changing woodland view across the divided lights.
// https://www.flickr.com/photos/22069626@N06/9380916696/
const plaster='#e9eaf1',trim='#f6f6fb',wood='#51403a',sash='#514b47';

function leafyView(){
  const c=document.createElement('canvas');c.width=768;c.height=360;
  const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,0,c.height);
  sky.addColorStop(0,'#e4e9e3');sky.addColorStop(.62,'#e7e9d6');sky.addColorStop(1,'#b6bf9a');
  g.fillStyle=sky;g.fillRect(0,0,c.width,c.height);
  let seed=415;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const [shift,spread,palette] of [[25,35,['#d0d4ad','#c3c89f','#d6d8b5']],[65,50,['#a4ad84','#b6bc90','#aab28a']],[98,68,['#838e70','#9ca778','#a3aa7b']]]){
    for(let i=0;i<10;i++){
      const x=90*i-40+22*random(),y=shift+random()*50;
      g.strokeStyle='#9d9b85';g.lineWidth=1.8+random()*2;g.beginPath();g.moveTo(x+4,337);g.quadraticCurveTo(x-8,191,x+1,y);g.stroke();
      for(let j=0;j<140;j++){
        const a=random()*Math.PI*2,r=Math.sqrt(random()),cx=x+Math.cos(a)*r*spread,cy=y+Math.sin(a)*r*spread*.85;
        g.fillStyle=palette[j%3];g.beginPath();g.ellipse(cx,cy,1.4+random()*7,1.3+random()*4,0,0,2*Math.PI);g.fill();
      }
    }
  }
  for(let i=0;i<6200;i++){
    const x=random()*c.width,y=214+random()*146,base=257+19*Math.sin(x*.019)+10*Math.cos(x*.034);
    if(y<base||y>base+57)continue;
    g.fillStyle=['#b5bb96','#bfc6a7','#a4b088','#bac798','#ced1af'][i%5];
    g.fillRect(x,y,2+random()*4,1+random()*3);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}

function carpet(group,w,d){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle='#849b93';g.fillRect(0,0,128,128);
  let seed=977;for(let i=0;i<3400;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    g.fillStyle=i%3?'#b7c4bc42':'#526c6345';g.fillRect((seed>>>23)&127,(seed>>>11)&127,1,2);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(w/1.6,d/1.6);
  const floor=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map}));floor.rotation.x=-Math.PI/2;group.add(floor);
}

function fabricBack(){
  const s=new T.Shape();s.moveTo(-.31,0);s.bezierCurveTo(-.32,.31,-.35,.71,-.34,.84);
  s.bezierCurveTo(-.32,.95,-.21,.97,-.16,.989);s.quadraticCurveTo(.01,1.077,.19,.985);
  s.bezierCurveTo(.27,.958,.33,.952,.34,.843);s.quadraticCurveTo(.35,.55,.31,0);s.closePath();
  const shape=new T.ExtrudeGeometry(s,{depth:.11,bevelEnabled:true,bevelSegments:2,steps:1,bevelThickness:.031,bevelSize:.031,curveSegments:4});
  return shape;
}

export function buildCazenoveParlor(group,b,p,room){
  if(room.id!=='cazenove-hall-drawing-room')return null;
  const w=p.width,d=p.depth,h=p.height,L=-w/2,R=w/2,F=d/2,far=-F+.92;
  const solids=[],glass=[],uv=[];
  const block=(x,z,ww,dd)=>solids.push([x-ww/2,z-dd/2,x+ww/2,z+dd/2]);
  const wall=(left,right,z)=>{const span=right-left;
    b.box((right+left)/2,h/2,z,span,h,.12,plaster);b.box((right+left)/2,.12,z+.08,span,.24,.065,trim);
  };
  carpet(group,w,d);b.box(0,h+.06,0,w+.08,.12,d+.08,plaster);
  for(const side of [-1,1]){
    b.box(side*w/2,h/2,0,.13,h,d,plaster);b.box(side*(w/2-.075),.105,0,.075,.21,d,trim);
    const ww=w/2-doorHalf;
    b.box(side*(doorHalf+ww/2),h/2,F,ww,h,.12,plaster);
    b.box(side*(doorHalf+.048),1.27,F-.055,.088,2.54,.13,trim);
  }
  b.box(0,(h+2.51)/2,F,doorHalf*2,h-2.51,.13,plaster);b.box(0,2.52,F-.055,1.61,.10,.13,trim);

  function windowFace(x1,z1,x2,z2,sashes,top,offset,seat=false){
    const len=Math.hypot(x2-x1,z2-z1),a=-Math.atan2(z2-z1,x2-x1),cs=Math.cos(a),sn=Math.sin(a),sill=seat?.53:.57;
    function at(u,n){return [x1+u*cs+n*sn,z1-u*sn+n*cs];}
    function rail(u,y,n,ww,hh,dd,col){const [x,z]=at(u,n);b.box(x,y,z,ww,hh,dd,col,a);}
    rail(len/2,sill/2,0,len,sill,.18,plaster);rail(len/2,(h+top)/2,0,len,h-top,.18,plaster);
    rail(len/2,sill-.027,.075,len+.025,.087,.21,trim);
    for(const [f,fy] of [[0,sill],[1,sill],[1,top],[0,sill],[1,top],[0,top]]){
      const [x,z]=at(f*len,.012);glass.push(x,fy,z);uv.push((offset+f*len)/22,(fy-sill)/(top-sill));
    }
    const transom=top-(top-sill)*.29,sw=len/sashes;
    for(const [y,thick] of [[sill,.07],[top,.09],[transom,.102],[(sill+transom)/2,.048]])rail(len/2,y,.043,len,thick,.080,sash);
    for(const y of [sill+(transom-sill)*.25,sill+(transom-sill)*.75,(top+transom)/2])rail(len/2,y,.046,len,.014,.025,sash);
    for(let i=0;i<=sashes;i++)rail(sw*i,(sill+top)/2,.049,i===0||i===sashes?.074:.10,top-sill+.055,.089,sash);
    for(let i=0;i<sashes;i++)rail(sw*(i+.5),(sill+top)/2,.052,.016,top-sill,.030,sash);
    if(seat){
      rail(len/2,.25,.19,len,.45,.43,'#9d918a');rail(len/2,.493,.22,len,.106,.53,'#927984');
      const [cx,cz]=at(len/2,.22);block(cx,cz,Math.abs(cs)*len+Math.abs(sn)*.53,Math.abs(sn)*len+Math.abs(cs)*.53);
    }
  }
  wall(L,-5.52,far);windowFace(-5.52,far,-3.37,far,2,4.83,0);wall(-3.37,-2.79,far);
  // Twin narrow sash lights sit inside a single, shallow segmental arch.
  const left=-2.79,right=-.49,recess=far-.36,center=(left+right)/2;
  for(const x of [left,right])b.box(x,2.5,(recess+far)/2,.11,5,.38,trim);
  wall(left,left+.22,recess);windowFace(left+.22,recess,left+.89,recess,1,4.33,3);
  wall(left+.89,right-.89,recess);windowFace(right-.89,recess,right-.22,recess,1,4.33,4.2);wall(right-.22,right,recess);
  const arch=new T.Shape();arch.moveTo(left,h);arch.lineTo(left,4.31);arch.quadraticCurveTo(center,5.04,right,4.31);arch.lineTo(right,h);arch.closePath();
  const head=new T.ExtrudeGeometry(arch,{depth:.37,bevelEnabled:false,curveSegments:12});b.shape(head,0,0,recess,1,1,1,plaster);head.dispose();
  wall(right,.51,far);
  const bay=[[.51,far],[1.65,far-.79],[R-1.52,far-.79],[R-.27,far+.11]];
  let view=6;
  for(let i=1;i<bay.length;i++){
    const [x1,z1]=bay[i-1],[x2,z2]=bay[i];windowFace(x1,z1,x2,z2,i===2?4:2,5.20,view,true);view+=Math.hypot(x2-x1,z2-z1);
  }
  wall(R-.27,R,far+.11);
  const windows=new T.BufferGeometry();windows.setAttribute('position',new T.Float32BufferAttribute(glass,3));windows.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  group.add(new T.Mesh(windows,new T.MeshBasicMaterial({map:leafyView(),side:T.DoubleSide})));
  solids.push([L,-F,.51,far+.09]);

  const furnitureStart=solids.length,back=fabricBack();
  const flank=new T.Shape();flank.moveTo(-.27,.45);flank.bezierCurveTo(-.23,.62,-.29,.76,-.27,.88);
  flank.bezierCurveTo(-.25,1.105,.02,1.10,.043,.94);flank.bezierCurveTo(.09,.80,-.03,.77,-.04,.65);
  flank.bezierCurveTo(-.04,.54,.04,.49,.13,.46);flank.closePath();
  const wingSide=new T.ExtrudeGeometry(flank,{depth:.07,bevelEnabled:true,bevelSegments:1,bevelThickness:.023,bevelSize:.018,curveSegments:4});
  const legCurve=new T.CatmullRomCurve3([new T.Vector3(0,.34,0),new T.Vector3(.023,.23,.045),new T.Vector3(-.006,.10,.028),new T.Vector3(.018,.025,.060)]);
  const leg=new T.TubeGeometry(legCurve,4,.024,5,false).toNonIndexed();
  function seat(x,z,angle,w,wing){
    const cos=Math.cos(angle),sin=Math.sin(angle),cloth=wing?'#765769':'#796974';
    function piece(shape,lx,y,lz,ww,hh,dd,color,rz=0){b[shape](x+cos*lx+sin*lz,y,z-sin*lx+cos*lz,ww,hh,dd,color,angle,0,rz);}
    const n=wing?1:3;
    piece('box',0,.29,0,w,.18,.72,cloth);
    for(let i=0;i<n;i++){
      const cw=(w-.21)/n;piece('round',-w/2+.105+cw*(i+.5),.415,.015,cw+.055,.17,.70,wing?'#886579':'#90818b');
    }
    b.shape(back,x-.32*sin,wing?.39:.33,z-.32*cos,w/.77,wing?.91:.68,1,cloth,angle,.055);
    for(const side of [-1,1]){
      if(wing){
        const lx=side*(w/2-.045);b.shape(wingSide,x+lx*cos-.055*sin,.27,z-lx*sin-.055*cos,1,1,1,cloth,angle-Math.PI/2);
      }
      piece('round',side*(w/2-.065),.555,-.015,.135,.18,.73,cloth);
      for(const zz of [-.25,.25]){
        const lx=side*(w/2-.10);b.shape(leg,x+lx*cos+zz*sin,0,z-lx*sin+zz*cos,1,1,1,wood,angle+(zz<0?Math.PI:0));
      }
    }
    block(x,z,Math.abs(cos)*w+Math.abs(sin)*.83,Math.abs(sin)*w+Math.abs(cos)*.83);
  }
  seat(1.77,-.71,-.54,.78,true);seat(3.42,-1.45,-.80,.78,true);
  seat(-2.94,.34,1.13,2.0,false);seat(-4.51,-1.20,.62,.83,true);
  function table(x,z,w,d,ht){
    b.box(x,ht,z,w,.06,d,wood);b.box(x,ht-.083,z,w-.10,.105,d-.09,'#695044');
    for(const xx of [-1,1])for(const zz of [-1,1])b.box(x+xx*(w/2-.10),ht/2-.045,z+zz*(d/2-.09),.053,ht-.07,.060,wood,0,0,-xx*.052);
    block(x,z,w,d);
  }
  table(3.38,.4,1.35,.65,.48);table(-4.27,1.16,.70,.61,.65);table(.50,-3.03,.72,.53,.70);
  solids.push(grandPiano(b,-4.06,-2.69,Math.PI*.48));
  b.round(.50,.757,-3.03,.19,.045,.19,'#898372');b.round(.50,1.04,-3.03,.036,.54,.036,'#a89b7a');
  b.round(.50,1.39,-3.03,.37,.24,.37,'#f4e9d3');
  b.box(-5.86,2.32,far+.10,.61,.80,.07,wood);b.box(-5.86,2.32,far+.146,.53,.72,.014,'#dfd1b7');
  b.box(-5.86,2.32,far+.158,.39,.54,.01,'#83918b');
  back.dispose();leg.dispose();wingSide.dispose();groundFurniture(group,solids.slice(furnitureStart));
  const daylight=new T.PointLight('#dce7fa',1.55,13,0);daylight.position.set(2.8,3.68,far+.72);group.add(daylight);
  return solids;
}
