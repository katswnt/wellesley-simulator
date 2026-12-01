// Movable furnishings from designLAB's 2024 renovation photographs and the
// College's window-side view. All coordinates are local to the Great Hall.
const oak='#725038',oakEdge='#936d4b',woodDark='#503d34';

function highBackChair(k,x,z,angle){
  const at=k.faceOnWall(x,z,angle);
  const box=(u,y,v,w,h,d,c)=>k.b.box(...at(u,y,v),w,h,d,c,angle);
  // The high oak backs have a blue diamond on the side facing the table.
  box(0,.424,0,.50,.086,.47,oak);box(0,.479,.008,.47,.075,.44,'#3e5770');
  for(const u of [-.212,.212])for(const v of [-.179,.18]){
    const h=v<0?1.04:.43;box(u,h/2,v,.044,h,.047,oak);
  }
  box(0,.76,-.193,.407,.49,.044,oak);box(0,1.032,-.193,.474,.052,.061,oakEdge);
  box(0,.68,-.165,.346,.28,.017,'#76513a');
  k.face(at(0,.757,-.148),at(-.058,.84,-.148),at(0,.909,-.148),at(.058,.84,-.148),'#7899ac');
  k.face(at(0,.778,-.146),at(-.039,.84,-.146),at(0,.885,-.146),at(.039,.84,-.146),'#41627c');
  for(const u of [-.246,.246]){box(u,.652,-.015,.045,.033,.37,oakEdge);box(u,.546,.130,.033,.19,.036,oak);}
  k.solid(x,z,.49,.49);
}

function studyTable(k,z){
  const x=-3.65,w=2.38,d=1.02;
  k.b.box(x,.763,z,w,.105,d,oakEdge);k.b.box(x,.699,z,w-.14,.06,d-.06,oak);
  for(const side of [-1,1]){
    const px=x+side*.88,at=k.faceOnWall(px,z,Math.PI/2);
    // Wide trestle ends flare into short feet and carry blue inset tracery.
    k.face(at(-.46,.052,-.065),at(.46,.052,-.065),at(.29,.28,-.065),at(-.29,.28,-.065),oak);
    k.face(at(-.29,.28,-.065),at(.29,.28,-.065),at(.42,.689,-.065),at(-.42,.689,-.065),oak);
    k.b.box(px,.37,z,.128,.63,.58,oak);k.b.box(px,.054,z,.18,.09,.92,woodDark);
    const front=side*.091;
    for(const u of [-.16,0,.16]){
      k.face(at(u,.273,front),at(u-.052,.405,front),at(u,.576,front),at(u+.052,.405,front),'#9faeb0');
      k.face(at(u,.316,front+.002*side),at(u-.027,.412,front+.002*side),at(u,.520,front+.002*side),at(u+.027,.412,front+.002*side),'#4d6879');
    }
  }
  k.b.box(x,.22,z,1.83,.105,.14,woodDark);k.solid(x,z,w,d);
  for(const side of [-1,1])for(const offset of [-.66,.66]){
    // Chairs face inwards, with their backs just outside the table edge.
    highBackChair(k,x+offset,z+side*.76,side>0?Math.PI:0);
  }
}

