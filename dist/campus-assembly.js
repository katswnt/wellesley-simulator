import {grandPiano} from './parlor-furniture.js';

function stained(k,x,z,yaw,w,lo,h){
  const f=k.faceOnWall(x,z,yaw),palette=['#889fb7','#cfac63','#927caa','#79968b','#b48270','#8586ac'];
  const count=5,rows=7,pane=w/count;
  for(let col=0;col<count;col++){
    const l=-w/2+col*pane+.025,r=l+pane-.046;
    const head=u=>lo+h*(.77+.23*Math.sqrt(Math.max(0,1-(2*u/w)**2)));
    const a=head(l),b=head(r);
    for(let j=0;j<rows;j++){
      const rise1=j/rows,rise2=(j+1)/rows;
      k.face(f(l,lo+(a-lo)*rise1+.018,.085),f(r,lo+(b-lo)*rise1+.018,.085),f(r,lo+(b-lo)*rise2-.018,.085),f(l,lo+(a-lo)*rise2-.018,.085),palette[(col*3+j*2+Math.floor(j/3))%palette.length]);
    }
  }
}
function chapel(k){
  const {W,D,H,b}=k,nave=7.25,arm=5.1,eaves=H-4.05,wood='#62442f',rib='#856342',wall='#c5ad8d';
  k.floor(0,0,nave*2,D*2,'#a67f5d');k.floor(0,0,W*2,arm*2,'#a98263');k.rear(nave*2,eaves,wall);
  b.box(0,eaves/2,-D,nave*2,eaves,.12,wall);
  for(const side of [-1,1]){
    b.box(side*W,eaves/2,0,.13,eaves,arm*2,wall);
    for(const direction of [-1,1]){
      b.box(side*nave,eaves/2,direction*(D+arm)/2,.13,eaves,D-arm,wall);
      b.box(side*(nave+W)/2,eaves/2,direction*arm,W-nave,eaves,.13,wall);
      for(let i=0;i<3;i++)stained(k,side*nave,direction*(arm+2.20+i*3.5),-side*Math.PI/2,1.58,3.1,3.70);
      b.box(side*nave,eaves*.5,direction*arm,.51,eaves,.55,'#ae9374');
    }
    // Timber slopes over the nave, with the lower transept roofs reaching into the crossing.
    k.face([side*nave,eaves,-D],[side*nave,eaves,D],[0,H,D],[0,H,-D],wood);
    for(const s of [-1,1])k.face([side*nave,eaves,s*arm],[side*W,eaves,s*arm],[side*W,H-.45,0],[side*nave,H-.45,0],'#74543b');
  }
  for(const sign of [-1,1])k.face([-nave,eaves,sign*D],[nave,eaves,sign*D],[0,H,sign*D],[0,H,sign*D],wood);
  for(const sign of [-1,1])k.face([sign*W,eaves,-arm],[sign*W,eaves,arm],[sign*W,H-.45,0],[sign*W,H-.45,0],wood);
  // Dark wood lines the chancel beneath its stained glass. The arcade and its
  // paired posts bring the depth of the photographed sanctuary into the model.
  b.box(0,1.38,-D+.13,nave*2,2.76,.21,'#7c593d');
  for(let j=-4;j<=4;j++){
    b.box(j*1.48,1.38,-D+.26,.12,2.66,.12,rib);
    b.box(j*1.48,2.83,-D+.25,.26,.14,.23,'#ad8960');
  }
  for(const side of [-1,1]){
    b.box(side*5.25,2.52,-D+2.63,.52,5.0,.56,'#795638');
    k.beam(side*5.25,4.78,side*3.10,7.55,-D+2.63,.26,.48,'#745038');
    k.beam(side*3.10,7.55,0,8.65,-D+2.63,.24,.45,'#745038');
    for(let i=0;i<3;i++){
      const z=-D+2.8+i*1.20;b.box(side*4.35,.83,z,1.2,.47,.37,'#825d42');b.box(side*4.35,1.12,z-.16,1.2,.61,.085,'#765139');
    }
  }
  for(let col=-1;col<=1;col++)stained(k,col*2.09,-D+.28,0,1.80,2.77,4.29+(col===0?.56:0));
  for(let z=-D+.6;z<D;z+=3.15){
    for(const s of [-1,1]){
      k.beam(s*nave,eaves-.07,0,H-.12,z,.19,.24,rib);
      k.beam(s*(nave-.15),eaves-1.43,s*(nave-2.54),eaves+.96,z,.16,.23,wood);
    }
  }
  // The center aisle is 90 ft in the College's usual 400-chair arrangement.
  const aisle=27.432,frontZ=D-1.62-aisle,pitch=(aisle-1.72)/19;
  for(let row=0;row<20;row++)for(const side of [-1,1]){
    const z=frontZ+.75+row*pitch;
    for(let c=0;c<10;c++)k.seat(side*(1.12+c*.55),z,0,(c+row)%3?'#966a49':'#a47855');
    k.solid(side*(1.12+9*.55/2),z,5.49,.44);
  }
  b.box(0,.23,-D+1.47,10.8,.46,2.79,'#8b694b');b.box(0,.115,-D+3.08,7.74,.23,.42,'#a9876b');
  k.solid(0,-D+1.675,10.85,3.35);k.table(0,frontZ-.59,2.40,.83,.95,false,'#8f6549');
  k.solids.push(grandPiano(b,5.05,frontZ-.47,-.47));
  // The pipe organ rises above the rear approach opposite the chancel.
  b.box(0,5.30,D-.27,6.90,3.40,.5,wood);
  for(let j=-15;j<=15;j++){
    const x=j*.192,top=6.02+1.47*Math.abs(Math.sin(j*Math.PI/10));
    b.round(x,(top+4.15)/2,D-.56,.142,top-4.15,.142,'#bbbaa6');
  }
  return {...k.finish(),contains:(x,z)=>Math.abs(x)<nave-.20||Math.abs(z)<arm-.20};
}
function auditorium(k){
  const {W,D,H,b}=k,stage=-D+4.25,gold='#b09568',plaster='#ead6ac';
  k.shell(plaster,'',plaster,true);
  for(const side of [-1,1])b.box(side*W,-.70,0,.11,1.43,2*D,plaster);
  b.box(0,-.70,-D,2*W,1.43,.11,plaster);
  const rise=1.27/(2*D-4.5),floorHeight=z=>Math.min(0,Math.max(-1.27,(z-D+.42)*rise));
  k.face([-W,floorHeight(-D),-D],[-W,0,D],[W,0,D],[W,floorHeight(-D),-D],'#a38368');
  b.box(0,-.85,-D+2.08,W*1.66,.85,4.14,'#846247');k.solid(0,-D+2.14,W*1.68,4.28);
  b.box(0,4.28,-D+.10,W*1.53,8.6,.10,'#483945');
  for(const s of [-1,1]){
    b.box(s*W*.77,3.65,-D+1.05,W*.19,8.25,1.72,'#8a524e');
    b.box(s*W*.89,3.65,-D+1.31,.50,8.33,1.65,gold);
  }
  for(const side of [-1,1])for(let j=0;j<8;j++){
    const x=side*(W*.69+j*.28);b.box(x,3.44,-D+1.97+(j%2)*.09,.27,7.60,.15,j%2?'#75493f':'#885449');
  }
  for(const side of [-1,1])for(const [y,w] of [[6.01,.18],[6.19,.085],[2.82,.10]])b.box(side*(W-.072),y,0,.11,w,2*D,'#b99b73');
  b.box(0,7.64,-D+1.72,W*1.85,.41,1.07,gold);b.box(0,7.22,-D+1.54,W*1.70,.48,.63,'#87524b');
  // An illustrative sample of the floor seats keeps each chair distinct from
  // the next while leaving the longitudinal aisles free on the raked floor.
  for(let r=0;r<23;r++){
    const z=stage+1.85+r*1.01,y=floorHeight(z);
    for(const side of [-1,1]){
      for(let j=0;j<17;j++)k.seat(side*(1.02+j*.55+(r%2)*.135),z,y,(r+j)%4?'#966451':'#a06b56');
      k.solid(side*(1.02+8*.55+(r%2)*.135),z,9.27,.53);
    }
  }
  // Broad circular ceiling medallions alternate with framed rectangular coffers.
  for(let i=0;i<5;i++){
    const z=(i-2)*5.18;
    if(i%2===0){b.round(0,H-.05,z,3.73,.10,3.73,gold);b.round(0,H-.11,z,3.43,.034,3.43,'#d0c39f');}
    else{b.box(0,H-.07,z,4.14,.11,3.83,gold);b.box(0,H-.14,z,3.90,.05,3.58,'#c2ad8e');}
    for(const s of [-1,1]){
      const x=s*W*.46;
      b.box(x,H-1,z,.053,1.94,.053,gold);
      for(let tier=0;tier<3;tier++){
        const y=H-2.0-tier*.21,diam=1.28-tier*.34;
        b.round(x,y,z,diam,.09,diam,gold);
        for(let a=0;a<8;a++){const q=a*Math.PI/4;b.box(x+diam*.43*Math.cos(q),y-.11,z+diam*.43*Math.sin(q),.07,.24,.075,'#fcdeb0');}
      }
      const f=k.faceOnWall(s*W,z,-s*Math.PI/2);
      // Plaster arches beneath the round clerestories, as in the restoration views.
      for(let j=0;j<15;j++){
        const a=j*Math.PI/15,t=(j+1)*Math.PI/15,pt=(angle,r)=>f(Math.cos(angle)*r,3.76+Math.sin(angle)*r,.09);
        k.face(pt(a,1.76),pt(t,1.76),pt(t,1.55),pt(a,1.55),'#c6ac85');
      }
      for(const dir of [-1,1])b.box(s*(W-.09),1.96,z+dir*1.65,.15,3.63,.20,'#ceb68e');
      for(let a=0;a<14;a++){
        const q=a*Math.PI/7,t=(a+1)*Math.PI/7;
        k.face(f(0,7.39,.078),f(.69*Math.cos(q),7.39+.69*Math.sin(q),.079),f(.69*Math.cos(t),7.39+.69*Math.sin(t),.079),f(0,7.39,.078),'#a8b6ad');
      }
    }
  }
  b.box(0,3.32,D-1.4,2*W,.53,2.9,'#b79675');b.box(0,3.84,D-2.79,2*W,.63,.13,'#a88668');
  return {...k.finish(),heightAt:(x,z)=>floorHeight(z)};
}
function smallStage(k,black){
  const {W,D,H,b}=k,wall=black?'#323434':'#b5a087',dark=black?'#414447':'#644b37';
  k.shell(wall,black?'#4b4b49':'#a48161',black?'#353637':'#876a50');
  const stageD=3.1; b.box(0,.24,-D+stageD/2+.09,2*W-.55,.47,stageD,dark);k.solid(0,-D+stageD/2+.09,2*W-.55,stageD);
  b.box(0,H*.43,-D+.17,W*1.65,H*.80,.09,black?'#24282a':'#424740');
  for(const s of [-1,1])b.box(s*W*.86,H*.44,-D+.4,.72,H*.84,.55,black?'#292d2d':'#585145');
  for(let r=0;r<6;r++)for(const s of [-1,1]){
    const z=-D+4.38+r*1.20;for(let c=0;c<5;c++)k.seat(s*(.97+c*.59),z,0,black?'#5c6061':'#86694e');k.solid(s*2.16,z,2.90,.53);
  }
  for(const z of [-D*.55,0,D*.62]){
    b.box(0,H-.45,z,2*W-.4,.13,.14,dark);
    for(let j=-2;j<=2;j++){const x=j*W*.29;b.box(x,H-.66,z,.18,.31,.20,'#343636',0,-.25);b.box(x,H-.82,z-.068,.13,.035,.13,'#ebd4a0');}
    if(!black)for(const s of [-1,1])k.beam(s*(W-.06),H-1.32,s*(W-1.62),H-.28,z,.14,.18,dark);
  }
  return k.finish();
}
export function buildAssembly(k,model){
  if(model==='chapel')return chapel(k);
  if(model==='auditorium')return auditorium(k);
  if(model==='black-box'||model==='shakespeare')return smallStage(k,model==='black-box');
  return null;
}
