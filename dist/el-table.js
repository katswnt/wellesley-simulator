// The 2024 Campus Dining photograph shows both faces of the counter. An older
// photograph in the College's ES300 report (2013, p. 72) looks toward the
// mural beyond it. All illustrations and lettering below are drawn locally.
import * as T from './vendor/three.module.min.js';
import {campusRoomKit} from './campus-room-kit.js';
import {seeded} from './landscape-kit.js';

const tiles={sign:[0,0,1024,138],post:[0,142,188,746],photos:[192,142,188,746],mural:[384,142,640,300],
  menu:[384,447,640,260],curtain:[384,714,252,270],floor:[642,714,245,270],notes:[892,714,132,270],ceiling:[0,894,65,120],wall:[70,894,75,120],snapshots:[0,1024,522,256],service:[528,1024,494,256]};

function artSheet(){
  if(!globalThis.document)return null;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1280;
  const c=canvas.getContext('2d'),rnd=seeded(1904);
  function tile(name,background,draw){
    const [x,y,w,h]=tiles[name];c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();c.fillStyle=background;c.fillRect(0,0,w,h);draw(w,h);c.restore();
  }
  function text(s,x,y,font,ink){c.fillStyle=ink;c.font=font;c.fillText(s,x,y);}
  function oval(x,y,rx,ry,ink,angle=0){c.fillStyle=ink;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill();}
  function path(color,commands,stroke=0){
    c.beginPath();for(const [key,...args] of commands)c[key](...args);
    if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke();}else{c.fillStyle=color;c.fill();}
  }
  function rough(w,h,count,ink,size){c.fillStyle=ink;for(let i=0;i<count;i++)c.fillRect(rnd()*w,rnd()*h,size*(.4+rnd()),size*(.45+rnd()));}
  tile('sign','#f0ecda',(w,h)=>{
    c.textAlign='center';c.translate(w/2,0);c.scale(1.29,1);c.translate(-w/2,0);c.font='900 111px Arial Black, Arial, sans-serif';
    c.fillStyle='#a59a86';c.fillText('EL TABLE',w/2+3,110);c.fillStyle='#873530';c.fillText('EL TABLE',w/2+1.8,108);
    c.fillStyle='#bd383a';c.fillText('EL TABLE',w/2,105);rough(w,h,240,'rgba(112,96,75,.10)',.8);
  });
  function instant(x,y,r){
    c.save();c.translate(x,y);c.rotate(r);c.fillStyle='#f2e8d6';c.fillRect(-13,-17,26,35);
    const colors=['#657b79','#946f63','#779691','#976f70','#717f99'];c.fillStyle=colors[Math.floor(rnd()*5)];c.fillRect(-10.8,-14.5,21.6,22);
    oval(-3,1,4.6,4.6,'#dab18b');oval(4,4,4,4,'#8e6654');c.restore();
  }
  for(const name of ['post','photos'])tile(name,'#303736',(w,h)=>{
    rough(w,h,3300,'rgba(193,196,167,.13)',1.2);rough(w,h,600,'rgba(225,211,180,.17)',2);
    c.textAlign='center';c.lineCap='round';
    if(name==='post'){
      c.save();c.rotate(-.043);text('Welcome',90,79,'italic 38px Georgia','#dfd1a8');text('to',86,122,'italic 27px Georgia','#c3d7bd');
      text('El Table!',88,168,'italic bold 39px Georgia','#e1d5b4');c.restore();
      path('#dcb375',[['moveTo',19,183],['quadraticCurveTo',85,173,155,183]],2.1);
      c.fillStyle='#e9e3cd';c.fillRect(15,233,154,102);text('CO-OP',93,260,'bold 16px sans-serif','#64675e');
      for(let j=0;j<5;j++){c.fillStyle=j%2?'#b7b7a2':'#aaad99';c.fillRect(28,274+j*9,113-rnd()*30,1.7);}
      text('Coffee & tea',94,397,'italic 25px Georgia','#d49b9b');text('SANDWICHES',92,432,'17px sans-serif','#e3c88f');
      for(let i=0;i<9;i++)instant(33+(i%3)*57,495+Math.floor(i/3)*47,(rnd()-.5)*.16);
    }else{
      text('EL TABLERS',93,73,'bold 27px sans-serif','#e6c989');text('at the table',93,116,'italic 25px Georgia','#b7d5c8');
      for(let j=0;j<20;j++)instant(23+(j%4)*47,170+Math.floor(j/4)*49,(rnd()-.5)*.21);
      text('Tea time',93,481,'italic 33px Georgia','#cbaa98');text('☕',92,555,'50px Georgia','#afc7b6');
    }
    for(let j=0;j<15;j++){
      const x=12+rnd()*160,y=609+rnd()*114;
      path(['#98b4a5','#c89286','#d3c18a'][j%3],[['moveTo',x,y],['quadraticCurveTo',x+7,y-9,x+12,y-2],['lineTo',x+16,y-6]],1.5);
    }
  });
  tile('mural','#5aa8b7',(w,h)=>{
    // An original, food-themed painting for the student mural wall.
    oval(543,49,36,38,'#f2ba5e');oval(64,42,70,15,'#a7d5cc');oval(380,64,56,11,'#8dc6c3');
    path('#87bb77',[['moveTo',0,143],['bezierCurveTo',88,73,165,150,238,131],['bezierCurveTo',322,81,405,89,471,134],['bezierCurveTo',530,166,579,110,650,105],['lineTo',650,300],['lineTo',0,300]]);
    path('#4c9672',[['moveTo',0,188],['bezierCurveTo',141,105,211,216,315,166],['bezierCurveTo',438,115,561,204,650,157],['lineTo',650,300],['lineTo',0,300]]);
    path('#357e75',[['moveTo',0,245],['bezierCurveTo',79,170,229,262,335,208],['bezierCurveTo',458,154,528,252,650,192],['lineTo',650,300],['lineTo',0,300]]);
    function sprig(x,y,scale,rot){c.save();c.translate(x,y);c.rotate(rot);c.scale(scale,scale);
      path('#35675c',[['moveTo',0,0],['quadraticCurveTo',8,-53,0,-117]],4);
      for(let j=0;j<5;j++)for(const s of [-1,1])oval(s*(9+(j%2)*3),-12-18*j,17-j,5.8,'#b8d088',s*.6);
      c.restore();}
    for(const [x,y,s,a] of [[8,232,1.03,.03],[83,178,.55,-.53],[255,201,.59,.22],[397,218,.76,-.23],[607,223,.92,.28]])sprig(x,y,s,a);
    function cup(x,y,scale,cup,shadow){c.save();c.translate(x,y);c.scale(scale,scale);
      oval(0,33,82,15,shadow);oval(-3,28,76,11,'#e9ad7d');
      path('#483f56',[['moveTo',40,-28],['bezierCurveTo',94,-45,87,17,51,16]],10);
      path(cup,[['moveTo',-58,-30],['quadraticCurveTo',-53,33,-3,32],['quadraticCurveTo',46,33,52,-30],['closePath']]);
      oval(-3,-30,55,10,'#f4c7aa');oval(-3,-30,47,6,'#685044');
      for(const x of [-15,5,20])path('#e7dba6',[['moveTo',x,-45],['bezierCurveTo',x-10,-57,x+12,-64,x+2,-75]],2.4);
      c.restore();}
    cup(155,200,.97,'#d87376','#805361');cup(471,167,.58,'#e3a446','#7b6553');
    for(let i=0;i<95;i++){const x=rnd()*w,y=245+rnd()*50;oval(x,y,2+3*rnd(),1+rnd()*2,['#ddac69','#91aea0','#e2a9aa'][i%3],rnd()*2);}
    rough(w,h,6000,'rgba(243,226,154,.08)',1.4);
  });
  tile('menu','#343d3d',(w,h)=>{
    rough(w,h,2200,'rgba(224,221,188,.13)',1.4);c.strokeStyle='#c3cbc1';c.lineWidth=2;c.strokeRect(10,10,w-20,h-20);
    text('From the counter',34,54,'italic 36px Georgia','#f1e0ba');text('SANDWICHES',35,102,'bold 20px sans-serif','#e2b179');
    text('Green Monstah',38,145,'italic 24px Georgia','#bfd4ae');text('Soup of the day',37,196,'italic 25px Georgia','#e3d8b6');
    text('Coffee',373,85,'italic 34px Georgia','#eadbc0');text('& tea',402,124,'italic 31px Georgia','#d3c5b0');
    path('#e3decc',[['moveTo',381,167],['lineTo',449,167],['quadraticCurveTo',448,212,414,211],['quadraticCurveTo',383,211,381,167]],2.7);
    path('#e3decc',[['moveTo',448,174],['bezierCurveTo',478,158,471,197,447,191]],2.5);
    for(let j=0;j<2;j++)path('#d4d0c6',[['moveTo',395+16*j,157],['bezierCurveTo',387+16*j,148,410+16*j,146,401+16*j,135]],2);
    for(let j=0;j<9;j++)oval(520+j*6,194-Math.sin(j/9*Math.PI)*20,6,3.2,'#abbf9a',j*.22);
  });
  tile('curtain','#283758',(w,h)=>{
    for(let j=0;j<30;j++){const x=rnd()*w,y=rnd()*h;
      path(j%2?'#d1954e':'#dcab5b',[['moveTo',x,y],['bezierCurveTo',x-15,y-30,x+22,y-42,x+10,y-64],['bezierCurveTo',x+49,y-29,x+15,y-10,x,y]]);}
    for(let j=0;j<7;j++){const x=j*w/7,g=c.createLinearGradient(x,0,x+w/7,0);g.addColorStop(0,'rgba(25,20,39,.34)');g.addColorStop(.52,'rgba(255,250,215,.05)');g.addColorStop(1,'rgba(20,22,32,.24)');c.fillStyle=g;c.fillRect(x,0,w/7,h);}
  });
  tile('floor','#c4ae8d',(w,h)=>{for(const [n,tone,size] of [[3300,'#ae9477',1.1],[2000,'#decbb0',1.4],[700,'#9f8d73',1.2]])rough(w,h,n,tone,size);});
  tile('notes','#e9e1cf',(w,h)=>{
    text('COFFEE',8,32,'bold 17px sans-serif','#985d50');for(let j=0;j<9;j++){c.fillStyle=j%3?'#969b89':'#aaa395';c.fillRect(11,52+j*14,70+rnd()*37,2);}
    oval(87,213,19,19,'#bb805c');oval(90,207,19,12,'#b4bba8');
  });
  tile('ceiling','#e9e5da',(w,h)=>rough(w,h,250,'rgba(110,103,84,.04)',1));
  tile('wall','#eee7d8',(w,h)=>rough(w,h,280,'rgba(140,126,99,.045)',1));
  tile('snapshots','#e9e4d5',(w,h)=>{
    const title='EL TABLE';c.font='bold 39px sans-serif';let left=112;
    for(let j=0;j<title.length;j++){const ch=title[j];c.fillStyle=['#bf6c5a','#4b9878','#d6a55a','#678dad'][j%4];c.fillText(ch,left,40+4*Math.sin(j*.9));left+=ch===' '?19:35;}
    for(let j=0;j<3;j++)for(let i=0;i<10;i++){
      const x=22+i*51+(j%2)*4,y=80+j*62;c.save();c.translate(x,y);c.rotate((rnd()-.5)*.12);c.scale(1.42,1.47);instant(0,0,0);c.restore();
    }
  });
  tile('service','#dbd2bb',(w,h)=>{
    const papers=['#b4ced0','#ddbe9f','#e7ddc5','#c2d1ac','#e7dbce','#dec9bd'];
    for(let i=0;i<15;i++){
      const x=(i%5)*92+6+rnd()*12,y=Math.floor(i/5)*83+6+rnd()*8;
      c.save();c.translate(x,y);c.rotate((rnd()-.5)*.105);c.fillStyle=papers[i%papers.length];c.fillRect(0,0,78,65);
      c.fillStyle='#8b9183';for(let j=0;j<4;j++)c.fillRect(7,17+j*8,31+22*rnd(),1.5);oval(36,3,2,2,'#b77967');c.restore();
    }
    c.fillStyle='#3f756d';c.fillRect(25,37,143,45);text('EAT LOCAL',35,68,'bold 25px sans-serif','#f8efd3');
    c.fillStyle='#d2ae7a';c.fillRect(260,141,182,63);text('Dirty dishes',269,180,'italic 29px Georgia','#674f3a');
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}

function illustratedFaces(group){
  const positions=[],uv=[],colors=[];
  function panel(name,a,b,c,d){
    const [x,y,w,h]=tiles[name],u0=(x+.7)/1024,u1=(x+w-.7)/1024,v0=1-(y+h-.7)/1280,v1=1-(y+.7)/1280;
    for(const p of [a,b,c,a,c,d]){
      positions.push(...p);
      if(name==='floor'){
        const pools=[[.91,-2.18],[1.98,1.76],[-2.6,2.31]].reduce((sum,[x,z])=>sum+Math.exp(-((p[0]-x)**2+(p[2]-z)**2)/1.22),0);
        colors.push(.90+.24*pools,.90+.17*pools,.90+.075*pools);
      }else colors.push(1,1,1);
    }
    uv.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);
  }
  function finish(){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:artSheet(),color:'#faf8f1',vertexColors:true,side:T.DoubleSide}));mesh.name='El Table · original chalk, mural, instant-photo board and lettering';group.add(mesh);
  }
  return {panel,finish};
}

