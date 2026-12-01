// Public second-floor seating and stair landing, based on the College magazine
// and Bowdoin Construction’s reverse view. Dimensions are illustrative.
import * as T from './vendor/three.module.min.js';
import {campusRoomKit} from './campus-room-kit.js';
import {kaoWoodland,kaoCarpet} from './kao-reception.js';

const stair={side:.77,back:-2.94,top:1.96,low:-1.86,steps:12,rise:.151};
function upperFloor(group,k){
  const {W,D}=k,{side,back,top}=stair;
  const prior=group.parent?.getObjectByName('Mottled blue-green reception carpet');
  let mat;
  if(prior)mat=prior.material;
  else{
    kaoCarpet(group,k);
    const donor=group.getObjectByName('Mottled blue-green reception carpet');mat=donor.material;
    donor.geometry.dispose();donor.removeFromParent();
  }
  const xyz=[],uv=[];
  for(const [a,c,e,f] of [[-W,-D,side,D],[side,-D,W,back],[side,top,W,D]]){
    for(const [x,z] of [[a,c],[a,f],[e,f],[a,c],[e,f],[e,c]]){
      xyz.push(x,0,z);uv.push((x+W)/(2*W),(D-z)/(2*D));
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const floor=new T.Mesh(geo,mat);floor.name='Carpet around open stairwell';group.add(floor);
}

function windows(group,k){
  const {W,D,H,b}=k;
  const trees=group.parent?.getObjectByName('Wooded outlook through the two glass walls')?.material.map??kaoWoodland();
  const pos=[],uv=[];
  function window(a,c,s,e){
    for(const [t,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      pos.push(a[0]+(c[0]-a[0])*t,.042+v*(H-.06),a[1]+(c[1]-a[1])*t);
      uv.push(s+(e-s)*t,.045+v*.94);
    }
  }
  const frame='#313d39';
  // Set this end pane just inside the shared hall wall and its trim.
  window([-W,-D],[-W,D],0,.77);window([-W,D-.14],[-.73,D-.14],.77,.96);
  for(const h of [.062,H-.051]){
    b.box(-W+.027,h,0,.092,.086,k.D*2,frame);
    b.box((-W-.73)/2,h,D-.164,W-.73,.086,.094,frame);
  }
  for(let i=0;i<=7;i++)b.box(-W+.024,H/2,-D+2*D*i/7,.089,H,.056,frame);
  for(const x of [-W,-2.14,-.74,.74])b.box(x,H/2,D-.164,.063,H,.096,frame);
  b.box(0,2.25,D-.029,1.52,.095,.093,frame);
  b.box(0,(2.31+H)/2,D,1.48,H-2.31,.050,'#b8c6b4');
  // An open black-framed terrace leaf leaves the standard return threshold clear.
  const ax=-.73,az=D-.054,angle=1.505,length=1.02;
  const leafAt=(u,v)=>[ax+Math.cos(angle)*u,v,az-Math.sin(angle)*u];
  for(const u of [0,length])b.box(...leafAt(u,1.10),.045,2.16,.051,frame,angle);
  for(const [y,h] of [[.105,.20],[1.02,.045],[2.151,.069]])b.box(...leafAt(length/2,y),length,h,.053,frame,angle);
  k.solid(ax+.033,D-.563,.107,1.038);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:trees,side:T.DoubleSide}));mesh.name='Woodland beside the terrace';group.add(mesh);
  for(const z of [-2.10,3.54]){
    b.box(-W+.13,H/2,z,.23,H,.25,'#dac69a');
    for(let i=0;i<5;i++)b.box(-W+.249,H/2,z-.10+i*.046,.009,H,[.007,.003,.005][i%3],'#bfa67d');
  }
}

function leafScreen(group,W,D,H){
  const n=176,data=new Uint8Array(n*n*4),bg=[228,228,207],pigments=[[136,153,109],[158,171,133],[113,140,102]];
  for(let i=0;i<n*n;i++)data.set([...bg,255],i*4);
  let seed=54;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let row=0;row<9;row++)for(let col=0;col<9;col++){
    const cx=(col+.28+.45*rand())*n/9,cy=(row+.22+.51*rand())*n/9;
    const a=rand()*Math.PI,c=Math.cos(a),s=Math.sin(a),w=2+rand()*2.1,h=4.4+rand()*3.7,ink=pigments[(row+2*col)%3];
    for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
      const u=(i*c-j*s)/w,v=(i*s+j*c)/h;
      if(Math.abs(v)<1&&Math.abs(u)<(1-v*v)*(1-.29*Math.abs(v))){
        const ix=(Math.round(cx)+i+n)%n,iy=(Math.round(cy)+j+n)%n;data.set([...ink,255],(iy*n+ix)*4);
      }
    }
  }
  const map=new T.DataTexture(data,n,n);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(9.6,4.7);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  const panel=new T.Mesh(new T.PlaneGeometry(2*D,H+2),new T.MeshLambertMaterial({map}));
  panel.position.set(W-.064,(H-2)/2,0);panel.rotation.y=-Math.PI/2;panel.name='Leaf-patterned stair wall';group.add(panel);
}

