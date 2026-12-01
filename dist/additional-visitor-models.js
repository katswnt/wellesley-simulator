import * as T from './vendor/three.module.min.js';
import {buildPresidentsReception} from './presidents-reception.js';
import {buildSimpsonCommonArea} from './simpson-common-area.js';
import {buildKaoReception} from './kao-reception.js';
import {buildKaoUpperSeating} from './kao-upper-seating.js';

function finishMesh(group,pos,col,name){
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));mesh.name=name;group.add(mesh);
}

// Parked vehicles are original silhouettes sized to the bays. The glass roof
// profile, wheelbase, mirrors, and bumpers distinguish hatchbacks and saloons.
function parkedCar(group,b,x,z,side,paint,tall){
  const w=tall?.89:.86,length=tall?4.24:4.52,height=tall?1.58:1.39;
  const pos=[],col=[],body=new T.Color(paint),window=new T.Color(tall?'#40575f':'#3f5361');
  const pt=(u,y,v)=>[x+side*v,y,z-side*u];
  function quad(a,c,d,e,color){
    const tone=color.isColor?color:new T.Color(color);
    for(const point of [a,c,e,c,d,e]){pos.push(...point);col.push(tone.r,tone.g,tone.b);}
  }
  const h=length/2;
  const grille=pt(0,.58,-h-.014);b.box(...grille,.032,.135,.73,'#42484a');
  for(const offset of [-.2,0,.2]){const line=pt(offset,.58,-h-.035);b.box(...line,.019,.088,.014,'#7f8886');}
  for(const s of [-1,1]){
    const sill=pt(s*(w+.008),.79,-.05);b.box(...sill,length*.72,.021,.020,'#606868');
    const handle=pt(s*(w+.020),.82,.09);b.box(...handle,.16,.031,.021,'#788587');
  }
  const stations=[[-h,.68,.66],[-h+.19,.87,.77],[-h+.87,1,.90],[h-.77,.98,.92],[h-.17,.88,.85],[h,.68,.71]];
  for(let i=1;i<stations.length;i++){
    const [a,aw,ay]=stations[i-1],[c,cw,cy]=stations[i];
    quad(pt(-w*aw,ay,a),pt(w*aw,ay,a),pt(w*cw,cy,c),pt(-w*cw,cy,c),body);
    for(const sign of [-1,1])quad(pt(sign*w*aw,.33,a),pt(sign*w*cw,.33,c),pt(sign*w*cw,cy,c),pt(sign*w*aw,ay,a),body);
  }
  for(const [v,f,y] of [stations[0],stations.at(-1)])quad(pt(-w*f,.32,v),pt(w*f,.32,v),pt(w*f,y,v),pt(-w*f,y,v),body);
  const front=-h+(tall?.76:.96),back=h-(tall?.30:.88),roofFront=front+.61,roofBack=back-(tall?.22:.50),sill=.89,rw=w*.81;
  quad(pt(-w*.96,sill,front),pt(w*.96,sill,front),pt(rw,height,roofFront),pt(-rw,height,roofFront),window);
  quad(pt(-rw,height,roofFront),pt(rw,height,roofFront),pt(rw,height,roofBack),pt(-rw,height,roofBack),body);
  quad(pt(-rw,height,roofBack),pt(rw,height,roofBack),pt(w*.94,sill,back),pt(-w*.94,sill,back),window);
  for(const s of [-1,1]){
    quad(pt(s*w*.96,sill,front),pt(s*rw,height,roofFront),pt(s*rw,height,roofBack),pt(s*w*.94,sill,back),window);
    const u=pt(s*w*.908,(sill+height)/2,.16);
    b.box(...u,.065,height-sill,.035,'#333e42',0,0,s*side*.15);
    const mirror=pt(s*(w+.057),sill+.105,front+.31);b.box(...mirror,.20,.11,.15,paint);
    for(const axle of [-h+.83,h-.77]){
      const wheel=pt(s*(w-.04),.36,axle);b.round(...wheel,.61,.14,.61,'#303438',0,Math.PI/2);
      const hub=pt(s*(w+.038),.36,axle);b.round(...hub,.35,.025,.35,'#8b9495',0,Math.PI/2);
    }
    const head=pt(s*.48,.64,-h-.012),tail=pt(s*.49,.62,h+.012);
    b.box(...head,.032,.093,.28,'#d5d9c9');b.box(...tail,.034,.09,.20,'#9a4139');
  }
  for(const v of [-h-.013,h+.013]){
    const bumper=pt(0,.40,v);b.box(...bumper,.043,.10,1.12,'#52585a');
  }
  finishMesh(group,pos,col,'Parked vehicle');
  return [x-h-.07,z-w-.08,x+h+.07,z+w+.08];
}

