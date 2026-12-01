import * as T from './vendor/three.module.min.js';
import {doorHalf,groundFurniture} from './indoor-architecture.js';
import {grandPiano} from './parlor-furniture.js';
import {roomBuilder} from './indoor-kit.js';
import {campusRoomKit} from './campus-room-kit.js';
import {furnishTzeParlor} from './tze-furnishings.js';

const roomId='tau-zeta-epsilon-visitor-parlor';
const plaster='#e6ddc9',timber='#433124',pine='#6c4d38',honey='#977455',brass='#ad945f';
const badge='ΤΖΕ · Members only';
function quadMesh(group,name,faces,material){
  const positions=[],uv=[];
  for(const {pts,coords} of faces)for(const k of [0,1,2,0,2,3]){
    positions.push(...pts[k]);uv.push(...(coords||[[0,0],[1,0],[1,1],[0,1]])[k]);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.name=name;group.add(mesh);return mesh;
}
function drawing(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
function randomSequence(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function boards(){
  const map=drawing(512,192,(g,w,h)=>{
    const rand=randomSequence(1912),tones=['#ac845d','#b18a64','#a77d55','#af8663','#b5906b','#a8805b'];
    g.fillStyle='#947252';g.fillRect(0,0,w,h);
    for(let row=0;row<12;row++)for(let n=-1;n<4;n++){
      const x=n*171+row*83%171,y=row*16;g.fillStyle=tones[Math.floor(rand()*tones.length)];g.fillRect(x+.5,y+.7,170.1,15.3);
      for(let line=0;line<6;line++){
        const v=y+1+rand()*14;g.strokeStyle=line%2?'rgba(91,59,39,.11)':'rgba(233,198,143,.12)';g.lineWidth=.6;
        g.beginPath();g.moveTo(x+2,v);g.bezierCurveTo(x+47,v+rand()*3,x+108,v-2,x+168,v+.5);g.stroke();
      }
    }
  });map.wrapS=map.wrapT=T.RepeatWrapping;return new T.MeshLambertMaterial({map,side:T.DoubleSide});
}
function deckView(){
  return drawing(768,256,(g,w,h)=>{
    const rand=randomSequence(1225),sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#aac8d4');sky.addColorStop(.49,'#e2e7da');sky.addColorStop(1,'#c6c8a6');g.fillStyle=sky;g.fillRect(0,0,w,h);
    const lake=g.createLinearGradient(0,103,0,h);lake.addColorStop(0,'#b0c6c3');lake.addColorStop(1,'#84b0b4');g.fillStyle=lake;g.fillRect(0,106,w,h-106);
    g.fillStyle='#a3b29b';g.beginPath();g.moveTo(0,109);for(let x=0;x<=w;x+=4)g.lineTo(x,98+4*Math.sin(x*.016)+5*Math.sin(x*.026));g.lineTo(w,111);g.closePath();g.fill();
    for(let k=0;k<770;k++){const x=rand()*w,y=111+rand()*138;g.fillStyle=k%3?'rgba(225,232,213,.37)':'rgba(116,146,138,.21)';g.fillRect(x,y,2+rand()*15,.55+rand()*.7);}
    for(let i=0;i<13;i++){
      const x=(i-1)*69+rand()*28,base=167+rand()*51,top=20+rand()*62,width=13+rand()*17;
      if(i%5===2)continue;
      g.strokeStyle='#737a66';g.lineWidth=2.0+rand()*1.8;g.beginPath();g.moveTo(x+1,base);g.quadraticCurveTo(x-2,base*.72,x+3,top);g.stroke();
      for(let k=0;k<100;k++){
        const a=rand()*Math.PI*2,r=Math.sqrt(rand());g.fillStyle=['#7e977a','#9cab82','#889c76','#a5b08b','#708b73'][k%5];
        g.beginPath();g.ellipse(x+Math.cos(a)*r*width,top+Math.sin(a)*r*width*1.12,1.1+rand()*5,2+rand()*4,.16,0,2*Math.PI);g.fill();
      }
    }
    g.fillStyle='#939077';g.fillRect(0,206,w,5);for(let x=3;x<w;x+=31)g.fillRect(x,210,3,46);
  });
}
function beam(b,a,c,width,height,color){
  const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2];
  b.box((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,width,height,Math.hypot(dx,dy,dz),color,Math.atan2(dx,dz),-Math.atan2(dy,Math.hypot(dx,dz)));
}

function openPiano(group,b,x,z,yaw,base){
  const co=Math.cos(yaw),si=Math.sin(yaw);
  const at=(lx,y,lz)=>[x+co*lx+si*lz,base+y,z-si*lx+co*lz];
  // The curved, propped lid makes the piano recognizable from the room entrance.
  const outline=[[-.64,.45],[.64,.45],[.64,-.09],[.57,-.42],[.33,-.78],[.08,-.99],[-.23,-1.015],[-.51,-.94],[-.64,-.74]];
  const lid=(lx,lz,dy)=>at(-.64+(lx+.64)*.88,1.115+.48*(lx+.64)+dy,lz);
  const faces=[],pts=outline.map(p=>new T.Vector2(...p)),tri=T.ShapeUtils.triangulateShape(pts,[]),positions=[];
  for(const [a,c,d] of tri)for(const n of [a,c,d])positions.push(...lid(...outline[n],.036));
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.computeVertexNormals();
  const top=new T.Mesh(geo,new T.MeshLambertMaterial({color:'#272924',side:T.DoubleSide}));top.name='TZE · raised piano lid';group.add(top);
  for(let i=0;i<outline.length;i++){
    const p=outline[i],q=outline[(i+1)%outline.length];faces.push({pts:[lid(...p,0),lid(...q,0),lid(...q,.036),lid(...p,.036)]});
  }
  quadMesh(group,'TZE · walnut lid edge',faces,new T.MeshLambertMaterial({color:'#584731',side:T.DoubleSide}));
  beam(b,at(.52,1.09,.02),lid(.43,-.07,0),.031,.028,'#7a6442');
  for(let k=0;k<8;k++){
    const u=(k-3.5)*.11;beam(b,at(u,1.093,.35),at(u*.57,1.093,-.80+.08*Math.abs(k-3.5)),.012,.011,'#a28a58');
  }
  const stand=at(0,1.18,.39);b.box(stand[0],stand[1],stand[2],.75,.32,.036,'#4d4030',yaw,-.16);
  const notes=drawing(256,110,(g,w,h)=>{
    g.fillStyle='#e7dcc0';g.fillRect(0,0,w,h);g.fillStyle='#a69a7a';g.fillRect(w/2,2,2,h-4);
    for(const start of [9,137])for(let row=0;row<3;row++){
      const y=19+row*29;g.strokeStyle='#746e61';g.lineWidth=.65;
      for(let j=0;j<5;j++){g.beginPath();g.moveTo(start,y+j*2);g.lineTo(start+111,y+j*2);g.stroke();}
      g.fillStyle='#534e47';for(let n=0;n<10;n++){const nx=start+6+n*10,ny=y+(n*7+row)%8;g.fillRect(nx,ny,3.3,2.1);g.fillRect(nx+2.6,ny-5,.8,6);}
    }
  });
  quadMesh(group,'TZE · open music score',[{pts:[at(-.34,1.058,.423),at(.34,1.058,.423),at(.34,1.325,.395),at(-.34,1.325,.395)]}],new T.MeshBasicMaterial({map:notes,side:T.DoubleSide}));
}

function emblem(group,x,y,z){
  // Original stylized fleur-de-lis. The game's boundary motif is distinct
  // from TZE's historical society crest.
  const s=new T.Shape();s.moveTo(0,.48);
  s.bezierCurveTo(.025,.35,.17,.21,.11,.07);s.quadraticCurveTo(.055,-.015,.062,-.103);
  s.bezierCurveTo(.12,.016,.16,.18,.31,.18);s.bezierCurveTo(.51,.17,.48,-.08,.32,-.102);
  s.bezierCurveTo(.41,.014,.24,.058,.165,-.07);s.lineTo(.106,-.169);s.lineTo(.173,-.168);s.lineTo(.173,-.218);s.lineTo(.072,-.218);
  s.quadraticCurveTo(.077,-.307,.169,-.315);s.quadraticCurveTo(.066,-.369,.02,-.283);s.lineTo(0,-.433);s.lineTo(-.02,-.283);
  s.quadraticCurveTo(-.066,-.369,-.169,-.315);s.quadraticCurveTo(-.077,-.307,-.072,-.218);s.lineTo(-.173,-.218);s.lineTo(-.173,-.168);s.lineTo(-.106,-.169);
  s.lineTo(-.165,-.07);s.bezierCurveTo(-.24,.058,-.41,.014,-.32,-.102);s.bezierCurveTo(-.48,-.08,-.51,.17,-.31,.18);
  s.bezierCurveTo(-.16,.18,-.12,.016,-.062,-.103);s.quadraticCurveTo(-.055,-.015,-.11,.07);s.bezierCurveTo(-.17,.21,-.025,.35,0,.48);
  const geometry=new T.ShapeGeometry(s,9);
  for(const [size,color,offset,label] of [[.96,'#c9a747',0,'gilt border'],[.828,'#63358e',.009,'royal purple lily']]){
    const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color,side:T.DoubleSide}));m.name='TZE · '+label;m.scale.set(size,size,size);m.position.set(x,y,z+offset);group.add(m);
  }
}

