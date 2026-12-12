import * as T from './vendor/three.module.min.js';

// Every animal is a few flat-shaded triangles drawn here, life size in metres:
// +z is the way it faces, y is up, and its feet (or its waterline) are at y=0.
// Nothing is traced from a photograph or a model file.
//
// One material animates them all. Each vertex belongs to a part that the
// vertex shader turns about a pivot, driven by four numbers per animal:
//   pose = (neck, flap, gait, spread)   aux = (wake, variant)
const BODY=0,NECK=1,WING_L=2,WING_R=3,LEG_A=4,LEG_B=5,TAIL=6,WAKE=7,HEAD=8;

function maker(swap={}){
  const position=[],color=[],alt=[],joint=[],joint2=[],tints=new Map();
  let part=[0,0,0,BODY],head=[0,0,0,0];
  const rgb=hex=>{let c=tints.get(hex);if(!c){c=new T.Color(hex);tints.set(hex,c);}return c;};
  function tri(a,b,c,tint){
    const p=rgb(tint),q=rgb(swap[tint]??tint);
    for(const v of [a,b,c]){
      position.push(v[0],v[1],v[2]);color.push(p.r,p.g,p.b);alt.push(q.r,q.g,q.b);
      joint.push(...part);joint2.push(...head);
    }
  }
  // Rings around a line drawn in the animal's middle plane, moved sideways by x.
  // A station is [z, y, half width, half depth, colour above, colour below]. The flanks
  // take the colour above, or the colour below when edge is positive. Use an even
  // number of sides, so that left and right match.
  function tube(stations,sides=6,x=0,edge=-.1){
    const rings=stations.map(([z,y,w,d],i)=>{
      const a=stations[Math.max(0,i-1)],b=stations[Math.min(stations.length-1,i+1)];
      const tz=b[0]-a[0],ty=b[1]-a[1],length=Math.hypot(tz,ty)||1,ny=tz/length,nz=-ty/length;
      return Array.from({length:sides},(_,k)=>{
        const t=(k+.5)*2*Math.PI/sides,s=d*Math.sin(t);
        return [x+w*Math.cos(t),y+s*ny,z+s*nz];
      });
    });
    for(let i=0;i<rings.length-1;i++)for(let k=0;k<sides;k++){
      const n=(k+1)%sides,above=Math.sin((k+1)*2*Math.PI/sides)>edge;
      const tint=stations[i][above?4:5]??stations[i][4];
      tri(rings[i][k],rings[i+1][k],rings[i+1][n],tint);tri(rings[i][k],rings[i+1][n],rings[i][n],tint);
    }
    for(const end of [0,rings.length-1]){
      const [z,y,w,d,tint]=stations[end];
      if(Math.max(w,d)<.018)continue;
      for(let k=0;k<sides;k++)tri([x,y,z],rings[end][k],rings[end][(k+1)%sides],tint);
    }
  }
  // A flat polygon fanned from its first corner, with its mirror image on the other side.
  function pair(points,tint,parts=[part[3],part[3]],pivot=null){
    for(const side of [1,-1]){
      if(pivot)part=[pivot[0]*side,pivot[1],pivot[2],parts[side>0?0:1]];
      const p=points.map(([x,y,z])=>[x*side,y,z]);
      for(let i=1;i<p.length-1;i++)tri(p[0],p[i],p[i+1],Array.isArray(tint)?tint[i-1]:tint);
    }
  }
  const as=(code,pivot=[0,0,0])=>{part=[...pivot,code];};
  // The head rides the end of the neck and turns only part of the way with it.
  const headOn=(base,tip,follow)=>{part=[...base,HEAD];head=[...tip,follow];};
  function legs(hip,foot,thick,tint,toes=0){
    for(const side of [1,-1]){
      as(side>0?LEG_A:LEG_B,[hip[0]*side,hip[1],hip[2]]);
      tube([[hip[2],hip[1],thick*1.5,thick*1.5,tint],[foot[2],foot[1]+.012,thick,thick,tint]],3,hip[0]*side);
      if(toes){
        const x=hip[0]*side,z=foot[2];
        tri([x-toes*.6,.012,z+toes],[x+toes*.6,.012,z+toes],[x,.012,z-toes*.2],tint);
      }
    }
  }
  // The wake a paddling bird trails: two pale lines on the water behind it.
  function wake(z,y,reach=2.3){
    as(WAKE,[0,y,z]);
    for(const side of [1,-1]){
      const a=[side*.05,y,z],b=[side*.08,y,z],c=[side*.42*reach,y,z-reach],d=[side*.39*reach,y,z-reach];
      tri(a,b,c,'#9fcfc6');tri(a,c,d,'#9fcfc6');
    }
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(position,3));
    g.setAttribute('color',new T.Float32BufferAttribute(color,3));
    g.setAttribute('alt',new T.Float32BufferAttribute(alt,3));
    g.setAttribute('joint',new T.Float32BufferAttribute(joint,4));
    g.setAttribute('joint2',new T.Float32BufferAttribute(joint2,4));
    g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
  return {tri,tube,pair,as,headOn,legs,wake,geometry};
}

