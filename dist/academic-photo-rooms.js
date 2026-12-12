// Original studies of spaces shown in visitor and College photographs.
// The furniture and window reveals have depth so the view changes while walking.
import * as T from './vendor/three.module.min.js';
import {specialCollections} from './clapp-special-collections.js';
import {campusRoomKit} from './campus-room-kit.js';
import {seeded} from './landscape-kit.js';
import {timberFloor} from './campus-room-surfaces.js';

function art(w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;return map;
}
function panel(group,name,x,y,z,w,h,map,yaw=0,floor=false){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.45}));
  mesh.name=name;mesh.position.set(x,y,z);mesh.rotation.set(floor?-Math.PI/2:0,yaw,0,'YXZ');group.add(mesh);
}
function rod(b,a,end,width,color){
  const v=new T.Vector3(end[0]-a[0],end[1]-a[1],end[2]-a[2]);
  const len=v.length(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  const r=new T.Euler().setFromQuaternion(q,'YXZ');
  b.box((a[0]+end[0])/2,(a[1]+end[1])/2,(a[2]+end[2])/2,width,len,width,color,r.y,r.x,r.z);
}
function outlook(c,w,h,brick){
  const rand=seeded(brick?5844:904),sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#c7e4f1');sky.addColorStop(.65,'#edf0cb');sky.addColorStop(1,'#93a783');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  if(brick){
    const left=w*.41,top=h*.05;c.fillStyle='#a16d5c';c.fillRect(left,top,w,h);
    for(let row=0;row<38;row++)for(let col=-1;col<32;col++){
      const x=left+(col+(row%2)*.5)*16;if(x<left)continue;
      c.fillStyle=['#b47a60','#9d6959','#c48d72','#b38373'][Math.floor(rand()*4)];
      c.fillRect(x,top+row*8,15,7);
    }
    for(let y=top+9;y<h;y+=h*.49){
      c.fillStyle='#d8c9b2';c.fillRect(left,y,w,7);
      for(let x=left+17;x<w;x+=w*.114){
        c.fillStyle='#e4d8c5';c.fillRect(x,y+11,w*.067,h*.35);c.fillStyle='#758489';
        c.fillRect(x+3,y+15,w*.067-6,h*.35-8);c.fillStyle='#cbd3c6';
        c.fillRect(x+w*.033,y+13,2,h*.34);c.fillRect(x+3,y+h*.17,w*.062,2);
      }
    }
  }
  const ground=c.createLinearGradient(0,h*.61,0,h);ground.addColorStop(0,'#98a279');ground.addColorStop(.31,'#7c9266');ground.addColorStop(1,'#475948');
  c.fillStyle=ground;c.fillRect(0,h*.72,brick?w*.41:w,h*.28);
  for(let i=0;i<2400;i++){
    const x=rand()*(brick?w*.41:w),y=h*(.45+rand()*.56),size=1+rand()*5;
    c.fillStyle=['#879d77','#91a678','#648064','#697d54','#6e8763'][i%5];c.fillRect(x,y,size,size*.68);
  }
  const colors=['#426347','#53794c','#698f51','#779c5a','#9aac67','#acbf77','#bed08a'];
  function branch(x,y,len,ang,r,level){
    const dx=Math.cos(ang)*len,dy=Math.sin(ang)*len,u=x+dx,v=y+dy;
    c.strokeStyle=level>2?'#62665b':'#798066';c.lineWidth=r;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*.35+2,y+dy*.61,u,v);c.stroke();
    if(level>0){
      branch(u,v,len*(.59+rand()*.19),ang-.32-rand()*.35,r*.63,level-1);
      branch(u,v,len*(.59+rand()*.23),ang+.26+rand()*.36,r*.66,level-1);
    }
    if(level<3)for(let i=0;i<34;i++){
      c.fillStyle=colors[Math.floor(rand()*7)];c.beginPath();
      c.ellipse(u+(rand()-.5)*37,v+(rand()-.5)*29,1+rand()*4,1.2+rand()*2.3,rand()*3,0,2*Math.PI);c.fill();
    }
  }
  const count=brick?8:22;
  for(let i=0;i<count;i++){
    const x=brick?(i===7?w*.98:rand()*w*.46):rand()*w;
    branch(x,h*(1.01+.59*rand()),h*(.29+.20*rand()),-1.58+(rand()-.5)*.80,3+rand()*7,5);
  }
}
function rug(c,w,h){
  const rand=seeded(184),blue='#34475a',cream='#cfb397',red='#955b4f';
  function diamond(x,y,a,b,color){
    c.fillStyle=color;c.beginPath();c.moveTo(x-a,y);c.lineTo(x,y-b);c.lineTo(x+a,y);c.lineTo(x,y+b);c.closePath();c.fill();
  }
  for(const [inset,col] of [[0,cream],[4,blue],[9,red],[19,cream],[23,blue],[27,red]]){
    c.fillStyle=col;c.fillRect(inset,inset,w-2*inset,h-2*inset);
  }
  for(let i=8;i<w-7;i+=13)for(const y of [14,h-14])diamond(i,y,5,4,cream);
  for(let j=15;j<h-12;j+=14)for(const x of [14,w-14])diamond(x,j,4,5,cream);
  for(let j=34;j<h-27;j+=17)for(let i=34+(j%2)*7;i<w-27;i+=17){
    diamond(i,j,5,6,blue);diamond(i,j,2,3,cream);
  }
  diamond(w*.5,h*.5,w*.31,h*.27,cream);diamond(w*.5,h*.5,w*.29,h*.25,blue);
  for(let j=0;j<38;j++){
    const a=j*2*Math.PI/38;diamond(w/2+Math.cos(a)*w*.17,h/2+Math.sin(a)*h*.13,4,5,'#aa826c');
  }
  const shade=c.createRadialGradient(w*.52,h*.51,12,w*.49,h*.51,w*.46);
  shade.addColorStop(0,'#28212e55');shade.addColorStop(.65,'#28212e23');shade.addColorStop(1,'#28212e00');
  c.save();c.translate(0,-h*.29);c.scale(1,1.58);c.fillStyle=shade;c.fillRect(0,0,w,h);c.restore();
  for(let i=0;i<2500;i++){c.fillStyle=rand()>.5?'#eee2bf30':'#34242e25';c.fillRect(rand()*w,rand()*h,1,2);}
}
function marble(group,x,y,z,w,h,side=false,dark=false){
  const colors=dark?['#ae9478','#b49b7d','#a58d76','#bca385','#ac957d']:['#d1c7b5','#d9cebe','#c9c1b1','#d6cdbd','#cec4b5'];
  const map=art(Math.ceil(w*112),Math.ceil(h*112),(c,width,height)=>{
    const rand=seeded(932),rowH=height/Math.ceil(h/.47);c.fillStyle=dark?'#786854':'#aa9e8f';c.fillRect(0,0,width,height);
    for(let row=0;row<height;row+=rowH){
      for(let left=0;left<width;){
        const block=(.57+rand()*.50)*112; c.fillStyle=colors[Math.floor(rand()*colors.length)];
        c.fillRect(left+1,row+1,block-1.5,rowH-1.4);
        const shade=c.createLinearGradient(left,row,left+block*.24,row+rowH);
        shade.addColorStop(0,'#fff8df19');shade.addColorStop(.68,'#eadccc08');shade.addColorStop(1,'#5e504718');
        c.fillStyle=shade;c.fillRect(left+1,row+1,block-1.5,rowH-1.4);
        left+=block;
      }
    }
    for(let i=0;i<width*height*.045;i++){
      c.fillStyle=rand()>.48?'#fff4d412':'#4438310e';c.fillRect(rand()*width,rand()*height,rand()*1.9+.5,rand()*2.7+.5);
    }
  });
  panel(group,'Coursed stone wall',x,y+h/2,z,w,h,map,side?Math.PI/2:0);
}
function concrete(c,w,h){
  const rand=seeded(205),g=c.createLinearGradient(0,0,w,h*.15);
  g.addColorStop(0,'#a49d91');g.addColorStop(.47,'#b4ada1');g.addColorStop(1,'#c5c0ad');c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<11000;i++){c.fillStyle=i%2?'#dedbcd18':'#5a5b5812';c.fillRect(rand()*w,rand()*h,1+rand()*2,1.4);}
  // Soft oblique daylight from the glazed wall falls across the polished slab.
  for(let i=-1;i<10;i++){
    const y=i*h*.115;c.fillStyle='#fff7e223';c.beginPath();c.moveTo(w,y);c.lineTo(w,y+h*.092);
    c.lineTo(w*.11,y+h*.014);c.lineTo(w*.11,y-h*.036);c.closePath();c.fill();
  }
}
function corridor(group,k){
  const {b,W,D,H}=k;
  k.shell('#b9b4a9','#aaa698','#34373b',true);
  panel(group,'Polished concrete with daylight',0,0,0,2*W,2*D,art(200,650,concrete),0,true);
  marble(group,-W+.08,0,0,2*D,H,true);
  b.box(-W+.18,H-.48,0,.34,.94,2*D,'#44464a');
  b.box(-W+.14,2.52,-1,.36,.13,6.1,'#e4d9c8');
  const trees=art(840,320,(c,w,h)=>outlook(c,w,h,false));
  panel(group,'Woodland along the glass link',W-.095,1.76,0,2*D,3.45,trees,-Math.PI/2);
  panel(group,'Trees at end of passage',0,1.47,-D+.088,2.15,2.88,trees);
  for(let z=-D;z<D+.01;z+=1.3)b.box(W-.15,H*.49,z,.10,H*.98,.043,'#474b4c');
  b.box(W-.15,2.45,0,.10,.052,2*D,'#4f5453');
  for(const x of [-1.10,.28,1.09])b.box(x,1.5,-D+.14,.06,3,.12,'#484944');
  for(const z of [-3.9,1.6])b.round(W-.24,H/2,z,.20,H,.20,'#bdbeb5');
  for(let j=0;j<5;j++){
    const z=-5+j*2.45;b.round(0,H-.028,z,.21,.035,.21,'#efe3c6');
    b.box(0,H-.06,z+.78,.21,.11,.46,'#979b98');b.box(0,H-.124,z+.78,.15,.018,.36,'#fbf6dc');
  }
  for(const [x,z] of [[-.78,3.63],[.67,2.12]]){
    b.box(x,.012,z,1.13,.019,1.54,'#353939');
    for(let n=0;n<25;n++)b.box(x-.535+n*.045,.023,z,.011,.003,1.49,'#414444');
  }
  for(let z=-5;z<D;z+=2.18)b.box(0,.006,z,2*W,.006,.011,'#89867e');
  for(const z of [-3.2,-1.8,-.4]){
    b.box(-W+.146,1.50,z,.04,.81,.66,'#a59c89');b.box(-W+.183,1.50,z,.035,.73,.59,'#e5d9c5');
  }
  return k.finish();
}
function mantel(k){
  const {b,W}=k,face=-W+.26;
  b.box(face,1.33,-.52,.43,2.66,1.9,'#a47351');
  b.box(face+.23,1.82,-.52,.035,.52,.87,'#5d493a');
  for(let row=0;row<22;row++)for(let i=0;i<8;i++){
    const z=-1.435+i*.237+(row%2)*.10;if(z>.40)continue;
    b.box(face+.218,.06+row*.116,z,.019,.109,.224,['#bc8864','#c8936d','#b9815e'][(i+row)%3]);
  }
  b.box(face+.245,.43,-.52,.025,.76,.90,'#3a312b');
  b.box(face+.29,1.15,-.52,.27,.10,1.94,'#625044');b.box(face+.29,.052,-.52,.55,.10,1.30,'#8c7e6a');
}
function seminar(group,k){
  const {b,W,D,H}=k;
  k.shell('#c7774c','#514737','#c0c2b7',true);timberFloor(group,2*W,2*D,'#53483f');
  const carpet=art(256,384,rug);panel(group,'Woven seminar rug',0,.013,.05,3.66,5.6,carpet,0,true);
  for(let x=-W+.25;x<W;x+=.73)b.box(x,H-.09,0,.12,.18,2*D,'#f2eadb');
  for(let z=-D+.7;z<D;z+=2.55)b.box(0,H-.21,z,2*W,.20,.15,'#eee7d8');
  k.table(0,-.05,1.58,3.55,.757,false,'#ac754c');
  function chair(x,z,angle){
    const f=k.faceOnWall(x,z,angle),wood='#403733';
    b.round(x,.44,z,.40,.065,.43,wood,angle);
    for(const u of [-.14,.14])for(const v of [-.14,.14])rod(b,f(u*1.18,.026,v*1.18),f(u,.43,v),.033,wood);
    let prev=f(-.195,.46,.165);
    for(let j=0;j<=14;j++){
      const a=Math.PI*j/14,point=f(-.195*Math.cos(a),.664+.22*Math.sin(a),.18+.022*Math.sin(a));
      rod(b,prev,point,.032,wood);prev=point;
    }
    rod(b,prev,f(.195,.46,.165),.032,wood);k.solid(x,z,.40,.43);
  }
  for(const sign of [-1,1]){
    for(let z=-1.36;z<=1.4;z+=.89)chair(sign*1.06,z,sign*Math.PI/2);
    for(const x of [-.39,.39])chair(x,sign*2.04,sign===1?0:Math.PI);
  }
  for(let x of [-2.28,2.28]){
    b.box(x,.57,-D+.25,1.76,1.14,.40,'#565346');k.solid(x,-D+.27,1.82,.52);
    for(let r=0;r<=3;r++)b.box(x,.09+r*.335,-D+.30,1.82,.055,.48,'#e3dccc');
    for(const xoff of [-.86,0,.86])b.box(x+xoff,.57,-D+.29,.06,1.14,.45,'#e8e2d5');
    const rand=seeded(Math.round(300+x));const inks=['#34414b','#c5ba94','#58605e','#6d584c','#c7c6b6','#7f4f49'];
    for(let r=0;r<3;r++)for(let i=0;i<23;i++){
      if(i===11||rand()<.1)continue;const h=.16+rand()*.14,xx=x-.78+i*.070,z=-D+.48;
      b.box(xx,.127+r*.335+h/2,z,.048,h,.09,inks[Math.floor(rand()*6)],0,0,(rand()-.5)*.1);
      b.box(xx,.154+r*.335,z+.046,.037,.011,.01,'#dfd5b7');
    }
  }
  b.box(0,1.07,-D+.065,.99,2.14,.06,'#93968b');
  for(const sign of [-1,1])b.box(sign*.52,1.11,-D+.12,.086,2.22,.12,'#f5ebd8');
  b.box(0,2.19,-D+.12,1.14,.09,.12,'#f5ebd8');
  b.box(-.35,1.02,-D+.36,.69,2.04,.065,'#e6dfd1',.74);
  b.box(-2.19,1.80,-D+.077,1.32,.51,.06,'#413930');
  const painting=art(260,82,(c,w,h)=>{c.fillStyle='#a6a6ab';c.fillRect(0,0,w,h);for(let j=0;j<8;j++){c.fillStyle=['#9d9098','#9b7e75','#8a675e','#7d605a'][j%4];c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=3)c.lineTo(x,30+j*5+7*Math.sin(x*.022+j*.65)+3*Math.sin(x*.065+j));c.lineTo(w,h);c.fill();}});
  panel(group,'Framed landscape',-2.19,1.80,-D+.115,1.25,.44,painting);
  for(const z of [-2.1,-.34,1.47])k.window(W-.02,z,-Math.PI/2,1.44,.85,2.04,2);
  mantel(k);k.solid(-W+.33,-.52,.64,1.94);k.sofa(W-.78,-1.9,.89,'#45576a',-Math.PI/2);b.round(W-1.16,.30,-1.02,.64,.12,.48,'#536579');
  for(let z=-2;z<=2;z+=1.34){
    b.round(0,H-.22,z,.058,.43,.058,'#303438');
    for(const x of [-.23,.23])b.round(x,H-.66,z,.125,.42,.125,'#f5f0df');
    for(let j=0;j<3;j++)b.box(0,H-.71-j*.076,z,.53-j*.05,.028,.065,'#34383c');
  }
  b.round(0,.85,0,.19,.12,.19,'#8b978a');
  for(let j=0;j<13;j++){const a=j*2.4;rod(b,[0,.92,0],[.185*Math.sin(a),.98+.09*Math.cos(a*3),.18*Math.cos(a)],.023,'#738650');}
  return k.finish();
}
function entry(group,k){
  const {b,W,D,H}=k,glass=-D+.13,x=-.42;
  k.shell('#9d896f','#aa9b87','#b29d82');
  marble(group,0,0,-D+.068,2*W,H,false,true);
  for(const side of [-1,1])marble(group,side*(W-.072),0,0,2*D,H,true,true);
  const image=art(192,512,(c,w,h)=>{
    c.save();c.scale(w/168,h/400);c.translate(-70,0);outlook(c,570,400,true);c.restore();
    // Foiled cusps frame a small leaded shield. The original design is an
    // interpretation of the ornament visible through the open lower sash.
    const sky=c.createLinearGradient(0,0,0,204);sky.addColorStop(0,'#d6ebdd9c');sky.addColorStop(.8,'#d7eddf8c');sky.addColorStop(1,'#d7eddf00');c.fillStyle=sky;c.fillRect(0,0,w,204);
    c.fillStyle='#6d6153';c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,135);
    c.bezierCurveTo(161,134,154,115,151,101);c.bezierCurveTo(140,112,134,104,139,90);
    c.quadraticCurveTo(105,57,97,26);c.quadraticCurveTo(86,60,50,91);
    c.bezierCurveTo(56,108,46,114,39,102);c.quadraticCurveTo(31,127,0,139);c.closePath();c.fill();
    c.strokeStyle='#343d39';c.lineWidth=3.6;
    const path=pts=>{c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.stroke();};
    for(const s of [-1,1]){
      path([[96,57],[96+s*12,78],[96+s*24,94],[96+s*21,104],[96+s*35,111],[96+s*42,102],[96+s*55,119],[96+s*50,132],[96+s*68,135],[96+s*78,126],[96+s*96,145]]);
      path([[96,108],[96+s*29,113],[96+s*28,152],[96+s*24,168],[96,183]]);
      path([[96,119],[96+s*21,123],[96+s*18,153],[96,165]]);
      path([[96,171],[96+s*15,158],[96+s*14,131],[96,130]]);
    }
    path([[96,106],[96,76],[96,61]]);path([[96,158],[96,132]]);path([[67,120],[121,119]]);
    c.lineWidth=5;path([[0,193],[192,193]]);
  });
  const bottom=.72,top=3.69,height=top-bottom,w=.88;
  panel(group,'Pointed tracery and glazed garden view',x,(top+bottom)/2,glass,w,height,image);
  for(const side of [-1,1]){
    b.box(x+side*.53,1.95,glass+.11,.18,2.64,.29,'#897965');
    b.box(x+side*.63,1.98,glass+.17,.084,2.70,.35,'#ac9678');
    for(let j=0;j<12;j++){
      const point=t=>[x+side*(.51*(1-t*t)),3.17+.65*t,glass+.11];
      rod(b,point(j/12),point((j+1)/12),.13,'#8f7b63');
    }
  }
  b.box(x,.695,glass+.18,1.23,.11,.53,'#ae9c82',0,.105);
  // Hinged on the left, the lower casement projects into the room. Its
  // narrow frame crosses the stationary view at a different angle as one walks.
  const frame='#383d3c',angle=.47;
  const sash=(u,y)=>[x-.44+u*Math.cos(angle),y,glass+.07+u*Math.sin(angle)];
  for(let j=0;j<4;j++){
    const u=.87*j/3;rod(b,sash(u,.79),sash(u,2.59),j===0||j===3?.034:.013,frame);
  }
  for(let j=0;j<=5;j++){
    const y=.79+1.80*j/5;rod(b,sash(0,y),sash(.87,y),j===0||j===5?.038:.016,frame);
  }
  rod(b,sash(.70,.79),[x+.30,.75,glass+.055],.024,frame);
  const sx=x+1.1;b.box(sx,1.26,glass+.085,.19,.35,.16,'#e7e0d2');
  b.box(sx,1.27,glass+.17,.083,.14,.014,'#514e48');b.box(sx,1.57,glass+.01,.22,.15,.012,'#e0d6c6');
  // A portion of the adjacent molded door arch appears at right in the view.
  for(let i=0;i<3;i++){
    const xx=W-.32-i*.112;b.box(xx,1.17,glass+.13+i*.03,.09,2.34,.24,'#b49d7c');
    for(let j=0;j<11;j++){
      const pt=t=>[xx+.65*(1-Math.cos(t)),2.33+.98*Math.sin(t),glass+.13+i*.03];
      rod(b,pt(j*.105),pt((j+1)*.105),.105,'#b49d7c');
    }
  }
  return k.finish();
}
function classroom(group,k){
  const {b,W,D,H}=k,front=-D+.085,windowW=1.00,span=5.82,sill=.89,top=3.39;
  k.shell('#e6ce9e','#737168','#e1daca');
  const view=art(960,360,(c,w,h)=>outlook(c,w,h,true));
  panel(group,'Leafy brick court beyond five windows',0,(sill+top)/2,front,span,top-sill,view);
  b.box(0,sill-.05,front+.13,span+.24,.10,.33,'#cec2a6');
  b.box(0,.36,front+.13,span+.30,.26,.21,'#c2ad89');
  b.box(0,top+.1,front+.06,span+.10,.2,.15,'#847566');
  function archedFill(x,stone,metal){
    for(let j=0;j<13;j++){
      const l=-.5+j/13,r=l+1/13;
      const edge=t=>top-.36+.36*Math.sqrt(Math.max(0,1-4*t*t));
      k.face([x+l,edge(l),front+.08],[x+r,edge(r),front+.08],[x+r,top+.017,front+.08],[x+l,top+.017,front+.08],stone);
      rod(b,[x+l,edge(l),front+.111],[x+r,edge(r),front+.111],.030,metal);
    }
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*1.166,edge='#454742';
    archedFill(x,'#897761',edge);
    for(const side of [-1,1])b.box(x+side*(windowW*.5+.045),(sill+top)/2,front+.09,.12,top-sill+.09,.19,'#786c5d');
    for(const u of [-.49,0,.49])b.box(x+u,(sill+top)/2-.09,front+.12,u===0?.016:.031,top-sill-.16,.033,edge);
    for(let j=0;j<=5;j++){
      const y=sill+.025+j*.43;b.box(x,y,front+.124,windowW,j===4?.04:.022,.036,edge);
    }
    b.box(x+.035,1.03,front+.15,.067,.014,.038,'#4c4a40');
  }
  for(let z=-D+.4;z<D;z+=.69)b.box(0,H-.037,z,2*W,.03,.014,'#bfb8a6');
  for(const x of [-2.14,2.14])b.box(x,H-.11,0,.32,.12,2*D,'#e6e0d0');
  const clock=art(160,160,(c,w,h)=>{
    c.translate(w/2,h/2);c.fillStyle='#33352f';c.beginPath();c.arc(0,0,77,0,7);c.fill();
    c.fillStyle='#eee4d0';c.beginPath();c.arc(0,0,70,0,7);c.fill();
    c.fillStyle='#453e32';c.font='15px Georgia';c.textAlign='center';c.textBaseline='middle';
    for(let i=1;i<=12;i++){const a=i*Math.PI/6;c.fillText(String(i),Math.sin(a)*55,-Math.cos(a)*55);}
    c.strokeStyle='#393b34';c.lineWidth=4;c.beginPath();c.moveTo(2,-34);c.lineTo(0,0);c.lineTo(45,-8);c.stroke();
  });panel(group,'Analog classroom clock',-3.54,2.36,front,.42,.42,clock);
  function chair(x,z,ang,blue){
    const local=k.faceOnWall(x,z,ang),fabric=blue?'#354764':'#5b5954';
    b.round(x,.45,z,.45,.099,.47,fabric,ang);b.round(x,.244,z,.058,.38,.058,'#3a3b38');
    for(let j=0;j<5;j++){
      const a=j*Math.PI*2/5+ang,pt=[x+.275*Math.cos(a),.078,z+.275*Math.sin(a)];
      rod(b,[x,.15,z],pt,.036,'#494a46');b.round(pt[0],.052,pt[2],.066,.069,.066,'#343633');
    }
    for(const u of [-.197,.197])rod(b,local(u,.45,.17),local(u,.87,.25),.037,'#42433e');
    if(blue)b.box(...local(0,.76,.22),.45,.35,.085,fabric,ang,.13);
    else{
      for(const y of [.64,.87])b.box(...local(0,y,.23),.46,.059,.057,'#454741',ang);
      for(let j=0;j<8;j++)b.box(...local(-.19+j*.055,.75,.225),.034,.22,.047,'#474945',ang,.12);
    }
    k.solid(x,z,.46,.43);
  }
  for(const [x,z,a,blue] of [[-2.60,-1.84,2.70,false],[-1.12,-1.53,-2.79,true],[.19,-1.74,2.72,false],[1.53,-1.61,2.39,false],[2.91,-.75,2.9,false]])chair(x,z,a,blue);
  b.round(-1.95,.48,-1.81,.65,.048,.52,'#e6e2d6');b.round(-1.95,.25,-1.81,.063,.45,.063,'#a49d8d');
  b.round(-1.95,.037,-1.81,.34,.05,.31,'#bdb6a5');k.solid(-1.95,-1.81,.65,.52);
  for(const x of [1.83,2.68]){
    b.box(x,1.00,-2.28,.09,1.95,.11,'#85623f');b.box(x,.08,-2.28,.16,.14,.62,'#765739');
    b.box(x,1.67,-2.28,.10,.13,.62,'#886642');
    for(const end of [-1,1])rod(b,[x,1.72,-2.28+end*.21],[x,1.81,-2.28+end*.31],.023,'#56564b');
  }
  b.box(2.255,1.61,-2.28,.93,.12,.074,'#856341');k.solid(2.255,-2.28,.98,.59);return k.finish();
}
const models={
  'clapp-library-special-collections':specialCollections,
  'founders-hall-entry-window':entry,'founders-hall-arched-classroom':classroom,
  'whitin-observatory-glass-corridor':corridor,'whitin-observatory-seminar-library':seminar
};
export function buildPhotoRoom(group,b,p,room){return models[room.id]?.(group,campusRoomKit(group,b,p));}