const stair={left:-4.13,right:-2.83,start:.59,finish:5.28,gate:2.69,rise:2.69,count:15};
const stage={left:-2.50,right:2.50,front:4.73,frame:5.34,height:.20,halfGallery:1.56};
const stairHeight=z=>stair.rise*Math.max(0,Math.min(1,(z-stair.start)/(stair.finish-stair.start)));
export function tzeFloorAccess(member,depth){
  const s=stair,t=stage,D=depth/2;
  const solids=[
    [s.left-.03,s.start,s.left+.03,s.finish],[s.right-.03,s.start,s.right+.03,s.finish],
    [t.right,t.frame-.08,depth*.302,D]
  ];
  // The little members' gate is an invented game feature. From the public
  // stage the gallery is overhead, with a second walkable floor at the same x/z.
  if(!member)solids.push([s.left,s.gate-.04,s.right,s.gate+.04]);
  function heightAt(x,z,feet=0){
    if(x>=s.left-.05&&x<=s.right+.07&&z>=s.start&&z<s.finish+.08)return stairHeight(z);
    if(member&&z>=s.finish-.025&&x>=s.left-.08&&x<=t.halfGallery+.07&&feet>s.rise-.42)return s.rise;
    return x>=t.left&&x<=t.right&&z>=t.front?t.height:0;
  }
  function contains(x,z,feet=0){
    if(feet>s.rise-.42&&z>=s.finish-.03&&x>=s.left-.08){
      if(x>t.halfGallery-.13||z>D-.13)return false;
      if(x>s.right-.02&&z<t.frame+.16)return false;
      if(Math.abs(x+t.halfGallery)<.19&&z<D-.88)return false;
    }
    // Under the balcony, only the curtained public stage is visitable.
    if(feet<1.95&&z>s.finish+.12&&x<t.left)return false;
    if(feet<1.95&&Math.abs(z-(D-.93))<.23&&Math.abs(x)<1.29)return false;
    return true;
  }
  return {heightAt,contains,solids};
}
function roof(group,b,p){
  const W=p.width/2,D=p.depth/2,H=p.height,eave=2.93;
  const floor=boards();quadMesh(group,'TZE · honey-toned narrow floorboards',[{pts:[[-W,0,-D],[-W,0,D],[W,0,D],[W,0,-D]],coords:[[0,0],[0,p.depth/1.9],[p.width/4.2,p.depth/1.9],[p.width/4.2,0]]}],floor);
  const matte=new T.MeshLambertMaterial({color:plaster,side:T.DoubleSide});
  quadMesh(group,'TZE · cream infill between rafters',[
    {pts:[[-W,eave,-D],[0,H,-D],[0,H,D],[-W,eave,D]]},{pts:[[0,H,-D],[W,eave,-D],[W,eave,D],[0,H,D]]},
    {pts:[[-W,eave,-D],[W,eave,-D],[0,H,-D],[0,H,-D]]},{pts:[[W,eave,D],[-W,eave,D],[0,H,D],[0,H,D]]},
  ],matte);
  const runs=14;
  for(let i=0;i<=runs;i++){
    const z=-D+.10+i*(p.depth-.20)/runs,major=i===0||i===4||i===9||i===12||i===runs;
    for(const side of [-1,1])
      beam(b,[side*W,eave-.07,z],[0,H-.08,z],major?.169:.082,major?.205:.115,timber);
    if(major&&z<stage.frame-1.0){
      b.box(0,eave+.14,z,p.width-.06,.22,.20,timber);
      b.box(0,(H+eave)/2,z,.162,H-eave-.22,.155,timber);
      for(const side of [-1,1])beam(b,[side*(W*.70),eave+.24,z],[side*.055,H-.56,z],.111,.134,timber);
    }
  }
  b.box(0,H-.075,0,.15,.15,p.depth,timber);
  for(const x of [-W,W]){
    b.box(x,eave/2,0,.10,eave,p.depth,plaster);b.box(x*.984,.088,0,.09,.176,p.depth,pine);
    b.box(x*.982,eave-.045,0,.15,.18,p.depth,timber);
  }
  b.box(0,eave/2,-D,p.width,eave,.11,plaster);b.box(0,.082,-D+.061,p.width,.165,.060,pine);
  const open=doorHalf;
  for(const side of [-1,1]){
    b.box(side*(W+open)/2,eave/2,D,W-open,eave,.11,plaster);
    b.box(side*(open+.024),1.16,D-.04,.084,2.32,.14,pine);
  }
  b.box(0,(eave+2.31)/2,D,2*open,eave-2.31,.11,plaster);b.box(0,2.31,D-.04,2*open+.10,.11,.14,pine);
  return floor;
}
function sashAndDoors(group,b,p){
  const W=p.width/2,D=p.depth/2,panes=[],color='#664d36';
  const dom=(x,y,z,sign)=>[x+sign*.018,y,z];
  for(const side of [-1,1]){
    const xs=side*(W-.082),n=-side;
    const spans=side<0?[[-5.28,1.06,.22,2.38],[-4.15,1.06,.22,2.38],[-1.48,1.06,.22,2.38],[-.35,1.06,.22,2.38]]:
      [[-5.17,1.22,.76,1.91],[-2.80,1.22,.76,1.91],[-.12,1.22,.76,1.91],[2.43,1.22,.76,1.91]];
    for(const [z,w,low,h] of spans){
      const u0=(z-w/2+D)/p.depth,u1=(z+w/2+D)/p.depth;
      panes.push({pts:[dom(xs,low,z-w/2,n),dom(xs,low,z+w/2,n),dom(xs,low+h,z+w/2,n),dom(xs,low+h,z-w/2,n)],
        coords:[[u0,0],[u1,0],[u1,1],[u0,1]]});
      for(const sz of [-1,1])b.box(xs+n*.049,low+h/2,z+sz*w/2,.13,h+.13,.083,color);
      for(const yy of [low,low+h])b.box(xs+n*.049,yy,z,.13,.10,w+.10,color);
      b.box(xs+n*.070,low+h*.50,z,.105,.061,w,color);
      b.box(xs+n*.033,low+h*.5,z,.064,h,.030,color);
      for(const v of [.25,.75])b.box(xs+n*.033,low+h*v,z,.066,.023,w,color);
      if(side<0){b.box(xs,.105,z,.12,.21,w+.06,pine);b.box(xs+n*.123,.94,z+w*.36,.047,.124,.034,brass);}
    }
  }
  quadMesh(group,'TZE · four public deck doors and dark wood sash',panes,
    new T.MeshBasicMaterial({map:deckView(),color:'#929b9a',side:T.DoubleSide}));
}

