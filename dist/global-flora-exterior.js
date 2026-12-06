// MassGIS 2025 orthophotography and building 216324_893677 establish the plan.
// Sections, construction and occupied-building photographs: Kennedy & Violich,
// https://www.kvarch.net/projects/wellesley-college-global-flora
// https://www.daamprojects.com/global-flora-botanical-conservatory
import * as T from './vendor/three.module.min.js';
import { Batch, seeded } from './landscape-kit.js';
import { leafCard,plantingTexture } from './greenhouse-planting.js';

const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const up=(p,y)=>[p[0],y,p[1]];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const center=[291.9,-40.75];
const visitor=[[309.85,-57.75],[317.20,-55.96],[313.35,-38.38],[305.71,-40.15]];
const pavilionNeck=[[293.0,-39.95],[296.7,-38.0],[295.05,-35.52],[291.75,-38.2]];

function sample(ring,t) {
  const lengths=ring.slice(1).map((p,i)=>dist(ring[i],p));
  let remaining=t*lengths.reduce((a,b)=>a+b,0);
  for(let i=0;i<lengths.length;i++) {
    if(remaining<=lengths[i]||i===lengths.length-1)return mix(ring[i],ring[i+1],Math.min(1,remaining/(lengths[i]||1)));
    remaining-=lengths[i];
  }
}

function foliage(batch,inner,outer,t,base,scale,random,beam) {
  const p=mix(sample(outer,t),sample(inner,t),.52+.22*random());
  const height=scale*(.67+.3*random()),crown=up(p,base+height);
  const angle=random()*Math.PI,white='#eff4e4';
  if(t<.62) {
    beam(batch,up(p,base),crown,.10*scale/5,'#887855');
    const slot=t>.38&&t<.52?0:1,foot=[p[0],crown[1]-scale*.41,p[1]];
    for(const a of [0,1.05,2.09])leafCard(batch,slot,foot,angle+a,scale*.93,scale*.76,white);
  } else {
    const color=t>.81?'#b9c39a':'#c8cca8';
    for(const a of [0,1.57])leafCard(batch,t>.81?3:2,up(p,base),angle+a,scale*.88,height,color);
  }
}

// The north section has a nearly vertical curb and a short glazed roof. One
// inflated film cushion, uninterrupted by horizontal bars, spans the long
// south slope of each radial steel portal.
function cushion(batch,a,b,c,d,normal,bulge,color) {
  const point=(s,t)=>{
    const p=mix(mix(a,b,s),mix(d,c,s),t);
    const inflation=Math.sin(Math.PI*s)*Math.sin(Math.PI*t)*bulge;
    return p.map((v,i)=>v+normal[i]*inflation);
  };
  for(let col=0;col<3;col++)for(let row=0;row<2;row++){
    const x=col/3,y=row/2;
    batch.quad(point(x,y),point(x+1/3,y),point(x+1/3,y+.5),point(x,y+.5),color);
  }
}

