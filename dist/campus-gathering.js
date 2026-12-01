function radio(k){
  const {W,D,H,b}=k,finish='#b4906e',dark='#42484c';
  k.shell('#c7bba4','#878783','#d8d5c7');k.strip(0,-.4,1.08,.26);
  const z=-D+.93;k.table(0,z,2*W-.80,1.27,.90,false,finish);
  for(const s of [-1,1]){
    const x=s*1.13;
    b.box(x,.974,z,.83,.13,.58,'#575958');b.round(x,1.06,z,.47,.034,.47,'#313536');
    b.round(x,1.080,z,.123,.009,.123,s===1?'#a49273':'#ac6c54');
    b.box(x+.27,1.10,z-.075,.031,.049,.31,'#b7b5a7',.20);b.box(x+.24,1.085,z+.070,.06,.046,.066,'#777d7a');
    b.box(s*(W-.35),1.72,z-.39,.48,.64,.36,dark);b.round(s*(W-.35),1.65,z-.19,.265,.038,.265,'#282e30',0,Math.PI/2);
  }
  b.box(0,.991,z,.90,.124,.66,'#6b7474',0,-.06);
  for(let col=0;col<10;col++){
    const x=(col-4.5)*.078;b.box(x,1.064,z+.035,.013,.012,.22,'#3f4747');
    b.box(x,1.075,z+.07+.035*Math.sin(col),.050,.021,.044,'#e0d5b8');
    b.box(x,1.083,z-.166,.037,.022,.043,col%3?'#769380':'#b17f68');
  }
  for(const s of [-1,1]){
    const x=s*.70;b.box(x,1.22,z-.43,.06,.52,.06,dark);
    k.beam(x,1.47,x-s*.28,1.57,z-.43,.037,.040,dark);
    b.round(x-s*.29,1.53,z-.42,.087,.19,.087,'#565656',0,0,-s*.48);
  }
  k.seat(0,z+1.01,0,'#545e5c');k.solid(0,z+1.01,.51,.53);
  const shelfX=-W+.26;k.solid(shelfX,0,.41,2.35);
  for(let i=0;i<3;i++){
    const y=.45+i*.43;b.box(shelfX,y,0,.40,.04,2.34,finish);
    for(let j=0;j<21;j++)b.box(shelfX,y+.19,(j-10)*.093,.31,.32,.062,['#6b7c8a','#b88165','#5b6261','#a5856e'][j%4]);
  }
  return k.finish();
}
function gathering(k,model){
  const {W,D,H,b}=k,wood='#957354',harambee=model==='harambee',literary=model==='literary',acorns=model==='acorns';
  k.shell(harambee?'#d9c7a1':acorns?'#e7e4d7':'#e6dcc9',harambee?'#b09473':acorns?'#bdaf98':'#ae8866');
  if(harambee){
    k.window(W*.28,-D,0,W*.82,1.06,1.22,3);k.window(W,-D+.88,-Math.PI/2,1.36,1.03,1.25,2);
  }else{
    for(let i=0;i<3;i++)k.window((i-1)*(W*.61),-D,0,W*.56,acorns?.27:1.18,acorns?H-.62:1.27,2,acorns||model==='slater');
    if(acorns)for(let i=0;i<2;i++)k.window(-W,-D+(i+.5)*2.24,Math.PI/2,2.09,.30,H-.66,2,true);
  }
  for(let z=-D+1.52;z<D-.55;z+=2.6)k.strip(0,z,.55,.40);
  if(literary){
    // A modeled reading circle for the society's author visits and workshops.
    for(let i=0;i<10;i++){
      const a=(i+.5)*Math.PI/5,x=2.10*Math.sin(a),z=2.10*Math.cos(a)-.34;
      k.seat(x,z,0,i%3?'#8b735b':'#657a73',a);k.solid(x,z,.52,.53);
    }
    k.table(0,-.32,1.16,.72,.45,false,wood);
    for(let i=0;i<5;i++)b.box((i-2)*.18,.505,-.32+Math.sin(i)*.10,.145,.044,.21,['#567a68','#ab7a62','#7f7991'][i%3],i*.16);
  }else{
    const fabric=harambee?'#bf7147':acorns?'#8a9390':'#688883';
    const ax=harambee?.36:0,z=harambee?.66:.12;
    if(harambee){
      k.floor(ax,z,4.28,3.36,'#817f70',.009);k.floor(ax,z,3.95,3.00,'#a49d85',.012);
      for(let i=-6;i<=6;i++)for(let j=-4;j<=4;j++){
        const x=ax+i*.284+.063*(j%2),cz=z+j*.302;
        k.face([x,.015,cz-.09],[x+.072,.015,cz],[x,.015,cz+.09],[x-.072,.015,cz],(i+j)%3?'#817e70':'#b1a98e');
      }
      k.sofa(ax,z+1.22,3.10,fabric,Math.PI);k.sofa(ax+1.57,z-.31,2.55,fabric,-Math.PI/2);
    }else if(acorns){
      // A sectional seen from behind turns at the corner of the broad glazing.
      k.sofa(ax-1.19,z+1.31,2.60,fabric,Math.PI);k.sofa(ax-2.61,z+.09,2.01,fabric,Math.PI/2);
    }else{
      k.sofa(ax-1.59,z,2.48,fabric,Math.PI/2);k.sofa(ax+1.63,z,2.48,fabric,-Math.PI/2);
      k.sofa(ax-.37,-D+1.18,2.20,'#7d9385');
    }
    k.table(ax,z,1.35,.89,.41,false,harambee?'#815838':wood);
    if(harambee){
      const x=-W*.48;b.box(x,.67,-D+.15,2.13,1.33,.32,'#c7b18a');b.box(x,.54,-D+.32,1.19,.85,.033,'#4c473e');
      b.box(x,1.33,-D+.19,1.91,.13,.45,wood);b.box(x,1.97,-D+.22,1.36,.78,.062,'#3b4142');
      b.box(x,1.965,-D+.259,1.29,.71,.015,'#4c585b');k.solid(x,-D+.255,1.93,.51);
      k.table(W-1.43,-D+1.62,1.57,.82);
    }else if(acorns){
      k.sofa(0,-D+1.38,2.25,'#939d97');k.table(-W+1.25,-D+1.54,1.13,.68,.74,false,wood);
    }else{k.table(-W+1.20,-D+1.30,1.22,.87,.75,true,wood);k.seat(-W+1.19,-D+2.07,0,'#838b78');}
  }
  return k.finish();
}
function schneider(k){
  const {W,D,H,b}=k,wall='#dbca8d',oak='#685037';
  k.shell('#ddd5ae','#aa9271',null);const wallTop=H-1.70;
  for(const s of [-1,1]){
    k.face([s*W,wallTop,-D],[s*W,wallTop,D],[0,H,D],[0,H,-D],wall);
    for(let i=0;i<4;i++){
      const z=(i-1.5)*3.04;k.window(s*W,z,-s*Math.PI/2,1.92,.90,2.70,2);
      const f=k.faceOnWall(s*W,z,-s*Math.PI/2);
      for(let j=0;j<16;j++){
        const a=j*Math.PI/16,t=(j+1)*Math.PI/16;
        k.face(f(0,3.61,.12),f(.96*Math.cos(a),3.61+.52*Math.sin(a),.12),f(.96*Math.cos(t),3.61+.52*Math.sin(t),.12),f(0,3.61,.12),'#b6c8c4');
      }
    }
  }
  for(let z=-D+1.0;z<D;z+=3.25){b.box(0,wallTop-.16,z,W*2,.20,.18,oak);
    for(const s of [-1,1]){
      k.beam(s*W,wallTop,0,H-.05,z,.19,.22,oak);
      k.beam(s*W,wallTop-1.20,s*(W-1.65),wallTop-.08,z,.14,.15,oak);
    }
  }
  for(const s of [-1,1]){
    b.box(s*(W-.077),1.04,0,.09,2.08,2*D,'#907352');
    for(let j=0;j<12;j++)b.box(s*(W-.135),1.00,(j-5.5)*D/6,.045,1.86,.050,'#9c8060');
    b.box(s*(W-.134),2.09,0,.10,.12,2*D,'#775d45');
  }
  b.box(0,2.08,-D+.11,W*1.42,3.84,.14,'#927556');
  b.box(0,2.14,-D+.19,3.18,1.83,.085,'#353d3f');
  const x=.83,z=-1.5;k.table(x,z,2.2,5.14,.78,false,'#826349');
  for(const s of [-1,1])for(let j=0;j<5;j++){
    const cx=x+s*1.42,cz=z+(j-2)*.97;k.seat(cx,cz,0,'#735c42',s*Math.PI/2);k.solid(cx,cz,.48,.50);
  }
  for(const end of [-1,1]){k.seat(x,z+end*2.92,0,'#735c42',end>0?0:Math.PI);k.solid(x,z+end*2.92,.48,.48);}return k.finish();
}
function dining(k){
  const {W,D,H,b}=k;k.shell('#e1d7c5','#9b9386','#ece6d7');
  for(let j=0;j<4;j++)k.window((j-1.5)*W*.46,-D,0,W*.43,.38,H-.70,3,true);
  for(let j=0;j<3;j++)k.window(-W,(j-1)*D*.57,Math.PI/2,D*.49,.39,H-.73,3,true);
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const x=s*W*.48,z=(i-1)*D*.59;k.table(x,z,1.72,1.72,.72,true,'#e9e1cf');
    b.round(x,.54,z,1.62,.35,1.62,'#d9d2c2');
    for(let j=0;j<8;j++){
      const a=(j+.5)*Math.PI/4,dx=Math.sin(a),dz=Math.cos(a);
      k.seat(x+dx*1.23,z+dz*1.23,0,'#ded7c4',a);k.solid(x+dx*1.23,z+dz*1.23,.48,.46);
      b.round(x+dx*.65,.768,z+dz*.65,.22,.015,.22,'#f7f3e7');b.box(x+dx*.65,.787,z+dz*.65,.11,.024,.15,'#5e7e9b',a+.35);
    }
    k.strip(x,z,.54,.54,H-.11);
  }return k.finish();
}
export function buildGathering(k,model){
  if(model==='radio')return radio(k);
  if(model==='schneider')return schneider(k);
  if(model==='club')return dining(k);
  return gathering(k,model);
}
