// A visit to the fourth-floor Special Collections area. The class photograph
// shows a narrower, earlier arrangement. The larger space and movable furniture
// follow the renovation account. Placement, scale and the route are illustrative.
// References and visit information live on the Clapp record in room-catalog.js.
import * as T from './vendor/three.module.min.js';
import {seeded} from './landscape-kit.js';
import {doorHalf} from './indoor-architecture.js';
import {createRoomDoor} from './indoor-doors.js';

const walnut='#6e412d',cherry='#a7623c',cedar='#b9784b',shadow='#3d2d29',
  navy='#243e5d',brass='#c59d5e',pale='#ead8ad';
const works=[
  ['Federico Frezzi','Quattro reami','Italy, 1450–1499'],
  ['Augustin Pyramus de Candolle','Plantarum succulentarum historia','Paris, 1804'],
  ['William Blake','Songs of Innocence','1789']
];

function drawing(w,h,paint){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}
function panel(group,name,material,x,y,z,w,h,yaw=0,flat=false){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),material);
  m.name=name;m.position.set(x,y,z);m.rotation.set(flat?-Math.PI/2:0,yaw,0,'YXZ');group.add(m);
}

// Original motifs for a manuscript, a botanical plate and a decorated title
// page. There are no scans, invented passages or quotations from the books.
function folio(kind){
  return drawing(896,576,(c,w,h)=>{
    const random=seeded(171+kind);
    const paper=c.createLinearGradient(0,0,w,0);
    for(const [t,color] of [[0,'#e1c698'],[.13,'#f1e2bc'],[.43,'#fff1cd'],[.5,'#ad8654'],[.57,'#e5d4ac'],[.86,'#fff1d0'],[1,'#ddc39a']])paper.addColorStop(t,color);
    c.fillStyle=paper;c.fillRect(0,0,w,h);
    for(let i=0;i<6700;i++){
      c.fillStyle=i%2?'rgba(93,59,29,.08)':'rgba(255,255,255,.19)';
      c.fillRect(random()*w,random()*h,random()*2,random()*2);
    }
    function leaf(x,y,r,a,col){
      c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col;
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-r*.33,-r*.62,0,-r);
      c.quadraticCurveTo(r*.36,-r*.54,0,0);c.fill();c.restore();
    }
    function blossom(x,y,r,col){
      for(let i=0;i<22;i++)leaf(x,y,r,i*Math.PI/11,i%2?col:'#d7a242');
      c.beginPath();c.arc(x,y,r*.34,0,Math.PI*2);c.fillStyle='#734725';c.fill();
    }
    function line(x,y,x1,y1,x2,y2,color,width){
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x1,y1,x2,y2);c.stroke();
    }
    if(kind===0){
      for(const pad of [38,42,69,76]){
        c.strokeStyle=pad%2?'#834531':'#af873c';c.lineWidth=pad<60?4:2;
        c.strokeRect(448+pad,pad,448-2*pad,576-2*pad);
      }
      for(let i=0;i<16;i++){
        const y=62+i*30;
        for(const x of [501,843]){
          leaf(x,y+11,25,i%2?-.63:.61,'#28594b');
          if(i%3===0)blossom(x,y,13,i%2?'#97352a':'#2b4675');
        }
      }
      for(const y of [54,522])for(let j=0;j<11;j++)blossom(522+j*30,y,14,j%3?'#923b30':'#24497a');
      c.fillStyle='#344966';c.fillRect(540,98,81,88);
      c.strokeStyle='#b1903c';c.lineWidth=5;c.strokeRect(543,101,75,82);
      c.font='bold 69px Georgia';c.fillStyle='#e5be72';c.fillText('Q',552,164);
      for(let i=0;i<32;i++){
        const x=i<8?633:543;
        for(let j=x;j<791-random()*16;j+=7){
          c.fillStyle=i%11===0?'#9b4130':'#5a4535';
          c.fillRect(j,101+12*i,3+random()*4,2+random()*5);
        }
      }
    }else if(kind===1){
      line(683,496,588,320,684,118,'#426b53',6);
      line(660,453,748,319,781,258,'#567653',4);
      for(let i=0;i<6;i++)leaf(651+i*.56,433-i*35,97+i*7,i%2?-1.03:.83,i%2?'#477661':'#769667');
      blossom(684,141,79,'#efc44b');blossom(777,263,51,'#dfb74f');
      for(let i=0;i<4;i++)leaf(669,497,128,-1.42+i*.91,'#457154');
    }else{
      const words=['Songs','of','Innocence'];
      for(let i=0;i<3;i++){
        c.fillStyle='#83634a';c.font='italic '+[81,47,65][i]+'px Georgia';
        c.textAlign='center';c.fillText(words[i],673,214+i*77,355);
      }
      for(const s of [-1,1]){
        line(689,493,669+268*s,384,682+131*s,100,'#737746',4);
        for(let i=0;i<8;i++)leaf(675+s*(124+42*Math.sin(i*.43)),112+37*i,42,s*(i%2?-1:.87),'#84874d');
        blossom(682+131*s,100,26,'#bf522c');
      }
    }
    c.fillStyle='#715136';c.font='italic 27px Georgia';c.textAlign='center';
    c.fillText(works[kind][0],224,257,327);
    c.fillRect(164,282,120,1.5);
  });
}