function goose(){
  const m=maker(),black='#1f1d1c',brown='#6f5d49',dark='#4f4336',pale='#cdc2ad',white='#ebe7dc';
  m.tube([[-.37,.36,.02,.012,black],[-.29,.35,.075,.045,black,white],[-.17,.33,.135,.105,dark,white],
    [.02,.31,.155,.125,brown,'#b3a58e'],[.17,.335,.13,.11,'#8a7860',pale],[.26,.375,.07,.065,pale]],6);
  const base=[0,.37,.24],tip=[0,.775,.29];
  m.as(NECK,base);
  m.tube([[.25,.38,.046,.046,black],[.285,.52,.036,.036,black],[.27,.66,.031,.031,black],[.285,.765,.033,.035,black]],4);
  m.headOn(base,tip,.32);
  m.tube([[.255,.79,.03,.03,black],[.315,.795,.04,.04,black,white],[.365,.785,.03,.028,black],[.395,.778,.02,.015,black],[.45,.765,.008,.005,black]],4);
  // The white chinstrap, up each cheek.
  m.pair([[.043,.762,.295],[.045,.815,.325],[.04,.765,.355]],white);
  m.legs([.07,.24,-.02],[.07,0,-.03],.016,'#2b2927',.06);
  m.pair([[.1,.37,.17],[.46,.37,.2],[.5,.37,-.15],[.1,.37,-.13]],[brown,dark],[WING_L,WING_R],[.1,.37,.08]);
  m.pair([[.46,.37,.2],[.88,.37,.02],[.5,.37,-.15]],black,[WING_L,WING_R],[.1,.37,.08]);
  m.wake(-.3,.245);
  return m.geometry();
}

function swan(){
  const m=maker(),white='#fbfaf6',shade='#e6e4dc';
  m.tube([[-.52,.2,.02,.02,white],[-.4,.15,.14,.1,white,shade],[-.16,.15,.22,.18,white,shade],
    [.1,.11,.21,.15,white,shade],[.3,.1,.14,.11,white,shade],[.4,.11,.07,.07,white]],6);
  const base=[0,.12,.38],tip=[0,.77,.43];
  m.as(NECK,base);
  m.tube([[.36,.12,.075,.075,white],[.5,.27,.055,.055,white,shade],[.5,.45,.046,.046,white,shade],[.42,.62,.042,.042,white,shade],[.4,.72,.04,.042,white,shade],[.43,.77,.04,.042,white]],4);
  m.headOn(base,tip,.5);
  m.tube([[.4,.785,.036,.036,white],[.5,.775,.044,.042,white],[.555,.75,.03,.027,'#1d1b1a'],[.6,.735,.026,.016,'#e0732a'],[.69,.7,.012,.008,'#e0732a']],4);
  m.wake(-.42,.012,3);
  return m.geometry();
}