function stageAndStair(group,b,p,member,floor){
  const t=stage,s=stair,W=p.width/2,D=p.depth/2,H=p.height,eave=2.93,mx=(s.left+s.right)/2;
  const branch=member?'TZE · open landing gate':'TZE · closed landing gate';
  // A shallow lower stage sits below the gallery. Its rear opening is the
  // game's connecting threshold. The curtain clears this central route.
  b.box(0,t.height/2,(D+t.front)/2,t.right-t.left,t.height,D-t.front,'#674635');
  const faceFloor=(x1,x2,z1,z2,h)=>({pts:[[x1,h,z1],[x1,h,z2],[x2,h,z2],[x2,h,z1]],coords:[[0,0],[0,(z2-z1)/1.9],[(x2-x1)/4.2,(z2-z1)/1.9],[(x2-x1)/4.2,0]]});
  quadMesh(group,'TZE · performance stage and balcony floor',[faceFloor(t.left,t.right,t.front,D,t.height+.003),faceFloor(s.left,t.halfGallery,s.finish,D-.10,s.rise+.003)],floor);
  b.box(0,t.height*.53,t.front+.03,t.right-t.left+.06,.205,.11,'#8f6546');
  b.box((s.left+t.halfGallery)/2,s.rise-.1,(s.finish+D)/2,t.halfGallery-s.left,.20,D-s.finish,pine);
  // Heavy squared timbers frame the opening. White cheeks continue to the
  // roof, leaving a recessed dark iron balcony visible from the parlor floor.
  const face=t.frame,opening=t.halfGallery,top=4.79;
  const gable=(x)=>eave+(H-eave)*(1-Math.abs(x)/W);
  const fascia=[];
  for(const side of [-1,1]){
    const xa=side*opening,xb=side*W;
    fascia.push({pts:[[xa,s.rise,face],[xb,s.rise,face],[xb,gable(xb),face],[xa,gable(xa),face]]});
    b.box(side*(opening+.065),(s.rise+top)/2,face-.011,.174,top-s.rise+.18,.19,timber);
    beam(b,[side*W,eave-.01,face],[0,H-.02,face],.184,.20,timber);
    b.box(side*opening,1.39,face+.034,.113,2.52,.19,pine);
  }
  fascia.push({pts:[[-opening,top,face],[opening,top,face],[opening,gable(opening),face],[0,H,face]]},
    {pts:[[-opening,top,face],[0,H,face],[-opening,gable(opening),face],[-opening,gable(opening),face]]});
  quadMesh(group,'TZE · cream gable around recessed gallery',fascia,new T.MeshLambertMaterial({color:plaster,side:T.DoubleSide}));
  b.box(0,top,face,opening*2+.26,.171,.22,timber);
  b.box(0,s.rise-.022,face,opening*2+.28,.23,.25,pine);
  b.box(0,(top+H)/2,face,.115,H-top-.1,.12,timber);
  b.box(0,s.rise-.08,face,2*W,.12,.175,timber);
  b.box(opening,(s.rise+top)*.5,(D+face)/2,.098,top-s.rise,D-face,'#dacdb8');
  const sideDoor=D-.99;
  b.box(-opening,(s.rise+top)/2,(sideDoor+face)/2,.098,top-s.rise,sideDoor-face,'#cdbfa8');
  b.box(-opening,top-.055,(D+sideDoor)/2,.098,.11,D-sideDoor,'#cdbfa8');
  // The lateral side of the upper display is open at walking height so the
  // game stair joins this actual gabled opening. No house corridors are traced.
  b.box(0,(s.rise+top)/2,D-.185,opening*2+.12,top-s.rise,.10,'#a89b84');
  b.box(0,top-.45,D-.119,opening*2,.047,.103,'#776752');
  b.box(0,s.rise+.060,D-.126,opening*2,.122,.11,pine);
  b.box(0,top-.04,(D+face)/2,opening*2,.082,D-face,'#b9aa90');
  const railY=s.rise+.96,iron='#2c2925',zz=face+.080,hw=opening-.04;
  for(const y of [s.rise+.041,railY])b.box(0,y,zz,hw*2,.037,.036,iron);
  for(let i=0;i<=12;i++){
    const x=-hw+2*hw*i/12;
    if(i===2||i===6||i===10){
      const cy=s.rise+.51,dy=.125,dx=.103;
      b.box(x,(s.rise+cy-dy)/2,zz,.017,cy-dy-s.rise,.022,iron);
      b.box(x,(railY+cy+dy)/2,zz,.017,railY-cy-dy,.022,iron);
      for(const sgn of [-1,1]){beam(b,[x,cy-dy,zz],[x+sgn*dx,cy,zz],.025,.025,iron);beam(b,[x+sgn*dx,cy,zz],[x,cy+dy,zz],.025,.025,iron);}
    }else b.box(x,(s.rise+railY)/2,zz,.018,railY-s.rise,.030,iron);
  }
  b.box(0,2.39,face-.125,4.99,.034,.047,'#382e2a');
  // An upstage masking drape gives the proscenium depth. A person onstage
  // can pass around either end and reach the illustrative connector.
  b.box(0,1.31,D-.93,2.20,2.22,.08,'#3d2628');
  const folds=[],colors=['#74313b','#672431','#591c28','#501a25','#642332','#773542'];
  for(const ss of [-1,1]){
    const faces=38;
    for(let i=0;i<faces;i++){
      const point=(j,y)=>{
        const u=j/faces,v=(y-.26)/(2.35-.26),inner=.25-.18*v,span=2.41-inner;
        return [ss*(inner+u*span),y,face-.135-(.055+.055*Math.cos(u*Math.PI*14))*(1.16-.22*v)];
      };
      folds.push({pts:[point(i,.252+.021*Math.cos(i*.8)),point(i+1,.252+.021*Math.cos((i+1)*.8)),point(i+1,2.33+.025*Math.cos((i+1)*.8)),point(i,2.33+.025*Math.cos(i*.8))],color:colors[Math.floor(i*6/5)%6]});
    }
    for(let j=0;j<10;j++){const x=ss*(.13+j*.244);b.box(x,2.372,face-.120,.019,.046,.020,iron);}
  }
  const geo=new T.BufferGeometry(),pos=[],rgb=[];
  for(const {pts,color} of folds){const c=new T.Color(color);for(const i of [0,1,2,0,2,3]){pos.push(...pts[i]);rgb.push(c.r,c.g,c.b);}}
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
  const curtains=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));curtains.name='TZE · pleated burgundy stage curtains';group.add(curtains);
  for(let i=0;i<s.count;i++){
    const step=(s.finish-s.start)/s.count,h=s.rise*(i+1)/s.count,z=s.start+step*(i+.5);
    b.box(mx,h/2,z,s.right-s.left,h,step+.004,pine);b.box(mx,h+.005,z,s.right-s.left,.025,step+.02,honey);
  }
  for(const x of [s.left,s.right]){
    for(let i=0;i<=8;i++){const z=s.start+(s.finish-s.start)*i/8,y=stairHeight(z);b.box(x,y+.43,z,.048,.86,.048,timber);}
    beam(b,[x,.91,s.start],[x,s.rise+.91,s.finish],.074,.071,pine);
  }
  const leaf=new T.Group(),width=s.right-s.left,gateY=stairHeight(s.gate);
  leaf.name=branch;group.add(leaf);leaf.position.set(s.left,gateY,s.gate);leaf.rotation.y=member?-Math.PI/2:0;
  const gateB=roomBuilder(leaf),gold='#bd9f5f';
  gateB.box(width/2,.77,0,width,1.54,.072,'#543c43');gateB.box(width/2,.79,-.045,width-.12,1.34,.038,'#74583e');
  gateB.box(width/2,.90,-.072,.92,.82,.055,'#46404c');
  for(const x of [width/2-.46,width/2+.46])gateB.box(x,.90,-.104,.034,.84,.028,gold);
  for(const y of [.49,1.31])gateB.box(width/2,y,-.104,.94,.036,.026,gold);
  const lily=new T.Group();lily.position.set(width/2,.90,-.106);lily.rotation.y=Math.PI;lily.scale.setScalar(.82);leaf.add(lily);emblem(lily,0,0,0);
  const label=drawing(320,64,(g,w,h)=>{g.fillStyle='#48394e';g.fillRect(0,0,w,h);g.strokeStyle=gold;g.strokeRect(2,2,w-4,h-4);g.fillStyle='#f2e2ba';g.font='27px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(badge,w/2,h/2,w-12);});
  const plaque=quadMesh(leaf,badge,[{pts:[[width-.14,.195,-.073],[.14,.195,-.073],[.14,.385,-.073],[width-.14,.385,-.073]]}],new T.MeshBasicMaterial({map:label,side:T.DoubleSide}));plaque.userData.label=badge;gateB.finish();
}

function candlesAndSwags(group,b,p){
  const W=p.width/2,metal='#382e27',bulbs=new T.Group();bulbs.name='TZE · warm stage and parlor bulbs';group.add(bulbs);
  const light=roomBuilder(bulbs),globe=new T.SphereGeometry(.5,6,4).toNonIndexed();
  for(const [cx,cz,rad] of [[-.43,.05,.52],[-.58,-4.12,.39]]){
    const ring=2.65;
    b.round(cx,3.12,cz,.05,.72,.05,metal);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,c=a+Math.PI/6;
      const at=(n,h,r=rad)=>[cx+Math.cos(n)*r,h,cz+Math.sin(n)*r];
      beam(b,at(a,ring),at(c,ring),.044,.073,metal);
      if(i%2===0){
        if(i%4===0)beam(b,[cx,3.47,cz],at(a,ring+.012),.023,.025,metal);
        const [x,,z]=at(a,0);
        b.round(x,ring+.067,z,.066,.10,.066,brass);light.round(x,ring+.164,z,.048,.15,.048,'#ffe1a0');
        light.shape(globe,x,ring+.265,z,.080,.13,.08,'#fff4cc');
      }
    }
  }
  // Irregular diagonals anchored to three consecutive beams follow the swags
  // in the alum's photo. The little lamps are baked into one emissive mesh.
  const strands=[[-W+.16,2.99,-4.8,W-.19,2.99,-1.12,.51],[-W+.16,2.99,-.6,W-.18,3.0,-2.82,.56],
    [-W+.15,3.05,1.39,W-.16,3.05,3.48,.46],[-W+.14,3.03,3.26,W-.16,3.05,.37,.53],
    [-W+1.14,3.10,-5.05,.67,3.11,-3.2,.37]];
  for(const [ax,ay,az,bx,by,bz,sag] of strands){
    const at=t=>[ax+(bx-ax)*t,ay+(by-ay)*t-4*sag*t*(1-t),az+(bz-az)*t];
    for(let i=0;i<12;i++)beam(b,at(i/12),at((i+1)/12),.012,.011,'#685441');
    const count=Math.round(Math.hypot(bx-ax,bz-az)*3);
    for(let i=1;i<count;i++){
      const [x,y,z]=at(i/count);light.shape(globe,x,y-.025,z,.038,.055,.038,i%4?'#ffe6a8':'#fff5d5');
    }
  }
  globe.dispose();const mesh=light.finish();mesh.material.dispose();mesh.material=new T.MeshBasicMaterial({vertexColors:true});
}