function openBook(group,k,x,z,angle,kind){
  const {b,faceOnWall}=k,f=faceOnWall(x,z,angle),cover=['#784532','#486052','#784334'][kind];
  const part=(u,y,v,w,h,d,col)=>b.box(...f(u,y,v),w,h,d,col,angle);
  part(0,.822,0,.891,.046,.601,'#807872');
  part(0,.855,0,.87,.026,.571,cover);
  for(const sign of [-1,1]){
    part(sign*.214,.893,0,.415,.057,.529,'#e2cba1');
    for(const y of [.88,.897,.91])part(sign*.214,y,.265,.413,.002,.003,'#ae956b');
  }
  const g=new T.PlaneGeometry(.856,.539,24,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const q=Math.abs(p.getX(i))/.428;
    p.setZ(i,.054*Math.sin(Math.PI*q**.69));
  }
  // Close the arched fore-edge of each page block back to the book boards.
  for(const sign of [-1,1])for(let i=0;i<24;i++){
    const edge=sign*.2695,a=p.getX(i),u=p.getX(i+1);
    k.face(f(a,.898,edge),f(u,.898,edge),f(u,.923+p.getZ(i+1),edge),f(a,.923+p.getZ(i),edge),'#e2cba1');
  }
  const page=new T.Mesh(g,folio(kind));
  page.name=works[kind][1]+' · illustrated study';page.position.set(x,.923,z);
  page.rotation.set(-Math.PI/2,angle,0,'YXZ');group.add(page);
  const label=drawing(768,198,(c,w,h)=>{
    c.fillStyle='#fcf5e4';c.fillRect(0,0,w,h);
    c.fillStyle='#213d38';c.textAlign='center';c.font='bold 43px Georgia';
    c.fillText(works[kind][1],w/2,68,w-48);
    c.font='34px Georgia';c.fillText(works[kind][0]+'  ·  '+works[kind][2],w/2,139,w-48);
  });
  panel(group,'Collection label',label,...f(0,.804,.428),.675,.174,angle,true);
}