function mallard(){
  // The drake's colours, each with the hen's in its place.
  const green='#1f5b3c',collar='#e9e6dc',chest='#6b3b28',grey='#bcb8ae',back='#8d857a',stern='#1f1e1d',bill='#d8b63a',wing='#7b746a',blue='#30508f';
  const m=maker({[green]:'#6b5a48',[collar]:'#96846c',[chest]:'#8c7860',[grey]:'#9c8a72',[back]:'#75634f',[stern]:'#655544',[bill]:'#a8773f',[wing]:'#6f5e4b'});
  m.tube([[-.21,.17,.012,.008,stern],[-.14,.15,.06,.045,stern,collar],[-.04,.135,.095,.075,back,grey],
    [.08,.14,.095,.075,back,grey],[.16,.165,.07,.06,chest],[.2,.19,.04,.04,chest]],6,0,.1);
  const base=[0,.185,.19],tip=[0,.255,.21];
  m.as(NECK,base);
  m.tube([[.19,.19,.036,.036,collar],[.2,.22,.03,.03,green],[.21,.255,.03,.03,green]],4);
  m.headOn(base,tip,.35);
  m.tube([[.195,.268,.03,.03,green],[.25,.278,.038,.036,green],[.29,.268,.026,.022,green],[.31,.262,.02,.012,bill],[.365,.25,.013,.005,bill]],4);
  m.legs([.045,.1,-.02],[.045,0,-.02],.009,'#d8762b',.04);
  m.pair([[.06,.175,.1],[.24,.175,.11],[.26,.175,-.08],[.06,.175,-.07]],[wing,blue],[WING_L,WING_R],[.06,.175,.04]);
  m.pair([[.24,.175,.11],[.44,.175,.01],[.26,.175,-.08]],wing,[WING_L,WING_R],[.06,.175,.04]);
  m.wake(-.17,.098,1.4);
  return m.geometry();
}

function heron(){
  const m=maker(),slate='#6c8091',pale='#a9b1b4',dark='#353d47',white='#ebe8e0',ink='#22252b',bill='#d4a53a';
  m.tube([[-.33,.5,.02,.015,dark],[-.2,.56,.08,.06,slate,pale],[-.05,.63,.11,.09,slate,pale],[.08,.71,.1,.085,slate,pale],[.17,.78,.06,.05,slate,pale]],6);
  const base=[0,.76,.15],tip=[0,1.2,.17];
  m.as(NECK,base);
  m.tube([[.15,.77,.046,.046,slate,pale],[.24,.9,.03,.03,'#8d8b95',pale],[.175,1.03,.026,.026,'#8d8b95',pale],[.14,1.13,.026,.026,'#8d8b95',pale],[.165,1.2,.03,.03,white]],4);
  m.headOn(base,tip,0);
  m.tube([[.13,1.215,.028,.03,ink,white],[.21,1.222,.036,.034,ink,white],[.27,1.212,.022,.02,white],[.3,1.207,.016,.014,bill],[.45,1.19,.004,.003,bill]],4);
  // The black plume that trails from the crown.
  m.tri([0,1.25,.16],[0,1.235,.1],[0,1.17,-.02],ink);
  m.legs([.045,.56,-.02],[.045,0,0],.012,'#5d5a48',.07);
  // The wings lie in the plane of the tilted back, so they are level once the bird leans into flight.
  const lift=z=>.7+(z-.06)*.62;
  const at=(x,z)=>[x,lift(z),z];
  m.pair([at(.09,.2),at(.5,.24),at(.52,-.12),at(.09,-.1)],[slate,slate],[WING_L,WING_R],[.09,.7,.06]);
  m.pair([at(.5,.24),at(.95,.08),at(.92,-.06),at(.52,-.12)],[dark,dark],[WING_L,WING_R],[.09,.7,.06]);
  return m.geometry();
}

