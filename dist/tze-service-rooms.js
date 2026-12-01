import {campusRoomKit} from './campus-room-kit.js';

const oak='#795637',rim='#a28260',steel='#aeb8b6',shade='#778280',iron='#555a5a';

function dining(k){
  const {b,W,D,H}=k;k.shell('#e9dfc9','#ae8866','#eee8d9');
  for(const wall of [-1,1]){
    b.box(wall*(W-.08),.48,0,.15,.96,2*D,oak);
    b.box(wall*(W-.14),.98,0,.10,.075,2*D,rim);
    for(let z=-D+.35;z<D;z+=.65)b.box(wall*(W-.161),.48,z,.039,.88,.043,'#946c4c');
  }
  k.window(0,-D,0,3.63,1.02,1.46,4,true);
  for(const x of [-1.38,1.38]){k.table(x,-.27,1.08,4.10,.76,false,'#95704e');
    for(let i=0;i<4;i++)for(const s of [-1,1]){const z=-1.7+i*.95;k.seat(x+s*.76,z,0,'#77583c',s*Math.PI/2);k.solid(x+s*.76,z,.42,.48);}
    b.round(x,H-.09,-.30,.10,.17,.10,iron);
    b.round(x,H-.38,-.30,.022,.46,.022,iron);
    b.round(x,H-.64,-.30,.49,.12,.49,'#e9d3a6');}
  b.box(-W+.46,.48,-D+.58,.71,.96,.99,oak);
  b.box(-W+.46,1.0,-D+.58,.79,.072,1.07,rim);k.solid(-W+.46,-D+.58,.79,1.07);
  for(let n=0;n<8;n++)b.round(-W+.48,1.06+n*.019,-D+.60,.27,.03,.27,'#e9e4d2');
  return k.finish();
}
function kitchen(k){
  const {b,W,D,H}=k;k.shell('#d8ded9','#a8aaa0','#edece3');
  function counter(x,z,w,d){
    b.box(x,.47,z,w,.77,d,shade);b.box(x,.89,z,w+.07,.09,d+.045,steel);
    for(const dx of [-1,1])for(const dz of [-1,1])b.box(x+dx*(w/2-.10),.09,z+dz*(d/2-.08),.07,.18,.07,iron);
    k.solid(x,z,w+.07,d+.05);
  }
  const back=-D+.55;counter(0,back,W*2-.44,.80);
  b.box(0,1.0,-D+.17,2*W-.5,.20,.05,steel);
  for(const x of [-W+.90,-W+1.57]){
    b.box(x,.943,back,.56,.018,.45,'#6c7f80');b.box(x,.953,back,.47,.014,.35,'#909f9d');
    b.round(x,.966,back,.07,.006,.07,'#657372');
  }
  b.round(-W+1.24,1.12,back-.24,.040,.39,.040,steel);
  b.box(-W+1.24,1.303,back-.12,.046,.043,.26,steel);b.round(-W+1.24,1.26,back+.005,.044,.10,.044,steel);
  for(const x of [.47,1.05,1.63])for(const z of [back-.17,back+.18]){
    b.round(x,.956,z,.34,.035,.28,iron);b.round(x,.98,z,.16,.02,.16,'#696a61');}
  b.box(1.05,.67,back+.41,1.93,.30,.049,steel);
  for(let i=0;i<6;i++)b.round(.30+i*.30,.78,back+.451,.07,.044,.07,iron,0,Math.PI/2);
  b.box(1.04,2.02,back,2.17,.23,1.0,steel);b.box(1.04,1.906,back,1.95,.025,.68,iron);
  b.box(1.04,(H+2.12)/2,back-.19,.82,H-2.12,.49,shade);
  for(let i=0;i<11;i++)b.box(.20+i*.159,1.888,back,.025,.02,.51,steel);
  // An open, steel-legged worktable leaves the aisle continuous on three sides.
  const tx=-.45,tz=.24; b.box(tx,.91,tz,1.12,.083,2.12,steel);
  b.box(tx,.29,tz,1.02,.043,2.0,shade);
  for(const dx of [-.46,.46])for(const dz of [-.91,.91]){b.round(tx+dx,.44,tz+dz,.057,.84,.057,steel);b.round(tx+dx,.067,tz+dz,.10,.08,.10,iron);}
  k.solid(tx,tz,1.12,2.12);
  const x=W-.50;
  b.box(x,1.01,.03,.81,2.0,1.61,shade);
  for(const z of [-.38,.44]){b.box(x-.421,1.02,z,.048,1.89,.77,steel);b.box(x-.454,1.01,z+.16,.08,.32,.043,iron);}
  k.solid(x,.03,.87,1.66);
  for(const z of [-1.30,1.75])k.strip(0,z,.28,1.1,H-.13);
  return k.finish();
}
function storage(k){
  const {W,D,b}=k;k.shell('#e4dfd3','#a69e91','#eee8d8');
  for(const x of [-W+.42,W-.42]){
    for(const dx of [-.28,.28])for(const z of [-D+.27,.84])b.box(x+dx,1.1,z,.046,2.17,.046,iron);
    const sz=(-D+.27+.84)/2,depth=.84+D-.27;
    for(const h of [.22,.81,1.41,2.03]){
      b.box(x,h,sz,.61,.065,depth,shade);
      if(h<2)for(let i=0;i<3;i++){
        const z=-D+.67+i*.91;b.box(x,h+.19,z,.47,.31,.53,i%2?'#ad8a62':'#bd9a70');
        b.box(x,h+.354,z,.48,.017,.078,'#c5ae86');
      }
    }k.solid(x,sz,.63,depth);
  }
  for(let i=0;i<3;i++){
    const x=-.54+i*.33;b.box(x,.75,-D+.40,.087,1.44,.61,'#aa8a65',0,0,-.08);
    b.box(x-.075,.70,-D+.42,.034,.95,.047,iron,0,0,-.08);
  }k.solid(-.18,-D+.40,1.1,.62);
  for(let i=0;i<4;i++){
    const x=-W+.56+i*.10,z=1.70;b.box(x,.77,z,.074,.92,.47,'#7f7969',0,0,.11);
    b.box(x,.37,z-.16,.046,.69,.044,iron,0,0,-.10);b.box(x,.37,z+.16,.046,.69,.044,iron,0,0,-.10);
  }k.solid(-W+.72,1.7,.63,.54);k.strip(0,.1,.19,1.2);return k.finish();
}
const studies={'tau-zeta-epsilon-house-dining-room':dining,'tau-zeta-epsilon-house-kitchen':kitchen,'tau-zeta-epsilon-house-storage':storage};
export function buildTzeServiceRoom(group,b,p,room){
  const build=studies[room.id];return build?build(campusRoomKit(group,b,p)):null;
}