function casework(k,x,z,yaw,w,seed){
  const {face,b,faceOnWall,solid}=k,f=faceOnWall(x,z,yaw),random=seeded(seed);
  const part=(u,y,v,a,h,d,col)=>b.box(...f(u,y,v),a,h,d,col,yaw);
  const bindings=['#724737','#6b3030','#3e5245','#5a4738','#674c36','#343f50','#6e573a','#904634','#b07c56'];
  part(0,1.38,0,w,2.73,.15,shadow);
  part(0,.19,.205,w,.36,.46,walnut);
  part(0,2.758,.19,w+.064,.097,.53,cherry);
  part(0,2.84,.165,w+.093,.081,.62,walnut);
  const bays=3,bay=w/bays;
  for(let i=0;i<=bays;i++)part(-w/2+i*bay,1.47,.207,.064,2.55,.448,cherry);
  for(let row=0;row<5;row++){
    const y=.385+row*.459;
    part(0,y,.21,w,.041,.41,cedar);
    for(let i=0;i<bays;i++){
      const start=-w/2+i*bay,end=start+bay-.04;
      for(let u=start+.041;u<end-.05;){
        const thick=Math.min(.04+random()*.085,end-u),height=.244+random()*.157,at=u+thick/2;
        const front=.381-random()*.042,base=y+.021;
        // Spines, gilt bands and the exposed tops of the shorter books.
        const band=(lo,hi,color,depth=front)=>face(f(u,lo,depth),f(u+thick-.004,lo,depth),f(u+thick-.004,hi,depth),f(u,hi,depth),color);
        band(base,base+height,bindings[Math.floor(random()*bindings.length)]);
        for(const q of [.12,.71,.87])band(base+q*height,base+q*height+.005,brass,front+.002);
        band(base+.47*height,base+.62*height,random()<.5?brass:shadow,front+.003);
        face(f(u,base+height,.11),f(u,base+height,front),f(u+thick-.004,base+height,front),f(u+thick-.004,base+height,.11),pale);
        for(const side of [u,u+thick-.004])face(f(side,base,.11),f(side,base,front),f(side,base+height,front),f(side,base+height,.11),shadow);
        u+=thick;
      }
    }
  }
  for(let i=0;i<bays;i++){
    const left=-w/2+i*bay,right=left+bay;
    for(const u of [left+.043,right-.043])part(u,1.54,.439,.027,2.34,.054,walnut);
    part(right-.104,1.20,.475,.019,.207,.051,brass);
  }
  const [cx,,cz]=f(0,0,.19);
  if(yaw===0)solid(cx,cz,w,.59);else solid(cx,cz,.59,w);
}

function browningDoor(group,k){
  const {D,b,solid}=k,z=-D+.175;
  // This displayed artifact is distinct from the working door behind the visitor.
  b.box(0,1.309,z,1.646,2.605,.267,shadow);
  b.box(0,1.30,z+.126,1.458,2.48,.097,walnut);
  for(const sign of [-1,1]){
    b.box(.779*sign,1.349,z+.171,.142,2.636,.207,cherry);
    for(const [y,h] of [[.698,.825],[1.902,1.028]]){
      b.box(.351*sign,y,z+.189,.574,h,.042,'#713829');
      for(const s of [-1,1]){
        b.box(.351*sign+s*.288,y,z+.216,.035,h,.05,cedar);
        b.box(.351*sign,y+h*.5*s,z+.216,.60,.035,.05,cedar);
      }
    }
  }
  b.box(0,1.332,z+.223,.017,2.46,.031,shadow);
  b.box(0,2.66,z+.158,1.848,.114,.264,walnut);
  b.box(0,.132,z+.28,1.92,.243,.81,'#7c6351');
  b.box(0,1.24,z+.25,.407,.133,.052,brass);
  const mail=drawing(512,149,(c,w,h)=>{
    c.fillStyle='#8e562e';c.fillRect(0,0,w,h);c.fillStyle='#f4e2bc';
    c.font='bold 81px Georgia';c.textAlign='center';c.fillText('LETTERS',w/2,108,466);
  });
  panel(group,'Browning door · letters',mail,0,1.24,z+.278,.343,.09);
  for(const s of [-1,1])b.box(s*.178,1.2,z+.304,.026,.12,.111,brass);
  b.round(0,1.148,z+.343,.042,.38,.042,brass,0,0,Math.PI/2);
  const words=drawing(896,198,(c,w,h)=>{
    c.fillStyle='#183e39';c.fillRect(0,0,w,h);c.fillStyle='#e5ca90';c.textAlign='center';
    c.font='bold 55px Georgia';c.fillText('The Browning door',w/2,82);
    c.font='36px Georgia';c.fillStyle='#fff4dc';c.fillText('50 Wimpole Street, London',w/2,149);
  });
  b.box(0,.68,z+.323,1.025,.764,.128,'#785642');
  panel(group,'Browning door · exhibit label',words,0,.823,z+.395,.95,.21);
  solid(0,z+.28,1.92,.81);
}