function squirrel(){
  // The second colouring is the eastern chipmunk's, drawn at about two thirds the size.
  const grey='#8a8b8c',belly='#ebe9e2',brush='#a3a4a4',under='#7b7c7d';
  const m=maker({[grey]:'#9a6a3e',[belly]:'#eadfca',[brush]:'#6e4a2c',[under]:'#4a3424'});
  m.tube([[-.115,.06,.02,.02,grey],[-.07,.07,.046,.046,grey,belly],[.02,.064,.038,.04,grey,belly],[.085,.072,.03,.032,grey,belly],
    [.13,.086,.03,.03,grey,belly],[.165,.076,.013,.013,grey]],6);
  m.pair([[.016,.105,.115],[.03,.135,.105],[.026,.1,.095]],grey);
  m.as(TAIL,[0,.075,-.1]);
  m.tube([[-.1,.075,.022,.022,brush,under],[-.18,.11,.045,.045,brush,under],[-.21,.2,.06,.055,brush,under],
    [-.17,.3,.058,.05,brush,under],[-.09,.34,.04,.035,brush,under],[-.04,.32,.012,.012,brush]],4);
  m.as(LEG_A,[0,.05,.07]);
  m.pair([[.03,.06,.085],[.03,.06,.055],[.034,0,.095]],grey);
  m.as(LEG_B,[0,.05,-.06]);
  m.pair([[.042,.07,-.03],[.042,.07,-.085],[.046,0,-.02]],grey);
  return m.geometry();
}

function robin(){
  const m=maker(),back='#5b5149',head='#35302c',orange='#c8612b',white='#e8e4da',bill='#d9a52e';
  m.tube([[-.12,.062,.012,.004,'#3b3531'],[-.06,.078,.03,.022,back,white],[0,.097,.046,.044,back,orange],[.045,.125,.042,.042,back,orange],[.068,.15,.028,.028,head,orange]],6,0,.1);
  m.as(NECK,[0,.14,.055]);
  m.tube([[.055,.155,.027,.027,head,orange],[.085,.168,.029,.028,head],[.108,.163,.015,.013,head],[.114,.162,.009,.007,bill],[.145,.157,.003,.002,bill]],4);
  m.as(LEG_A,[.018,.06,0]);m.tri([.018,.07,.008],[.018,.07,-.008],[.02,0,.012],'#6b5a45');
  m.as(LEG_B,[-.018,.06,0]);m.tri([-.018,.07,.008],[-.018,.07,-.008],[-.02,0,.012],'#6b5a45');
  m.pair([[.03,.125,.05],[.19,.125,.03],[.15,.125,-.05],[.03,.125,-.04]],['#4a423b','#3f3832'],[WING_L,WING_R],[.03,.125,.01]);
  return m.geometry();
}

function hawk(){
  const m=maker(),brown='#5e4433',pale='#e6d9c0',band='#8a6a4c',rufous='#b4552c',tip='#3a2c22',edge='#6b4c36';
  m.tube([[-.2,0,.02,.015,brown],[-.1,0,.06,.05,brown,pale],[.05,0,.075,.065,brown,band],[.16,.01,.05,.045,brown,pale],[.22,.015,.035,.032,brown,pale],[.27,.002,.008,.008,'#d8b23a']],6);
  // The fanned red tail that names the bird.
  m.tri([0,0,-.1],[.13,0,-.36],[-.13,0,-.36],rufous);
  m.tri([.04,0,-.1],[.13,0,-.36],[0,0,-.1],rufous);m.tri([-.04,0,-.1],[0,0,-.1],[-.13,0,-.36],rufous);
  const pivot=[.07,.01,.04];
  m.pair([[.07,.01,.14],[.38,.01,.2],[.38,.01,-.13],[.07,.01,-.1]],[pale,pale],[WING_L,WING_R],pivot);
  m.pair([[.07,.012,.14],[.38,.012,.2],[.3,.012,.12]],edge,[WING_L,WING_R],pivot);
  m.pair([[.38,.01,.2],[.62,.01,.15],[.6,.01,-.11],[.38,.01,-.13]],[pale,pale],[WING_L,WING_R],pivot);
  m.pair([[.62,.01,.15],[.74,.01,.06],[.72,.01,-.05],[.6,.01,-.11]],[tip,tip],[WING_L,WING_R],pivot);
  return m.geometry();
}