// The courtyard, walk, and the teaching houses are visible together in the
// architect's north approach and in the 2025 state orthophotograph. Follow
// the surveyed ground so the short edges remain flush when walking through.
function courtyard(frame,plants,height,bar) {
  const ground=(p,lift)=>up(p,height(...p)+lift);
  const rows=[[295.5,307,-67.4],[295,309.4,-63],[294.8,310,-58],
    [294.3,309.2,-54],[293.2,306.1,-50],[291.1,304.1,-46],
    [288,301.4,-42],[284.4,297.5,-38.3]];
  const gravel=(a,b,c,d)=>{
    const corners=[a,b,c,d].map(q=>ground(q,.198));
    frame.quad(...corners,'#ccbd9e',corners.map(v=>[400+v[0]-270,v[2]+80]));
  };
  for(let i=1;i<rows.length;i++){
    const [l,r,z]=rows[i-1],[m,n,w]=rows[i];
    for(let j=0;j<4;j++){
      const a=j/4,b=(j+1)/4;
      gravel([l+(r-l)*a,z],[l+(r-l)*b,z],[m+(n-m)*b,w],[m+(n-m)*a,w]);
    }
  }
  const route=[[295,-67.5],[294,-62.3],[293.7,-56.2],[292.7,-51.2],
    [290.7,-46.7],[287.3,-42.7],[282.9,-40.2],[278.7,-39.1],
    [274.6,-39.2],[270.8,-40.6],[267.2,-42.5],[263.8,-43.1],
    [260.8,-42.1],[258.7,-39.9],[257.3,-36.3],[255.4,-33.4]];
  const path=route.map((p,i)=>{
    const a=route[Math.max(0,i-1)],b=route[Math.min(route.length-1,i+1)];
    const d=dist(a,b),x=(a[1]-b[1])/d,z=(b[0]-a[0])/d;
    return [[p[0]+x,p[1]+z],[p[0]-x,p[1]-z]];
  });
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i];
    frame.quad(ground(a,.216),ground(b,.216),ground(d,.216),ground(c,.216),'#d5c6aa');
  }
  // Low planted beds curve along the timber wall. Deliberately leave the
  // wide middle of the gravel terrace and the visitor approach open.
  for(const [x,z,r,h] of [[287.2,-36,.9,1.55],[285.1,-34.7,.67,.86],
    [283.4,-34.2,.78,1.13],[278.8,-33.7,.85,.61],[275.7,-34.1,.63,1.55],
    [273.2,-34.7,.65,.88],[270.7,-35.15,.65,1.07],[266,-37,.91,1.72]]){
    const y=height(x,z)+.06;
    for(const a of [0,1.2,2.2])leafCard(plants,2,[x,y,z],a,2*r,h,'#d2d9be');
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7,b=(i+1)*Math.PI*2/7;
      if(i%2===0){
        const q=[x+r*1.18*Math.cos(a),z+r*1.18*Math.sin(a)];
        const v=[q[0]+.37*Math.cos(b),q[1]+.37*Math.sin(b)];
        const base=ground(q,.06),end=ground(v,.06),lift=[x+(q[0]-x)*1.25,base[1]+.22,z+(q[1]-z)*1.25];
        frame.tri(base,end,lift,'#a7a197');
      }
    }
  }
  // The two green metal café sets give a pedestrian scale to the east court.
  for(const [x,z] of [[299.1,-44.3],[301.1,-48.5]]){
    const y=height(x,z)+.202,top=y+.75;
    const rim=t=>[x+.60*Math.cos(t),top,z+.60*Math.sin(t)];
    for(let i=0;i<9;i++)frame.tri([x,top,z],rim(i*2*Math.PI/9),rim((i+1)*2*Math.PI/9),'#626c69');
    bar([x,y,z],[x,top,z],.086,'#575f5c');
    for(const angle of [.2,2.3,4.4]){
      const sx=x+.95*Math.cos(angle),sz=z+.95*Math.sin(angle),sy=height(sx,sz)+.202;
      const chair=(side,front,h)=>[sx+side*Math.sin(angle)+front*Math.cos(angle),sy+h,sz-side*Math.cos(angle)+front*Math.sin(angle)];
      frame.quad(chair(-.2,-.2,.46),chair(.2,-.2,.46),chair(.2,.2,.46),chair(-.2,.2,.46),'#597764');
      frame.quad(chair(-.2,.2,.59),chair(.2,.2,.59),chair(.2,.24,.85),chair(-.2,.24,.85),'#597764');
      for(const side of [-.18,.18])bar(chair(side,-.17,.01),chair(side,.21,.82),.033,'#53625a');
    }
  }
}

