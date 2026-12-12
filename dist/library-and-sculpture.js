import * as T from './vendor/three.module.min.js';
import {Batch,lowestGround,seatedSill} from './landscape-kit.js';
import {addSurveyRoof,addSurveyWalls,surveyEaves} from './survey-roof.js';
import {campusSculptures} from './sculpture-sites.js';
export {campusSculptures,museumMap} from './sculpture-sites.js';

// The 1910 front faces north-north-east, up the walk to the Academic Quad. Its
// centre and axes come from that wall of the surveyed footprint, the tenth of
// its twelve. Positive u moves towards the viewer's right (west) and positive v
// moves out onto the forecourt. Street View from the north-east in July 2017
// shows the portico on this wall; the east wall, facing Billings, has none.
const frontWall=9,frontTop=51.25,cx=-61.7,cz=160.45,span=Math.hypot(32.6,11.5),ux=-32.6/span,uz=-11.5/span;
function front(u,y,v){return [cx+u*ux-v*uz,y,cz+u*uz+v*ux];}
function grade(raw,u,v){const [x,,z]=front(u,0,v);return raw(x,z);}
const stone='#e3d8c6',chalk='#f1e7d7',shade='#bcb2a0',seam='#d3c8b6',sill='#d8cdbb';
const bronze='#343b35',glint='#555c50',metal='#3c4141';
const stepRise=.142,landing=2.36,stepRun=.48,steps=7,toe=landing+steps*stepRun;
// Cut the coarse ground only beneath the solid entrance stair. Without the
// cut, the rising hillside pokes through the first treads along its edge.
const stairCorners=[front(-7.2,0,0),front(7.2,0,0),front(-7.2,0,toe),front(7.2,0,toe)];
export const clappTerrainBounds=[
  Math.min(...stairCorners.map(p=>p[0])),Math.min(...stairCorners.map(p=>p[2])),
  Math.max(...stairCorners.map(p=>p[0])),Math.max(...stairCorners.map(p=>p[2]))
];
export const clappTerrainCut=`{
  vec2 d=p-vec2(${cx.toFixed(6)},${cz.toFixed(6)});
  float u=dot(d,vec2(${ux.toFixed(8)},${uz.toFixed(8)}));
  float v=dot(d,vec2(${(-uz).toFixed(8)},${ux.toFixed(8)}));
  if(abs(u)<7.2&&v>0.&&v<${toe.toFixed(6)})discard;
}`;
function entranceLevel(raw){
  return Math.max(...[-7.2,0,7.2].map(u=>grade(raw,u,toe)))+stepRise*steps+.035;
}
// The survey predates the renovated forecourt. Tie its stair toe into the
// existing downhill lawn, blending to the surveyed grade beyond the portico.
export function gradeClappApproach(grid,ground){
  const end=25,extent=14,toeLevel=entranceLevel(ground)-steps*stepRise;
  const corners=[front(-extent,0,toe),front(extent,0,toe),front(-extent,0,end),front(extent,0,end)];
  const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[2]);
  const {x,z,step,cols,rows,heights}=grid;
  const west=Math.max(0,Math.ceil((Math.min(...xs)-x)/step));
  const east=Math.min(cols-1,Math.floor((Math.max(...xs)-x)/step));
  const north=Math.max(0,Math.ceil((Math.min(...zs)-z)/step));
  const south=Math.min(rows-1,Math.floor((Math.max(...zs)-z)/step));
  const edits=[];
  for(let row=north;row<=south;row++)for(let col=west;col<=east;col++){
    const dx=x+col*step-cx,dz=z+row*step-cz,u=dx*ux+dz*uz,v=-dx*uz+dz*ux;
    if(Math.abs(u)>=extent||v<=toe||v>=end)continue;
    const t=(v-toe)/(end-toe);
    const target=toeLevel-.04+(grade(ground,u,end)-toeLevel)*t*t;
    const f=Math.min(1,(extent-Math.abs(u))/(extent-7.2));
    const i=row*cols+col;
    if(heights[i]>target)edits.push([i,heights[i]+(target-heights[i])*f*f*(3-2*f)]);
  }
  // Finish sampling the unmodified lawn before writing any of its vertices.
  for(const [i,h] of edits)heights[i]=h;
}
// The College's 2026 entrance photograph shows a paved court shared by the
// lowest tread and ramp. The tree bed sits inside the bend of the black rail.
const turnLeft=-17.58,turnRight=-15.86,lowerEnd=8.82;
function apronEnd(u){return 10.55+.60*Math.cos(u/7.22*Math.PI/2);}
function rampLevels(raw,level){
  const low=Math.max(grade(raw,turnLeft,lowerEnd),level-1.32);
  const bend=low+(level-low)*(lowerEnd-2.34)/(lowerEnd-2.34-7.20-turnRight);
  return {low,bend};
}
// Walking surface along the upper leg (by u) and down the lower leg (by v).
function rampSurfaces(raw,level){
  const {low,bend}=rampLevels(raw,level);
  return {
    upper:u=>u<=turnRight?bend:bend+(level-bend)*(u-turnRight)/(-7.20-turnRight),
    lower:v=>v<2.34?bend:bend+(low-bend)*(v-2.34)/(lowerEnd-2.34)
  };
}
function rampHeight(raw,u,v,level){
  if(u<turnLeft||u> -7.20||v<.67||v>lowerEnd)return null;
  const {upper,lower}=rampSurfaces(raw,level);
  if(u<=turnRight)return lower(v);
  return v<=2.34?upper(u):null;
}
// The ramp is a solid stone body. Its open sides stand on the lawn and bed
// as cheek walls finished with a pale coping that rises a kerb above the
// walking surface; on the façade side the body fills the strip to the wall.
// Each cheek is [start, end, outward normal, which surface it follows].
const curb=.10,copingWidth=.165,cheekFace=.14,ledgeBack=.03;
const rampCheeks=[
  [[turnLeft,ledgeBack],[turnLeft,lowerEnd],[-1,0],'lower'],
  [[turnRight,2.34+cheekFace],[turnRight,lowerEnd],[1,0],'lower'],
  [[turnRight,2.34],[-7.20,2.34],[0,1],'upper']
];
function rampKerbHeight(raw,u,v,level){
  const {upper,lower}=rampSurfaces(raw,level);
  if(u>=turnLeft&&u<=-7.20&&v>=ledgeBack&&v<.67)return upper(u)+curb;
  // Where two copings meet at the inner corner, the higher one is on top.
  let top=null;
  for(const [[u0,v0],[u1,v1],[nu,nv],leg] of rampCheeks){
    const along=nu?v:u,from=nu?v0:u0,to=nu?v1:u1,out=nu?(u-u0)*nu:(v-v0)*nv;
    if(out>0&&out<=copingWidth&&along>=from&&along<=to)top=Math.max(top??-Infinity,(leg==='upper'?upper(u):lower(v))+curb);
  }
  return top;
}
// An open forecourt flows into the mapped front walk on the right (west) and
// the ramp's approach on the left (east). Each cross-section is [u, near v, far v].
const eastCourt=[[turnLeft,lowerEnd,11.8],[turnRight,lowerEnd,12.3],[-12.6,8.26,12.0],[-9.2,7.35,11.3],[-7.22,toe,10.55]];
const westCourt=[[7.22,toe,10.55],[8.50,7.25,12.48],[9.73,9.70,12.87]];
function courtHeight(raw,u,v,level,curve){
  for(let j=1;j<curve.length;j++){
    const [l,ln,lf]=curve[j-1],[r,rn,rf]=curve[j];
    if(u<l||u>r)continue;
    const t=(u-l)/(r-l),near=ln+(rn-ln)*t,far=lf+(rf-lf)*t;
    if(v<near-.001||v>far+.001)return null;
    const border=grade(raw,u,far)+.055;
    const ramped=curve===eastCourt;
    const root=ramped?rampLevels(raw,level).low:grade(raw,9.73,9.70)+.055;
    const f=ramped?Math.max(0,(u-turnRight)/(-7.22-turnRight)):(9.73-u)/(9.73-7.22);
    const inner=root+(level-steps*stepRise-root)*f;
    return inner+(border-inner)*Math.max(0,Math.min(1,(v-near)/(far-near)));
  }
  return null;
}
function apronHeight(raw,u,v,level){
  const far=apronEnd(u),t=Math.max(0,Math.min(1,(v-toe)/(far-toe)));
  return (level-steps*stepRise)*(1-t)+(grade(raw,u,far)+.055)*t;
}