function cottontail(){
  const m=maker(),fur='#8a755c',belly='#cfc5b3',white='#f3f0e8',ear='#7a6650';
  m.tube([[-.17,.085,.03,.03,fur],[-.11,.1,.07,.08,fur,belly],[0,.09,.062,.07,fur,belly],[.09,.1,.045,.05,fur,belly]],6);
  m.tube([[-.2,.1,.03,.03,white],[-.16,.1,.034,.034,white]],4);
  m.as(NECK,[0,.11,.08]);
  m.tube([[.07,.125,.04,.04,fur],[.135,.135,.042,.04,fur,belly],[.19,.118,.02,.02,fur]],6);
  m.pair([[.012,.165,.128],[.042,.165,.086],[.034,.285,.09]],ear,[NECK,NECK],[0,.11,.08]);
  m.as(LEG_A,[0,.06,.07]);
  m.pair([[.035,.07,.09],[.035,.07,.05],[.038,0,.1]],fur);
  m.as(LEG_B,[0,.07,-.08]);
  m.pair([[.06,.09,-.04],[.06,.07,-.13],[.064,0,-.02]],fur);
  return m.geometry();
}

function turkey(){
  const m=maker(),bronze='#3b2e25',wing='#5d4b3b',under='#2a211c',skin='#8795a8',red='#a8443a',leg='#a3766a';
  m.tube([[-.52,.27,.1,.012,'#8a5a34'],[-.36,.36,.13,.05,bronze,under],[-.18,.44,.19,.17,wing,under],
    [.04,.45,.2,.19,bronze,under],[.2,.46,.15,.15,bronze,under],[.29,.51,.07,.07,bronze]],6);
  const base=[0,.51,.27],tip=[0,.79,.335];
  m.as(NECK,base);
  m.tube([[.27,.51,.058,.058,bronze],[.33,.66,.036,.036,skin,red],[.335,.79,.028,.028,skin]],4);
  m.headOn(base,tip,.35);
  m.tube([[.31,.805,.03,.03,skin],[.365,.81,.032,.03,skin,red],[.405,.8,.014,.012,'#c9b68a'],[.44,.79,.003,.003,'#c9b68a']],4);
  m.legs([.08,.31,0],[.08,0,-.01],.02,leg,.08);
  return m.geometry();
}

// A small lawn bird: the song sparrow, with the dark-eyed junco as its second colouring.
function sparrow(){
  const back='#7a5e44',streak='#5c4532',breast='#d8cdb8',head='#6e5641',bill='#8c7b6a',wing='#5f4a37',tail='#4f3d2e';
  const m=maker({[back]:'#545861',[streak]:'#474b53',[breast]:'#eeebe4',[head]:'#40444b',[bill]:'#e7cdb5',[wing]:'#4b4f57',[tail]:'#3c4047'});
  m.tube([[-.085,.05,.01,.004,tail],[-.045,.06,.024,.018,back,breast],[0,.072,.034,.032,back,streak],[.035,.088,.032,.031,back,breast],[.052,.105,.022,.022,head,breast]],6,0,.1);
  m.as(NECK,[0,.1,.04]);
  m.tube([[.04,.112,.021,.021,head,breast],[.065,.122,.023,.022,head],[.083,.118,.012,.011,head],[.088,.116,.008,.007,bill],[.106,.112,.003,.002,bill]],4);
  m.as(LEG_A,[.013,.045,0]);m.tri([.013,.052,.006],[.013,.052,-.006],[.015,0,.009],'#8a6e55');
  m.as(LEG_B,[-.013,.045,0]);m.tri([-.013,.052,.006],[-.013,.052,-.006],[-.015,0,.009],'#8a6e55');
  m.pair([[.022,.09,.035],[.14,.09,.02],[.11,.09,-.04],[.022,.09,-.03]],[wing,wing],[WING_L,WING_R],[.022,.09,.005]);
  return m.geometry();
}