function treeLine(group){
  // The photographs show dense shrub planting immediately beyond the slats.
  // Build a continuous original backdrop for the screened sides of the deck.
  const width=1024,height=160,data=new Uint8Array(width*height*4);
  const hash=i=>{const v=Math.sin(i*58.22+2.391)*38368.3;return v-Math.floor(v);};
  const noise=(x,n,seed)=>{
    let t=x*n,i=Math.floor(t);t-=i;t*=t*(3-2*t);
    return hash(i%n+seed)*(1-t)+hash((i+1)%n+seed)*t;
  };
  for(let i=0;i<width;i++){
    const u=i/width,ridge=.42+noise(u,12,1)*.16+noise(u,70,41)*.07;
    const crown=.32+noise(u,22,201)*.20+noise(u,96,471)*.065,shrub=.18+noise(u,68,745)*.12;
    for(let j=0;j<height;j++){
      const y=j/height,grain=hash(i*1013+j*11),light=noise(u+y*.08,68,19)*17+grain*7;
      let r=202-55*y,g=218-33*y,bl=216+9*y;
      if(y<ridge){r=96+light;g=122+light;bl=92+light*.68;}
      if(y<crown){r=66+light;g=99+light;bl=70+light*.68;}
      if(y<shrub){r=82+light+13*grain;g=114+light;bl=68+light*.59;}
      const k=(j*width+i)*4;data[k]=r;data[k+1]=g;data[k+2]=bl;data[k+3]=255;
    }
  }
  const map=new T.DataTexture(data,width,height);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const mesh=new T.Mesh(new T.CylinderGeometry(24,24,18,36,1,true),new T.MeshBasicMaterial({map,side:T.BackSide}));
  mesh.position.y=3.65;mesh.name='Planting beyond screened deck';group.add(mesh);
}

function boundary(b,side,half,depth,height){
  const brown='#63554f',slab='#817b74',metal=['#71655c','#776b61','#645b54','#756c60'];
  b.box(side*half,.57,0,.26,1.14,depth,brown);
  b.box(side*(half-.01),1.16,0,.29,.09,depth,slab);
  b.box(side*half,height-.20,0,.33,.40,depth,brown);
  if(side>0)return;
  // Two-inch copper tubes, with slight lean, irregular terminations and the
  // paired little collars visible in Larry Speck's perimeter detail.
  const count=Math.ceil(depth/.145);
  for(let i=0;i<count;i++){
    const t=(i+.5)/count,z=-depth/2+t*depth;
    const n=Math.sin(i*447.14)*43751.22,f=n-Math.floor(n);
    const n2=Math.sin(i*31.61+.91)*1743.67,f2=n2-Math.floor(n2);
    const low=.60+.83*f,high=height-.20+.24*f2,angle=(f2-.5)*.12;
    b.round(-(half+.19),(low+high)/2,z,.052,high-low,.052,metal[i%4],0,angle);
    if(i%3===0)b.round(-(half+.19),1.30,z+angle*(1.30-(low+high)/2),.068,.062,.068,'#544c47',0,angle);
  }
}

function floorShadows(group,w,d,cars){
  // Bake contact and edge shadows into one low-resolution overlay. This keeps
  // the open deck legible in the software renderer without dynamic shadows.
  const cols=192,rows=256,data=new Uint8Array(cols*rows*4);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=(i+.5)*w/cols-w/2,z=(.5-(j+.5)/rows)*d;
    const edge=Math.max(0,1-(w/2-Math.abs(x))/1.80);
    let shade=.015+.18*edge*edge+.08*Math.max(0,1-(z+d/2)/2.6);
    for(const [left,front,right,back] of cars){
      const dx=Math.max(left-x,0,x-right),dz=Math.max(front-z,0,z-back);
      const footprint=Math.hypot(dx/.54,dz/.40);
      if(footprint<1)shade=Math.max(shade,.36*(1-footprint*footprint));
    }
    // Filtered daylight through the copper screen falls across the outer bays.
    if(x< -w/2+3.15){
      const stripe=Math.sin(z*38+x*14),fade=Math.max(0,1-(x+w/2)/3.15);
      shade+=.10*Math.max(0,stripe)*fade;
    }
    const pixel=(j*cols+i)*4;data[pixel]=52;data[pixel+1]=53;data[pixel+2]=55;data[pixel+3]=Math.min(.58,shade)*255;
  }
  const map=new T.DataTexture(data,cols,rows);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  const mesh=new T.Mesh(new T.PlaneGeometry(w,d),mat);mesh.rotation.x=-Math.PI/2;mesh.position.y=.021;mesh.name='Screen and vehicle shadows';group.add(mesh);
}