function forEachClappApronFace(raw,y,emit){
  const paving=(u,v)=>[u,apronHeight(raw,u,v,y),v];
  for(let i=0;i<9;i++){
    const a=-7.22+i*14.44/9,c=-7.22+(i+1)*14.44/9;
    emit(paving(a,toe-.015),paving(c,toe-.015),paving(c,apronEnd(c)),paving(a,apronEnd(a)),i%3===0?'#a29f98':'#a5a29b');
  }
  for(const curve of [eastCourt,westCourt]){
    const section=([u,near,far],t)=>{
      const v=near+t*(far-near);
      return [u,courtHeight(raw,u,v,y,curve),v];
    };
    for(let i=1;i<curve.length;i++){
      const a=curve[i-1],c=curve[i];
      for(let j=0;j<3;j++)emit(section(a,j/3),section(c,j/3),section(c,(j+1)/3),section(a,(j+1)/3),'#a5a29b');
    }
  }
}

export function clappApronFaces(raw){
  const faces=[];
  forEachClappApronFace(raw,entranceLevel(raw),(a,b,c,d)=>faces.push([a,b,c,d].map(p=>front(...p))));
  return faces;
}

// Use only on the marked approach. The terrain outside the construction stays
// in control of the caller. Widths are inferred from the 2025 entrance view.
export function clappApproachHeight(raw,x,z){
  if(Math.abs(x-cx)>26||Math.abs(z-cz)>26)return null;
  const dx=x-cx,dz=z-cz,u=dx*ux+dz*uz,v=-dx*uz+dz*ux;
  if(v<0||v>13.0||u<turnLeft-copingWidth||u>9.73)return null;
  const level=entranceLevel(raw);
  if(Math.abs(u)<=7.20&&v<=landing)return level;
  if(Math.abs(u)<=7.20&&v>landing&&v<=toe)return level-Math.ceil((v-landing)/stepRun)*stepRise;
  if(Math.abs(u)<=7.22&&v>toe&&v<=apronEnd(u))return apronHeight(raw,u,v,level);
  const ramp=rampHeight(raw,u,v,level)??rampKerbHeight(raw,u,v,level);
  if(ramp!==null)return ramp;
  return courtHeight(raw,u,v,level,u<0?eastCourt:westCourt);
}