// The American crow, with the blue jay as its second colouring, drawn at about two thirds the size.
function crow(){
  const black='#1d1d22',gloss='#2b2c36',under='#18181c',bill='#141416',wing='#22232b',tip='#121216';
  const m=maker({[black]:'#4c7cc0',[gloss]:'#5b8bd0',[under]:'#e6e8ec',[bill]:'#1b1b1e',[wing]:'#3f6fb5',[tip]:'#f1f1f1'});
  m.tube([[-.25,.13,.02,.006,tip],[-.17,.15,.06,.02,black],[-.09,.17,.07,.06,gloss,under],[.04,.19,.075,.07,gloss,under],[.12,.23,.055,.055,black,under],[.16,.26,.035,.035,black]],6,0,.1);
  m.as(NECK,[0,.24,.13]);
  m.tube([[.14,.26,.04,.04,black,under],[.19,.285,.045,.042,black],[.235,.28,.03,.026,black],[.25,.276,.018,.014,bill],[.31,.262,.004,.003,bill]],4);
  m.legs([.025,.14,0],[.025,0,.01],.008,'#1b1b1e',.035);
  m.pair([[.05,.21,.11],[.3,.21,.1],[.36,.21,-.08],[.05,.21,-.1]],[wing,wing],[WING_L,WING_R],[.05,.21,.02]);
  m.pair([[.3,.21,.1],[.52,.21,.0],[.36,.21,-.08]],tip,[WING_L,WING_R],[.05,.21,.02]);
  return m.geometry();
}

// A white-tailed deer. The second colouring is the grey-brown winter coat.
function deer(){
  const coat='#9a6942',back='#83593a',belly='#efe7d8',dark='#3a2a20',leg='#86603f',muzzle='#d9cfc0';
  const m=maker({[coat]:'#73624f',[back]:'#62533f',[leg]:'#6c5b48'});
  m.tube([[-.6,.9,.04,.04,coat],[-.5,.91,.15,.17,back,belly],[-.3,.9,.18,.22,back,belly],[0,.88,.19,.23,back,belly],
    [.25,.9,.17,.22,back,belly],[.42,.95,.13,.17,coat,belly],[.5,1.0,.06,.08,coat]],6);
  const base=[0,1.0,.42],tip=[0,1.37,.68];
  m.as(NECK,base);
  m.tube([[.38,.98,.09,.11,coat,belly],[.53,1.2,.065,.075,coat,belly],[.65,1.35,.055,.06,coat]],4);
  m.headOn(base,tip,.3);
  m.tube([[.62,1.41,.06,.065,coat,muzzle],[.73,1.4,.055,.055,coat,muzzle],[.85,1.34,.03,.035,muzzle],[.88,1.32,.02,.02,dark]],4);
  m.pair([[.035,1.44,.65],[.13,1.56,.59],[.06,1.46,.6]],coat);
  // The white flag of the tail, raised when the deer takes alarm.
  m.as(TAIL,[0,.92,-.6]);
  m.pair([[0,.92,-.58],[.06,.85,-.64],[0,.72,-.68]],[back],[TAIL,TAIL]);
  m.pair([[0,.91,-.595],[.055,.845,-.65],[0,.73,-.685]],[belly],[TAIL,TAIL]);
  m.legs([.1,.76,.34],[.09,0,.38],.036,leg,0);
  m.legs([.11,.78,-.4],[.1,0,-.44],.042,leg,0);
  return m.geometry();
}