// The frame shares one opaque draw call. Material coordinates on cedar,
// brick and gravel add detail at walking distance. dFdx/dFdy filtering
// blends the fine grain away before it can shimmer in distant views.
function finishSurfaces(material){
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 floraUv;\n'+shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nfloraUv = uv;');
    shader.fragmentShader=`varying vec2 floraUv;
      float grain(vec2 p){
        vec2 q=mod(floor(p),251.0);
        float n=fract(sin(dot(q,vec2(41.31,23.19)))*5317.6)-0.5;
        return n*(1.0-smoothstep(0.3,1.15,max(fwidth(p.x),fwidth(p.y))));
      }
      `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        if(floraUv.x>375.){
          diffuseColor.rgb *= 1.0+0.48*grain(floraUv*65.)+0.16*grain(floraUv*11.);
        }else if(floraUv.x>295. && floraUv.x<310.){
          float board=fract(floraUv.x*5.);
          diffuseColor.rgb*=1.-.22*(1.-smoothstep(.012,.036+fwidth(board),min(board,1.-board)));
        }else if(floraUv.x>195. && floraUv.x<240.){
          vec2 cell=floraUv*vec2(4.4,13.);
          cell.x+=0.5*mod(floor(cell.y),2.);
          vec2 edge=abs(fract(cell)-0.5);
          float mortar=smoothstep(.41,.49,max(edge.x,edge.y));
          diffuseColor.rgb=mix(diffuseColor.rgb*(1.+.14*grain(cell)),vec3(.33,.295,.26),.54*mortar);
        }else if(floraUv.x>95. && floraUv.x<135.){
          float board=mod(fract(floraUv.x)+.0001,.22);
          float seam=1.-smoothstep(.002,.014,min(board,.22-board)+fwidth(floraUv.x));
          diffuseColor.rgb *= 1.-.45*seam+.31*grain(floraUv*vec2(190.,2.1))+.16*grain(floraUv*vec2(55.,.7));
        }
      `);
  };
}

export function drawGlobalFlora(scene,b,height,beam,finish) {
  const p=b.poly,frame=new Batch(),plants=new Batch(),glass=new Batch(),film=new Batch();
  const metal='#a5b4bb',silver='#dae4e8',gasket='#5b6870';
  const inner=p.slice(1,10),outer=[p[0],...p.slice(26,42).reverse()];
  const floor=43.10,random=seeded(1897);
  // Thin gaskets and muntins need their silhouettes from both sides. Crossed
  // strips keep those profiles visible without a pair of hidden end caps.
  function bar(a,b,width,color=metal,depth=width) {
    if(width>=.19){beam(frame,a,b,width,color,depth);return;}
    const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const side=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.96?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
    const other=new T.Vector3().crossVectors(axis,side).multiplyScalar(depth*.5);
    side.multiplyScalar(width*.5);
    for(const v of [side,other]){
      const edge=(p,k)=>[p[0]+v.x*k,p[1]+v.y*k,p[2]+v.z*k];
      frame.quad(edge(a,-1),edge(b,-1),edge(b,1),edge(a,1),color);
    }
  }
  const ground=(p)=>up(p,height(...p)-.14);
  // The player obtains roof support from the same stitched film mesh. For
  // opaque roofs a backing face just below the finish supplies that surface.
  function opaqueRoof(a,b,c,d,color) {
    frame.quad(a,b,c,d,color);
    const backing=[a,b,c,d].map(v=>[v[0],v[1]-.018,v[2]]);
    film.quad(...backing,color);
  }
  const raised=(p,h)=>[p[0],p[1]+h,p[2]];
  const quad=(batch,a,b,bottom,top,color)=>batch.quad(up(a,bottom),up(b,bottom),up(b,top),up(a,top),color);
  // Nominal summit and eave levels are fitted to the falling west-to-east
  // crest in the 3DEP returns. The 2025 orthophoto and the architect's
  // courtyard photograph both resolve 17 main bays.
  function section(t) {
    const s=sample(outer,t),n=sample(inner,t);
    const interp=(u,y)=>up(mix(s,n,u),y);
    const ridge=56.12-3.55*t,highEave=52.35-3.46*t;
    return {
      base:s,back:n,frontCurb:interp(.045,43.30),frontGlazing:interp(.045,45.75),
      nose:interp(-.014,45.17+.31*(1-t)),crest:interp(.68,ridge),
      rear:interp(1,highEave),timber:interp(1,highEave-(1.45+.45*(1-t)))
    };
  }
  // Keep the actual curved wall stations; adjacent coplanar cedar boards
  // can share a quad because their joints and grain are already shaded.
  const boardColors=['#b5b9b7','#acb0ac','#a8aaa7','#b6b9b5','#a3a6a2','#acaeac','#a5a8a6'];
  function boards(a,b,c,d) {
    const count=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/.22));
    let left=0,color;
    for(let i=0;i<count;i++){
      const offset=100+Math.floor(random()*20),tone=boardColors[Math.floor(random()*boardColors.length)];
      if(i===left)color=tone;
      if(i%2===0&&i+1<count)continue;
      const r=(i+1)/count,l=left/count,span=(i+1-left)*.22;
      const corners=[mix(a,b,l),mix(a,b,r),mix(d,c,r),mix(d,c,l)];
      const uv=corners.map((v,k)=>[offset+(k===1||k===2?span:0),v[1]]);
      frame.quad(...corners,color,uv);
      left=i+1;
    }
  }
  function endWall(t) {
    const s=section(t),foot=ground(s.base),back=ground(s.back);
    // The cedar head slopes down toward the meadow. Above it, vertical
    // mullions follow the two angled gable rafters.
    const low=up(s.base,45.1),high=up(s.back,s.timber[1]);
    boards(foot,back,high,low);
    const edge=(u)=>u<.68?mix(s.nose,s.crest,u/.68):mix(s.crest,s.rear,(u-.68)/.32);
    for(const [l,r] of [[0,.17],[.17,.34],[.34,.51],[.51,.68],[.68,.84],[.84,1]]){
      const left=mix(low,high,l),right=mix(low,high,r);
      glass.quad(left,right,edge(r),edge(l),'#b3ccd9');
      bar(left,edge(l),.09,silver);
    }
    bar(low,high,.115,metal);bar(s.nose,s.crest,.19,silver);bar(s.crest,s.rear,.19,silver);
    const panel=(u,y)=>{const a=mix(s.base,s.back,u),b=mix(sample(outer,t===0?.025:.975),sample(inner,t===0?.025:.975),u);
      const d=dist(a,b);return [a[0]+(a[0]-b[0])*.045/d,y,a[1]+(a[1]-b[1])*.045/d];};
    const y=height(...mix(s.base,s.back,.45))+.04;
    frame.quad(panel(.17,y),panel(.59,y),panel(.59,y+2.08),panel(.17,y+2.08),'#6b7880');
    bar(panel(.37,y),panel(.37,y+2.08),.025,'#43555b');
    for(const u of [.19,.54])for(let i=0;i<9;i++)bar(panel(u,y+.18+i*.20),panel(u+.04,y+.18+i*.20),.028,'#43545d');
  }
  const bays=17;
  for(let i=0;i<bays;i++) {
    const t=i/bays,v=(i+1)/bays,a=section(t),b=section(v);
    const tangent=[b.nose[0]-a.nose[0],b.nose[2]-a.nose[2]],d=Math.hypot(...tangent);
    const south=[-tangent[1]/d*.78,.63,tangent[0]/d*.78];
    const shade=i%4===1?'#e0ebf1':'#d5e4ed';
    cushion(film,a.nose,b.nose,b.crest,a.crest,south,.36,shade);
    // The architect's courtyard photograph shows two rows of panes on the
    // short north slope: an upper row along the crest and a longer lower row
    // down to the clerestory. The short upper row reads flat in the photograph.
    const north=[-south[0]*.6,.83,-south[2]*.6],rowA=mix(a.crest,a.rear,.38),rowB=mix(b.crest,b.rear,.38);
    film.quad(a.crest,b.crest,rowB,rowA,'#cbdfe9');
    cushion(film,rowA,rowB,b.rear,a.rear,north,.11,'#cbdfe9');
    bar(rowA,rowB,.08,silver);
    const glazelow=up(a.base,height(...a.base)-.14),glazeend=up(b.base,height(...b.base)-.14);
    frame.quad(glazelow,glazeend,b.frontCurb,a.frontCurb,'#8d948d');
    glass.quad(a.frontCurb,b.frontCurb,b.frontGlazing,a.frontGlazing,'#a0b7bb');
    glass.quad(a.frontGlazing,b.frontGlazing,b.nose,a.nose,'#c6d8de');
    glass.quad(a.timber,b.timber,b.rear,a.rear,'#b5ced5');
    boards(ground(a.back),ground(b.back),b.timber,a.timber);
    bar(a.nose,a.crest,.13,silver,.20);bar(a.crest,a.rear,.13,silver,.20);
    bar(a.frontCurb,a.frontGlazing,.095);bar(a.frontGlazing,a.nose,.09);
    bar(a.timber,a.rear,.10);bar(a.crest,b.crest,.12,silver);
    bar(a.frontGlazing,b.frontGlazing,.14,gasket);bar(a.nose,b.nose,.15,metal);
    bar(a.rear,b.rear,.12,silver);
    // The upper row opens as a vent in every other bay, nine in all, with
    // one at each gable, in the same photograph.
    if(i%2)continue;
    const hinge1=mix(a.crest,b.crest,.07),hinge2=mix(a.crest,b.crest,.93);
    const toe1=raised(mix(hinge1,mix(a.rear,b.rear,.07),.38),.34);
    const toe2=raised(mix(hinge2,mix(a.rear,b.rear,.93),.38),.34);
    glass.quad(hinge1,hinge2,toe2,toe1,'#a8bbc4');
    bar(hinge1,toe1,.06);bar(hinge2,toe2,.06);bar(toe1,toe2,.08,gasket);
  }
  endWall(0);endWall(1);
  // The southeast link has weathered timber sides and a low, opaque flat
  // roof. It joins the dark-roofed brick Visitor Center on the older site.
  const linkLeft=p.slice(9,18),linkRight=[p[25],p[24],p[18]];
  for(let i=0;i<10;i++) {
    const a=sample(linkLeft,i/10),b=sample(linkLeft,(i+1)/10);
    const c=sample(linkRight,(i+1)/10),d=sample(linkRight,i/10);
    const y=47.62;
    opaqueRoof(up(a,y),up(b,y),up(c,y),up(d,y),'#b9c3c5');
    for(const [v,w] of [[a,b],[d,c]]) {
      boards(ground(v),ground(w),up(w,y-.10),up(v,y-.10));
      bar(up(v,y),up(w,y),.15,'#9eabad');
    }
  }
  quad(frame,p[17],p[18],44.12,47.5,'#536c72');
  bar(up(p[17],44.12),up(p[17],47.55),.105);
  bar(up(p[18],44.12),up(p[18],47.55),.105);
  bar(up(mix(p[17],p[18],.49),44.12),up(mix(p[17],p[18],.49),47.55),.08);
  const [nw,ne,se,sw]=visitor,doorFloor=44.36,wall=47.28,ridge=49.3;
  const clad='#8c6053',roof='#526469';
  for(const [a,b] of [[nw,ne],[ne,se],[se,sw],[sw,nw]]) {
    const corners=[ground(a),ground(b),up(b,wall),up(a,wall)];
    frame.quad(...corners,clad,corners.map((v,i)=>[200+(i===1||i===2?dist(a,b):0),v[1]]));
    bar(up(a,wall),up(b,wall),.14,'#717c7c');
  }
  const endA=up(mix(nw,ne,.5),ridge),endB=up(mix(sw,se,.5),ridge);
  opaqueRoof(up(nw,wall),up(sw,wall),endB,endA,roof);
  opaqueRoof(endA,endB,up(se,wall),up(ne,wall),'#46585d');
  frame.tri(up(nw,wall),up(ne,wall),endA,clad);frame.tri(up(sw,wall),up(se,wall),endB,clad);
  // The College's GIS identifies the WCBG entry separately from the Cameron
  // Garden entry (layers 24/5 and 24/6). Layer 5/4 traces the projecting
  // canopy. Looking toward the door from the north, the left pier is east.
  const gate=(u,y,v)=>[nw[0]+.9716*u+.2366*v,y,nw[1]+.2366*u-.9716*v];
  const panel=(l,r,lo,hi,v,col)=>frame.quad(gate(l,lo,v),gate(r,lo,v),gate(r,hi,v),gate(l,hi,v),col);
  const bay=2.0,bronze='#4e473a',green='#465b4c';
  panel(.53,3.54,doorFloor,47.23,.080,'#776354');
  panel(bay-.66,bay+.66,doorFloor,46.99,.11,bronze);
  panel(bay-.58,bay+.58,doorFloor,46.93,.14,green);
  for(let i=0;i<3;i++){
    const u=bay-.48+i*.33;
    panel(u,u+.265,45.27,46.29,.153,'#788575');
    panel(u,u+.265,45.34,45.53,.161,'#b3ae87');
    frame.quad(gate(u,45.64,.163),gate(u+.265,45.76,.163),gate(u+.265,46.04,.163),gate(u,45.93,.163),'#84967b');
    bar(gate(u+.07,45.31,.169),gate(u+.11,46.29,.169),.013,'#5b6553');

    panel(u,u+.265,46.46,46.75+.057*Math.cos((i-1)*1.4),.153,'#a09e83');
    panel(u,u+.265,44.53,45.17,.153,'#364d40');
  }
  bar(gate(bay-.40,45.10,.20),gate(bay-.40,45.36,.20),.034,'#b4af94');
  // The College's uncropped visitor photograph shows this placard on the
  // green leaf. Render it on the leaf rather than the neighboring link.
  plants.quad(gate(1.83,44.99,.174),gate(2.17,44.99,.174),gate(2.17,45.26,.174),gate(1.83,45.26,.174),
    '#ffffff',[[7.99,0],[7,0],[7,1],[7.99,1]]);
  // Solid reddish boarding bends over the laminated timber arches. Its
  // visible front corners follow the GIS footprint within survey precision.
  const arc=u=>47.04+.40*(1-((u-bay)/1.75)**2),near=.20,far=3.56;
  for(let i=0;i<8;i++){
    const u=.25+i*3.50/8,w=.25+(i+1)*3.50/8,y=arc(u),h=arc(w);
    opaqueRoof(gate(u,y+.09,near),gate(w,h+.09,near),gate(w,h+.09,far),gate(u,y+.09,far),'#62645c');
    const points=[gate(u,y,near),gate(w,h,near),gate(w,h,far),gate(u,y,far)];
    frame.quad(...points,'#c87857',[[300+u,0],[300+w,0],[300+w,1],[300+u,1]]);
    // Two visible faces describe each timber arch. The roof closes its top.
    for(const v of [near+.04,far-.25]){
      frame.quad(gate(u,y-.17,v+.07),gate(w,h-.17,v+.07),gate(w,h,v+.07),gate(u,y,v+.07),bronze);
      frame.quad(gate(u,y-.17,v-.07),gate(w,h-.17,v-.07),gate(w,h-.17,v+.07),gate(u,y-.17,v+.07),'#493c30');
    }
  }
  function pier(u,v){
    const w=.235,d=.24,h=arc(u)-.18;
    const ends=[[u-w,v-d],[u+w,v-d],[u+w,v+d],[u-w,v+d]];
    for(let i=0;i<4;i++){
      const [a,c]=ends[i],[e,f]=ends[(i+1)%4];
      frame.quad(gate(a,doorFloor-.16,c),gate(e,doorFloor-.16,f),gate(e,h,f),gate(a,h,c),clad,
        [[200,0],[200+.47,0],[200+.47,h-doorFloor+.16],[200,h-doorFloor+.16]]);
    }
  }
  for(const u of [.51,3.49])for(const v of [near+.27,far-.25])pier(u,v);
  // Each double-sided return patch uses the original climbing-shoot cutout
  // in the planting atlas. Overlap the outlines where the two faces meet.
  const vine=seeded(2497),along=Math.atan2(ne[1]-nw[1],ne[0]-nw[0]);
  const leafTints=['#d6de9d','#d0dd96','#e2e2ae','#bbd48f'];
  const spray=(u,y,v,a,w,h,i)=>leafCard(plants,4,gate(u,y,v),a,w,h,leafTints[i%4]);
  for(let row=0;row<4;row++)for(let col=0;col<3;col++){
    const u=3.25+col*.40+.09*Math.sin(row);
    spray(u,44.39+row*.56,.155+.026*vine(),along,1.07,1.08,row+col);
  }
  for(const v of [near+.27,far-.25]){
    for(let row=0;row<5;row++){
      const y=44.50+row*.45;
      spray(3.43,y,v+.265+vine()*.015,along,.91,.91,row);
      spray(3.20,y,v+.08*Math.sin(row),along-Math.PI/2,.81,.89,row+1);
    }
    for(let i=0;i<5;i++){
      const u=3.53-i*.253;
      spray(u,arc(u)-.44-.17*Math.sin(i),v+.09,along,.72,.65,i);
    }
  }
  for(let i=0;i<5;i++) {
    const a=mix(ne,se,.08+i*.19),b=mix(ne,se,.18+i*.19);
    quad(frame,[a[0]+.04,a[1]],[b[0]+.04,b[1]],45.2,46.82,'#536867');
  }
  // A glazed neck branches off the link into the truncated cone above the
  // Durant camellia. Two semicircular roof leaves open back from its lip.
  const pavilionBase=44.27,sill=45.69,top=50.12;
  // The crown tips toward the court. At eye height its front lip drops
  // below the far lip in the entry photograph; the exact pitch is estimated.
  const circle=(a,r,y)=>{
    const dz=r*Math.sin(a);
    const crownSlope=y>top-.25 ? .37*dz : 0;
    return [center[0]+r*Math.cos(a),y+crownSlope,center[1]+dz];
  };
  const neck=pavilionNeck;
  for(let i=0;i<4;i++){
    const a=neck[i],b=neck[(i+1)%4];
    boards(ground(a),ground(b),up(b,47.46),up(a,47.46));
  }
  opaqueRoof(...neck.map(q=>up(q,47.49)),'#a4adae');
  // The College's 2021 pavilion tour (p. 12) and KVA's entry court photograph
  // show the raised panelled plinth, louvred sill and pale inner wall behind
  // the tree. The visible opening in the roof is smaller than the outer rim.
  const segments=16;
  for(let i=0;i<segments;i++){
    const a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments;
    const strip=(r1,y1,r2,y2,color)=>frame.quad(circle(a,r1,y1),circle(b,r1,y1),
      circle(b,r2,y2),circle(a,r2,y2),color);
    const lowA=circle(a,2.86,sill),lowB=circle(b,2.86,sill);
    const topA=circle(a,2.05,top),topB=circle(b,2.05,top);
    // Shallow concrete panels have a fine vertical joint and recessed tie
    // marks in the architect's court photograph.
    strip(2.85,pavilionBase-.24,2.85,sill-.27,i%3===0?'#e4e1d6':'#f3f0e6');
    bar(circle(a,2.865,pavilionBase-.16),circle(a,2.865,sill-.27),.016,'#9a9d99');
    for(const y of [pavilionBase+.13,sill-.53]){
      const mid=(a+b)/2;
      frame.quad(circle(mid-.008,2.868,y),circle(mid+.008,2.868,y),
        circle(mid+.008,2.868,y+.028),circle(mid-.008,2.868,y+.028),'#a4aaa6');
    }
    if(Math.sin((a+b)/2)>.28){
      boards(circle(a,2.86,sill-.20),circle(b,2.86,sill-.20),topB,topA);
      strip(2.73,pavilionBase-.04,1.95,top-.09,'#e9e2cf');
    }else{
      glass.quad(lowA,lowB,topB,topA,'#c7dae7',[[4,0],[5,0],[5,1],[4,1]]);
      // The photographed intake is a dark continuous band with closely
      // spaced pale horizontal louvres, set just above the concrete plinth.
      strip(2.875,sill-.27,2.875,sill+.015,'#66747a');
      for(const dy of [-.22,-.17,-.12,-.07,-.02])
        strip(2.888,sill+dy,2.882,sill+dy+.013,'#c8d2d1');
      bar(circle(a,2.888,sill-.27),circle(a,2.888,sill+.015),.018,'#4e5d63');
    }
    bar(lowA,topA,.115,silver);
    // A row of pale metal cassettes makes the raised rim read as a collar.
    strip(2.095,top-.15,2.095,top+.11,i%4===0?'#f8faf9':'#edf2f2');
    bar(circle(a,2.105,top-.13),circle(a,2.105,top+.10),.016,'#a5b2b7');
    opaqueRoof(circle(a,1.77,top+.09),circle(b,1.77,top+.09),circle(b,2.08,top+.11),circle(a,2.08,top+.11),'#d1d6d6');
  }
  for(const sign of [-1,1]) {
    const hinge=[center[0],top+.16,center[1]];
    // The 2025 MassGIS roof image resolves the northeast–southwest hinge.
    const edge=a=>{
      const along=1.77*Math.cos(a),across=sign*1.14*Math.sin(a);
      const dx=.74*along+.673*across,dz=-.673*along+.74*across;
      return [center[0]+dx,hinge[1]+1.40*Math.sin(a)+.37*dz,center[1]+dz];
    };
    for(let i=0;i<10;i++){
      const a=edge(i*Math.PI/10),b=edge((i+1)*Math.PI/10);
      film.tri(hinge,a,b,'#c5d9e9',[[6,0],[6,1],[7,1]]);
      bar(a,b,.12,silver);
    }
    bar(edge(0),edge(Math.PI),.105,silver);
  }
  // The College's photographed specimen has a single short trunk and a
  // tapered fan of crooked scaffold branches. Keep foliage inside the glass.
  const trunk=up(center,pavilionBase+.11),fork=raised(trunk,.70);
  fork[0]+=.07;
  bar(trunk,fork,.16,'#8e7762');
  const camellia=seeded(1873);
  for(let j=0;j<13;j++){
    const angle=j*2.4,h=2.58+camellia()*.82,r=.62+camellia()*.52;
    const end=[trunk[0]+Math.cos(angle)*r,trunk[1]+h,trunk[2]+Math.sin(angle)*r];
    const elbow=mix(fork,end,.48);elbow[0]+=.13*Math.sin(angle);
    bar(fork,elbow,j%3?.06:.10,'#95806a');bar(elbow,end,.048,'#8c7962');
    for(const level of [.55,1]){
      const tip=mix(elbow,end,level),width=level===1?1.42:1.09;
      for(const a of [0,1.48])leafCard(plants,0,raised(tip,-.43),angle+a,width,1.06,'#c2d19e');
    }
  }
  for(let i=0;i<41;i++){const t=(i+random())/41;foliage(plants,inner,outer,t,floor+.24,t<.61?4.2+random()*3.9:1.6+random()*1.7,random,beam);}
  courtyard(frame,plants,height,bar);
  const structure=finish(frame,scene,'Global Flora · cedar envelopes, garden court and Visitor Center');
  finishSurfaces(structure.material);
  const garden=finish(plants,scene,'Global Flora · tropical canopy, dry garden and Durant camellia',plantingTexture(plants));
  garden.material.alphaTest=.31;
  for(const [batch,name,opacity,isRoof] of [[glass,'Global Flora · vertical glazing and ridge vents',.35,false],[film,'Global Flora · inflated ETFE cushions and pavilion leaves',.52,true]]) {
    const mesh=finish(batch,scene,name,null,isRoof);
    mesh.material.dispose();
    mesh.material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity,
      depthWrite:false,specular:'#dae9f8',shininess:isRoof?95:65});
    mesh.material.forceSinglePass=true;
    mesh.material.onBeforeCompile=shader=>{
      // The sloping pavilion glass picks up the bright sky above the court.
      // Preserve the tree through the low panes as the viewing angle changes.
      shader.vertexShader='varying vec2 pane;\n'+shader.vertexShader.replace('#include <uv_vertex>',
        '#include <uv_vertex>\npane=uv;');
      shader.fragmentShader='varying vec2 pane;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float skyReflection = 0.12 + 0.36 * pow(1.-abs(dot(normal,normalize(vViewPosition))),1.7);
        vec3 skyTint=vec3(.49,.73,.96);
        #if NUM_HEMI_LIGHTS > 0
          skyTint *= hemisphereLights[0].skyColor*.78;
        #endif
        if(pane.x>3.5){
          vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          float sky=smoothstep(-.13,.49,ray.y);
          float gleam=sky*(.22+.62*smoothstep(0.,1.,pane.y));
          if(pane.x>5.5){
            float facing=abs(dot(normal,normalize(vViewPosition)));
            skyTint*=mix(vec3(.93,1.,1.),vec3(.29,.53,.77),smoothstep(.15,.85,facing));
            gleam=.88;diffuseColor.a=.93;
          }
          else diffuseColor.a+=.16*gleam;
          outgoingLight=mix(outgoingLight,skyTint,gleam);
        }
        outgoingLight = mix(outgoingLight,skyTint,skyReflection);
        #include <opaque_fragment>`);
    };
  }
}