function builders(batch,point){
  const tri=(a,b,c,color)=>batch.tri(point(...a),point(...b),point(...c),color);
  const quad=(a,b,c,d,color)=>batch.quad(point(...a),point(...b),point(...c),point(...d),color);
  function block(x0,x1,y0,y1,v0,v1,color){
    if(x1<=x0||y1<=y0||v1<=v0)return;
    quad([x0,y0,v1],[x1,y0,v1],[x1,y1,v1],[x0,y1,v1],color);
    quad([x1,y0,v0],[x0,y0,v0],[x0,y1,v0],[x1,y1,v0],color);
    quad([x0,y1,v0],[x0,y1,v1],[x1,y1,v1],[x1,y1,v0],color);
    quad([x0,y0,v0],[x1,y0,v0],[x1,y0,v1],[x0,y0,v1],color);
    for(const x of [x0,x1])quad([x,y0,v0],[x,y0,v1],[x,y1,v1],[x,y1,v0],color);
  }
  function panel(l,r,y,h,v,color){quad([l,y,v],[r,y,v],[r,h,v],[l,h,v],color);}
  function rings(levels,color,n=12,fold=0){
    const loop=([x,y,z,w,d])=>Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n;
      const ripple=1+(i%2?fold:-fold);return [x+w*Math.cos(a)*ripple,y,z+d*Math.sin(a)*ripple];});
    let prev=loop(levels[0]);
    for(const level of levels.slice(1)){
      const next=loop(level);
      for(let i=0;i<n;i++){const j=(i+1)%n;quad(prev[i],prev[j],next[j],next[i],color);}
      prev=next;
    }
  }
  function beam(a,c,r,color,n=7){
    const A=new T.Vector3(...a),C=new T.Vector3(...c),dir=C.clone().sub(A).normalize();
    const h=new T.Vector3().crossVectors(dir,Math.abs(dir.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(r);
    const k=new T.Vector3().crossVectors(dir,h).normalize().multiplyScalar(r);
    const edge=(P,i)=>P.clone().addScaledVector(h,Math.cos(i*Math.PI*2/n)).addScaledVector(k,Math.sin(i*Math.PI*2/n)).toArray();
    for(let i=0;i<n;i++)quad(edge(A,i),edge(A,i+1),edge(C,i+1),edge(C,i),color);
  }
  return {point,tri,quad,block,panel,rings,beam};
}

function figure(geo,x,y,athena){
  const {rings,beam,block}=geo,v=.55;
  block(x-.41,x+.41,y,y+.10,v-.28,v+.28,'#565647');
  const lev=(h,w,d,dx=0,dv=0)=>[x+dx,y+h,v+dv,w,d];
  // Separate folded chiton, waist and shoulders give the two classical casts
  // distinct profiles. Hestia's veil frames her head; Athena bares her hair.
  rings([lev(.10,.36,.25),lev(.46,.34,.245,-.025),lev(1.08,.27,.22,.025),
    lev(1.32,.32,.22),lev(1.48,.25,.17),lev(1.81,.345,.22),lev(1.91,.27,.17),
    lev(1.94,.16,.14)],bronze,22,.055);
  rings([lev(1.88,.105,.10),lev(2.025,.098,.10),lev(2.06,.145,.135),lev(2.25,.15,.15),lev(2.36,.09,.11),lev(2.375,0,0)],glint,14);
  for(let i=0;i<6;i++){
    const offset=(i-2.5)*.088;
    geo.quad([x+offset-.015,y+.19,v+.218],[x+offset+.015,y+.19,v+.218],
      [x+offset*.80+.012,y+1.15,v+.225],[x+offset*.80-.012,y+1.15,v+.225],'#606052');
  }
  if(athena){
    rings([lev(2.22,.161,.147,0,-.04),lev(2.36,.15,.16,0,-.03),lev(2.405,.045,.07,0,-.035)],bronze,14);
    beam([x-.27,y+1.82,v],[x-.33,y+1.32,v+.07],.09,bronze);
    beam([x-.33,y+1.32,v+.07],[x-.23,y+1.13,v+.15],.068,glint);
    beam([x+.24,y+1.84,v],[x+.44,y+1.91,v+.06],.10,bronze);
    beam([x+.44,y+1.91,v+.06],[x+.67,y+1.97,v+.15],.068,glint);
    beam([x+.67,y+1.97,v+.15],[x+.74,y+1.94,v+.17],.055,glint);
  }else{
    rings([lev(1.82,.32,.15,0,-.09),lev(2.15,.22,.135,0,-.08),lev(2.34,.19,.17,0,-.05),lev(2.42,.10,.10),lev(2.44,0,0)],bronze,14);
    beam([x-.26,y+1.82,v],[x-.34,y+1.43,v+.055],.112,bronze);
    beam([x-.34,y+1.43,v+.055],[x-.22,y+1.15,v+.13],.078,glint);
    beam([x+.24,y+1.80,v],[x+.37,y+1.66,v+.094],.096,bronze);
    beam([x+.37,y+1.66,v+.094],[x+.30,y+2.11,v+.182],.069,glint);
    beam([x+.30,y+2.11,v+.182],[x+.255,y+2.225,v+.185],.054,glint);
  }
}

const atlasV=v=>1-(1-v)*568/912;
function reflection(g,l,r,y,h,v,from,to,low=.015,high=.74){
  if(!g.atlas)return;
  g.atlas.quad(g.point(l,y,v),g.point(r,y,v),g.point(r,h,v),g.point(l,h,v),'#e3e1d4',[[from,atlasV(low)],[to,atlasV(low)],[to,atlasV(high)],[from,atlasV(high)]]);
}

function glazed(g,x,w,y,h,door=false,n=3){
  const {block,panel}=g,l=x-w/2,r=x+w/2,top=y+h,v=.133;
  block(l-.12,r+.12,y-.12,top+.1,.02,v,'#a99e87');
  panel(l,r,y,top,v+.008,door?'#34362e':'#3d4748');
  const fr=.07,bh=door?.67:.51;
  for(let i=0;i<n;i++){
    const a=l+i*w/n+fr,b=l+(i+1)*w/n-fr;
    panel(a,b,y+fr,y+h*bh-fr/2,v+.015,door?'#665d47':i%2?'#78817a':'#6e7c74');
    panel(a,b,y+h*bh+fr/2,top-fr,v+.016,door?'#798078':i%2?'#78878a':'#8b9696');
    const from=(i+.055)/n,to=(i+.945)/n;
    reflection(g,a,b,y+fr,y+h*bh-fr/2,v+.019,from,to,.03,.35);
    reflection(g,a,b,y+h*bh+fr/2,top-fr,v+.019,from,to,.35,.74);
  }
  block(l-.14,r+.14,y-.13,y-.035,.02,.22,sill);
}

function entrance(trim,raw,textBatch){
  const g=builders(trim,front),{block,panel,rings,beam,quad}=g;g.atlas=textBatch;
  const y=entranceLevel(raw),top=frontTop,width=7.5,mainCornice=y+(top-y)*.528,attic=top-(top-y)*.145;
  block(-width,width,y-.30,top,-.02,.115,stone);
  // Ashlar course joints are shallow and do not break the horizontal mouldings.
  for(let i=1;y+.87*i<top;i++)
    panel(-width,width,y+.87*i,y+.87*i+.016,.118,seam);
  // The marble doorframe surrounds glazed double bronze leaves and a high
  // opaque bronze transom, with a stone wreath above.
  block(-1.35,1.35,y,mainCornice-.64,.116,.229,chalk);
  glazed(g,0,2.04,y+.025,4.34,true,2);
  panel(-1.025,1.025,y+4.36,y+5.50,.245,'#4e5045');
  panel(-.95,.95,y+4.45,y+5.4,.248,'#626055');
  // Glazing overlays its deeper stone surround.
  panel(-1.02,1.02,y+.035,y+4.34,.246,'#53442f');
  for(const [lo,hi] of [[.13,1.22],[1.32,3.12],[3.25,4.25]]){
    for(let i=0;i<2;i++)panel(-.97+i*.99,-.02+i*.99,y+lo,y+hi,.253,'#b8a470');
  }
  for(const x of [-.13,.13])beam([x,y+1.01,.285],[x,y+1.51,.285],.024,'#baa172',6);
  if(textBatch){
    // The glass leaves and fixed transom reflect warm interior light and
    // autumn foliage in the published frontal photograph. The bronze relief
    // above them remains dark. These textures are drawn from primitives.
    const piece=(l,r,lo,hi,v,px,py,pw,ph)=>{
      const uv=(u,w)=>[u/512,1-w/912];
      textBatch.quad(front(l,lo,v),front(r,lo,v),front(r,hi,v),front(l,hi,v),
        '#fff8e9',[uv(px,py+ph),uv(px+pw,py+ph),uv(px+pw,py),uv(px,py)]);
    };
    piece(-.98,.98,y+4.44,y+5.40,.265,4,571,248,97);
    const bands=[[.13,1.22],[1.32,3.12],[3.25,4.25]];
    for(let i=0;i<2;i++)for(const [lo,hi] of bands){
      const u=-.97+i*.99;
      piece(u,u+.95,y+lo,y+hi,.260,262+i*120,672+(4.25-hi)*42,115,(hi-lo)*42);
    }
    // Delicate carved vine band, repeated along the entablature and at the
    // crest of the attic. Preserve actual depth of both projecting courses.
    for(let i=0;i<8;i++){
      const l=-width+i*width/4;
      piece(l,l+width/4,mainCornice+.115,mainCornice+.362,.789,4,864,244,42);
    }
    piece(-1.36,1.36,top-.728,top-.487,.857,4,864,244,42);
  }
  const wreath=(x,cy,w,h,v,col,start=0,end=Math.PI*2,n=22)=>{
    for(let i=0;i<n;i++){
      const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n;
      beam([x+w*Math.cos(a),cy+h*Math.sin(a),v],[x+w*Math.cos(b),cy+h*Math.sin(b),v],.04,col,5);
    }
  };
  wreath(0,y+5.86,.36,.28,.248,shade);
  for(const sign of [-1,1]){
    const x=sign*4.19;
    // Recessed figure panels, chamfered reveal and suspended relief swags.
    panel(x-.94,x+.94,y+.02,mainCornice-.86,.139,'#bdb09a');
    panel(x-.83,x+.83,y+.08,mainCornice-.99,.142,'#c8bba4');
    wreath(x,mainCornice-1.23,.66,.42,.161,shade,Math.PI,Math.PI*2,14);
    block(x-.52,x+.52,y,y+.68,.09,.85,sill);
    block(x-.57,x+.57,y+.68,y+.79,.08,.92,chalk);
    figure(g,x,y+.79,sign>0);
    glazed(g,sign*4.12,1.90,mainCornice+1.18,2.12);
  }
  for(const x of [-6.87,-5.82,-2.03,2.03,5.82,6.87]){
    const v=.49,colBot=y+.25,colTop=mainCornice-.36;
    block(x-.46,x+.46,y,y+.16,v-.41,v+.41,sill);
    rings([[x,y+.16,v,.44,.44],[x,colBot,v,.44,.44],[x,colBot+.12,v,.351,.351],[x,colBot+.34,v,.332,.332],[x,colTop-.2,v,.29,.29],[x,colTop,v,.31,.31]],chalk,16);
    rings([[x,colTop-.16,v,.30,.30],[x,colTop-.05,v,.385,.385],[x,colTop+.08,v,.389,.389]],sill,16);
    block(x-.443,x+.443,colTop+.05,colTop+.23,v-.39,v+.39,chalk);
    for(const side of [-1,1]){
      const xx=x+side*.29;
      let prev=null;for(let i=0;i<=11;i++){
        const t=i/11,r=.15*(1-t)+.036,a=side*(Math.PI*.5+t*Math.PI*1.65);
        const next=[xx+r*Math.cos(a),colTop-.018+r*Math.sin(a),v+.365];
        if(prev)beam(prev,next,.050,chalk,6);prev=next;
      }
    }
  }
  for(const [lo,hi,v,color] of [[attic-.12,attic+.05,.63,chalk],[attic+.05,attic+.23,.79,sill],[attic+.23,attic+.39,.93,chalk],[mainCornice-.13,mainCornice+.12,.94,chalk],[mainCornice+.12,mainCornice+.39,.78,sill],[mainCornice+.39,mainCornice+.51,1.01,chalk],[mainCornice+.51,mainCornice+.62,1.10,stone],[top-.82,top-.59,.56,sill],[top-.59,top-.45,.70,chalk],[top-.45,top-.15,.83,stone],[top-.15,top+.06,.99,chalk]])
    block(-width-.25,width+.25,lo,hi,-.02,v,color);
  for(const level of [mainCornice+.27,attic+.02]){
    const z=level>attic-.1?.69:.86;
    for(let x=-width;x<=width;x+=.212){
      // The dentils are bedded into the course behind and above them. Their
      // readable surfaces are the small front blocks and shadowed undersides.
      panel(x,x+.085,level-.09,level,z,chalk);
      quad([x,level-.09,z-.10],[x+.085,level-.09,z-.10],[x+.085,level-.09,z],[x,level-.09,z],sill);
    }
  }
  for(const x of [-6.60,-5.72,-2.06,2.06,5.72,6.6])
    block(x-.14,x+.14,mainCornice+.61,attic-.12,.111,.207,chalk);
  block(-1.52,1.52,mainCornice+1.24,mainCornice+3.05,.12,.245,sill);
  block(-1.43,1.43,mainCornice+1.32,mainCornice+2.98,.24,.267,'#d4c7af');
  if(textBatch)textBatch.quad(front(-1.26,mainCornice+1.61,.273),front(1.26,mainCornice+1.61,.273),front(1.26,mainCornice+2.72,.273),front(-1.26,mainCornice+2.72,.273),'#ffffff',[[.01,atlasV(.772)],[.99,atlasV(.772)],[.99,atlasV(.995)],[.01,atlasV(.995)]]);
  // The landing, broad shallow flight and side ramp are genuine traversable
  // surfaces, sharing these limits/elevations with clappApproachHeight.
  // They are cleared after snow with the walks they join.
  const paved=builders(trim.part('pavement'),front);
  // Tie the whole flight into one foundation below the lowest exposed
  // edge. The top tread's old 75 cm block missed the east bank by 13 cm.
  const base=lowestGround([0,1,3,2].map(i=>[stairCorners[i][0],stairCorners[i][2]]),raw,.45)-.18;
  paved.block(-7.2,7.2,base,y,0,landing,'#c6c0b3');
  panel(-7.2,7.2,y-stepRise,y-.025,landing+.001,'#959288');
  for(let i=0;i<steps;i++){
    const t=y-(i+1)*stepRise,v=landing+i*stepRun;
    paved.block(-7.2,7.2,base,t,v,v+stepRun,'#cdc8bb');
    panel(-7.2,7.2,t-stepRise,t-.025,v+stepRun+.001,'#959288');
    paved.block(-7.20,7.20,t-.032,t+.005,v+stepRun-.055,v+stepRun+.008,'#e2dccd');
  }
  // A paved apron widens out to the curved entrance walk seen on the
  // 2025 orthophotograph. Follow the hillside, including at the step toe.
  forEachClappApronFace(raw,y,paved.quad);
  for(const delta of [0,1.95]){
    for(let i=0;i<18;i++){
      const u=-7.2+i*.80,next=u+.80;
      const groove=(x,offset)=>{const v=toe+.82+.43*Math.cos(x/7.2*Math.PI)+delta+offset;
        return [x,apronHeight(raw,x,v,y)+.012,v];};
      paved.quad(groove(u,0),groove(next,0),groove(next,.018),groove(u,.018),'#88867f');
    }
  }
  const {low,bend}=rampLevels(raw,y),{upper,lower}=rampSurfaces(raw,y);
  paved.quad([turnRight,bend,.67],[-7.2,y,.67],[-7.2,y,2.34],[turnRight,bend,2.34],'#c7c2b6');
  paved.quad([turnLeft,bend,.67],[turnRight,bend,.67],[turnRight,bend,2.34],[turnLeft,bend,2.34],'#c7c2b6');
  paved.quad([turnLeft,bend,2.34],[turnRight,bend,2.34],[turnRight,low,lowerEnd],[turnLeft,low,lowerEnd],'#c7c2b6');
  // Stone cheeks in the stair's own limestone under a pale coping. The ramp
  // surfaces are planar, so the coping needs a break only at the turn; the
  // wall foot follows the lawn every metre, a little below it, leaving no gap.
  const wall='#c6c0b3',coping='#e2dccd',copingSide='#d3ccbd';
  const p=([u,v],h)=>[u,h,v],foot=q=>grade(raw,...q)-.10;
  for(const [a,b,[nu,nv],leg] of rampCheeks){
    const surface=([u,v])=>leg==='upper'?upper(u):lower(v);
    const at=(s,d)=>[a[0]+(b[0]-a[0])*s+nu*d,a[1]+(b[1]-a[1])*s+nv*d];
    const turn=leg==='lower'?(2.34-a[1])/(b[1]-a[1]):0;
    const breaks=[0,...(turn>0&&turn<1?[turn]:[]),1];
    for(let i=1;i<breaks.length;i++){
      const s0=breaks[i-1],s1=breaks[i],h0=surface(at(s0,0))+curb,h1=surface(at(s1,0))+curb;
      quad(p(at(s0,0),h0-curb),p(at(s1,0),h1-curb),p(at(s1,0),h1),p(at(s0,0),h0),copingSide);
      quad(p(at(s0,0),h0),p(at(s1,0),h1),p(at(s1,copingWidth),h1),p(at(s0,copingWidth),h0),coping);
      quad(p(at(s0,copingWidth),h0-.09),p(at(s1,copingWidth),h1-.09),p(at(s1,copingWidth),h1),p(at(s0,copingWidth),h0),copingSide);
    }
    const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])));
    for(let i=0;i<n;i++){
      const q0=at(i/n,cheekFace),q1=at((i+1)/n,cheekFace);
      quad(p(q0,foot(q0)),p(q1,foot(q1)),p(q1,surface(at((i+1)/n,0))+curb-.09),p(q0,surface(at(i/n,0))+curb-.09),wall);
    }
    for(const s of [0,1]){
      const h=surface(at(s,0))+curb;
      quad(p(at(s,0),foot(at(s,0))),p(at(s,cheekFace),foot(at(s,cheekFace))),p(at(s,cheekFace),h-.09),p(at(s,0),h-.09),wall);
      quad(p(at(s,0),h-.09),p(at(s,copingWidth),h-.09),p(at(s,copingWidth),h),p(at(s,0),h),copingSide);
    }
  }
  // Behind the upper leg the body runs back to the façade as a coped ledge,
  // so no slot of lawn opens between the ramp and the wall.
  for(const [l,r] of [[turnLeft,turnRight],[turnRight,-7.2]]){
    quad([l,upper(l)+curb,ledgeBack],[r,upper(r)+curb,ledgeBack],[r,upper(r)+curb,.67],[l,upper(l)+curb,.67],coping);
    quad([l,upper(l),.67],[r,upper(r),.67],[r,upper(r)+curb,.67],[l,upper(l)+curb,.67],copingSide);
  }
  quad([-7.2,y,ledgeBack],[-7.2,y,.67],[-7.2,y+curb,.67],[-7.2,y+curb,ledgeBack],copingSide);
  function guard(u,v,h,x,z,t,pickets){
    const span=Math.hypot(x-u,z-v),length=Math.max(1,Math.round(span/1.38));
    // The dark bars in the 2026 approach photograph read through the shadow.
    // Two crossed, thin upright faces keep this see-through infill inexpensive.
    for(const rail of pickets?[.13,.88,.985]:[.52,.91])beam([u,h+rail,v],[x,t+rail,z],.027,metal,5);
    for(let i=0;i<=length;i++){
      const f=i/length,a=u+(x-u)*f,c=v+(z-v)*f,lo=h+(t-h)*f;
      beam([a,lo+curb,c],[a,lo+(pickets?.99:.91),c],.025,metal,5);
    }
    if(pickets){
      const n=Math.ceil(span/.135);
      for(let i=1;i<n;i++){
        const f=i/n,a=u+(x-u)*f,c=v+(z-v)*f,lo=h+(t-h)*f+.13,hi=lo+.76;
        quad([a-.009,lo,c],[a+.009,lo,c],[a+.009,hi,c],[a-.009,hi,c],metal);
        quad([a,lo,c-.009],[a,lo,c+.009],[a,hi,c+.009],[a,hi,c-.009],metal);
      }
    }
  }
  // Rails are set on the middle of the coping, the posts on its top.
  const rail=copingWidth/2,outer=turnLeft-rail,inner=turnRight+rail;
  guard(outer,.67-rail,bend,turnRight,.67-rail,bend,true);
  guard(turnRight,.67-rail,bend,-7.2,.67-rail,y,true);
  guard(inner,2.34+rail,bend,-7.2,2.34+rail,y,true);
  guard(outer,.67-rail,bend,outer,2.34,bend,false);
  guard(outer,2.34,bend,outer,lowerEnd,low,false);
  guard(inner,2.34+rail,lower(2.34+rail),inner,lowerEnd,low,false);
  entryPlanting(g,raw,y);
  for(const x of [-2.84,2.84]){
    const far=landing+steps*stepRun,near=1.58;
    beam([x,y+.89,near],[x,y+.89,landing],.035,metal);
    beam([x,y+.89,landing],[x,y+.89-steps*stepRise,far],.035,metal);
    const footHeight=y+.89-steps*stepRise;
    beam([x,footHeight,far],[x,footHeight,far+.40],.035,metal);
    beam([x,footHeight,far+.40],[x,footHeight-.24,far+.40],.035,metal);
    beam([x,footHeight-.24,far+.40],[x,footHeight-.24,far],.035,metal);
    for(let j=0;j<=3;j++){
      const v=near+(far-near)*j/3,t=y-Math.max(0,(v-landing)/stepRun)*stepRise;
      beam([x,t-.04,v],[x,t+.875,v],.029,metal);
    }
  }
}