const blue=['#365776','#426581','#284860'],cream=['#dbd0af','#e0d4b5','#bfb49b'],red=['#964751','#a8555b','#743d47'];
function lounge(k,x,z,w,angle,palette){
  const at=k.faceOnWall(x,z,angle),arm=.115,front=.44,back=-.44;
  const [body,top,shade]=palette;
  const box=(u,y,v,ww,h,d,tint)=>k.b.box(...at(u,y,v),ww,h,d,tint,angle);
  for(const u of [-w/2+.105,w/2-.105])for(const v of [-.30,.31])box(u,.116,v,.063,.23,.066,woodDark);
  box(0,.299,-.015,w-.026,.25,.82,body);box(0,.335,front-.025,w-.08,.107,.062,shade);
  const seats=w>1.5?2:1,cushion=(w-2*arm-.04)/seats;
  for(let i=0;i<seats;i++){
    const u=(i-(seats-1)/2)*cushion;
    box(u,.46,.038,cushion-.009,.162,.64,top);
    box(u,.445,.359,cushion-.025,.014,.007,body);
  }
  // Rounded top corners and a slightly back-raked upholstered backrest.
  const cross=[[-w/2+.012,.36],[-w/2+.012,.899],[-w/2+.059,.965],[-w/2+.125,.984],
    [w/2-.125,.984],[w/2-.059,.965],[w/2-.012,.899],[w/2-.012,.36]];
  const backZ=y=>back-(y-.36)*.115;
  for(let i=0;i<cross.length;i++){
    const [u,y]=cross[i],[v,h]=cross[(i+1)%cross.length];
    k.face(at(u,y,backZ(y)),at(v,h,backZ(h)),at(v,h,backZ(h)+.152),at(u,y,backZ(y)+.152),top);
    k.face(at(0,.63,backZ(.63)+.152),at(u,y,backZ(y)+.152),at(v,h,backZ(h)+.152),at(0,.63,backZ(.63)+.152),body);
    k.face(at(0,.63,backZ(.63)),at(v,h,backZ(h)),at(u,y,backZ(y)),at(0,.63,backZ(.63)),body);
  }
  for(const s of [-1,1]){
    const outer=s*(w/2-.014),inner=s*(w/2-arm),slope=[[-.37,.716],[-.30,.742],[.15,.662],[.345,.645],[.403,.595]];
    for(let j=1;j<slope.length;j++){
      const [a,ay]=slope[j-1],[b,by]=slope[j];
      k.face(at(outer,.307,a),at(outer,.307,b),at(outer,by,b),at(outer,ay,a),body);
      k.face(at(inner,.495,a),at(inner,ay,a),at(inner,by,b),at(inner,.495,b),shade);
      k.face(at(outer,ay,a),at(outer,by,b),at(inner,by,b),at(inner,ay,a),top);
    }
    k.face(at(inner,.329,.404),at(outer,.329,.404),at(outer,.595,.404),at(inner,.595,.404),body);
  }
  // The red lounge upholstery in the College photograph has a small pale
  // repeating lattice. Its scale is intentionally much finer than the rug.
  if(palette===red){
    for(let row=0;row<6;row++)for(let col=0;col<8;col++){
      const u=(col-3.50)*.079+(row%2)*.030,y=.57+row*.064;
      for(const v of [backZ(y)-.002,backZ(y)+.155]){
        const p=(a,h)=>at(a,h,v-(h-y)*.115);
        k.face(p(u-.021,y),p(u-.015,y+.003),p(u+.002,y+.020),p(u,y+.025),'#c99186');
        k.face(p(u,y+.025),p(u+.002,y+.020),p(u+.017,y+.003),p(u+.021,y),'#bc827a');
      }
    }
  }
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));k.solid(x,z,c*w+s*.93,s*w+c*.93);
}

function pedestal(k,x,z,d,h){
  k.b.round(x,h,z,d,.052,d,'#65493c');k.b.round(x,h-.037,z,d*.91,.027,d*.91,woodDark);
  k.b.round(x,h*.51,z,.072,h-.10,.072,'#4d443d');
  for(let i=0;i<3;i++){
    const a=i*2.094+.32,r=d*.16;
    k.b.box(x+Math.sin(a)*r,.058,z+Math.cos(a)*r,.045,.042,d*.35,'#51463f',a);
  }
  k.solid(x,z,d*.84,d*.84);
}