function deckFloor(group,w,d){
  const n=96,data=new Uint8Array(n*n*4);
  let seed=1746;
  for(let i=0;i<n*n;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=seed/4294967296;
    const l=171+v*16+(v<.055?-11:0);data.set([l,l+2,l+1,255],i*4);
  }
  const map=new T.DataTexture(data,n,n);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(w/3,d/3);map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  const floor=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map}));floor.rotation.x=-Math.PI/2;floor.name='Precast parking surface';group.add(floor);
}

export function buildVisitorRoom(group,b,p,room){
  if(room.id==='health-services-kao-reception')return buildKaoReception(group,b,p);
  if(room.id==='simpson-cottage-common-area')return buildSimpsonCommonArea(group,b,p);
  if(room.id==='presidents-house-graduates-reception-2019')return buildPresidentsReception(group,b,p);
  if(room.id==='health-services-kao-upper-seating')return buildKaoUpperSeating(group,b,p);
  if(room.id!=='davis-garage-visitor-deck')return null;
  const {width:w,depth:d,height:h}=p,W=w/2,D=d/2,solids=[];
  treeLine(group);deckFloor(group,w,d);
  b.box(0,h+.105,0,w+.4,.21,d+.40,'#9ba0a3');
  for(const s of [-1,1])boundary(b,s,W,d,h);
  // Slab joints, ribs, ledges and columns repeat independently of the stripes.
  for(let i=0;i<10;i++){
    const z=-D+(i+.5)*d/10;
    b.box(0,h-.13,z,w,.26,.17,'#9ba5a6');b.box(0,.005,z,w,.009,.017,'#92968f');
  }
  for(const z of [-D+.32,-D/3,D/3,D-.32]){
    for(const side of [-1,1]){
      const x=side*(W-.35);b.box(x,h*.5,z,.49,h,.60,'#746962');
      solids.push([x-.245,z-.30,x+.245,z+.30]);
    }
    b.box(0,h-.22,z,w,.44,.38,'#858e91');
  }
  const bays=9,increment=(d-1.8)/bays,first=-D+.9;
  // Leave the center open as a walkable aisle between perpendicular stalls.
  for(let i=0;i<=bays;i++){
    const z=first+increment*i;
    for(const s of [-1,1])b.box(s*(W-2.67),.012,z,4.76,.014,.074,'#dddcd2');
  }
  for(const x of [-3.22,3.22])b.round(x,h-.19,0,.048,d-.62,.048,'#7d8584',0,Math.PI/2);
  for(const i of [1,4,7]){
    const z=first+(i+.5)*increment;
    for(const x of [-2.9,2.9]){
      b.box(x,h-.32,z,.25,.11,1.28,'#727a78');b.box(x,h-.388,z,.18,.027,1.12,'#eee9d3');
      for(const offset of [-.45,.45])b.round(x,h-.19,z+offset,.021,.22,.021,'#828986');
    }
  }
  const cars=[[-1,1,'#5b7480',false],[-1,4,'#97534a',false],[-1,7,'#c5c6bf',true],[1,0,'#62666d',true],[1,3,'#637779',false],[1,6,'#a6a59b',false]];
  const occupied=cars.map(([side,i,tone,tall])=>parkedCar(group,b,side*(W-2.74),first+(i+.5)*increment,side,tone,tall));
  solids.push(...occupied);floorShadows(group,w,d,occupied);
  // Dark horizontal glazing at the end bay recalls the glazed entrance in
  // the published photographs. The visitor sees this from the deck interior.
  b.box(0,.55,-D,w,1.1,.23,'#63574e');
  for(let j=0;j<8;j++){
    const x=(j+.5)*w/8-W,g=j<3?'#52656b':j<6?'#526165':'#425457';
    b.box(x,2.13,-D,w/8-.045,1.94,.084,g);
    b.box(x,2.50,-D+.046,w/8-.046,.26,.012,j%3?'#64757a':'#637376');
    b.box(x,2.65,-D+.054,w/8-.046,.035,.016,'#78888b');
  }
  for(const y of [1.17,2.17,3.1])b.box(0,y,-D+.055,w,.047,.08,'#4f5250');
  // Keep the simulation's centered return doorway clear at the near end.
  for(const side of [-1,1]){
    const width=W-.90;b.box(side*(W-width/2),h/2,D,width,h,.17,'#969692');
    b.box(side*.88,1.14,D,.085,2.28,.19,'#665f56');
  }
  b.box(0,2.28,D,1.85,.11,.19,'#665f56');
  return {solids};
}