// A beaver swimming, as it shows above the water: the top of the head and back, and its wake.
// The second colouring is the muskrat's, drawn at about half the size.
function beaver(){
  const fur='#4b3424',top='#3a281b',nose='#211712';
  const m=maker({[fur]:'#5d4431',[top]:'#4a3626'});
  m.tube([[-.42,-.02,.04,.03,top],[-.28,.035,.12,.07,top,fur],[-.05,.05,.13,.08,top,fur],[.14,.04,.1,.07,top,fur],[.24,.03,.07,.05,fur]],6);
  m.as(NECK,[0,.02,.22]);
  m.tube([[.22,.03,.07,.05,fur],[.33,.05,.07,.055,fur],[.42,.035,.045,.035,fur],[.46,.025,.02,.015,nose]],4);
  m.pair([[.045,.085,.3],[.06,.11,.3],[.07,.085,.28]],top);
  m.wake(-.1,0,3.2);
  return m.geometry();
}

const builders={goose,swan,mallard,heron,squirrel,robin,hawk,cottontail,turkey,sparrow,crow,deer,beaver};
export const modeledKinds=Object.keys(builders);
export function wildlifeGeometry(kind){return builders[kind]();}

// Kinds drawn with another kind's model: [model, colouring, size].
const drawnAs={junco:['sparrow',1,1.05],jay:['crow',1,.55],chipmunk:['squirrel',1,.66],muskrat:['beaver',1,.55],skein:['goose',0,1]};
export const wildlifeModel=kind=>drawnAs[kind]?.[0]??kind;
export const wildlifeColouring=kind=>drawnAs[kind]?.[1]??0;
// Life size, except the hawk, a third over so that it reads at its height. A grey squirrel is
// about 45 cm nose to tail tip, a robin 25 cm, a crow 45 cm.
const scaled={hawk:1.3,squirrel:1.08,crow:.86};
export const wildlifeSize=kind=>drawnAs[kind]?.[2]??scaled[kind]??1;

// Lambert shading with the parts turned in the vertex shader. Flat shading
// takes its normals from the moved surface, so no normal needs turning.
export function wildlifeMaterial(){
  const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
  // A little of each animal's own colour shows whatever the light, so a swan in shade is still white.
  const lift=material.userData.lift={value:.2};
  // And a faint warm edge where the body turns away from the eye, so a dark crow or squirrel
  // still stands off the grass in the low light of evening.
  const rim=material.userData.rim={value:new T.Color(.1,.1,.09)};
  material.onBeforeCompile=shader=>{
    shader.uniforms.lift=lift;shader.uniforms.rim=rim;
    shader.fragmentShader='uniform float lift;uniform vec3 rim;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float edge=1.-abs(dot(normalize(vViewPosition),normal));
      totalEmissiveRadiance+=vColor.rgb*lift+rim*edge*edge*edge;`);
    shader.vertexShader=`attribute vec4 joint;attribute vec4 joint2;attribute vec3 alt;attribute vec4 pose;attribute vec2 aux;
      vec3 turnX(vec3 d,float a){float c=cos(a),s=sin(a);return vec3(d.x,c*d.y-s*d.z,s*d.y+c*d.z);}
      `+shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
      vColor.rgb=mix(vColor.rgb,alt,aux.y);`).replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float part=joint.w;
      if(part>.5){
        vec3 d=transformed-joint.xyz;
        if(part>${HEAD-.5})d=turnX(joint2.xyz-joint.xyz,pose.x)+turnX(transformed-joint2.xyz,pose.x*joint2.w);
        else if(part>${WAKE-.5})d.xz*=aux.x;
        else if(part>${TAIL-.5})d=turnX(d,pose.y);
        else if(part>${LEG_A-.5})d=turnX(d,(part<${LEG_A+.5}?pose.z:-pose.z)+pose.w*1.45);
        else if(part>${WING_L-.5}){
          float a=part<${WING_L+.5}?pose.y:-pose.y,c=cos(a),s=sin(a);
          d.x*=pose.w;d=vec3(c*d.x-s*d.y,s*d.x+c*d.y,d.z);
        }else d=turnX(d,pose.x);
        transformed=joint.xyz+d;
      }`);
  };
  return material;
}