// A young staked tree rises above lower foliage between the upper ramp and
// stair in the College's summer 2026 view. Species and planting density are
// unspecified. One deterministic mesh avoids extra materials or a texture.
function entryPlanting(g,raw,level){
  const {quad,beam}=g;
  // The bed fills the corner from the ramp's cheek walls and the stair flank
  // out to the forecourt's edge, leaving no lawn sliver around it.
  const bed=[[turnRight+cheekFace,2.34+cheekFace],[-7.2,2.34+cheekFace],[-7.2,toe],[-9.2,7.35],[-12.6,8.26],[turnRight+cheekFace,lowerEnd]];
  const bedHeight=(u,v)=>Math.max(grade(raw,u,v)+.08,level-1.39);
  const soil=(u,v)=>[u,bedHeight(u,v),v];
  for(let i=1;i<bed.length-1;i++)g.tri(soil(...bed[0]),soil(...bed[i]),soil(...bed[i+1]),'#706550');
  let seed=6291;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const hues=['#758d50','#93a45f','#829b55','#abb771','#657f4a'];
  const leafCards=(u,y,v,w,h,angle,tilt,hue)=>{
    if(!g.atlas)return;
    const dx=Math.cos(angle)*w/2,dz=Math.sin(angle)*w/2;
    const upU=-Math.sin(angle)*tilt,upV=Math.cos(angle)*tilt;
    const p=(a,b)=>g.point(u+a*dx+b*upU,y+b*h,v+a*dz+b*upV);
    g.atlas.quad(p(-1,0),p(1,0),p(1,1),p(-1,1),hue,
      [[.008,1-853/912],[.489,1-853/912],[.489,1-675/912],[.008,1-675/912]]);
  };
  function crown(u,y,v,r,h,c,n){
    const ridge=[],edge=[];
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,radius=r*(.82+random()*.33);
      edge.push([u+Math.cos(a)*radius,y+h*(.25+random()*.12),v+Math.sin(a)*radius]);
      ridge.push([u+Math.cos(a)*r*.58,y+h*(.75+random()*.22),v+Math.sin(a)*r*.58]);
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      quad(edge[i],edge[j],ridge[j],ridge[i],c);
      g.tri(ridge[i],ridge[j],[u,y+h,v],c);
      if(h>.40)g.tri(edge[i],[u,y,v],edge[j],c);
    }
  }
  for(let i=0;i<44;i++){
    const u=-15.46+random()*7.66,limit=8.30-2.85*Math.pow((u+15.46)/7.66,1.5),v=2.82+random()*(limit-2.82);
    const base=bedHeight(u,v),w=.49+random()*.5,h=.23+random()*.33;
    crown(u,base,v,w*.32,h*.51,hues[i%5],5);
    for(let f=0;f<3;f++)leafCards(u,base+.055,v,w,h,i*.535+f*1.05,.16,['#acbd81','#b3c58b','#96af72'][i%3]);
  }
  const treeU=-8.63,treeV=3.96,base=bedHeight(treeU,treeV);
  for(const [du,dv] of [[-.54,-.12],[.07,.04],[.55,.31]]){
    beam([treeU+du*.22,base,treeV+dv*.22],[treeU+du,base+2.64,treeV+dv],.050,'#696951',6);
    beam([treeU+du*.60,base+1.65,treeV+dv*.60],[treeU+du*2.1,base+2.84,treeV+dv*2.5],.029,'#696951',5);
  }
  for(let i=0;i<16;i++){
    const a=i*2.40,r=1.13*Math.sqrt((i+.5)/16),u=treeU+r*Math.cos(a),v=treeV+r*Math.sin(a);
    const y=base+1.96+random()*1.40,w=.78+random()*.66,h=.70+random()*.49;
    if(!g.atlas)crown(u,y,v,w*.46,h,hues[i%5],6);
    for(let c=0;c<4;c++)leafCards(u,y,v,w*1.32,h,i*.73+c*1.57,.28,['#c2ce9e','#dfe1ba','#a8c184'][i%3]);
  }
  for(const s of [-1,1])beam([treeU+s*.64,base,treeV-.25],[treeU+s*.32,base+1.68,treeV-.05],.026,'#91795a',5);
}