function rugs(group){
  const map=drawing(256,256,(d,w,h)=>{
    const rand=randomSequence(898);d.fillStyle='#7b463b';d.fillRect(0,0,w,h);
    for(const [margin,color,line] of [[1,'#caa77f',3],[5,'#60382c',3],[8,'#9c7661',2],[12,'#453f38',6],[17,'#ba9874',2],[21,'#724b3b',2]]){
      d.strokeStyle=color;d.lineWidth=line;d.strokeRect(margin,margin,w-2*margin,h-2*margin);
    }
    const diamond=(x,y,rx,ry,ink)=>{d.fillStyle=ink;d.beginPath();d.moveTo(x-rx,y);d.lineTo(x,y-ry);d.lineTo(x+rx,y);d.lineTo(x,y+ry);d.closePath();d.fill();};
    for(let y=29;y<230;y+=12)for(let x=28;x<229;x+=12){diamond(x+(y%24?3:0),y,3.1,2.1,'#b89573');d.fillStyle='#403c35';d.fillRect(x,y,1.8,2.8);}
    for(let y=8;y<252;y+=10)for(const xy of [[y,13],[y,243],[13,y],[243,y]])diamond(...xy,3,2,'#c79f73');
    for(const [a,ink] of [[40,'#c3a180'],[36,'#544f41'],[28,'#9d6d55'],[21,'#453e34'],[12,'#c5a784']])diamond(128,128,a,a*1.24,ink);
    for(let i=0;i<3600;i++){d.fillStyle=i%2?'#c4a36c18':'#4634261a';d.fillRect(rand()*w,rand()*h,1,2);}
  });
  const floor=[];
  for(const z of [-2.75,.82])floor.push({pts:[[-3.22,.012,z-1.51],[-3.22,.012,z+1.51],[1.93,.012,z+1.51],[1.93,.012,z-1.51]]});
  quadMesh(group,'TZE · two patterned parlor rugs',floor,new T.MeshLambertMaterial({map,side:T.DoubleSide}));
}
export function buildTzeParlor(group,b,p,room,{member=false}={}){
  if(room.id!==roomId)return null;
  const k=campusRoomKit(group,b,p),D=p.depth/2,access=tzeFloorAccess(member,p.depth);
  const floor=roof(group,b,p);sashAndDoors(group,b,p);stageAndStair(group,b,p,member,floor);candlesAndSwags(group,b,p);
  rugs(group);furnishTzeParlor(k,group);
  // The photograph puts the tripartite mirror at the far end. The society
  // records a fireplace and piano; exact masonry and instrument placement are illustrated.
  b.box(.17,.73,-D+.14,1.85,1.35,.31,'#897561');
  b.box(.17,.57,-D+.31,1.17,.87,.055,'#342e27');
  b.box(.17,1.41,-D+.23,2.09,.115,.52,pine);b.box(.17,.055,-D+.38,2.05,.106,.72,'#87755e');
  for(const x of [-.47,.81])b.box(x,.63,-D+.35,.115,.96,.106,honey);
  k.solid(.17,-D+.39,2.05,.70);
  const pianoX=2.28,pianoZ=-5.47,pianoYaw=-.57;
  k.solids.push(grandPiano(b,pianoX,pianoZ,pianoYaw));openPiano(group,b,pianoX,pianoZ,pianoYaw,0);
  const fill=new T.HemisphereLight('#f7eaca','#ab9985',.59);group.add(fill);
  groundFurniture(group,k.solids);k.finish();return {...access,solids:[...access.solids,...k.solids]};
}