export function buildElTable(group,b,profile,room){
  if(room.id!=='founders-hall-el-table')return null;
  const k=campusRoomKit(group,b,profile),{W,D,H}=k,art=illustratedFaces(group),rnd=seeded(1824);
  const cream='#e9e2cf',black='#333838',wood='#a86e42',silver='#b7b8ae';
  k.shell('#eee8d8','#c8b199','#f2ecda');
  for(let ix=0;ix<7;ix++)for(let iz=0;iz<6;iz++){
    const x=-W+2*W*ix/7,u=-W+2*W*(ix+1)/7,z=-D+2*D*iz/6,v=-D+2*D*(iz+1)/6;
    art.panel('floor',[x,.012,v],[u,.012,v],[u,.012,z],[x,.012,z]);
  }
  const corner=-.72,front=.10,back=-3.52,top=1.025,head=2.35;
  k.solid((-W+corner+.31)/2,(-D+front+.31)/2,W+corner+.31,D+front+.31);
  function board(name,ax,az,bx,bz,bottom,top){art.panel(name,[ax,bottom,az],[bx,bottom,bz],[bx,top,bz],[ax,top,az]);}
  art.panel('ceiling',[-W,H-.006,-D],[W,H-.006,-D],[W,H-.006,D],[-W,H-.006,D]);
  board('wall',-W+.057,-D,-W+.057,D,.17,H-.01);
  board('wall',W-.057,D,W-.057,-D,.17,H-.01);
  board('wall',-W,-D+.058,W,-D+.058,.17,H-.01);
  board('snapshots',W-.069,-.33,W-.069,2.30,1.08,2.30);
  board('service',-W+.075,.15,-W+.075,-2.93,1.05,2.30);
  function counter(x,z,w,d){
    b.box(x,top*.5,z,w,top-.022,d,'#efe8d2');b.box(x,top,z,w+.054,.065,d+.055,'#393b38');
    b.box(x,.063,z,w+.008,.092,d+.008,'#cec4ac');
  }
  counter((-W+corner)/2,front,W+corner,.54);counter(corner,(back+front)/2,.55,front-back);
  // Fine vertical beadboard on both public counter faces.
  for(let x=-W+.06;x<corner+.21;x+=.074)b.box(x,.54,front+.272,.009,.88,.008,'#d9d2b9');
  for(let z=back+.035;z<front+.19;z+=.074)b.box(corner+.278,.54,z,.008,.88,.009,'#d9d2b9');
  b.box((-W+corner)/2,(H+head)/2,front,W+corner+.42,H-head,.44,cream);
  b.box(corner,(H+head)/2,(front+back)/2,.48,H-head,front-back+.4,cream);
  b.box((-W+corner)/2,head-.019,front,W+corner+.45,.039,.47,'#dbd4bd');
  b.box(corner,head-.019,(front+back)/2,.50,.039,front-back+.4,'#ddd3b5');
  board('sign',-W+.06,front+.225,corner-.25,front+.225,head+.045,H-.025);
  function chalkPost(x,z,w){
    b.box(x,head/2,z,w,head,w,black);const h=w/2+.004;
    board('post',x-h,z+h,x+h,z+h,.08,head-.035);
    board('photos',x+h,z+h,x+h,z-h,.08,head-.035);
    board('photos',x+h,z-h,x-h,z-h,.08,head-.035);
  }
  chalkPost(corner,front,.42);chalkPost(corner,back,.39);
  // Notes and pinned slips on the front of the return beam. These marks are
  // original flourishes in the places where the photos show handwritten names.
  for(let i=0;i<13;i++){
    const z=back+.11+i*.26,y=head+.18+rnd()*.11,x=corner+.244;
    for(let n=0;n<3;n++){
      const u=z+n*.042,h=.02+rnd()*.06;
      k.face([x,y,u],[x,y+.012,u],[x,y+h+.012,u-.029],[x,y+h,u-.029],i%3?'#bd8b74':'#9da276');
    }
  }
  board('menu',-W+.18,-D+.073,-1.26,-D+.073,1.25,2.30);
  board('curtain',-.63,-D+.085,.52,-D+.085,.09,2.27);
  board('mural',.61,-D+.085,W-.13,-D+.085,.41,2.35);
  b.box(-W+.43,.56,-.92,.77,.92,1.79,'#c9ccc2');b.box(-W+.43,1.05,-.92,.81,.05,1.86,silver);
  b.box(-W+.40,1.079,-.75,.50,.024,.53,'#677b76');b.box(-W+.45,1.079,-1.42,.51,.024,.47,'#77948e');
  for(let i=0;i<6;i++)b.round(-W+.38,1.096+i*.017,-.47,.22,.015,.22,'#f0e7d3');
  for(let i=0;i<5;i++)b.box(-W+.5,1.158,-1.78+i*.066,.44,.17,.02,'#91a8a1',0,.10);
  b.box(-2.92,.50,-D+.40,2.83,.96,.66,'#dadbd1');b.box(-2.92,1.00,-D+.40,2.90,.058,.72,silver);
  for(let n=0;n<4;n++)b.box(-4.07+n*.59,.78,-D+.75,.13,.026,.04,'#737c77');
  // A white service refrigerator and glazed prep shelves behind the return.
  b.box(-2.17,1.09,-2.59,.81,2.13,.64,'#c3c6bd');b.box(-2.17,1.18,-2.248,.69,1.56,.04,'#637271');
  for(const y of [.56,.86,1.18,1.52]){
    b.box(-2.17,y,-2.21,.65,.034,.06,'#bdc6c2');
    for(let j=0;j<3;j++)b.round(-2.39+j*.19,y+.093,-2.199,.09,.15,.087,['#d1d2b7','#c9d6cb','#b9cbb7'][j]);
  }
  for(let i=0;i<3;i++){
    const z=-1.93+i*.34;
    b.round(corner,top+.052,z,.236,.065,.236,'#363d3b');b.round(corner,top+.254,z,.205,.35,.205,silver);
    b.round(corner,top+.45,z,.211,.075,.211,'#323c3c');b.box(corner-.033,top+.514,z,.093,.071,.088,'#3f4947');
    b.box(corner+.12,top+.19,z,.073,.054,.065,'#545b53');
  }
  // The photograph shows a second layer of stainless worktops and cold
  // storage behind the front counter. Wire shelves hold dishes and cartons.
  const rackX=-1.75,rackZ=-1.57;
  for(const x of [-.48,.48])for(const z of [-.22,.22])b.box(rackX+x,1.015,rackZ+z,.028,1.97,.028,'#b7c1bc');
  for(const y of [.26,.93,1.49,1.88]){
    b.box(rackX,y,rackZ,1.03,.035,.49,'#a3aca8');b.box(rackX,y+.034,rackZ+.239,1.01,.036,.025,'#cdd1c5');
  }
  for(let j=0;j<6;j++)b.round(rackX+.21,1.525+j*.014,rackZ+.04,.29,.015,.29,'#e4dec9');
  for(let j=0;j<4;j++){
    const x=rackX-.35+.17*j;
    b.box(x,1.995,rackZ+(j%2)*.04,.127,.19,.13,['#ded5bc','#c5d0b6','#e0bf96','#b6c5ba'][j]);
    b.box(x,1.99,rackZ+.076+(j%2)*.04,.096,.070,.009,['#82a38c','#a7b0a1','#c58f6d','#7c9a9b'][j]);
    b.round(x,.98,rackZ,.11,.065,.11,'#c2c7b9');
  }
  b.box(-2.87,.53,-1.86,1.04,1.00,.68,'#d9d9ca');b.box(-2.87,1.039,-1.86,1.12,.07,.72,silver);
  b.box(-2.83,1.12,-1.83,.57,.095,.46,'#6a716c');b.box(-2.83,1.232,-1.86,.55,.098,.43,'#aeb4ad',0,-.12);
  b.box(-2.83,1.231,-1.60,.39,.045,.045,'#434a46');
  b.box(-3.22,1.12,-1.76,.14,.13,.18,'#e7cfaa');b.box(-3.19,1.204,-1.79,.065,.04,.062,'#c27d68');
  const specials=[[-W+.82,-D+.079,.26,.50],[-2.04,-D+.080,.22,.47],[-3.12,-D+.078,.31,.30]];
  for(const [x,z,w,h] of specials)board('notes',x-w/2,z,x+w/2,z,1.05,1.05+h);
  b.box(-3.66,1.055,-3.45,.27,.019,.18,'#d6b387');
  for(let j=0;j<4;j++)b.box(-3.72+j*.041,1.142,-3.47,.032,.165,.11,['#c49c78','#e0ceb1','#c8b889','#b59b79'][j]);
  // Plate stacks, a covered sandwich tray and the café's register.
  for(let j=0;j<6;j++)b.round(corner,top+.046+j*.017,-.65,.26,.015,.26,'#efe9d8');
  b.box(corner,top+.07,-2.71,.37,.07,.47,'#b7b5a7');b.box(corner,top+.15,-2.71,.33,.13,.42,'#e4e2ce');
  b.box(-2.25,top+.07,front,.48,.11,.29,'#595b55');b.box(-2.25,top+.19,front-.015,.34,.19,.085,'#444d4c',0,-.24);
  b.box(-1.54,top+.15,front,.21,.22,.15,'#d2d3c6');b.box(-1.54,top+.28,front,.15,.054,.13,'#eeeee4');
  for(let i=0;i<5;i++)b.round(-3.55+i*.122,top+.11,front-.05,.103,.16,.103,['#c8d7cd','#a7c6be','#d6ccc2'][i%3]);
  for(let i=0;i<4;i++){
    const x=-1.46-i*.125;
    b.round(x,top+.12,front-.06,.095,.17,.095,['#9eaa74','#b58469','#cbc3a1','#b88a72'][i]);
    b.round(x,top+.221,front-.06,.096,.034,.097,'#c1c2b7');
  }
  b.box(corner+.003,top+.19,-3.13,.31,.32,.29,'#5e625d');b.box(corner+.032,top+.40,-3.13,.19,.11,.24,'#dddccb');
  board('notes',-W+.09,-D+2.38,-W+.09,-D+2.91,1.25,1.77);
  const pale=['#bea882','#c9bb9e'];
  function pendant(x,z,y,r){
    b.round(x,H-.036,z,.21,.085,.21,'#b09e76');b.round(x,(H+y)/2,z,.033,H-y,.033,'#8b806c');
    const profile=[[0,.025],[.60*r,0],[.75*r,-.047],[.82*r,-.115],[r,-.165],[.91*r,-.217],[.57*r,-.258],[0,-.267]];
    for(let i=1;i<profile.length;i++)for(let j=0;j<14;j++){
      const a=j*Math.PI/7,b=(j+1)*Math.PI/7,point=(t,row)=>[x+row[0]*Math.cos(t),y+row[1],z+row[0]*Math.sin(t)];
      k.face(point(a,profile[i-1]),point(b,profile[i-1]),point(b,profile[i]),point(a,profile[i]),i===1?pale[0]:i<5?'#fff6dc':'#e8e0c7');
    }
  }
  pendant(.91,-2.18,2.58,.26);pendant(1.98,1.76,2.60,.24);pendant(-2.6,2.31,2.62,.19);
  for(const [x,z] of [[.91,-2.18],[1.98,1.76]]){
    const light=new T.PointLight('#fff0cb',2.1,4.0,2);light.position.set(x,2.31,z);group.add(light);
  }
  k.strip(-2.54,-1.40,1.31,.16,H-.06);
  const flagInk=['#e9d6a9','#e3b140','#ce594e','#397b6e','#386a96','#eee6cf','#4493a1'];
  const patterns=[['v','#46916c','#f6eed5','#df9154'],['h','#c9594b','#f5eedc','#499465'],['v','#38699b','#f4efd9','#cd594c'],['h','#ebae52','#eee7d5','#528f68'],['v','#529365','#f3ecd6','#c75547'],['h','#7aaab5','#f5f1dc','#7aaab5']];
  function flagRail(ax,az,bx,bz,n,phase){
    const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,angle=Math.atan2(-dz,dx);
    b.box((ax+bx)/2,2.29,(az+bz)/2,L,.046,.044,'#b68d56',angle);
    for(const t of [.17,.77])b.box(ax+dx*t,(H+2.30)/2,az+dz*t,.014,H-2.30,.014,'#8a856c');
    for(let i=0;i<n;i++){
      const t=(i+.47)/n,base=2.269-.046*Math.sin(t*Math.PI),x=ax+dx*t,z=az+dz*t;
      const f=patterns[(i+phase)%patterns.length],w=Math.min(.256,L/n*.81),h=.28+rnd()*.105;
      const point=(u,v)=>[x+ux*(u-.5)*w+uz*v*.046,base-v*h-(u-.5)*.025,z+uz*(u-.5)*w-ux*v*.046];
      for(let stripe=0;stripe<3;stripe++){
        const a=stripe/3,b=(stripe+1)/3,p=f[0]==='v'?[point(a,0),point(b,0),point(b,1),point(a,1)]:[point(0,a),point(1,a),point(1,b),point(0,b)];
        k.face(...p,f[stripe+1]);
      }
      if(i%5===1){const u=.5,v=.5,r=.10;k.face(point(u-r,v),point(u,v-r),point(u+r,v),point(u,v+r),flagInk[4]);}
    }
  }
  flagRail(-W+.18,front-.38,corner,front-.38,11,1);flagRail(corner-.38,front-.15,corner-.38,back+.09,12,0);
  flagRail(-W+.38,-1.48,-1.26,-2.70,11,3);
  // A loop of warm pin lights is visible behind the flag strings.
  const span=3.09;
  for(let i=0;i<16;i++){
    const x=-W+.30+span*i/16,next=x+span/16,y=2.46-.18*Math.sin(i*Math.PI/16),ny=2.46-.18*Math.sin((i+1)*Math.PI/16),z=-2.85;
    k.face([x,y-.006,z],[next,ny-.006,z],[next,ny+.006,z],[x,y+.006,z],'#c9bda1');
    if(i%2===0)b.round(x,y-.029,z,.033,.049,.033,'#ffedbf');
  }
  // Separate raised slats keep the chair backs and the paths between small
  // tables easy to recognize from the normal standing viewpoint.
  function chair(x,z,angle){
    const c=Math.cos(angle),s=Math.sin(angle),at=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
    function part(u,y,v,w,h,d,col){const [px,pz]=at(u,v);b.box(px,y,pz,w,h,d,col,angle);}
    part(0,.45,0,.43,.058,.42,wood);part(0,.91,.205,.47,.11,.05,'#9b613d');
    for(const u of [-.185,.185]){part(u,.45,.18,.043,.90,.045,wood);part(u,.225,-.164,.047,.45,.047,wood);}
    for(const u of [-.102,0,.102])part(u,.695,.194,.033,.365,.034,'#b0794d');
    k.solid(x,z,.46,.47);
  }
  const tables=[[-3.30,2.29],[-1.44,2.89],[2.70,1.58],[2.64,-1.02],[2.75,-2.96]];
  for(const [i,[x,z]] of tables.entries()){
    k.table(x,z,.89,.77,.75,false,i%2?'#aa7851':'#ad805b');
    for(const side of [-1,1])chair(x+.10*side,z+side*.58,side===1?0:Math.PI);
    if(i%2===0){b.round(x+.17,.803,z,.093,.095,.093,i%4?'#a6b7a2':'#e6dfcb');b.round(x-.14,.801,z+.10,.19,.018,.19,'#dcded3');}
  }
  art.finish();return k.finish();
}