function stairLanding(k){
  const {b,W}=k,{side,top,back,low,rise,steps}=stair;
  const run=(top-low)/steps,bottom=-steps*rise,right=W-.075,edgeX=(right+side)/2;
  k.floor(edgeX,(low+back)/2,right-side,low-back,'#c89d67',bottom+.005);
  for(let i=0;i<steps;i++){
    const height=-(i+1)*rise,z=top-(i+.5)*run;
    b.box(edgeX,height-.080,z,right-side,.16,run+.004,i%3?'#c59862':'#cfa775');
    b.box(edgeX,height+.008,z+run/2-.023,right-side,.014,.033,'#93775a');
  }
  b.box(edgeX,bottom/2,back,right-side,-bottom,.096,'#e8e3d4');
  b.box(side-.054,bottom/2,(back+top)/2,.108,-bottom,top-back,'#efe9db');
  const white='#f2f0e6';
  function railing(x1,z1,x2,z2,n){
    const dx=x2-x1,dz=z2-z1,y=.99,len=Math.hypot(dx,dz);
    b.box((x1+x2)/2,y,(z1+z2)/2,len+.05,.055,.053,white,-Math.atan2(dz,dx));
    for(let i=0;i<=n;i++){
      const t=i/n,size=(i===0||i===n)?.043:.022;
      b.box(x1+dx*t,.493,z1+dz*t,size,.986,size,white);
    }
  }
  railing(side,back,side,top,29);railing(side,back,right,back,16);
  k.solid(side,(top+back)/2,.08,top-back+.12);k.solid(edgeX,back,right-side,.09);
  // The short visible public flight has an oak handrail and a level return
  // landing. The camera follows the pitch continuously across the treads.
  const dy=-bottom,dz=top-low;
  for(const x of [side+.10,right-.08]){
    b.box(x,(bottom/2)+.85,(top+low)/2,.052,.054,Math.hypot(dz,dy),'#bf8b52',0,-Math.atan2(dy,dz));
    b.box(x,bottom+.85,(back+low)/2,.052,.055,low-back,'#bf8b52');
    for(const t of [.09,.48,.87])b.box(x,bottom+t*dy+.43,low+t*dz,.030,.83,.033,'#d3cbb9');
  }
  return (x,z)=>x>side&&z<top&&z>back?bottom*Math.min(1,Math.max(0,(top-z)/(top-low))):0;
}

function armchair(k,x,z,yaw){
  const {b}=k,f=k.faceOnWall(x,z,yaw),fabric='#a49e92';
  const rings=(layers,ink)=>{
    const rows=layers.map(([height,w,d,r,offset])=>Array.from({length:16},(_,i)=>{
      const c=Math.floor(i/4),a=(c+(i%4)/3)*Math.PI/2;
      return f((c===0||c===3?1:-1)*(w/2-r)+Math.cos(a)*r,height,offset+(c<2?1:-1)*(d/2-r)+Math.sin(a)*r);
    }));
    for(let j=1;j<rows.length;j++)for(let i=0;i<16;i++){
      const n=(i+1)%16;k.face(rows[j-1][i],rows[j][i],rows[j][n],rows[j-1][n],ink);
    }
    for(let i=1;i<15;i++)k.face(rows.at(-1)[0],rows.at(-1)[i+1],rows.at(-1)[i],rows.at(-1)[i],ink);
  };
  for(const u of [-.30,.30])for(const v of [-.245,.25])b.box(...f(u,.175,v),.044,.35,.054,'#99744e',yaw,v*.51,-u*.26);
  b.box(...f(0,.213,0),.668,.061,.051,'#94704a',yaw);
  rings([[.28,.72,.68,.102,0],[.34,.79,.75,.126,0],[.47,.79,.75,.12,0],[.50,.73,.69,.10,.009]],'#afa99b');
  rings([[.37,.77,.173,.075,-.27],[.60,.77,.166,.066,-.32],[1.09,.74,.158,.067,-.40],[1.19,.69,.136,.063,-.40],[1.22,.58,.105,.050,-.39]],fabric);
  for(const s of [-1,1]){
    const points=[f(s*.39,.33,.29),f(s*.39,.52,.29),f(s*.39,.65,-.18),f(s*.39,.76,-.33),f(s*.39,.34,-.33)];
    const inner=points.map(pt=>[pt[0]-Math.cos(yaw)*s*.088,pt[1],pt[2]+Math.sin(yaw)*s*.088]);
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length;k.face(points[i],points[j],inner[j],inner[i],'#b1ab9e');
    }
    for(let i=1;i<4;i++){k.face(points[0],points[i],points[i+1],points[i+1],fabric);k.face(inner[0],inner[i+1],inner[i],inner[i],fabric);}
  }
  k.solid(x,z,.88,.82);
}

