import * as T from './vendor/three.module.min.js';
import {finishGlazing,timberFloor} from './campus-room-surfaces.js';
import {doorHalf} from './indoor-architecture.js';

// Room-local metres, with the shared visitor threshold at the rear (+Z).
// Thin, repeated surfaces share one vertex-color mesh in both indoor renderers.
export function campusRoomKit(group,b,p){
  const W=p.width/2,D=p.depth/2,H=p.height,solids=[],pos=[],rgb=[];
  const paint=new Map(),windows={pos:[],uv:[]};let lakeView=false;
  function face(a,b,c,d,ink){
    if(!paint.has(ink))paint.set(ink,new T.Color(ink));
    const col=paint.get(ink);
    for(const v of [a,b,c,a,c,d]){pos.push(...v);rgb.push(col.r,col.g,col.b);}
  }
  function solid(x,z,w,d){solids.push([x-w/2,z-d/2,x+w/2,z+d/2]);}
  function finish(){
    finishGlazing(group,windows,lakeView);
    if(pos.length){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
      mesh.name='Campus room details';group.add(mesh);}
    return {solids};
  }
  function floor(x,z,w,d,c,y=0){face([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],c);}
  function rear(w,ht,col){
    for(const sign of [-1,1]){
      b.box(sign*(w/4+doorHalf/2),ht/2,D,w/2-doorHalf,ht,.1,col);
      b.box(sign*doorHalf,1.07,D-.012,.08,2.14,.16,'#9e876d');
    }
    b.box(0,(ht+2.15)/2,D,doorHalf*2,ht-2.15,.1,col);
    b.box(0,2.15,D-.012,doorHalf*2+.08,.07,.16,'#9e876d');
  }
  function shell(wall,floorColor,ceiling='#e8e4d8',skipFloor=false){
    if(!skipFloor){
      if(['#b09473','#bdaf98','#ae8866','#aa9271','#a48161','#b8ae96'].includes(floorColor))timberFloor(group,2*W,2*D,floorColor);
      else floor(0,0,2*W,2*D,floorColor);
    }
    rear(2*W,H,wall);b.box(0,H/2,-D,2*W,H,.11,wall);
    for(const s of [-1,1]){b.box(s*W,H/2,0,.11,H,2*D,wall);b.box(s*(W-.068),.082,0,.058,.164,2*D,'#948c7e');}
    if(ceiling)b.box(0,H+.035,0,2*W,.07,2*D,ceiling);
  }
  function faceOnWall(x,z,yaw){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    return (u,v,d)=>[x+c*u+s*d,v,z-s*u+c*d];
  }
  function window(x,z,yaw,w,bottom,h,cols=3,lake=false){
    const f=faceOnWall(x,z,yaw);
    function pane(l,r,lo,hi,d,col){face(f(l,lo,d),f(r,lo,d),f(r,hi,d),f(l,hi,d),col);}
    pane(-w/2-.075,w/2+.075,bottom-.08,bottom+h+.08,.073,'#a79780');
    lakeView=lakeView||lake;
    const offset=.5+.22*Math.sin(x+z),span=.28+.24*Math.min(w/6,1);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      windows.pos.push(...f((u-.5)*w,bottom+v*h,.09));windows.uv.push(offset+(u-.5)*span,v);
    }
    for(let i=0;i<=cols;i++){const u=w*(i/cols-.5);pane(u-.029,u+.029,bottom,bottom+h,.11,'#e0dace');}
    for(const v of [bottom,bottom+h*.63,bottom+h])pane(-w/2-.055,w/2+.055,v-.027,v+.027,.12,'#e4ded1');
  }
  function beam(ax,ay,bx,by,z,thick,depth,color){
    b.box((ax+bx)/2,(ay+by)/2,z,Math.hypot(bx-ax,by-ay),thick,depth,color,0,0,Math.atan2(by-ay,bx-ax));
  }
  function table(x,z,w,d,h=.74,round=false,top='#aa8562'){
    if(round)b.round(x,h,z,w,.071,d,top);else b.box(x,h,z,w,.075,d,top);
    for(const dx of [-1,1])for(const dz of [-1,1])b.box(x+dx*w*.31,h*.5,z+dz*d*.30,.057,h,.057,'#6d6457');
    solid(x,z,w,d);
  }
  function seat(x,z,y=0,ink='#8b6951',angle=0){
    const f=faceOnWall(x,z,angle);
    face(f(-.23,y+.44,-.20),f(-.23,y+.44,.20),f(.23,y+.44,.20),f(.23,y+.44,-.20),ink);
    face(f(-.225,y+.45,.17),f(.225,y+.45,.17),f(.22,y+.85,.24),f(-.22,y+.85,.24),ink);
    for(const dx of [-.16,.16])face(f(dx,y+.01,-.14),f(dx,y+.01,.15),f(dx,y+.43,.15),f(dx,y+.43,-.14),'#514c47');
  }
  function sofa(x,z,w,col,angle=0){
    const f=faceOnWall(x,z,angle),part=(u,v,d,ww,hh,dd,c)=>b.box(...f(u,v,d),ww,hh,dd,c,angle);
    part(0,.23,0,w,.35,.78,col);part(0,.66,-.33,w,.64,.19,col);
    for(const s of [-1,1])part(s*(w/2-.1),.49,0,.20,.40,.83,col);
    for(let i=0;i<3;i++)part((i-1)*(w-.38)/3,.444,.035,(w-.43)/3,.1,.55,col);
    const w0=Math.abs(Math.cos(angle))*w+Math.abs(Math.sin(angle))*.83,d0=Math.abs(Math.sin(angle))*w+Math.abs(Math.cos(angle))*.83;
    solid(x,z,w0,d0);
  }
  function strip(x,z,w,d,h=H-.14){b.box(x,h,z,w,.08,d,'#bbb7aa');b.box(x,h-.05,z,w*.94,.025,d*.82,'#fff2d0');}
  return {b,W,D,H,face,solid,solids,finish,floor,rear,shell,faceOnWall,window,beam,table,seat,sofa,strip};
}