function grandPiano(k){
  const x=5.52,z=-4.93,angle=.36,at=k.faceOnWall(x,z,angle),black='#252629',gloss='#37373a';
  const box=(u,y,v,w,h,d,c)=>k.b.box(...at(u,y,v),w,h,d,c,angle);
  const rim=[[-.73,.55],[-.73,-1.18],[-.71,-1.36],[-.60,-1.47],[-.40,-1.50],[-.18,-1.46],
    [.01,-1.33],[.12,-1.12],[.16,-.88],[.25,-.62],[.43,-.43],[.60,-.32],[.72,-.14],[.75,.16],[.75,.55]];
  const lift=u=>1.030+(u+.73)*.53;
  for(let i=0;i<rim.length;i++){
    const [u,v]=rim[i],[s,t]=rim[(i+1)%rim.length];
    k.face(at(u,.695,v),at(s,.695,t),at(s,1.011,t),at(u,1.011,v),black);
    k.face(at(-.35,.952,-.36),at(u,.952,v),at(s,.952,t),at(-.35,.952,-.36),'#af8956');
    k.face(at(-.35,lift(-.35),-.36),at(u,lift(u),v),at(s,lift(s),t),at(-.35,lift(-.35),-.36),black);
    k.face(at(u,lift(u),v),at(s,lift(s),t),at(s,lift(s)+.040,t),at(u,lift(u)+.04,v),gloss);
    k.face(at(-.35,lift(-.35)+.04,-.36),at(s,lift(s)+.04,t),at(u,lift(u)+.04,v),at(-.35,lift(-.35)+.04,-.36),gloss);
  }
  for(let i=0;i<12;i++){
    const u=-.60+i*.092,v=-1.30+(i/11)*.93;
    k.face(at(u,.963,.32),at(u+.009,.963,.32),at(u+.009,.963,v),at(u,.963,v),'#c9ac77');
  }
  const propAngle=Math.atan2(.32,.74);k.b.box(...at(.44,1.365,.20),.025,.811,.026,'#5b5142',angle,0,-propAngle);
  for(const [u,v] of [[-.60,.40],[.63,.40],[-.32,-1.24]]){
    box(u,.39,v,.102,.63,.10,black);box(u,.67,v,.155,.11,.15,gloss);
    k.b.round(...at(u,.06,v),.122,.077,.122,'#9d8258');
  }
  box(0,.738,.64,1.50,.090,.24,black);box(0,.813,.548,1.36,.052,.034,'#714347');
  for(let i=0;i<52;i++){
    const u=-.663+i*.026;
    box(u,.796,.642,.024,.037,.197,'#e9e6d9');
    if(i<51&&[0,2,3,5,6].includes(i%7))box(u+.013,.825,.601,.014,.035,.112,black);
  }
  box(0,.28,.36,.038,.48,.043,black);box(0,.081,.41,.24,.043,.22,'#353535');
  for(const u of [-.079,0,.079])box(u,.09,.55,.036,.027,.13,'#bd9d61');
  const bench=at(0,0,1.16);
  box(0,.497,1.16,.91,.10,.38,black);box(0,.551,1.16,.90,.048,.37,gloss);
  for(const u of [-.375,.375])for(const v of [1.03,1.29])box(u,.24,v,.051,.46,.052,black);
  k.solid(x-.08,z-.24,1.82,2.13);k.solid(bench[0],bench[2],.97,.58);
}

export function greatHallFurniture(k){
  for(const z of [-4.15,4.15])studyTable(k,z);
  // Two blue loveseats face one another, leaving an unobstructed view of the hearth.
  lounge(k,-3.90,-1.18,1.77,0,blue);lounge(k,-3.90,1.18,1.77,Math.PI,blue);
  lounge(k,-2.62,-.76,.78,-Math.PI*.67,cream);lounge(k,-2.62,.76,.78,-Math.PI*.33,cream);
  pedestal(k,-3.58,0,.91,.424);
  lounge(k,5.03,0,1.80,-Math.PI/2,blue);lounge(k,2.67,-1.28,.79,Math.PI*.27,red);
  lounge(k,2.67,1.29,.79,Math.PI*.73,red);pedestal(k,4.29,-1.13,.71,.435);
  lounge(k,4.59,4.62,1.77,-Math.PI*.71,blue);lounge(k,2.55,4.72,.80,Math.PI*.71,red);
  lounge(k,3.24,3.01,.79,.38,cream);pedestal(k,3.62,4.18,.74,.435);
  lounge(k,2.55,-4.96,.79,Math.PI*.30,red);lounge(k,2.77,-3.29,.79,Math.PI*.72,red);
  pedestal(k,2.87,-4.13,.48,.565);grandPiano(k);
}