function seating(group,k){
  const {b}=k;
  // Tiny light and dark loops give all three upholstered shells the nubby
  // grey fabric visible in both views, including in the software renderer.
  const pos=[],uv=[],rgb=[],ink=new T.Color();
  const padded={...k,face(a,b,c,d,tone){
    ink.set(tone);
    for(const v of [a,b,c,a,c,d]){
      pos.push(...v);rgb.push(ink.r,ink.g,ink.b);uv.push((v[0]+v[2])*1.8,(v[1]+v[2]*.28)*1.8);
    }
  }};
  for(const [x,z,yaw] of [[-2.19,-1.78,-1.56],[-2.24,1.22,-1.43],[-2.17,3.29,-1.52]])armchair(padded,x,z,yaw);
  const n=64,tufts=new Uint8Array(n*n*4);
  let seed=6301;
  for(let i=0;i<n*n;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const value=seed%13===0?184:224+(seed%32);tufts.set([value,value,value,255],i*4);
  }
  const textile=new T.DataTexture(tufts,n,n);textile.colorSpace=T.SRGBColorSpace;
  textile.magFilter=T.LinearFilter;textile.minFilter=T.LinearMipmapLinearFilter;textile.generateMipmaps=true;
  textile.wrapS=textile.wrapT=T.RepeatWrapping;textile.needsUpdate=true;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const upholstery=new T.Mesh(g,new T.MeshLambertMaterial({map:textile,vertexColors:true,side:T.DoubleSide}));upholstery.name='Three grey high-backed lounge chairs';group.add(upholstery);
  b.round(-2.01,.724,.16,.95,.044,.95,'#c59c6e');
  b.round(-2.01,.343,.16,.086,.68,.086,'#9c998b');b.round(-2.01,.035,.16,.49,.047,.49,'#9e9c8c');k.solid(-2.01,.16,.95,.95);
  const x=-1.25,z=.15,a=Math.PI/2;
  const f=k.faceOnWall(x,z,a);
  for(const u of [-.18,.18])for(const v of [-.17,.17])b.box(...f(u,.22,v),.034,.44,.038,'#b4946e',a,u*.12,-v*.24);
  b.box(...f(0,.46,0),.455,.047,.44,'#e9e3d4',a);b.box(...f(0,.659,-.19),.43,.376,.038,'#ebeadf',a,-.085);k.solid(x,z,.50,.49);
  for(const z of [-2.72,2.52]){
    b.box(-2.77,.68,z,.64,.034,.45,'#c6a27c');b.box(-2.71,.344,z,.037,.644,.044,'#7b7b70');b.box(-2.75,.027,z,.34,.033,.30,'#949286');k.solid(-2.77,z,.64,.45);
  }
}

export function buildKaoUpperSeating(group,b,p){
  const k=campusRoomKit(group,b,p),{W,D,H}=k;
  upperFloor(group,k);windows(group,k);leafScreen(group,W,D,H);
  b.box(0,H/2,-D,2*W,H,.095,'#ebe9df');
  b.box(W,H/2,0,.095,H,2*D,'#e6e7db');
  // The magazine's far wall contains a satin metal lift face alongside the terrace door.
  b.box((W+.73)/2,H/2,D,W-.73,H,.080,'#e8e7dc');
  for(const s of [-1,1]){
    const tones=['#adb3aa','#bdc3b8','#ccd0c7','#d5d8cf','#c4c8bd','#b5bbb0'];
    for(let i=0;i<tones.length;i++){
      const x=1.83+s*(.012+(i+.5)*.077);
      b.box(x,1.083,D-.147,.077,2.065,.024,tones[s>0?i:tones.length-i-1]);
    }
  }
  for(const x of [1.31,2.35])b.box(x,1.065,D-.087,.052,2.13,.040,'#92988e');
  b.box(1.83,2.143,D-.075,1.09,.066,.048,'#a1a499');
  b.box(.0,H+.035,0,2*W,.07,2*D,'#e4e4d9');
  for(let i=1;i<8;i++)b.box(0,H-.008,-D+i*p.depth/8,p.width,.009,.007,'#ccccbe');
  for(const x of [-2.81,-.70,.68])b.box(x,H-.013,0,.021,.015,p.depth,'#bbbcb1');
  for(const x of [-1.77,.23,2.10])for(const z of [-3.2,-.19,2.92])b.round(x,H-.024,z,.105,.014,.105,'#fff8d8');
  seating(group,k);const heightAt=stairLanding(k);
  return {...k.finish(),heightAt};
}
