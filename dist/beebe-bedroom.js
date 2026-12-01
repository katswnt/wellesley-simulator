import * as T from './vendor/three.module.min.js';
import {Batch} from './landscape-kit.js';
import {roomBuilder} from './indoor-kit.js';

// A furnishing study from two alum-supplied photos. The room is unnumbered.
// Coordinates describe this vignette and its invented hallway only.
export const beebeBedroomId='beebe-hall-bedroom-and-hall';
// A continuous monochrome print above three rows of small prints is visible
// in the bedroom reference. These pictured landscapes are original motifs.
function studyPrints(group,wallZ){
  const w=256,h=128,pixels=new Uint8Array(w*h*4),paper=new Batch();
  const skies=[[181,202,209],[218,197,145],[175,198,209],[211,185,167]];
  const distant=[[132,155,166],[146,146,115],[127,152,137],[158,143,129]];
  const near=[[52,89,88],[122,101,69],[78,102,72],[82,104,128]];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x%32)/32,v=(y%32)/32,id=(y>>5)*8+(x>>5);
    let rgb;
    if(id===2){
      // Diffuse paper-white wall colour at the boundary of the task lamp's pool.
      const r=Math.hypot((u-.50)*2.05,(v-.49)*2.15),g=Math.max(0,1-r)**1.35;
      rgb=[240+15*g,235+19*g,222-10*g];
    }else if(y>=96){
      const a=x/w,b=(y-96)/32;
      // Layered pale rock silhouettes, drawn independently of the photo.
      const n=3*Math.sin(x*.53+y*.29),rock=b<.48+.25*Math.sin(11*a+.4)+.11*Math.sin(33*a);
      const ridge=.16+.31*Math.sin(6*a+1.2)+.14*Math.sin(24*a+1);
      const value=(rock?(b<ridge?152+20*Math.sin(3*a+7*b):188+17*Math.cos(18*a-6*b)):232+9*b)+n;
      rgb=[value,value+1,value+2];
    }else{
      const pal=id%4,water=id%3===0;
      const ridge=.58+.16*Math.sin(id*1.2+u*3)+.075*Math.cos(u*9+id);
      const bank=.34+.08*Math.sin(u*7+id);
      rgb=v>ridge?skies[pal]:v>bank?distant[pal]:near[pal];
      if(water&&v<bank-.03)rgb=[93,139+4*Math.sin(v*52),152];
      const tree=u-(.19+.62*((id*11%17)/17));
      if(!water&&v>.21&&v<.69-.045*(id%3)-2.1*Math.abs(tree))rgb=[59+5*pal,84+4*pal,72];
      if(id%4===2&&Math.abs(u-.48)<.19&&v>.20&&v<.54-1.1*Math.max(0,Math.abs(u-.48)-.09))rgb=[155,98,72];
      if(id%4===1&&Math.hypot(u-.69,v-.77)<.115)rgb=[239,202,147];
    }
    pixels.set([...rgb,255],(y*w+x)*4);
  }
  const map=new T.DataTexture(pixels,w,h);map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
  const sheet=(x,y,width,height,z,tint,uv)=>paper.quad([x,y,z],[x+width,y,z],[x+width,y+height,z],[x,y+height,z],tint,uv);
  const sample=(x,y,ww,hh)=>[[x+.5,y+.5],[x+ww-.5,y+.5],[x+ww-.5,y+hh-.5],[x+.5,y+hh-.5]].map(([u,v])=>[u/w,v/h]);
  const white=sample(2,125,1,1),z=wallZ+.065;
  sheet(-1.57,.80,1.12,1.02,z-.011,'#ffffff',sample(64,0,32,32));
  sheet(-.99,2,1.85,.55,z,'#ffffff',sample(0,96,w,32));
  for(let row=0;row<3;row++)for(let col=0;col<7;col++){
    const x=-.86+col*.211,y=1.425+row*.183+.004*Math.sin(col*4+row);
    const width=.192,height=.163,i=(row*7+col)*11%24;
    sheet(x,y,width,height,z,'#fffdf4',white);
    sheet(x+.007,y+.009,width-.014,height-.016,z+.001,'#ffffff',sample(i%8*32,(i>>3)*32,32,32));
  }
  for(let i=0;i<4;i++){
    const x=-.85+i*.201,y=1.17+(i%2)*.058;
    sheet(x,y,.169,.179,z,'#fff8e2',white);
    sheet(x+.013,y+.063,.143,.096,z+.001,'#eee1cb',sample((i+3)*32,0,32,32));
  }
  paper.mesh(group,map).name='Beebe · original illustrated study prints';
}
export function furnishBeebeBedroom(group){
  const b=roomBuilder(group),grain=new Batch(),fixtures=[];
  const honey='#b9864f',oak='#9d6b3c',end='#8b603c',lip='#c18d57';
  function solid(l,t,r,bottom){fixtures.push({roomId:beebeBedroomId,polygon:[[l,t],[r,t],[r,bottom],[l,bottom]],bounds:[l,t,r,bottom]});}
  function board(x,y,z,w,h,d,tint=honey){
    b.box(x,y,z,w,h,d,tint);
    const l=x-w/2,r=x+w/2,t=z-d/2,f=z+d/2,Y=y+h/2+.0012,F=f+.0012;
    grain.quad([l,Y,t],[l,Y,f],[r,Y,f],[r,Y,t],tint,[[0,0],[0,1],[1,1],[1,0]]);
    grain.quad([l,y-h/2,F],[r,y-h/2,F],[r,y+h/2,F],[l,y+h/2,F],tint);
  }
  function rod(a,c,r,tint){
    const x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2],len=Math.hypot(x,y,z);
    if(len)b.round((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,r*2,len,r*2,tint,Math.atan2(x,z),Math.acos(y/len));
  }
  function windsor(x,z){
    const seat=.47;
    b.round(x,seat,z,.49,.073,.44,honey);
    for(const dx of [-.18,.18])for(const dz of [-.16,.16])rod([x+dx*1.24,.018,z+dz*1.2],[x+dx,seat,z+dz],.018,oak);
    for(const dx of [-.19,.19])rod([x+dx,.18,z-.17],[x+dx,.18,z+.18],.012,oak);
    rod([x-.19,.18,z],[x+.19,.18,z],.012,oak);
    const arc=[];
    for(let i=0;i<=14;i++){
      const a=Math.PI*i/14;arc.push([x+.237*Math.cos(a),seat+.035+.487*Math.sin(a)**.58,z+.172+.066*Math.sin(a)]);
    }
    for(let i=1;i<arc.length;i++)rod(arc[i-1],arc[i],.021,end);
    for(let i=-2;i<=2;i++){
      const dx=i*.076,top=Math.sqrt(1-(dx/.237)**2);
      rod([x+dx*.87,seat+.026,z+.148],[x+dx,seat+.03+.482*top**.58,z+.17+.066*top],.013,oak);
    }
  }
  function drawer(x,y,z,w,h){
    board(x,y,z,w,h,.04,honey);b.box(x,y+.026,z+.022,w*.22,.03,.01,'#715235');
    b.box(x,y+.040,z+.031,w*.23,.009,.012,'#9f835c');
  }
  const back=-2.05,deskZ=back+.42,top=.803;
  for(const x of [-1.47,-.175]){
    board(x,top-.04,deskZ,1.28,.08,.73,lip);
    board(x+.423,.366,deskZ,.377,.713,.671,oak);board(x-.578,.365,deskZ,.060,.712,.66,oak);
    board(x-.13,.68,deskZ+.185,.75,.123,.28);b.box(x,.59,deskZ-.284,1.12,.27,.057,oak);
    for(let j=0;j<3;j++)drawer(x+.425,.145+j*.214,deskZ+.34,.349,.201);
    windsor(x-.17,deskZ+.67);solid(x-.64,deskZ-.366,x+.64,deskZ+.38);
    solid(x-.45,deskZ+.44,x+.11,deskZ+.93);
  }
  // Unbranded, everyday study lights. All paper and book covers are original blocks of colour.
  b.round(-.99,top+.017,deskZ-.19,.18,.034,.11,'#33352f');
  rod([-.99,top+.017,deskZ-.19],[-.99,1.27,deskZ-.19],.014,'#383931');
  rod([-.99,1.27,deskZ-.19],[-.91,1.42,deskZ-.17],.022,'#3b3930');
  rod([-.984,1.275,deskZ-.167],[-.904,1.414,deskZ-.147],.014,'#fff2ca');
  b.round(.13,.843,deskZ-.16,.149,.067,.15,'#c5b58e');b.round(.13,1.003,deskZ-.16,.047,.268,.047,'#baaa82');
  const shade=new T.CylinderGeometry(.093,.178,.212,14,1,false).toNonIndexed();
  b.shape(shade,.13,1.22,deskZ-.16,1,1,1,'#ece6d5');shade.dispose();
  const books=['#4a5a55','#b18d62','#425063','#af6450','#d7c7aa'];
  books.forEach((tint,i)=>{const h=.18+.029*(i%3);b.box(-.66+i*.036,top+h/2,deskZ-.17,.033,h,.13,tint);});
  b.box(-1.55,top+.009,deskZ+.105,.32,.016,.218,'#a4a6a0');
  // Small unbranded study items. Keep the clearer left desktop, as pictured.
  for(const [x,z,cover] of [[-.28,-.12,'#715649'],[-.24,-.14,'#54626d']]){
    const y=top+.014+(x>-.27?.031:0);
    b.box(x,y,deskZ+z,.25,.027,.18,cover,.08);
    b.box(x,y,deskZ+z+.089,.242,.017,.005,'#ece2c7',.08);
  }
  for(const [x,z,tall,width,col] of [[-.67,.10,.23,.072,'#afbec1'],[-.43,.14,.095,.087,'#bd725e'],[-.08,-.14,.114,.081,'#f2ead7']]){
    b.round(x,top+tall/2,deskZ+z,width,tall,width,col);
    b.round(x,top+tall+.002,deskZ+z,width*.81,.006,width*.81,'#625949');
  }
  studyPrints(group,back);
  // The radiator is just visible between the second desk and tall drawer chest.
  for(let j=0;j<11;j++){
    const x=.56+j*.050;b.round(x,.36,back+.131,.043,.57,.133,'#838787');
    b.box(x,.365,back+.10,.033,.55,.118,'#737776');
  }
  for(const y of [.114,.589])b.box(.82,y,back+.105,.63,.055,.09,'#727675');
  for(const x of [.58,1.04])b.box(x,.061,back+.13,.05,.12,.13,'#757979');
  solid(.50,back,1.12,back+.22);
  board(1.63,.705,back+.33,.93,1.4,.59,oak);board(1.63,1.42,back+.33,.99,.054,.63,lip);
  for(let j=0;j<5;j++)drawer(1.63,.191+j*.256,back+.64,.876,.242);
  solid(1.12,back,2.13,back+.67);
  for(const z of [-.53,1.51])for(const x of [1.56,2.53])board(x,.52,z,.079,1.04,.079,oak);
  board(2.045,.53,.49,1.02,.15,2.07,oak);b.box(2.045,.666,.49,.985,.20,2.01,'#e6e0cc');
  b.box(2.045,.79,.85,.991,.057,1.29,'#e2d2a6');b.box(2.045,.81,-.24,.80,.106,.40,'#f4ecdc');
  solid(1.50,-.59,2.60,1.59);
  b.box(0,2.14,back+.056,5.31,.012,.009,'#c9c0b0');
  // Dark wood lines the full depth of the opening between the two carpets.
  // The blue-gray floor and the walkable offset beyond are in the study plan.
  const hallX=-1.32,openingZ=6.495;
  for(const side of [-1,1]){
    const jambX=hallX+side*.994;
    b.box(jambX,1.19,openingZ,.095,2.38,.38,'#4b423d');
    for(const face of [-1,1]){
      const z=openingZ+face*.195;
      b.box(jambX+side*.037,1.19,z,.154,2.38,.067,'#514540');
      b.box(jambX+side*.104,1.19,z+face*.014,.027,2.38,.062,'#685a50');
    }
  }
  b.box(hallX,2.745,openingZ,2.12,.75,.35,'#f0ebde');
  b.box(hallX,2.346,openingZ,2.13,.113,.39,'#493e39');
  for(const face of [-1,1])
    b.box(hallX,2.402,openingZ+face*.197,2.29,.14,.066,'#554941');
  // Painted trim on the near wall and the corner beyond the opening shows
  // its depth at walking height. These pieces do not mark other bedrooms.
  for(const z of [3.63,4.65]){
    b.box(-.240,1.17,z,.11,2.34,.13,'#d7c7ad');
    b.box(-.286,1.17,z,.052,2.34,.060,'#e5d8c0');
    b.box(-.269,.13,z,.13,.26,.156,'#d8c8ae');
  }
  b.box(-.25,2.34,4.14,.12,.12,1.15,'#dfd1b9');
  b.box(-1.545,1.49,8.134,.105,2.98,.132,'#e4dbca');
  b.finish().name='Beebe · paired study desks, Windsor chairs, dresser and radiator';
  const W=128,H=48,data=new Uint8Array(W*H*4);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const fibre=Math.sin(y*2.2+.48*Math.sin(x*.053)+.36*Math.sin(x*.14+y*.063));
    const shade=241+6*fibre+5*Math.sin(y*.56+.45*Math.cos(x*.047));const p=4*(y*W+x);
    data.set([shade,shade-1,shade-3,255],p);
  }
  const texture=new T.DataTexture(data,W,H);texture.colorSpace=T.SRGBColorSpace;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
  grain.mesh(group,texture).name='Beebe · honey-coloured wood grain';return fixtures;
}