function carvedSettle(k,x,z,angle){
  const at=k.faceOnWall(x,z,angle),box=(u,y,v,w,h,d,color)=>k.b.box(...at(u,y,v),w,h,d,color,angle);
  const dark='#442a1f',edge='#8c6546',panel='#684531',w=3.22;
  for(const u of [-w/2+.10,w/2-.10]){
    box(u,.41,.07,.15,.81,.73,panel);box(u,.86,.07,.19,.095,.74,edge);
    box(u,1.02,-.35,.145,1.97,.17,panel);
    box(u,1.97,-.35,.19,.08,.21,edge);k.b.round(...at(u,2.05,-.35),.14,.15,.14,panel);
  }
  box(0,.32,.020,w-.16,.29,.71,panel);box(0,.48,.085,w-.26,.16,.61,'#933e41');
  box(0,1.19,-.35,w-.31,1.42,.13,dark);
  const step=(w-.36)/5;
  for(let i=0;i<5;i++){
    const u=step*(i-2);
    box(u,1.21,-.271,step-.052,1.13,.045,panel);
    box(u,1.21,-.242,step-.14,.94,.025,'#573822');
    // Carved lancets and their inset oak leaves catch light on the raised edges.
    for(const s of [-1,1]){
      const a=at(u,1.65,-.218),b=at(u+s*.13,1.46,-.218),c=at(u+s*.14,.96,-.218),d=at(u,1.08,-.218);
      k.face(a,b,at(u+s*.106,1.45,-.214),at(u,1.607,-.214),edge);
      k.face(b,c,at(u+s*.112,1.01,-.214),at(u+s*.106,1.45,-.214),'#906944');
      k.face(d,at(u+s*.083,1.30,-.210),at(u,1.43,-.210),at(u+s*.037,1.28,-.212),'#7b583d');
    }
    box(u,1.82,-.258,step,.10,.105,edge);
  }
  box(0,1.915,-.35,w-.13,.092,.235,panel);box(0,1.965,-.35,w-.05,.055,.25,edge);
  k.solid(x,z,.91,w);
}

export function claretHallFurniture(k){
  const claret=['#692d3b','#853947','#502532'];
  for(const s of [-1,1]){
    carvedSettle(k,s*4.03,-2.05,-s*Math.PI/2);
    const x=s*3.06,z=2.20,angle=-s*Math.PI/2,w=2.54,at=k.faceOnWall(x,z,angle);
    lounge(k,x,z,w,angle,claret);
    // A repeating wine-and-tan upholstery sprig on the raked back and seat cushions.
    for(let row=0;row<5;row++)for(let j=0;j<19;j++){
      const u=(j-9)*.116+(row%2)*.038,y=.56+row*.079;
      const back=v=>-.44-(v-.36)*.115+.156;
      const point=(a,v)=>at(a,v,back(v));
      k.face(point(u-.027,y),point(u-.018,y+.029),point(u+.005,y+.045),point(u,y+.018),'#bf8c77');
      k.face(point(u+.003,y+.006),point(u+.014,y+.032),point(u+.027,y+.038),point(u+.023,y+.014),'#ac6f66');
      const v=.29-row*.107;
      k.face(at(u-.025,.542,v),at(u,.542,v+.028),at(u+.026,.542,v+.038),at(u+.008,.542,v+.009),'#ae7f70');
    }
    pedestal(k,s*3.04,4.12,.75,.49);
  }
}
