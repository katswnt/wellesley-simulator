import * as T from './vendor/three.module.min.js';
import {addSurface} from './campus-room-surfaces.js';

// Tufted leather and warm stained woods from the alum’s parlor photographs.
// The table, lamp and book details are original; no photographed people or
// personal items appear in the model.
export function furnishTzeParlor(k,group){
  const {b,W,D}=k,leatherFaces=[],leatherUV=[];
  function tuftedPanel(points,repeats){
    for(const [i,u,v] of [[0,0,0],[1,1,0],[2,1,1],[0,0,0],[2,1,1],[3,0,1]]){
      leatherFaces.push(...points[i]);leatherUV.push(u*repeats,v);
    }
  }
  function sofa(x,z,w,angle,leather){
    const at=k.faceOnWall(x,z,angle);
    const box=(u,y,v,ww,h,d,col)=>b.box(...at(u,y,v),ww,h,d,col,angle);
    const roll=(u,y,v,ww,h,d,col,rx=0,rz=0)=>b.round(...at(u,y,v),ww,h,d,col,angle,rx,rz);
    const piping='#472b22',dark='#42271e';
    box(0,.265,0,w-.08,.30,.86,dark);box(0,.36,-.01,w-.13,.16,.84,leather);
    for(const sx of [-1,1])for(const sz of [-1,1])box(sx*(w/2-.18),.088,sz*.29,.105,.16,.105,'#442e21');
    const n=w>1.35?3:1,sw=(w-.39)/n;
    for(let i=0;i<n;i++){
      const u=(i+.5)*sw-(w-.39)/2;
      box(u,.458,.05,sw-.018,.14,.63,leather);box(u,.442,.366,sw-.03,.018,.011,piping);
    }
    box(0,.644,-.322,w-.12,.43,.23,leather);
    roll(0,.843,-.31,.27,w-.12,.32,leather,0,Math.PI/2);
    for(const side of [-1,1]){
      const u=side*(w/2-.118);
      box(u,.582,.035,.21,.36,.76,leather);
      roll(u,.719,.036,.237,.83,.232,leather,Math.PI/2);
      roll(u,.707,.455,.202,.043,.200,'#5f3528',Math.PI/2);
      roll(u,.709,.48,.155,.018,.144,leather,Math.PI/2);
    }
    for(const face of [-.442,-.197]){
      const ww=w/2-.13;
      tuftedPanel([at(-ww,.49,face),at(ww,.49,face),at(ww,.823,face),at(-ww,.823,face)],w/.64);
    }
    const tuftCount=Math.floor(w/.23);
    for(let row=0;row<2;row++)for(let i=0;i<tuftCount;i++){
      const u=(i-(tuftCount-1)/2)*.211+row*.082;
      if(Math.abs(u)>w/2-.24)continue;
      const y=.630+row*.117;box(u,y,-.196,.027,.025,.014,piping);
      for(const side of [-1,1])b.box(...at(u+side*.039,y+.038,-.197),.008,.105,.008,'#654134',angle,0,side*.69);
    }
    const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
    k.solid(x,z,c*w+s*.92,s*w+c*.92);
  }
  function tea(x,z,w=.95){
    b.round(x,.478,z,w,.067,w*.82,'#6a4530');b.round(x,.44,z,w*.94,.057,w*.78,'#6c4a32');
    for(const dx of [-1,1])for(const dz of [-1,1])b.box(x+dx*w*.275,.219,z+dz*w*.21,.06,.43,.06,'#654831');
    k.solid(x,z,w,w*.82);
  }
  function endTable(x,z,w=.59){
    b.box(x,.64,z,w,.06,w,'#80553b');b.box(x,.57,z,w-.08,.11,w-.1,'#6a4733');
    for(const dx of [-1,1])for(const dz of [-1,1])b.box(x+dx*w*.36,.31,z+dz*w*.36,.049,.62,.049,'#644532');
    b.box(x,.17,z,w-.1,.035,w-.10,'#75513a');k.solid(x,z,w,w);
  }
  for(const z of [-2.78,.75]){
    sofa(-2.02,z,1.95,Math.PI/2,z<0?'#503327':'#653629');
    sofa(.92,z,2.00,-Math.PI/2,z<0?'#59382b':'#552b22');
    tea(-.55,z+.11);endTable(1.02,z+1.32,.48);
  }
  sofa(-2.85,-5.22,.99,.60,'#56352a');endTable(-3.63,-4.90,.55);
  const wall=-D+.14;
  for(const x of [-2.34,2.81]){
    b.box(x,1.14,wall,1.28,2.27,.16,'#3d2d24');
    for(const s of [-1,1])b.box(x+s*.645,1.15,wall+.12,.068,2.32,.27,'#674c37');
    for(let r=0;r<4;r++)b.box(x,.27+r*.52,wall+.15,1.25,.047,.33,'#775237');
    for(let j=0;j<26;j++){
      const row=Math.floor(j/8),i=j%8;if((j+row)%7===0)continue;
      const high=.18+.14*(.5+.5*Math.cos(j*4)),ww=.051+.046*(.5+.5*Math.sin(3*j));
      b.box(x-.49+i*.123,.297+row*.52+high/2,wall+.19,ww,high,.17,['#63573e','#78513e','#767865','#685b66','#92744b'][j%5],0,0,(j%3-1)*.05);
    }k.solid(x,wall+.13,1.35,.37);
  }
  // Beveled, gilt-stained tripartite mirror above the far-end mantel.
  const y=2.14,mx=.17,mw=2.00;
  b.box(mx,y,wall+.09,mw,.75,.095,'#584234');
  b.box(mx,y,wall+.159,mw-.08,.65,.040,'#b89a64');
  for(const [u,ww] of [[-.69,.46],[0,.82],[.69,.46]]){
    b.box(mx+u,y,wall+.19,ww,.54,.029,'#73817b');
    const pt=(dx,dy)=>[mx+u+dx,y+dy,wall+.208];
    k.face(pt(-ww/2,.085),pt(ww/2,.085),pt(ww/2,.24),pt(-ww/2,.24),'#9a9b89');
    k.face(pt(-ww/2,-.20),pt(-.03,-.20),pt(.13,.22),pt(.05,.22),'#9ba29b');
  }
  for(const side of [-1,1]){
    b.box(mx+side*.943,y,wall+.20,.056,.73,.04,'#bc9865');
    b.box(mx+side*.51,y,wall+.20,.045,.71,.037,'#ac8c5d');
    b.box(mx+side*1.37,y-.04,wall+.13,.10,.22,.10,'#8e7451');
    for(const du of [-.09,.09]){b.round(mx+side*1.37+du,y+.017,wall+.23,.042,.13,.042,'#e8ce99');b.round(mx+side*1.37+du,y+.105,wall+.23,.04,.065,.04,'#fff1c7');}
  }
  b.box(W-.11,.48,-2.8,.18,.74,1.16,'#b9b1a1');
  for(let j=0;j<13;j++)b.box(W-.21,.47,-3.32+j*.081,.056,.74,.032,'#d1c8b6');
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=112;
  const paint=canvas.getContext('2d');paint.fillStyle='#57332c';paint.fillRect(0,0,192,112);
  for(const y of [0,56,112])for(let x=-48;x<240;x+=96){
    const u=x+(y===56?48:0);
    const glow=paint.createRadialGradient(u+6,y-2,1,u,y,42);
    glow.addColorStop(0,'#271b19');glow.addColorStop(.24,'#432522');glow.addColorStop(.67,'#694239');glow.addColorStop(1,'#57332c');
    paint.fillStyle=glow;paint.fillRect(u-42,y-42,84,84);
    for(const dx of [-1,1])for(const dy of [-1,1]){
      paint.strokeStyle='#412721';paint.lineWidth=1.5;paint.beginPath();paint.moveTo(u,y);paint.quadraticCurveTo(u+dx*15,y+dy*9,u+dx*34,y+dy*19);paint.stroke();
    }
    paint.fillStyle='#2d201d';paint.beginPath();paint.ellipse(u,y,2.5,1.8,0,0,2*Math.PI);paint.fill();
  }
  const upholstery=new T.CanvasTexture(canvas);upholstery.colorSpace=T.SRGBColorSpace;upholstery.wrapS=T.RepeatWrapping;
  addSurface(group,'TZE · button-tufted leather backs',leatherFaces,leatherUV,new T.MeshLambertMaterial({map:upholstery,side:T.DoubleSide}));
  const lx=2.09,lz=-5.95;b.round(lx,.06,lz,.39,.07,.39,'#695a45');
  b.round(lx,.73,lz,.038,1.36,.038,'#705e48');b.round(lx,1.38,lz,.42,.24,.42,'#dfcba7');k.solid(lx,lz,.40,.40);
}
