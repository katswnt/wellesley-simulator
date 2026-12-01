import {grandPiano} from './parlor-furniture.js';

// Representative college furnishings. Room-local metres, front door on +z.
export function furnishResidence(b,p,room){
  const {width:w,depth:d,raw}=p,solids=[];
  const wood=['#a37550','#9a7450','#ac8961'][p.seed%3],edge='#6c503b',oak='#b39167';
  const fabric=['#708d88','#8b88a2','#7f8da4','#a48c77'][p.seed%4];
  const block=(x,z,ww,dd)=>solids.push([x-ww/2,z-dd/2,x+ww/2,z+dd/2]);
  function drawers(x,z,width,height,depth) {
    b.box(x,height/2,z,width,height,depth,wood);
    b.box(x,height+.025,z,width+.04,.05,depth+.04,oak);
    for(let i=0;i<3;i++){
      const y=(i+.5)*height/3;
      b.box(x,y,z+depth/2+.012,width-.07,height/3-.03,.025,wood);
      b.box(x,y+.035,z+depth/2+.052,width*.23,.022,.056,'#6d6760');
    }
    block(x,z,width,depth);
  }
  function desk(x,z,side){
    const ww=.66,dd=1.14,inner=x-side*.29;
    b.box(x,.745,z,ww,.065,dd,oak);
    for(const dx of [-.26,.26])for(const dz of [-.48,.48])b.box(x+dx,.36,z+dz,.052,.72,.052,edge);
    b.box(x-side*.18,.65,z,.12,.11,dd-.08,wood);
    b.box(x,.804,z-.15,.26,.034,.37,'#ad8565');
    b.box(x,.834,z-.16,.22,.035,.31,'#81928c');
    b.round(x+.1*side,.81,z+.35,.15,.04,.15,'#665e52');b.box(x+.1*side,.99,z+.35,.022,.36,.022,'#665e52');
    b.round(x+.1*side,1.18,z+.35,.21,.14,.21,'#d9c4a0');
    const cx=inner-side*.23;
    b.box(cx,.46,z,.42,.055,.4,wood);
    for(const dx of [-.16,.16])for(const dz of [-.15,.15])b.box(cx+dx,.22,z+dz,.035,.44,.035,edge);
    b.box(cx-side*.19,.68,z,.038,.42,.38,wood);
    block(x-side*.12,z,ww+.24,dd);
  }
  function bed(x,z,accent){
    const ww=1.04,dd=2.10;
    b.box(x,.42,z,ww,.23,dd,wood);
    for(const dx of [-.44,.44])for(const dz of [-.93,.93])b.box(x+dx,.22,z+dz,.085,.44,.085,edge);
    b.box(x,.6,z,ww-.06,.19,dd-.05,'#f1e8d7');
    b.box(x,.716,z+.28,ww+.008,.052,1.45,accent);
    b.box(x,.746,z-.35,ww+.015,.042,.17,'#d7d5bf');
    b.box(x,.748,z-.71,.73,.12,.38,'#efe8d7');
    b.box(x,.68,z-1.065,ww+.05,.65,.075,wood);
    block(x,z,ww,dd);
  }
  function shelf(x,z,ww,h,dd){
    b.box(x,h/2,z-dd/2,ww,h,.042,edge);
    for(const dx of [-1,1])b.box(x+dx*(ww/2-.025),h/2,z,.055,h,dd,wood);
    for(let i=0;i<=4;i++)b.box(x,i*h/4+.019,z,ww,.038,dd,oak);
    const colors=['#687e77','#985f4c','#8b785a','#6f7185','#ac936a'];
    for(let j=0;j<3;j++)for(let i=0;i<Math.floor(ww/.135)-1;i++){
      const hh=.18+((i*7+j*5+p.seed)%8)*.011;
      b.box(x-ww/2+.12+i*.111,j*h/4+.045+hh/2,z+.015,.073,hh,dd*.68,colors[(i+j)%colors.length],0,0,(i%5-2)*.016);
    }
    block(x,z,ww,dd);
  }
  function couch(x,z,angle,ww,accent){
    const rot=(lx,lz)=>[x+Math.cos(angle)*lx+Math.sin(angle)*lz,z-Math.sin(angle)*lx+Math.cos(angle)*lz];
    const piece=(lx,y,lz,w,h,d,c)=>{const [cx,cz]=rot(lx,lz);b.box(cx,y,cz,w,h,d,c,angle);};
    piece(0,.25,0,ww,.32,.76,accent);piece(0,.68,-.31,ww,.68,.20,accent);
    for(const sx of [-1,1])piece(sx*(ww/2-.1),.52,0,.18,.34,.8,accent);
    for(let i=0;i<Math.ceil(ww/.77);i++){
      const n=Math.ceil(ww/.77),cw=(ww-.38)/n;
      piece(-ww/2+.19+cw*(i+.5),.455,.025,cw-.011,.14,.54,accent);
    }
    block(x,z,Math.abs(Math.cos(angle))*ww+Math.abs(Math.sin(angle))*.8,Math.abs(Math.sin(angle))*ww+Math.abs(Math.cos(angle))*.8);
  }
  function diningTable(x,z,ww=1.4){
    b.box(x,.75,z,ww,.07,.79,oak);
    for(const dx of [-1,1])for(const dz of [-1,1]) {
      b.box(x+dx*(ww/2-.12),.36,z+dz*.28,.06,.72,.06,edge);
      const cx=x+dx*ww*.27,cz=z+dz*.59;
      b.box(cx,.44,cz,.39,.07,.37,wood);b.box(cx,.22,cz,.28,.42,.22,edge);
      b.box(cx,.69,cz+dz*.15,.35,.38,.055,wood);
    }
    block(x,z,ww,.79+2*.39);
  }
  function kitchenette(x,z,ww=1.70){
    b.box(x,.44,z,ww,.88,.62,wood);b.box(x,.91,z,ww+.05,.075,.66,'#bebeb0');
    b.box(x-.25,.953,z,.51,.017,.35,'#737f80');
    b.box(x-.25,1.065,z-.15,.034,.22,.03,'#949b96');
    b.round(x+.49,.96,z+.05,.24,.018,.24,'#434b49');
    for(let i=0;i<3;i++)b.box(x+(i-1)*ww/3,.45,z+.327,ww/3-.05,.68,.025,oak);
    block(x,z,ww,.66);
  }
  if(room.id==='tower-court-princess-suite'){
    // A standalone study. The student account supports these Tower furnishings;
    // the placement and the blue-and-gold writing area are this scene's design.
    bed(-w/2+.91,-d/2+1.49,'#536d82');
    drawers(-w/2+.56,.60,.91,.92,.56);
    desk(w/2-.58,-d*.20,1);
    shelf(w/2-1.36,-d/2+.23,1.68,1.40,.39);
    couch(-w/2+1.20,d/2-1.14,Math.PI/2,1.58,'#738779');
    const rugX=.2,rugZ=-.56;
    for(const [level,ww,dd,color] of [[.012,2.5,2.86,'#684b45'],[.018,2.36,2.69,'#c2a97b'],[.024,2.23,2.55,'#465e6b']]){
      b.box(rugX,level,rugZ,ww,.009,dd,color);
    }
    for(const dz of [-.81,0,.81])b.box(rugX,.033,rugZ+dz,.40,.009,.40,'#bda779',Math.PI/4);
    const x=w/2-.58,z=-d*.20;
    b.box(x,.792,z+.08,.31,.021,.23,'#364e72',.12);
    b.box(x+.06,.809,z+.085,.096,.009,.12,'#ccb577',.12);
    // A noticeboard by the desk holds stationery for the house president.
    b.box(w/2-.070,1.65,z,.048,.84,1.08,'#74553f');
    b.box(w/2-.101,1.65,z,.018,.75,.99,'#b6a17e');
    for(const [oy,oz,color] of [[.12,-.24,'#e9e2c9'],[-.11,-.05,'#e9d7af'],[.10,.22,'#e3e4d7']]){
      b.box(w/2-.116,1.65+oy,z+oz,.009,.24,.18,color);
      b.round(w/2-.124,1.75+oy,z+oz,.015,.018,.015,'#4c5663');
    }
    return solids;
  }
  if(p.kind==='bedroom'){
    for(let i=0;i<p.beds;i++){
      const side=i%2===0?-1:1,row=Math.floor(i/2),rows=Math.ceil(p.beds/2);
      const z=-d/2+1.42+row*(d-2.65)/Math.max(1,rows-1);
      bed(side*(w/2-.69),z,i%2?['#a7ac8c','#87a7b4','#a8929d'][p.seed%3]:fabric);
      const deskZ=rows===1?d/2-1.02:Math.max(-d/2+.75,Math.min(d/2-.75,(row+.55)*d/rows-d/2));
      if(rows===1)desk(side*(w/2-.42),deskZ,side);
      else if(i===0||i===1)desk(side*(w/2-.42),0,side);
    }
    const centerWidth=Math.min(1.25,Math.max(.84,w*.22));
    const endFixture=room.features?.includes('window-seat')||room.id==='severance-hall-212';
    if(/walk.in.closet/.test(raw)){
      for(const side of [-1,1]){
        b.box(side*.83,1.31,-d/2+.68,.09,2.62,1.35,'#dbd7c8');block(side*.83,-d/2+.68,.09,1.35);
      }
      b.box(0,1.96,-d/2+.21,1.57,.06,.37,oak);b.box(0,1.72,-d/2+.33,1.56,.04,.04,'#a89d89');
      drawers(w*.21,d/2-.37,centerWidth,.87,.54);
    }else if(endFixture)drawers(w*.23,d/2-.37,centerWidth,.90,.49);
    else if(!/three.closets/.test(raw))drawers(0,-d/2+.29,centerWidth,.90,.49);
    if(p.beds>2)desk(w*.19,-d/2+(endFixture?1.31:.76),1);
    if(p.beds>3)desk(-w*.19,-d/2+.76,-1);
    if(/apartment|suite/.test(room.roomType||'')){
      const x=w*.18;
      b.box(x,1.24,d*.16,.09,2.48,d*.30,'#e5dfcc');block(x,d*.16,.09,d*.30);
      if(room.roomType==='apartment')kitchenette(w*.28,d/2-.48);
      else couch(w*.32,.05,-Math.PI/2,1.44,'#89988c');
    }
    if(/three.closets/.test(raw)){
      for(let i=0;i<3;i++){
        const x=(i-1)*.84,z=-d/2+.33;
        b.box(x,1.15,z,.80,2.3,.57,'#a4815d');b.box(x,1.15,z+.30,.73,2.16,.04,'#b79673');
        b.round(x+.24,1.09,z+.34,.053,.055,.053,'#847963');block(x,z,.81,.65);
      }
    }
    if(/bookcases/.test(raw))shelf(-w*.19,-d/2+.25,.68,1.71,.39);
    if(/gathering.space/.test(raw))couch(w*.32,0,-Math.PI/2,1.22,'#899380');
    if(p.beds===1) {
      const x=w/2-.39,z=-d/2+1.03;
      b.box(x,1.01,z,.65,2.02,1.08,wood);b.box(x-.34,.99,z,.04,1.89,.99,oak);
      b.box(x-.38,.95,z+.28,.05,.19,.028,'#655d51');block(x,z,.69,1.08);
    }
  }else if(p.kind==='kitchen'){
    const z=-d/2+.42;
    b.box(0,.45,z,w-1,.9,.68,wood);b.box(0,.94,z,w-.9,.09,.73,'#bcbcaf');
    b.box(0,.992,z,1.02,.014,.51,'#858b87');b.round(.29,1.12,z-.18,.042,.24,.042,'#818a86');
    for(let x=-w/2+.8;x<w/2-.5;x+=.68)b.box(x,.48,z+.35,.63,.74,.032,oak);
    block(0,z,w-.9,.73);
  }else{
    if(/dining.tables/.test(raw)){
      for(const x of [-w*.24,w*.24])for(const z of [-d*.21,d*.21])diningTable(x,z);
    }else if(/bookcases|reading.tables/.test(raw)){
      for(const x of [-w*.26,0,w*.26])shelf(x,-d/2+.31,w*.23,2.08,.49);
      for(const x of [-w*.22,w*.22])diningTable(x,0);
    }else{
      const z=d*.05;
      couch(-w*.31,z,Math.PI/2,2.1,fabric);couch(w*.31,z,-Math.PI/2,2.1,'#a39b82');
      b.box(0,.40,z,1.34,.075,.70,oak);for(const x of [-.57,.57])for(const dz of [-.26,.26])b.box(x,.19,z+dz,.065,.38,.065,edge);block(0,z,1.34,.7);
      if(/three.sofas/.test(raw))couch(0,-d*.28,0,2.13,'#8d897d');
      if(/piano/.test(raw))solids.push(grandPiano(b,w*.28,-d*.31));
      else shelf(w*.27,-d/2+.31,1.45,1.35,.49);
      if(/study.tables/.test(raw))diningTable(-w*.25,-d*.32,1.17);
      if(/wall.art/.test(raw))for(let i=0;i<5;i++) {
        const x=(i-2)*w*.14;
        b.box(x,1.68,-d/2+.09,.68,.95,.04,'#7d705a');b.box(x,1.68,-d/2+.118,.59,.86,.017,['#738f8c','#ceac79','#8198b2','#9b7b95','#8eab8d'][i]);
        b.box(x+.07,1.76,-d/2+.13,.22,.3,.009,'#eadcb4',0,0,-.4);
      }
    }
  }
  if(/fireplace/.test(raw)){
    const x=-w*.25,z=-d/2+.10;
    b.box(x,.45,z,1.65,.9,.22,'#8a7868');b.box(x,.42,z+.13,.83,.71,.035,'#3e3732');
    b.box(x,.96,z+.035,1.84,.12,.36,edge);block(x,z,1.84,.38);
  }
  return solids;
}
