// Pendleton West 312. The Art Department's Spring 2022 course guide, p.15,
// identifies the pictured room. Positions and unpictured surfaces are estimates.
import {campusRoomKit} from './campus-room-kit.js';

const metal='#91999a',steel='#babfc0',iron='#343b39',walnut='#806747',maple='#bc9b73';
function strut(b,x1,y1,x2,y2,z,w,d,tone){
  b.box((x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1),w,d,tone,0,0,Math.atan2(y2-y1,x2-x1));
}
function workbench(k,x,z,w,d,h,ink=maple){
  const {b}=k;b.box(x,h,z,w,.088,d,ink);
  // A few cut edges remain visible on the laminated pale worktops.
  for(const side of [-1,1])b.box(x,h-.019,z+side*d*.5,w-.012,.013,.014,'#927450');
  for(const u of [-1,1])for(const v of [-1,1])b.box(x+u*(w/2-.11),h/2,z+v*(d/2-.08),.074,h,.074,iron);
  for(const v of [-1,1])b.box(x,h-.115,z+v*(d/2-.09),w-.17,.16,.072,'#5a6060');
  k.solid(x,z,w,d);
}
function mat(k,x,z,w,d){
  const rim='#e4b635',charcoal='#444741';
  k.floor(x,z,w,d,rim,.012);k.floor(x,z,w-.12,d-.12,charcoal,.016);
}
// Build the corrugated hanging hose as rings along a cubic bend. The downward
// flare has a dark open mouth, as in the room photograph.
function exhaust(k,points){
  const rings=[],sides=10,steps=27;
  function ring(center,tangent,radius){
    const length=Math.hypot(...tangent),[tx,ty,tz]=tangent.map(v=>v/length),uLength=Math.hypot(tx,ty);
    const ux=-ty/uLength,uy=tx/uLength,vx=-tz*uy,vy=tz*ux,vz=tx*uy-ty*ux;
    return Array.from({length:sides},(_,j)=>{
      const a=j*Math.PI*2/sides,c=radius*Math.cos(a),s=radius*Math.sin(a);
      return [center[0]+ux*c+vx*s,center[1]+uy*c+vy*s,center[2]+vz*s];
    });
  }
  let end,unit;
  for(let j=0;j<=steps;j++){
    const t=j/steps,s=1-t;
    const center=points[0].map((_,i)=>s*s*s*points[0][i]+3*s*s*t*points[1][i]+3*s*t*t*points[2][i]+t*t*t*points[3][i]);
    const tangent=points[0].map((_,i)=>3*s*s*(points[1][i]-points[0][i])+6*s*t*(points[2][i]-points[1][i])+3*t*t*(points[3][i]-points[2][i]));
    rings.push(ring(center,tangent,j%2?.108:.103));
    if(j===steps){end=center;const l=Math.hypot(...tangent);unit=tangent.map(v=>v/l);}
  }
  const tip=end.map((v,i)=>v+unit[i]*.14);
  rings.push(ring(tip,unit,.194));rings.push(ring(tip.map((v,i)=>v+unit[i]*.025),unit,.180));
  for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++){
    const n=(i+1)%sides,col=j>steps?'#363e37':j%2?'#234f64':'#35687a';
    k.face(rings[j-1][i],rings[j-1][n],rings[j][n],rings[j][i],col);
  }
  const last=rings.at(-1),center=tip.map((v,i)=>v-.011*unit[i]);
  for(let j=0;j<sides;j++)k.face(center,last[j],last[(j+1)%sides],center,'#233331');
}
function grayPress(k,x,z){
  const {b}=k,w=3.30,d=1.13,bed=.99;
  mat(k,x,z,w+.49,d+.56);
  for(const side of [-1,1]){
    const az=z+side*.49;
    b.box(x,.89,az,w,.18,.105,metal);
    for(const sign of [-1,1]){
      strut(b,x+sign*1.31,.08,x+sign*.80,.86,az,.12,.095,metal);
      strut(b,x+sign*.34,.08,x+sign*.90,.86,az,.10,.085,metal);
      b.box(x+sign*.84,.24,az,.94,.073,.08,'#747c76');
      b.box(x+sign*1.31,.050,az,.21,.056,.16,'#58625e');
    }
    b.box(x-.40,1.26,az,.115,.72,.13,metal);
    b.box(x+.29,1.26,az,.115,.72,.13,metal);
    strut(b,x-.56,1.01,x-.35,1.60,az,.16,.14,metal);
    b.box(x-.06,1.61,az,.86,.115,.15,steel);
    for(const [px,py] of [[-.42,1.28],[.29,1.29],[-.92,.89],[.91,.89]])b.round(x+px,py,az+side*.072,.040,.022,.040,'#d2d1c9',0,Math.PI/2);
  }
  b.box(x,bed,z,w-.08,.080,d,'#806c58');
  b.box(x+.20,bed+.045,z,w-.63,.025,d-.075,'#dedad0');
  b.round(x-.06,1.167,z,.27,d+.05,.27,'#626c69',0,Math.PI/2);
  b.round(x-.06,1.167,z+.664,.108,.25,.108,'#59615a',0,Math.PI/2);
  // The pale press blanket turns over the roller; it is a surface rather than a solid housing.
  const path=[[-.28,1.61],[-.21,1.53],[-.05,1.31],[.19,1.09],[.42,1.061],[1.15,1.061]];
  for(let j=1;j<path.length;j++){
    const [a,h]=path[j-1],[c,v]=path[j];
    k.face([x+a,h,z-.40],[x+a,h,z+.40],[x+c,v,z+.40],[x+c,v,z-.40],'#e6e1d7');
  }
  k.solid(x,z,w+.05,d+.24);
}
function darkPress(k,x,z){
  const {b}=k,w=2.78,d=1.11;
  mat(k,x,z,w+.40,d+.52);
  for(const s of [-1,1]){
    const az=z+s*.45;
    b.box(x,.64,az,w,.17,.12,'#2d3432');
    b.box(x,.119,az,2.16,.090,.12,'#3d4340');
    for(const v of [-1,1]){b.box(x+v*1.05,.40,az,.115,.72,.12,iron);b.box(x+v*1.05,.065,az,.23,.065,.17,iron);}
  }
  b.box(x,.80,z,w+.09,.12,d,'#373e3d');b.box(x,.89,z,w,.048,d-.10,'#a6a69a');
  for(const s of [-1,1]){
    const az=z+s*.47;
    for(const v of [-1,1])b.box(x+v*.49,1.14,az,.088,.52,.095,'#222b29');
    b.box(x,1.41,az,1.13,.083,.11,'#303935');
  }
  for(const h of [1.05,1.33])b.round(x,h,z,.133,.94,.133,h===1.05?'#777b70':'#363b37',0,Math.PI/2);
  b.box(x+.03,.90,z+.515,w-.27,.039,.046,'#acada4');
  for(const s of [-1,1])for(const h of [1.05,1.33]){
    b.round(x,h,z+s*.52,.104,.055,.104,'#898477',0,Math.PI/2);
  }
  strut(b,x-.45,.97,x-.30,2.08,z+.47,.048,.053,'#323b37');
  b.box(x-.30,2.08,z+.47,.068,.18,.07,'#232d29');
  k.solid(x,z,w+.09,d+.02);
}
export function buildDactylPressStudio(group,b,p){
  const k=campusRoomKit(group,b,p),{W,D,H}=k;
  k.shell('#e4e1d3','#b3ada1','#ece9df');
  for(const z of [-2.53,.57,3.38]){
    k.window(-W+.016,z,Math.PI/2,1.72,.82,2.27,2);
    b.box(-W+.143,.783,z,.33,.085,1.91,'#d3cbb9');
    for(const h of [1.35,2.61])b.box(-W+.133,h,z,.055,.030,1.71,'#e7e6dc');
  }
  for(const x of [-2.62,1.64]){
    b.box(x,H-.060,0,.21,.12,2*D,'#e0ded2');
    for(const z of [-2.30,1.63])k.strip(x,z,.18,2.43,H-.17);
  }
  // The hoses terminate at fixed ceiling collars. Light galvanized pipework
  // is visible between the fluorescent strips in the published photograph.
  for(const [x,z] of [[-3.15,-1.34],[-1.11,-1.67],[2.55,-1.16]]){
    b.box(x,H-.027,z,.35,.081,.35,'#d7d8d0');
    b.round(x,H-.105,z,.207,.193,.207,'#8b9491');
  }
  b.box(-.28,H-.088,-1.45,6.32,.099,.105,'#c0c4bd');
  const back=-D+.40;
  // The photograph shows upper cupboards, shallow flat cubbies and a long dark counter.
  workbench(k,-2.62,back,3.64,.72,.91,'#626a63');
  for(let j=0;j<4;j++){
    const x=-4.03+j*.75;b.box(x,1.99,-D+.16,.73,1.11,.30,'#bfbcae');
    b.box(x+.244,1.56,-D+.324,.028,.13,.025,'#737770');
    b.box(x,1.19,-D+.16,.735,.33,.31,'#515853');
    for(const h of [1.10,1.22,1.34])b.box(x,h,-D+.324,.69,.017,.031,'#94998c');
    b.box(x,1.20,-D+.326,.017,.31,.033,'#94998c');
    b.box(x,.48,-D+.27,.73,.72,.51,'#adafa2');
  }
  b.box(-.26,1.68,-D+.102,1.25,.99,.044,'#b6b4a6');b.box(-.26,1.69,-D+.133,1.15,.88,.020,'#585e5a');
  const clockX=.47;
  b.round(clockX,2.90,-D+.10,.29,.055,.29,'#555c55',0,Math.PI/2);
  b.round(clockX,2.90,-D+.132,.249,.017,.249,'#ebe8da',0,Math.PI/2);
  b.box(clockX,2.945,-D+.146,.014,.088,.009,'#4a514b');b.box(clockX+.032,2.90,-D+.147,.065,.013,.009,'#4a514b');
  for(let j=0;j<3;j++){
    const x=.98+j*.82;b.box(x,.49,-D+.28,.81,.83,.52,j===1?'#8c8f81':'#b6b8a9');
    b.box(x,1.02,-D+.36,.83,.15,.71,'#535b55');
    if(j<2)b.box(x,1.32,-D+.20,.75,.42,.39,'#858f86');
  }
  workbench(k,-W+.72,-.84,1.03,4.38,.88,'#a99578');
  workbench(k,2.88,-2.95,2.55,1.02,.88);
  workbench(k,-2.33,2.75,2.26,1.08,.88);
  // Shallow trays, folded paper and hand rollers on the visible work surfaces.
  function tray(x,z,w,d,y){
    b.box(x,y,z,w,.022,d,'#acafa4');
    for(const dx of [-1,1])b.box(x+dx*(w/2-.010),y+.024,z,.020,.051,d,'#babcb1');
    for(const dz of [-1,1])b.box(x,y+.024,z+dz*(d/2-.010),w,.051,.020,'#babcb1');
  }
  tray(-W+.75,-1.31,.60,.68,.937);
  tray(-3.44,back,.64,.40,.969);
  for(let j=0;j<4;j++)b.box(-2.68+j*.012,.944+j*.013,2.60-j*.010,.40,.011,.29,j%2?'#ece7da':'#e2dbca',j*.014);
  for(const [x,z] of [[-W+.67,-.34],[2.74,-2.95]]){
    b.round(x,.986,z,.075,.22,.075,'#464a46',0,0,Math.PI/2);
    b.box(x,.974,z+.103,.040,.040,.14,'#a48b66');
  }
  for(let j=0;j<3;j++)b.box(-.94+j*.16,1.011,back,.100,.224,.115,['#cabb98','#938a74','#9b846b'][j]);
  grayPress(k,2.12,.62);darkPress(k,-2.19,-.60);
  for(const [x,z] of [[-1.03,-.44],[-1.12,1.23]]){
    b.round(x,.23,z,.32,.45,.32,'#a24c3d');b.round(x,.468,z,.35,.032,.35,'#ab6251');b.round(x,.487,z,.23,.015,.23,'#8a473b');
    k.solid(x,z,.32,.32);
  }
  // Compact red trolley against the rear counter.
  const tx=2.34,tz=-D+1.03;
  for(const y of [.26,.73])b.box(tx,y,tz,.79,.066,.49,'#5d5e51');
  for(const x of [tx-.34,tx+.34]){b.box(x,.78,tz+.19,.045,1.37,.047,'#a44835');b.round(x,.09,tz+.19,.15,.061,.15,'#4b5049',0,Math.PI/2);}
  b.box(tx,1.46,tz+.19,.71,.047,.047,'#a44835');k.solid(tx,tz,.79,.51);
  exhaust(k,[[-3.15,H-.06,-1.34],[-3.12,H-.65,-1.14],[-2.49,2.77,-.90],[-2.75,2.51,-.74]]);
  exhaust(k,[[-1.11,H-.07,-1.67],[-1.18,3.04,-1.58],[-.88,2.86,-1.48],[-.54,2.60,-1.31]]);
  exhaust(k,[[2.55,H-.06,-1.16],[2.43,3.15,-1.08],[2.69,2.94,-.96],[3.03,2.65,-.80]]);
  const {solids}=k.finish();
  const glazing=group.getObjectByName('Daylight through glazing');
  if(glazing){glazing.material.transparent=true;glazing.material.opacity=.44;}
  return solids;
}
