// Teaching-space layouts are modeled from the room type, available floor area
// and published seat count. Coordinates are metres, with the entry at +Z.
import {Shape,ExtrudeGeometry} from './vendor/three.module.min.js';

// The Collins photographs show a continuous bentwood back behind each gray cushion.
function collinsChairBack(){
  const p=new Shape();
  p.moveTo(-.17,0);p.lineTo(-.225,.62);p.quadraticCurveTo(-.23,.70,-.16,.71);
  p.lineTo(.16,.71);p.quadraticCurveTo(.23,.70,.225,.62);p.lineTo(.17,0);p.closePath();
  return new ExtrudeGeometry(p,{depth:.026,bevelEnabled:false,curveSegments:2});
}

export function furnishAcademic(builder,profile,room) {
  const {box,round}=builder,{width,depth,raw,seed}=profile;
  // A specific use or published fixture wins over broad directory labels such
  // as “studio”. Rooms with a number alone retain their catalog classification.
  const specialized=/grand piano|rehearsal hall|music practice/.test(raw)?'music':
    /digital art computer|computer (?:workstations?|studio|lab|classroom)/.test(raw)?'computer':
    /ballet|dance/.test(raw)?'dance':null;
  const kind=specialized??room?.kind??profile.kind;
  const wet=/wet (?:lab|bench)|lab(?:oratory)? sink|fume hood|plumbed/.test(raw);
  const solids=[], W=width/2,D=depth/2;
  const oak=['#a4805c','#a18162','#a88b66'][seed%3],leg='#515c5c',pale='#d2c7a8';
  const fabric=['#647774','#657887','#776b68'][seed%3];
  const solid=(x,z,w,d)=>solids.push([x-w/2,z-d/2,x+w/2,z+d/2]);
  const seats=profile.capacity??({lecture:72,classroom:24,seminar:12,computer:20,lab:20,studio:12,music:8,dance:12}[kind]??20);

  function chair(x,z,yaw=0,height=0,upholstery=fabric) {
    const s=Math.sin(yaw),c=Math.cos(yaw), h=height;
    box(x,h+.45,z,.44,.085,.43,upholstery,yaw);
    box(x+s*.21,h+.69,z+c*.21,.44,.37,.075,upholstery,yaw,.06);
    for(const k of [-1,1])box(x+k*c*.15,h+.22,z-k*s*.15,.048,.41,.31,leg,yaw);
  }
  function table(x,z,w,d,h=.75,finish=oak) {
    box(x,h,z,w,.075,d,finish);
    const offset=Math.max(.12,w/2-.19);
    for(const k of [-1,1])box(x+k*offset,h/2,z,.095,h-.04,d*.74,leg);
  }
  function monitor(x,z,h,w=.48,dual=false) {
    const panel=dual?w*.85:w;
    for(const dx of dual?[-w*.45,w*.45]:[0]){
      box(x+dx,h+.025,z,panel*.44,.035,.20,'#515a59');
      box(x+dx,h+.12,z+.018,.055,.17,.048,'#666d69');
      box(x+dx,h+.28,z,panel,.29,.044,'#38464a');
      box(x+dx,h+.28,z+.025,panel-.035,.252,.012,'#7f97a6');
    }
    box(x-(dual?.105:0),h+.052,z+.25,w*.77,.026,.13,'#757c77');
    if(dual){
      box(x+.22,h+.046,z+.23,.23,.019,.15,'#3a464a');
      box(x+.263,h+.061,z+.20,.012,.011,.102,'#b0b5b1',.21);
    }
  }
  function instructor() {
    if(width<4.2||depth<5.2)return;
    const x=-W+1.47,z=-D+.81,w=Math.min(1.5,width*.24);
    table(x,z,w,.62,.9);
    box(x,.49,z-.2,w-.16,.70,.065,'#94775e');
    box(x+.13,.98,z,.38,.022,.29,'#e4dfcd',.09);
    if(/document camera/.test(raw)){
      box(x-.36,.956,z,.26,.05,.22,'#465152');
      box(x-.46,1.12,z-.055,.037,.31,.04,'#778280');
      box(x-.36,1.27,z-.055,.23,.038,.04,'#76817e');
      box(x-.24,1.24,z-.055,.068,.081,.072,'#3c4847');
    }
    solid(x,z,w,.72);
  }
  function sink(x,z,h) {
    box(x,h+.012,z,.53,.023,.37,'#8e9e9c');
    box(x,h+.032,z,.43,.019,.28,'#4d6265');
    box(x,h+.17,z-.17,.035,.29,.035,'#b6bfbc');
    box(x,h+.296,z-.105,.035,.035,.16,'#b6bfbc');
    box(x,h+.27,z-.034,.035,.079,.035,'#b6bfbc');
  }
  function rows() {
    const lecture=kind==='lecture',lab=kind==='lab',computers=kind==='computer';
    const cinema=room?.id==='collins-cinema-screening-room',dual=/dual monitors/.test(raw);
    const woodBack=cinema&&builder.shape&&collinsChairBack();
    const rowSpacing=lecture?.89:lab?1.85:1.47;
    const seatSpacing=lecture?.57:computers?.88:lab?1.06:.73;
    const halfUsable=Math.max(.25,W-.62-.62);
    const sideCap=Math.max(1,Math.floor(halfUsable/seatSpacing));
    const z0=-D+(depth>5.7?2.22:1.0),z1=D-1.6;
    const rowCap=Math.max(1,Math.floor((z1-z0)/rowSpacing)+1);
    const minRows=Math.ceil(seats/(2*sideCap));
    const rowCount=Math.max(1,Math.min(rowCap,cinema?Math.max(minRows,Math.ceil(Math.sqrt(seats*.49))):minRows));
    const cap=Math.min(seats,rowCount*2*sideCap),perRow=Math.ceil(cap/rowCount);
    const dz=rowCount===1?0:Math.min(cinema?1.25:rowSpacing*1.32,(z1-z0)/(rowCount-1));
    let left=cap;
    for(let r=0;r<rowCount;r++) {
      const rowSeats=Math.min(perRow,left);left-=rowSeats;
      const z=cinema?z1-(rowCount-1-r)*dz:z0+r*dz,base=lecture?Math.min(cinema?1.1:.58,r*(cinema?.105:.075)):0;
      for(const side of [-1,1]) {
        const n=side===-1?Math.ceil(rowSeats/2):Math.floor(rowSeats/2);
        if(!n)continue;
        const span=Math.min(halfUsable,n*seatSpacing),pitch=span/n;
        const x=side*(.63+span/2);
        if(lecture) {
          box(x,.5*(base+.04),z+.15,span,base+.04,.83,cinema?'#75484f':'#7f8074');
          box(x,base+.32,z+.16,span-.05,.08,.11,leg);
          for(let j=0;j<n;j++){
            const sx=x-span/2+pitch*(j+.5);
            chair(sx,z+.12,0,base,cinema?'#706a71':'#697d82');
            if(cinema){
              if(woodBack)builder.shape(woodBack,sx,base+.26,z+.304,1,1,1,'#b98246',0,.16);
              else box(sx,base+.61,z+.372,.44,.71,.026,'#b98246',0,.16);
              for(const dir of j===n-1?[-1,1]:[-1]){
                const arm=sx+dir*pitch*.46;
                box(arm,base+.51,z+.12,.049,.235,.325,'#61595d');
                box(arm,base+.645,z+.12,.067,.046,.39,'#d7ac65');
              }
            }
          }
          solid(x,z+.15,span,.86);
          continue;
        }
        const tableDepth=lab?.77:.62,h=lab?.90:.74;
        table(x,z,span-.035,tableDepth,h,lab?'#687575':oak);
        if(lab) {
          box(x,.44,z,Math.max(.24,span-.19),.82,tableDepth-.10,'#ced0bc');
          for(let j=1;j<n;j++)box(x-span/2+j*pitch,.49,z+tableDepth/2-.043,.014,.71,.013,'#9ba294');
          if(wet)sink(x+side*Math.min(span*.26,.55),z,h);
        }
        for(let j=0;j<n;j++) {
          const sx=x-span/2+pitch*(j+.5),cz=z+tableDepth/2+.32;
          if(lab) {
            round(sx,.58,cz,.34,.065,.34,'#9c825f');
            box(sx,.29,cz,.085,.56,.085,leg);
            box(sx,.055,cz,.34,.075,.28,leg);
          } else chair(sx,cz);
          if(computers)monitor(sx,z-.08,h+.04,Math.min(.48,pitch*.53),dual);
        }
        solid(x,z+.24,span,tableDepth+.69);
      }
    }
    if(cinema){
      woodBack?.dispose();
      // Low metal rails follow the side landing in the 2022 CAMS photograph.
      const z=-D+4.1,x=W-.68,length=4.7;
      box(x,.23,z,1.2,.46,length,'#815058');
      for(const y of [.68,.87,1.06,1.24])box(x-.54,y,z,.034,.034,length,'#514c4e');
      for(const dz of [-2.27,0,2.27])box(x-.54,.85,z+dz,.043,.78,.043,'#514c4e');
      solid(x,z,1.2,length);
    }else instructor();
  }
  function flexMedia() {
    const workWidth=width*.44,workDepth=depth*.39;
    table(0,.25,workWidth,workDepth,.77,'#a98a67');solid(0,.25,workWidth,workDepth);
    const spaces=Math.max(2,Math.floor(workWidth/.77));
    for(const side of [-1,1])for(let i=0;i<spaces;i++){
      const x=(i+.5-spaces/2)*workWidth/spaces,z=.25+side*(workDepth/2+.36);
      chair(x,z,side===1?0:Math.PI);solid(x,z,.48,.47);
      for(const s of [-1,1])round(x+s*.14,.048,z+.06,.077,.065,.077,'#42494a');
    }
    const z=-D+.54;
    for(let i=0;i<3;i++){
      const x=(i-1)*1.32;table(x,z,1.30,.69);monitor(x,z-.10,.8);solid(x,z,1.30,.72);
    }
    const cabinetX=-W+.69;
    box(cabinetX,.52,-.57,.95,1.02,1.67,'#86918c');solid(cabinetX,-.57,.99,1.68);
    for(let i=0;i<8;i++){
      const y=.13+i*.115;
      box(cabinetX+.48,y,-.57,.025,.083,1.59,'#a5ada5');
      box(cabinetX+.51,y,-.57,.037,.021,.26,'#495755');
    }
    const px=W-.80;
    for(const side of [-1,1])box(px,.46,side*.54,.59,.85,.067,'#515e62');
    box(px,.95,0,.76,.33,1.74,'#c4c9c2');box(px-.37,.92,0,.07,.08,1.51,'#3c4648');
    box(px-.44,.81,0,.24,.027,1.39,'#e5e3d7',0,0,-.21);
    solid(px-.05,0,1.02,1.76);
  }
  function seminar() {
    const rz=Math.max(.64,Math.min(D-1.37,D*.61)),rx=Math.max(.54,Math.min(W-1.35,W*.58));
    round(0,.752,0,2*rx,.095,2*rz,oak);
    for(const k of [-1,1])round(0,.37,k*rz*.48,.47,.7,.55,leg);
    // Compact rectangles approximate the oval without closing its corner aisles.
    for(let i=0;i<5;i++){
      const z=((i+.5)/5*2-1)*rz,w=2*rx*Math.sqrt(1-(z/rz)**2);
      solid(0,z,w,2*rz/5);
    }
    const circumference=2*Math.PI*Math.sqrt(((rz+.36)**2+(rx+.36)**2)/2);
    const count=Math.min(seats,Math.max(4,Math.floor(circumference/.56)));
    for(let i=0;i<count;i++){
      const theta=Math.PI*2*(i+.5)/count,x=(rx+.34)*Math.sin(theta),z=(rz+.34)*Math.cos(theta);
      chair(x,z,theta);solid(x,z,.47,.47);
    }
    box(0,.81,-.21,.29,.018,.21,'#8f9d86',-.18);
    box(.16,.81,.31,.22,.012,.3,'#e8ded0',.1);
  }
  function bookArts() {
    // Drawer fronts, brass pulls and the divided composing case distinguish the
    // type cabinets from ordinary laboratory base units.
    const wood='#aa7952',edge='#6e4a35',brass='#c19e65';
    const cabinetZ=-D+.49,caseCount=Math.max(2,Math.min(5,Math.floor((width-2)/1.16)));
    for(let i=0;i<caseCount;i++){
      const x=(i-(caseCount-1)/2)*1.13;
      box(x,.51,cabinetZ,1.07,1.02,.69,wood);
      box(x,1.035,cabinetZ,1.12,.058,.75,'#846345');
      for(let j=0;j<10;j++) {
        const y=.125+j*.085;
        box(x,y,cabinetZ+.358,.96,.072,.036,j%2?'#ad8058':'#a67850');
        for(const side of [-1,1])box(x+side*.3,y+.006,cabinetZ+.384,.072,.018,.023,brass);
      }
      if(i===0||i===caseCount-1){
        box(x,1.085,cabinetZ+.035,.91,.04,.49,edge,0,-.07);
        for(let j=0;j<8;j++)box(x+(j-3.5)*.105,1.12,cabinetZ+.04,.018,.04,.46,'#b88c62',0,-.07);
        for(let j=0;j<4;j++)box(x,1.12,cabinetZ+(j-1.5)*.112+.04,.90,.04,.018,'#b88c62');
      }
      solid(x,cabinetZ,1.12,.77);
    }
    // A flatbed proof press has a long type bed, travelling ink cylinder and
    // an outboard handwheel. The cabinet and press quantities are illustrative.
    const presses=depth>7.8?2:1;
    for(let i=0;i<presses;i++){
      const x=-W+.87,z=-D+2.42+i*2.65,green=i?'#82918a':'#748982',metal='#a2a69a';
      box(x,.47,z,.89,.84,1.73,green);box(x,.93,z,.96,.12,1.91,metal);
      for(const side of [-1,1])box(x+side*.42,1.04,z,.065,.10,1.88,'#616762');
      box(x,.995,z+.18,.66,.035,.95,'#6c7470');
      round(x,1.22,z-.37,.43,.72,.43,'#46534f',0,0,Math.PI/2);
      for(const side of [-1,1])box(x+side*.39,1.21,z-.37,.078,.45,.51,green);
      round(x+.49,1.19,z-.38,.44,.056,.44,'#3d4945',0,0,Math.PI/2);
      round(x+.523,1.19,z-.38,.33,.029,.33,metal,0,0,Math.PI/2);
      round(x+.55,1.19,z-.38,.10,.11,.10,'#515e58',0,0,Math.PI/2);
      solid(x,z,1.23,1.96);
    }
    const tx=Math.max(.58,W*.27),tz=.20,tw=Math.min(2.7,width*.34),td=Math.min(2.2,depth*.29);
    table(tx,tz,tw,td,.78,'#b59b78');solid(tx,tz,tw,td);
    for(const side of [-1,1])for(let i=0;i<2;i++){
      const x=tx+(i-.5)*tw*.55,z=tz+side*(td*.5+.34);
      chair(x,z,side===1?0:Math.PI,0,'#a44840');solid(x,z,.47,.46);
    }
    box(tx-.21,.83,tz-.14,.43,.025,.29,'#e5ddca',.12);
    box(tx+.24,.84,tz+.18,.33,.042,.24,'#9b644b',-.16);
  }
  function grandPiano(x,z,openLid=false) {
    const ebony='#292c2c',rim='#363b3a',metal='#ae9465',keys='#f0e9d8';
    // Rounded tail and the curved treble side narrow behind the keyboard.
    box(x,.89,z+.12,1.51,.30,1.05,ebony);
    box(x-.38,.89,z-.53,.75,.30,.71,ebony);
    round(x-.34,.89,z-.65,.83,.30,.94,ebony);
    round(x+.09,.89,z-.27,1.20,.30,.80,ebony);
    box(x,1.065,z+.11,1.55,.048,1.06,rim);
    round(x-.34,1.065,z-.65,.85,.048,.97,rim);
    round(x+.09,1.065,z-.27,1.22,.048,.82,rim);
    box(x-.375,1.065,z-.54,.78,.048,.74,rim);
    if(openLid){
      box(x+.02,1.49,z-.06,1.47,.048,1.31,ebony,0,0,-.57);
      box(x-.35,1.39,z-.43,.035,.65,.035,'#a18661',0,0,.12);
    }
    box(x,.76,z+.70,1.54,.11,.28,ebony);
    for(let j=0;j<36;j++){
      const xx=x-.72+(j+.5)*1.44/36;
      box(xx,.824,z+.72,.038,.023,.20,keys);
      if(j%7!==2&&j%7!==6&&j!==35)box(xx+.020,.849,z+.67,.019,.032,.12,'#303333');
    }
    for(const [dx,dz] of [[-.57,.51],[.57,.51],[-.34,-.78]]){
      box(x+dx,.40,z+dz,.095,.72,.105,ebony);
      round(x+dx,.066,z+dz,.108,.055,.108,metal);
    }
    box(x,.40,z+.34,.10,.62,.11,ebony);
    for(let j=0;j<3;j++)box(x+(j-1)*.054,.14,z+.44,.035,.036,.14,metal);
    table(x,z+1.24,.80,.35,.48,'#393837');
    solid(x,z+.12,1.55,2.57);
  }
  function rehearsal() {
    const pendleton=room?.id==='pendleton-west-rehearsal-hall';
    grandPiano(pendleton?W-1.63:-Math.min(W*.36,2.65),-D+2.05,pendleton);
    if(pendleton){
      // The photographed arrangement has three ranks of movable ensemble
      // chairs turned across the hall, with open floor alongside the piano.
      for(let row=0;row<3;row++)for(let j=0;j<6;j++){
        const x=-W+1.40+row*1.22,z=-D+2.32+j*.83;
        box(x,.455,z,.43,.043,.42,'#353735');
        box(x-.20,.675,z,.052,.34,.40,'#373938',0,0,.12);
        for(const side of [-1,1])for(const end of [-1,1]){
          box(x+side*.18,.23,z+end*.16,.032,.45,.032,'#565856',0,0,side*.09);
        }
        solid(x,z,.45,.44);
      }
      return;
    }
    const count=profile.capacity??18;
    const perSide=Math.max(1,Math.min(Math.ceil(Math.sqrt(count)*.7),Math.floor((W-1.25)/.76)));
    const first=-D+4.35,rows=Math.max(1,Math.floor((D-1.05-first)/1.12)+1);
    const max=Math.min(count,rows*2*perSide);
    for(let i=0;i<max;i++){
      const row=Math.floor(i/(2*perSide)),col=i%(2*perSide),side=col%2?-1:1;
      const x=side*(.87+Math.floor(col/2)*.76),z=first+row*1.12;
      chair(x,z,side*.09,0,'#343a39');solid(x,z,.47,.47);
    }
  }
  function activeLearning() {
    const cols=width>10?4:2,rows=Math.min(3,Math.max(1,Math.floor((depth-3.1)/2.05)));
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const x=(j-(cols-1)/2)*(width-1.6)/cols,z=-D+2.5+i*2.05;
      table(x,z,1.47,.79,.75,'#b59c77');solid(x,z,1.47,.79);
      for(const s of [-1,1])for(const t of [-1,1]){
        chair(x+t*.39,z+s*.70,s===1?0:Math.PI);solid(x+t*.39,z+s*.7,.47,.47);
      }
    }
    instructor();
  }
  function music() {
    const px=-W+1.4,pz=-D+1.38;
    box(px,.86,pz,1.56,.86,.52,'#403b36');box(px,.71,pz+.36,1.57,.14,.34,'#383632');
    for(const s of [-1,1])box(px+s*.66,.34,pz+.27,.09,.66,.09,'#443d35');
    box(px,1.32,pz,1.64,.054,.56,'#554b3e');
    for(let i=0;i<28;i++){
      const x=px-.72+(i+.5)*1.44/28;
      box(x,.80,pz+.41,.047,.037,.18,'#e9e3d6');
      if(i%7!==2&&i%7!==6&&i<27)box(x+.025,.84,pz+.37,.027,.044,.096,'#343332');
    }
    table(px,pz+1.02,.82,.36,.47,'#665343');
    solid(px,pz+.40,1.62,1.68);
    const count=Math.min(seats,Math.max(2,Math.floor(width/1.25))*Math.max(1,Math.floor((depth-3)/1.65)),18);
    const cols=Math.max(1,Math.min(Math.ceil(Math.sqrt(count*width/depth)),Math.floor((width-1.8)/1.2)));
    for(let i=0;i<count;i++) {
      const row=Math.floor(i/cols),col=i%cols,side=col%2?-1:1;
      const x=side*(.87+Math.floor(col/2)*1.17),z=-D+3.48+row*1.49;
      if(z>D-1.2||Math.abs(x)>W-.55)continue;
      chair(x,z);solid(x,z-.23,.51,1.02);
      box(x,.55,z-.66,.045,1.09,.045,leg);box(x,.055,z-.66,.38,.06,.32,leg);
      box(x,1.18,z-.67,.43,.28,.034,'#445151',0,-.2);
    }
  }
  function studio() {
    const cols=Math.max(1,Math.floor((width-2.4)/1.5)),rows=Math.max(1,Math.floor((depth-3.2)/1.7));
    const count=Math.min(seats,cols*rows,22);
    for(let i=0;i<count;i++) {
      const c=i%cols,r=Math.floor(i/cols),side=c%2?-1:1;
      const x=side*(1.0+Math.floor(c/2)*1.51),z=-D+2+r*1.72;
      if(Math.abs(x)>W-.5||z>D-1.4)continue;
      if(/potter|ceramic|clay/.test(raw)) {
        box(x,.35,z,.66,.67,.67,'#b1b0a1');round(x,.7,z,.52,.08,.52,'#888e8d');
        round(x,.83,z,.18,.19,.19,'#b78f75');
      }else{
        for(const side of [-1,1])box(x+side*.18,.75,z,.055,1.54,.06,'#ad8458',0,-.11,side*.095);
        box(x,.53,z-.22,.06,1.11,.06,'#aa8056',0,.32);
        box(x,1.23,z+.085,.63,.77,.044,['#e9deb7','#d9ddd0','#e6d4bf'][i%3],0,-.11);
        box(x,.85,z+.12,.75,.05,.12,'#9e7855');
      }
      solid(x,z,.78,.68);
    }
    instructor();
  }
  function dance() {
    // A continuous floor between the two wall-mounted ballet barres.
    for(const side of [-1,1]) {
      const x=side*(W-.24);
      box(x,1.06,0,.052,.052,depth-1.7,oak);
      const count=Math.max(2,Math.ceil((depth-2)/2.1));
      for(let i=0;i<count;i++)box(side*(W-.12),.99,(i/(count-1)-.5)*(depth-2),.25,.044,.045,leg);
    }
    const x=-W+.68,z=-D+.62;
    box(x,.44,z,.74,.88,.56,'#5d6663');round(x,.96,z,.27,.15,.28,'#394746');
    solid(x,z,.74,.56);
  }
  if(room?.id==='clapp-library-book-arts'||/type cabinets|letterpress printing/.test(raw))bookArts();
  else if(room?.id==='pendleton-west-rehearsal-hall'||/grand piano/.test(raw))rehearsal();
  else if(room?.id==='pendleton-west-309')flexMedia();
  else if(/active learning/.test(raw))activeLearning();
  else if(kind==='seminar')seminar();
  else if(kind==='music')music();
  else if(kind==='studio')studio();
  else if(kind==='dance')dance();
  else rows();
  return solids;
}