function libraryAtlas(){
  const c=document.createElement('canvas');c.width=512;c.height=912;
  const ctx=c.getContext('2d');ctx.fillStyle='#d4c7af';ctx.fillRect(0,0,c.width,132);ctx.textAlign='center';
  ctx.font='27px Georgia,serif';ctx.fillStyle='#a59981';ctx.fillText('W E L L E S L E Y',256,52);
  ctx.font='26px Georgia,serif';ctx.fillText('C O L L E G E   L I B R A R Y',256,90);
  const wash=ctx.createLinearGradient(0,142,0,568);
  wash.addColorStop(0,'#adc2cc');wash.addColorStop(.40,'#7d959b');wash.addColorStop(.78,'#677968');wash.addColorStop(1,'#4a5c50');
  ctx.fillStyle=wash;ctx.fillRect(0,142,512,426);
  // An original reflection study: diffuse crowns and a few branching trunks.
  // Reuse one atlas for all panes and the relief inscription.
  let seed=7;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<175;i++){
    const x=rnd()*542-15,y=318+82*Math.sin(x*.012+1.4)+rnd()*88;
    ctx.fillStyle=i%3?'rgba(47,63,49,.18)':'rgba(151,156,117,.14)';
    ctx.beginPath();ctx.ellipse(x,y,5+rnd()*16,7+rnd()*23,rnd()*.6,0,Math.PI*2);ctx.fill();
  }
  ctx.strokeStyle='rgba(45,57,50,.29)';
  for(const [x,h] of [[68,260],[203,337],[395,295]]){
    ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+9,568);ctx.lineTo(x,h+60);ctx.lineTo(x-16,h);ctx.stroke();
    for(let j=0;j<4;j++){const y=h+35+j*18,d=j%2?1:-1;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+1,y+36);ctx.quadraticCurveTo(x+d*12,y+8,x+d*(25+j*6),y-10);ctx.stroke();}
  }
  // Cast-bronze transom: a central wreath and ribbons between turned
  // end ornaments, surrounded by a stepped rectangular border.
  ctx.fillStyle='#53473a';ctx.fillRect(0,568,256,104);
  for(const [inset,tone] of [[3,'#786653'],[6,'#423b34'],[10,'#927c60'],[12,'#635547']]){
    ctx.strokeStyle=tone;ctx.lineWidth=2;ctx.strokeRect(inset,568+inset,256-2*inset,104-2*inset);
  }
  function oval(x,y,rx,ry,rotate,color,line=0){
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotate,0,Math.PI*2);
    if(line){ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke();}
    else{ctx.fillStyle=color;ctx.fill();}
  }
  for(const [x,y,rx,ry] of [[128,617,23,24],[51,626,12,7],[205,626,12,7]]){
    oval(x,y,rx,ry,0,'#393733',4);
    for(let j=0;j<22;j++){
      const t=j*Math.PI/11;
      oval(x+Math.cos(t)*rx,y+Math.sin(t)*ry,4,1.65,t+.6,'#897358');
    }
  }
  for(const sign of [-1,1]){
    ctx.beginPath();ctx.moveTo(128+sign*24,611);ctx.bezierCurveTo(128+sign*57,642,128+sign*43,604,128+sign*85,618);
    ctx.strokeStyle='#9b8264';ctx.lineWidth=3;ctx.stroke();
  }
  // Divide this original entry reflection among the two leaves and their
  // transom; the wooden muntins are geometry and stay fixed between panes.
  const entryGlass=ctx.createLinearGradient(258,0,506,0);
  for(const [at,col] of [[0,'#c4b07d'],[.28,'#dbcda4'],[.55,'#bda568'],[.71,'#dedcc2'],[1,'#958e72']])entryGlass.addColorStop(at,col);
  ctx.fillStyle=entryGlass;ctx.fillRect(258,670,252,188);
  for(let i=0;i<265;i++){
    const x=260+rnd()*249,y=672+rnd()*183;
    const canopy=.50+.28*Math.sin(x*.034)+.10*Math.cos(y*.055);
    ctx.fillStyle=rnd()<canopy?'rgba(213,158,56,.39)':'rgba(94,110,75,.27)';
    ctx.beginPath();ctx.ellipse(x,y,1.6+rnd()*6.3,1+rnd()*4.0,rnd()*.48,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='rgba(255,244,210,.40)';ctx.fillRect(260,696,249,4.6);ctx.fillRect(390,673,5,174);
  // Alpha-cutout sprigs, drawn once and reused for both the small staked tree
  // and the low plants. This atlas already supplies the architecture.
  for(let i=0;i<13;i++){
    const startX=124+(rnd()-.5)*25,startY=849-rnd()*16;
    const angle=-Math.PI*.92+(i/12)*Math.PI*.84,ln=89+rnd()*42;
    const dx=Math.cos(angle)*ln,dy=Math.sin(angle)*ln;
    ctx.beginPath();ctx.moveTo(startX,startY);ctx.quadraticCurveTo(startX+dx*.5,startY+dy*.35,startX+dx,startY+dy);
    ctx.lineWidth=1.6;ctx.strokeStyle='#766f48';ctx.stroke();
    for(let j=1;j<=8;j++)for(const side of [-1,1]){
      const t=j/9,leafAngle=angle+side*(.48+rnd()*.36);
      const x=startX+dx*t+Math.cos(leafAngle)*3,y=startY+dy*(.64*t+.36*t*t)+Math.sin(leafAngle)*3;
      const k=7+rnd()*6.9,thick=k*.36;
      ctx.save();ctx.translate(x,y);ctx.rotate(leafAngle);ctx.beginPath();ctx.moveTo(0,0);
      ctx.quadraticCurveTo(k*.48,-thick,k,0);ctx.quadraticCurveTo(k*.46,thick,0,0);
      ctx.fillStyle=['#8da254','#a1b965','#cccf82','#748749','#acbb6c'][Math.floor(rnd()*5)];ctx.fill();ctx.restore();
    }
  }
  ctx.fillStyle='#d7cbb5';ctx.fillRect(0,862,252,50);
  for(let i=0;i<8;i++){
    const x=5+i*31;
    ctx.beginPath();ctx.moveTo(x,878);ctx.bezierCurveTo(x+6,899,x+22,898,x+29,878);
    ctx.strokeStyle='#b6a994';ctx.lineWidth=2.4;ctx.stroke();
    for(const sign of [-1,1])oval(x+15+sign*8,885,6,2.1,sign*.69,'#baad97');
    oval(x+15,877,3.3,4.5,0,'#c1b49e');oval(x+15,876,1.8,3.1,0,'#e7dccc');
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

// The 1975 addition overlooks Longfellow Fountain. The 2021 classified
// returns repeat at the glass line and at the outer edges of the four
// concrete blades, 1.7–2.1m out. Frame spacing and circular reveals follow
// the College's 2026 photograph and the 2006 frontal photograph.
function stackFront(g,n,floor,high,west,ground){
  const {block,panel,quad}=g,left=west?4.8:2.2,right=n-(west?2.7:2.15),w=right-left,bays=5;
  const pale='#d0cdbe',trim='#dcd8c9',soffit='#afa999',pier='#bebbae';
  panel(0,n,floor,high,.075,pale);
  for(const [l,r] of [[0,left],[right,n]]){
    block(l,r,floor,high,.079,.50,pale);
    for(let y=36.76;y<high;y+=3.04)panel(l,r,y,y+.022,.507,'#bcb9ad');
  }
  // Run the recessed masonry into the back of the projecting sill.
  panel(left,right,floor,37.07,.11,'#5c615a');
  const beams=[39.80,42.84,45.91,48.83],face=1.82,baseDepth=west?.81:.42;
  function pane(x0,x1,lo,hi,index){
    const sill=seatedSill(ground,lo,hi,g.point(x0,lo,.130),g.point(x1,lo,.130));
    if(sill===null)return;
    lo=sill;
    panel(x0,x1,lo,hi,.130,index%2?'#495d56':'#586961');
    for(let j=0;j<3;j++){
      const l=x0+j*(x1-x0)/3,r=x0+(j+1)*(x1-x0)/3;
      reflection(g,l+.025,r-.025,lo+.019,hi-.032,.143,.08+j*.24,.31+j*.24,.055,.72);
      block(l-.024,l+.024,lo,hi,.139,.18,'#394542');
    }
  }
  block(left,right,36.82,37.10,.105,baseDepth-.04,pier);
  for(let i=0;i<bays;i++){
    const x0=left+i*w/bays,x1=x0+w/bays;
    pane(x0+.13,x1-.13,37.09,39.55,i);
    block(x0-.15,x0+.15,floor,39.63,.12,baseDepth,pier);
    for(let k=0;k<beams.length-1;k++){
      const lo=beams[k]+.10,hi=beams[k+1]-.32,mid=(lo+hi)/2,r=(hi-lo)/2;
      pane(x0+.09,x1-.09,lo,hi,i+k);
      // Circular interior reveals are visible through the broad rectangular
      // glazing. The rim opens all the way to the sill and soffit.
      const xc=(x0+x1)/2,rx=(x1-x0)*.43;
      if(west)for(const side of [-1,1])for(let j=0;j<9;j++){
        const a=-Math.PI/2+j*Math.PI/9,z=a+Math.PI/9,edge=side<0?x0+.07:x1-.07;
        const rim=t=>[xc+side*rx*Math.cos(t),mid+r*Math.sin(t),.248];
        const k0=rim(a),k1=rim(z);
        quad([edge,k0[1],.248],k0,k1,[edge,k1[1],.248],soffit);
      }
      if(!west){
        block(x0-.14,x0+.14,lo,hi,.13,face-.14,pier);
        continue;
      }
      // The tapered concrete webs reach the outer horizontal blades, leaving
      // the side faces in deep shade as seen from the northern bank.
      const x=x0,back=.30;
      quad([x-.53,lo,back],[x-.078,lo,face],[x-.078,hi,back+.21],[x-.53,hi,back],pier);
      quad([x+.078,lo,face],[x+.47,lo,back],[x+.47,hi,back],[x+.078,hi,back+.21],trim);
      quad([x-.078,lo,face],[x+.078,lo,face],[x+.078,hi,back+.21],[x-.078,hi,back+.21],pale);
      block(x0+.15,x1-.13,hi-.17,hi,.29,.66,soffit);
    }
  }
  block(right-.15,right+.15,floor,39.65,.12,baseDepth,pier);
  for(const h of beams){
    block(left-.24,right+.24,h-.23,h+.105,.11,face,pale);
    block(left-.31,right+.31,h+.07,h+.13,.11,face+.08,trim);
  }
}

// 1910 stone front and 1959/1975 extensions retain their common surveyed roof.
// https://magazine.wellesley.edu/issues/summer-2026/reimagined
// https://magazine.wellesley.edu/issues/fall-2025/building-wellesley-1-14
// https://www1.wellesley.edu/sites/default/files/assets/departments/facilities/files/1998_landscape_master_planpt2.pdf#page=142
export function addClappLibrary(scene,b,raw,{trim,roofs}){
  if(b.name!=='Clapp Library'||!b.roofSurvey||b.poly.length!==12)return false;
  const floor=lowestGround(b.poly,raw)-.48,top=surveyEaves(b.roofSurvey);
  addSurveyRoof(roofs,b.roofSurvey,'#aaa9a0');
  addSurveyWalls(trim,trim,b.roofSurvey,floor,stone,sill);
  const y=entranceLevel(raw),words=typeof document==='undefined'?null:new Batch();
  for(let i=0;i<b.poly.length;i++){
    const a=b.poly[i],c=b.poly[(i+1)%b.poly.length],dx=c[0]-a[0],dz=c[1]-a[1],n=Math.hypot(dx,dz),u=dx/n,w=dz/n;
    const local=(s,h,v)=>[a[0]+s*u-v*w,h,a[1]+s*w+v*u],g=builders(trim,local);
    // The front stands to its cornice; the laser surface dips at both of its corners.
    const high=i===frontWall?frontTop:Math.min(top(...a,51.2),top(...c,51.2));
    g.atlas=words;
    // The laser surface descends inside the parapet in both original corner
    // bays. The exterior photograph shows continuous ashlar up to the cornice.
    if(i===frontWall){
      g.panel(0,n,floor,high,.014,stone);
      g.panel(0,n,floor,y+.16,.036,'#b0aca0');
      // Bonded limestone courses and the string courses continue into both
      // outer bays of the photographed tripartite front.
      for(let row=0;y+.20+row*.82<high-.20;row++){
        const rowY=y+.20+row*.82;
        g.panel(0,n,rowY,rowY+.023,.045,seam);
        for(let x=.3+(row%2)*1.35;x<n;x+=2.70)
          g.panel(x,x+.018,rowY,Math.min(high,rowY+.80),.045,seam);
      }
      const belt=y+(frontTop-y)*.528,attic=frontTop-(frontTop-y)*.145;
      for(const level of [belt,attic]){
        g.block(0,n,level-.13,level+.05,.025,.26,sill);
        g.block(0,n,level+.05,level+.16,.025,.35,chalk);
      }
    }
    // The fountain and road elevations have projecting concrete bands. The long
    // side walls look quite different from the oblique views on the walking paths.
    if(i===0||i===6){stackFront(g,n,floor,high,i===0,raw);continue;}
    if(i===1||i===5||i===7||i===11){
      g.panel(0,n,floor,high,.04,stone);
      for(let h=floor+.95;h<high-.25;h+=1.12){
        g.panel(0,n,h,h+.016,.048,seam);
      }
      g.block(0,n,high-.22,high,.045,.13,sill);
      // The south faces have small square lights clustered toward the
      // historic range. The northwest approach sees the plain stone return.
      // From the south-east (September 2012) the east wing's lights alternate
      // narrow slots and squares, a slot at each end of every row.
      if(i===1||i===5){
        const start=i===1?6.8:1.5;
        for(let row=0;row<3;row++)for(let col=0;col<5;col++){
          const half=i===5&&col%2===0?.15:.34,t=start+col*2.18+.34-half,h=high-3.05-row*3.05;
          g.panel(t,t+2*half,h,h+.84,.065,'#50605d');
          g.block(t-.025,t+2*half+.03,h-.06,h,.045,.12,sill);
        }
      }
      continue;
    }
    const positions=i===frontWall?[2.75,6.02,9.25,n-9.25,n-6.02,n-2.75]:Array.from({length:Math.max(1,Math.round(n/4.05))},(_,j)=>(j+.5)*n/Math.max(1,Math.round(n/4.05)));
    for(const x of positions){
      if(i===frontWall&&Math.abs(x-n/2)<7.71)continue;
      const lowerTop=Math.min(y+5.1,high-3.4),upperTop=Math.min(high-.96,y+9.93);
      glazed(g,x,1.63,y+.81,lowerTop-y-.81,false,2);
      if(upperTop>lowerTop+1.12)glazed(g,x,1.53,Math.max(lowerTop+.0,upperTop-2.18),Math.min(upperTop-lowerTop,2.18),false,2);
      // The bottom row runs round both returns of the 1910 block: the south-west
      // view (July 2017) shows it on the west return too, not vents.
      if((i===2||i===3||i===4)&&y-1.90>floor+.25){
        const lo=y-2.70,hi=lo+1.72,seat=seatedSill(raw,lo,hi,g.point(x-.79,lo,.133),g.point(x+.79,lo,.133));
        if(seat!==null)glazed(g,x,1.58,seat,hi-seat,false,2);
      }
      else if(y-.61>floor+.4)g.panel(x-.53,x+.53,y-1.17,y-.66,.065,'#656965');
    }
    g.block(0,n,high-.33,high-.17,.01,.23,sill);
    g.block(0,n,high-.17,high+.02,.01,.31,chalk);
    g.block(0,n,y+.18,y+.29,.01,.20,sill);
  }
  entrance(trim,raw,words);
  if(words){
    const mesh=words.mesh(scene,libraryAtlas());mesh.material.alphaTest=.38;
    mesh.name='Clapp Library · glazing, inscription and ramp planting';
  }
  return true;
}

function artLabels(records){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=768;c.height=144*records.length;
  const ctx=c.getContext('2d');
  records.forEach((r,i)=>{
    const y=i*144;ctx.fillStyle='#e2e1d4';ctx.fillRect(0,y,c.width,144);
    ctx.fillStyle='#33403c';ctx.textAlign='left';ctx.font='bold 17px sans-serif';
    ctx.fillText('DAVIS MUSEUM   /   OUTDOOR SCULPTURE     '+r.letter,22,y+25);
    ctx.fillStyle='#182c2b';ctx.font=r.id==='filigreed-steel-line'?'bold 24px Georgia,serif':'bold 29px Georgia,serif';
    ctx.fillText(r.name,22,y+61,720);ctx.font='22px sans-serif';ctx.fillText(r.artist+'  ·  '+r.year,22,y+94,720);
    ctx.fillStyle='#485953';ctx.font='18px sans-serif';ctx.fillText('Schematic interpretation  ·  '+r.placement,22,y+126);
  });
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

function artStudy(g,id,rawY){
  const {block,beam,quad}=g,iron='#8c5e46',darkIron='#654b3e',lightIron='#a87758',steel='#a8b3b1',shadowSteel='#7b8986';
  if(id==='upsurge'){
    // A material and scale study of a rising, dark rectangular section.
    // The bends, cross sections and joinery are original to the game.
    const rail=[[-1.15,.08,0],[-1.02,1.55,.2],[-.68,3.0,.3],[.24,4.32,.06],[1.1,5.2,-.32],[1.35,5.95,-.5]];
    for(let i=1;i<rail.length;i++){
      const a=rail[i-1],c=rail[i],side=p=>[p[0]+.47,p[1],p[2]],back=p=>[p[0],p[1],p[2]-.54];
      quad(a,side(a),side(c),c,'#363b38');quad(a,c,back(c),back(a),'#454944');
      quad(side(a),back(side(a)),back(side(c)),side(c),'#2e3534');
    }
    const a=rail.at(-1);block(a[0],a[0]+.47,a[1]-.045,a[1],a[2]-.54,a[2],'#565a55');
  }else if(id==='milano'){
    // An original arrangement of folded plates at wall height.
    quad([-1.36,2.00,.04],[1.17,2.00,.04],[1.0,2.51,.12],[-.87,2.51,.12],iron);
    quad([-1.36,2.00,.04],[1.17,2.00,.04],[.98,1.94,.33],[-1.12,1.94,.33],darkIron);
    quad([-.77,1.87,.06],[1.42,1.43,.17],[1.18,1.10,.25],[-.65,1.56,.24],darkIron);
  }else if(id==='long-spread'){
    for(const [x,z,w,d,h] of [[-1.65,-.58,1.61,1.00,.67],[-.49,.42,1.53,.95,1.01],[.66,-.28,1.71,.88,.84]]){
      block(x,x+w,h-.1,h,z,z+d,iron);block(x+.04,x+.14,.03,h,z,z+d,darkIron);
      quad([x,h,z],[x+w,h,z],[x+w-.18,h+.32,z-.43],[x+.22,h+.32,z-.43],lightIron);
    }
  }else if(id==='shechinah-temptations'){
    block(-1.44,1.29,.12,.68,-.88,1.03,darkIron);
    block(-1.08,-.81,.6,2.28,-.63,.62,iron);block(.77,1.07,.64,2.02,-.74,.48,iron);
    block(-1.08,1.13,1.95,2.25,-.61,-.12,lightIron);
    quad([-.81,1.1,-.6],[.65,1.25,-.7],[.73,1.72,-.5],[-.86,1.57,-.42],darkIron);
  }else if(id==='mozart'){
    // A tension/compression diagram, with independently composed strut
    // positions rather than a reproduction of Snelson's exact cable graph.
    const struts=[[[-2.8,.1,.6],[.04,2.47,-.3]],[[-1.04,.7,-.8],[1.2,2.46,.9]],[[.45,.11,.8],[2.8,2.7,-.46]]];
    for(const [a,c] of struts)beam(a,c,.098,steel,10);
    for(const i of [0,1]){beam(struts[i][0],struts[i+1][0],.019,shadowSteel,5);beam(struts[i][1],struts[i+1][1],.019,shadowSteel,5);
      beam(struts[i][0],struts[i+1][1],.019,shadowSteel,5);}
  }else if(id==='vertical-highway-a8'){
    for(const [x,z,h,twist] of [[-.56,-.18,3.29,.22],[0,.22,4.34,-.31],[.46,-.18,3.80,.18]]){
      for(let j=0;j<6;j++){
        const f=j/6,e=(j+1)/6,off=t=>twist*t*(2-t),zz=t=>z+.16*Math.sin(Math.PI*t);
        for(const k of [-1,1])quad([x+off(f),h*f,zz(f)+.13],[x+k*.22+off(f),h*f,zz(f)],[x+k*.22+off(e),h*e,zz(e)],[x+off(e),h*e,zz(e)+.13],k>0?'#89968d':'#aab3a8');
      }
    }
  }else if(id==='wild-spot'){
    // Schematic posts and flowers indicate Holt's physical materials and the
    // enclosure theme; no tracing, artwork image, or replica of her fence.
    for(let i=0;i<9;i++){const a=(i+.6)*.60,x=Math.cos(a)*1.39,z=Math.sin(a)*1.34;
      const h=1.48+.36*Math.cos(a+.65);beam([x,0,z],[x,h,z],.045,metal,7);}
    for(let i=0;i<16;i++){const a=i*2.4,r=.82*Math.sqrt((i+.5)/16),x=r*Math.cos(a),z=r*Math.sin(a),h=.23+.08*Math.sin(i);
      beam([x,0,z],[x,h,z],.015,'#657350',5);block(x-.044,x+.044,h-.025,h+.025,z-.044,z+.044,i%3?'#e0d6ab':'#a594ad');}
  }else if(id==='filigreed-steel-line'){
    // Museum length 120 ft. Short open gaps mark this as a diagram while
    // letting the segments reflect the slope over the full landscape span.
    const xs=Array.from({length:9},(_,i)=>(i-4)*4.55),axis=rawY(-18.20)+.52,slope=(rawY(18.20)-rawY(-18.20))/36.4;
    for(let i=0;i<xs.length-1;i++){
      const a=xs[i]+.17,c=xs[i+1]-.17,lo=x=>Math.max(rawY(x)+.055,axis+(x+18.2)*slope);
      quad([a,rawY(a)-.05,.05],[c,rawY(c)-.05,.05],[c,lo(c),.05],[a,lo(a),.05],steel);
      beam([a,lo(a),.05],[c,lo(c),.05],.022,'#bfcac0',6);
    }
  }else if(id==='woodland-garden'){
    // A fieldstone and bronze material study, kept on the wooded path bank.
    const stones=['#929087','#777e71','#8c8d80','#9d9c8c'];
    for(let i=0;i<8;i++){
      const x=(i%4-.5)*.78,z=(i<4?-.5:.35)+.1*Math.sin(i);
      block(x,x+.69,.0,.25+.34*Math.abs(Math.sin(i*1.43)),z,z+.47,stones[i%4]);
    }
    block(-1.02,-.52,.03,.79,-.84,.97,'#a49d8d');
    block(-1.04,-.51,.79,.85,-.87,1.0,'#666b56');
  }
}

export function addCampusSculptures(scene,raw){
  const body=new Batch(),labels=new Batch(),records=campusSculptures;
  for(const [i,r] of records.entries()){
    // Point each interpretive card towards its approach. Milano itself must
    // follow the museum entrance brick return rather than this viewing axis.
    const ax=r.arrival[0]-r.x,az=r.arrival[1]-r.z,l=Math.hypot(ax,az),fx=ax/l,fz=az/l;
    const mk=(ux,uz,nx,nz,base)=>(u,y,v)=>[r.x+u*ux+v*nx,base+y,r.z+u*uz+v*nz];
    const base=raw(r.x,r.z),cardPoint=mk(fz,-fx,fx,fz,base);
    let place=cardPoint;
    if(r.id==='milano')place=mk(.955,.298,-.298,.955,base);
    if(r.id==='filigreed-steel-line')place=mk(.77,.638,-.638,.77,base);
    const groundAt=x=>{const [wx,,wz]=place(x,0,0);return raw(wx,wz)-base;};
    artStudy(builders(body,place),r.id,groundAt);
    const p=cardPoint(1.50,0,1.70),yOffset=raw(p[0],p[2])-base;
    const g=builders(body,cardPoint);
    g.block(1.46,1.54,yOffset,yOffset+1.08,1.66,1.74,'#5a6259');
    g.block(.94,2.06,yOffset+.90,yOffset+1.18,1.68,1.75,'#526254');
    const args=[[.955,yOffset+.907,1.757],[2.045,yOffset+.907,1.757],[2.045,yOffset+1.175,1.757],[.955,yOffset+1.175,1.757]];
    const bottom=1-(i+1)/records.length,top=1-i/records.length;
    labels.quad(...args.map(a=>cardPoint(...a)),'#ffffff',[[0,bottom],[1,bottom],[1,top],[0,top]]);
  }
  const m=body.mesh(scene);m.name='Davis outdoor collection · original schematic studies';
  const t=artLabels(records);if(t){const tags=labels.mesh(scene,t);tags.name='Davis outdoor collection · artist and title cards';}
  return records;
}