export function specialCollections(group,k){
  const {W,D,H,b,solid,faceOnWall}=k;
  k.shell('#e9e1d4','#a48161','#efece6');
  for(let i=0;i<13;i++){
    const z=(i-6)*.802;
    b.box(W-.105,1.454,z,.105,2.73,.798,i%3?cherry:'#aa6842');
    b.box(W-.176,1.43,z+.386,.047,2.67,.02,walnut);
  }
  for(const y of [.123,.88,2.78])b.box(W-.166,y,0,.094,.075,2*D,walnut);
  solid(W-.144,0,.288,D*2);
  for(const sign of [-1,1]){
    casework(k,sign*3.108,-D+.117,0,3.79,sign*137);
    casework(k,-W+.124,sign*2.585,Math.PI/2,4.743,sign*193);
  }
  // A small interpretive panel marks this as the reading area, so the
  // freestanding Browning exhibit is distinguishable from the exit door.
  const sign=drawing(1024,320,(c,w,h)=>{
    c.fillStyle='#173d39';c.fillRect(0,0,w,h);c.strokeStyle='#c9ab6e';
    c.lineWidth=3;c.strokeRect(17,17,w-34,h-34);
    c.fillStyle='#f6e7bd';c.textAlign='center';c.font='bold 83px Georgia';
    c.fillText('Special Collections',w/2,146,w-96);
    c.font='42px Georgia';c.fillText('Rare books and manuscripts',w/2,225,w-120);
  });
  b.box(W-.221,1.765,0,.074,.921,2.824,walnut);
  panel(group,'Special Collections · visiting label',sign,W-.261,1.765,0,2.73,.853,-Math.PI/2);
  browningDoor(group,k);
  for(const x of [-3.8,-1.27,1.27,3.8])for(const z of [-3.9,-1.3,1.3,3.9]){
    b.round(x,H-.014,z,.302,.034,.302,'#b8ada0');
    b.round(x,H-.039,z,.239,.021,.239,'#fff9de');
  }
  // The tables are separate units, leaving a clear center aisle, space at
  // both ends, and a second walkable aisle behind the chairs.
  for(const sign of [-1,1]){
    for(const z of [-1.22,1.22]){
      const x=sign*1.746;
      k.table(x,z,1.344,2.43,.76,false,'#ac6a40');
      b.box(x,.703,z,1.34,.043,2.426,walnut);
      for(const v of [-.418,.418]){
        const px=sign*2.837,pz=z+v,angle=sign*Math.PI/2,f=faceOnWall(px,pz,angle);
        b.box(px,.438,pz,.508,.067,.503,navy);
        for(const dx of [-.208,.208]){
          for(const dz of [-.179,.179])b.box(...f(dx,.214,dz),.044,.43,.044,walnut,angle);
          b.box(...f(dx,.689,.19),.048,.551,.054,cedar,angle);
        }
        b.box(...f(0,.688,.194),.395,.302,.052,navy,angle);
        b.box(...f(0,.887,.194),.476,.128,.06,cedar,angle);
        solid(px,pz,.52,.52);
      }
    }
  }
  openBook(group,k,-1.744,1.16,Math.PI/2,0);
  openBook(group,k,1.744,.62,-Math.PI/2,1);
  openBook(group,k,-1.744,-1.31,Math.PI/2,2);
  for(const [x,z] of [[1.74,-1.34],[1.74,1.85],[-1.74,-.45]]){
    b.box(x,.861,z,.584,.126,.432,'#666d70');b.box(x,.927,z,.59,.028,.436,'#838683');
    b.box(x-.297,.864,z,.006,.064,.134,'#e7ddc7');
  }
  const door=createRoomDoor(group,{hinge:[doorHalf,D],closedEnd:[-doorHalf,D],swing:Math.PI/2,color:cherry,panel:walnut});
  return {...k.finish(),door};
}
