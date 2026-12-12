// The 1906 Observatory House is shown in the Town Historical Commission's
// 2016 photograph, College roofprint 72 and the spring 2021/2023 state surveys.
// The 2025 orthophoto shows a planted clearing on the same site.
import * as T from './vendor/three.module.min.js';
import {whitinBench} from './bench-sites.js';
import {Batch,seeded} from './landscape-kit.js';
import {addSurveyRoof} from './survey-roof.js';

const point=(u,y,d)=>[253+d,y,-155.35+u];
const white='#f4f2e7', trim='#fbf8ef', shade='#c8ccc5', base=47.05, eave=53.59;

function box(batch,u0,u1,y0,y1,d0,d1,color){
  const pts=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]];
  for(let i=0;i<4;i++){const [u,d]=pts[i],[v,f]=pts[(i+1)%4];
    batch.quad(point(u,y0,d),point(v,y0,f),point(v,y1,f),point(u,y1,d),color);
  }
  batch.quad(...pts.map(([u,d])=>point(u,y1,d)),color);
}
function pillar(batch,u,d,y0,y1,r0,r1,color){
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
    batch.quad(point(u+r0*Math.cos(a),y0,d+r0*Math.sin(a)),point(u+r0*Math.cos(b),y0,d+r0*Math.sin(b)),
      point(u+r1*Math.cos(b),y1,d+r1*Math.sin(b)),point(u+r1*Math.cos(a),y1,d+r1*Math.sin(a)),color);
  }
}
function wall(batch,a,b){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),du=(b[0]-a[0])/len,dd=(b[1]-a[1])/len;
  function corner(s,y,offset){return point(a[0]+du*s+dd*offset,y,a[1]+dd*s-du*offset);}
  function rect(l,r,lo,hi,color,offset=.01){
    batch.quad(corner(l,lo,offset),corner(r,lo,offset),corner(r,hi,offset),corner(l,hi,offset),color);
  }
  return {len,rect,corner};
}
function siding(f){
  f.rect(0,f.len,base,eave,white,0);
  for(let y=base+.13;y<eave-.1;y+=.145)f.rect(0,f.len,y,y+.014,shade,.006);
  f.rect(0,f.len,base-.10,base+.12,trim,.04);
  for(const u of [.0,f.len-.28])f.rect(u,u+.28,base+.09,eave,white,.06);
  f.rect(0,f.len,eave-.32,eave-.15,white,.08);
  f.rect(-.13,f.len+.13,eave-.14,eave+.03,trim,.2);
  for(let t=.24;t<f.len-.1;t+=.32)f.rect(t,t+.10,eave-.22,eave-.10,shade,.135);
}
function sash(f,c,y,width=1.08,height=1.82){
  const l=c-width/2,r=c+width/2,mid=y+height*.49;
  f.rect(l-.078,r+.078,y-.065,y+height+.09,shade,.075);
  f.rect(l-.054,r+.054,y-.035,y+height+.072,trim,.08);
  f.rect(l+.016,r-.016,y+.025,y+height-.02,'#3e4d50',.087);
  f.rect(l+.04,r-.04,mid+.035,y+height-.052,'#53636c',.091);
  f.rect(l+.04,r-.04,y+.054,mid-.025,'#404c4b',.091);
  for(const k of [1/3,2/3])f.rect(l+k*width-.013,l+k*width+.013,mid+.04,y+height-.05,'#deddd4',.10);
  f.rect(l+.025,r-.025,(mid+y+height)/2-.018,(mid+y+height)/2+.018,'#d9d9ce',.10);
  f.rect(l,r,mid-.034,mid+.034,trim,.103);
  f.rect(l-.12,r+.12,y-.092,y-.045,trim,.12);
}
function railing(batch,u0,d0,u1,d1,y){
  const length=Math.hypot(u1-u0,d1-d0),n=Math.max(2,Math.round(length/.20));
  for(let i=0;i<=n;i++){const a=i/n,u=u0+(u1-u0)*a,d=d0+(d1-d0)*a,w=i===0||i===n?.068:.027;
    box(batch,u-w,u+w,y+.035,y+.79,d-w,d+w,white);
  }
  for(const [lo,hi] of [[.03,.10],[.77,.84]])box(batch,Math.min(u0,u1)-.068,Math.max(u0,u1)+.068,y+lo,y+hi,Math.min(d0,d1)-.068,Math.max(d0,d1)+.068,trim);
}
function porchColumn(batch,u,d,y,h){
  box(batch,u-.20,u+.20,y,y+.14,d-.20,d+.20,white);
  pillar(batch,u,d,y+.14,y+.24,.191,.186,trim);
  pillar(batch,u,d,y+.24,y+h-.20,.157,.119,white);
  pillar(batch,u,d,y+h-.20,y+h-.10,.14,.18,trim);
  box(batch,u-.19,u+.19,y+h-.10,y+h,d-.19,d+.19,white);
}
function chimney(batch,u){
  const y=56.6,d=5.02;
  box(batch,u-.31,u+.31,54.7,y,d-.40,d+.40,'#9b8b71');
  for(let row=0;row<12;row++){
    const h=y-row*.105-.038;
    box(batch,u-.314,u+.314,h,h+.012,d-.404,d+.404,'#7e7464');
  }
  for(const k of [-.16,.16])box(batch,u+k-.084,u+k+.084,y-.26,y-.046,d-.413,d-.406,'#403e35');
  box(batch,u-.36,u+.36,y,y+.085,d-.45,d+.45,'#817b68');
}
function addHouse(group,footprint){
  const batch=new Batch(),roof=new Batch();
  const outline=[[-7.45,0],[7.45,0],[7.45,10.1],[3.75,10.1],[3.75,16.4],[-4.25,16.4],[-4.25,10.2],[-7.45,10.2]];
  const faces=outline.map((p,i)=>wall(batch,p,outline[(i+1)%outline.length]));
  for(const f of faces){
    f.rect(0,f.len,43.9,base,'#a09a86');
    for(let y=44.3,row=0;y<base;y+=.31,row++){
      for(let s=-(row%2)*.24;s<f.len;s+=.51){
        const l=Math.max(.02,s),r=Math.min(f.len-.02,s+.46);
        if(l>=r)continue;
        const c=['#969484','#a5a08f','#7e8074','#aaa796'][Math.abs(Math.round((s+row)*11))%4];
        batch.quad(f.corner(l,y+.07,.022),f.corner(r-.024,y+.03,.03),f.corner(r,y+.23,.036),f.corner(l+.05,y+.28,.03),c);
      }
    }
    siding(f);
  }
  const front=faces[0],south=faces[1],north=faces[7];
  for(const y of [base+.59,base+3.76]){
    for(const c of [2.05,3.25,10.94,12.14])sash(front,c,y);
    for(const c of [2.45,5.88,7.11])sash(south,c,y);
    // Google Earth's 3D view (June 2022) shows the north face in pairs like the
    // front, with three lights together at the east pair's place below.
    for(const c of y===base+.59?[1.7,2.9,4.1,6.75,7.95]:[2.3,3.5,6.7,7.9])sash(north,c,y);
    for(const c of [1.73,4.38])sash(faces[4],c,y,.89,1.64);
    for(const f of [faces[2],faces[6]])if(f.len>2.5)sash(f,f.len/2,y,.94,1.64);
  }
  // Earth 3D, the rear wing: on its south face two windows above, a door under a
  // hood and one window below; on its north face two above and one below.
  for(const c of [1.5,3.2])sash(faces[3],c,base+3.76,.94,1.64);
  sash(faces[3],4.2,base+.59,.94,1.64);
  for(const c of [2.9,5.3])sash(faces[5],c,base+3.76,.94,1.64);
  sash(faces[5],5.3,base+.59,.94,1.64);
  {
    const f=faces[3],l=.85,r=1.75,y=base+.1;
    f.rect(l-.09,r+.09,y,y+2.22,trim,.075);
    f.rect(l,r,y+.03,y+2.12,'#5d635c',.085);
    box(batch,3.75,4.45,y+2.3,y+2.42,10.1+l-.25,10.1+r+.25,white);
    // A landing and three steps down to the yard.
    box(batch,3.75,4.75,45.9,y-.02,10.1+l-.25,10.1+r+.25,'#a4a596');
    for(let n=1;n<=3;n++)box(batch,4.75,4.75+.28*n,45.9,y-.02-n*.27,10.1+l-.1,10.1+r+.1,'#a4a596');
  }
  // The two decks shade the clapboards behind the white, sunlit paired columns.
  // Keep the siding visible in the recessed bay on renderers without shadows.
  front.rect(5.31,9.59,base+.11,eave-.25,'#bbc0b7',.032);
  for(let y=base+.13;y<eave-.26;y+=.145)front.rect(5.31,9.59,y,y+.012,'#aeb3aa',.036);
  // Entry behind the central portico and an upper opening onto its balcony.
  for(const y of [base+.1,base+3.38]){
    front.rect(6.53,8.45,y,y+2.40,trim,.075);
    front.rect(6.67,8.31,y+.04,y+2.27,'#75776a',.085);
    front.rect(6.76,8.22,y+.10,y+2.18,'#acb0a5',.10);
    for(const center of [7.12,7.86])for(const dy of [.35,1.12])
      front.rect(center-.21,center+.21,y+dy,y+dy+.55,'#8a9389',.12);
    front.rect(6.28,6.47,y+.20,y+1.99,'#53605e',.093);
    front.rect(8.5,8.68,y+.20,y+1.99,'#53605e',.093);
  }
  const deck=base+.12,upper=base+3.38,porticoTop=eave-.32;
  box(batch,-2.22,2.22,deck-.23,deck,-1.72,0,'#b5b7a9');
  box(batch,-2.34,2.34,upper-.26,upper,-1.82,.02,white);
  box(batch,-2.39,2.39,upper-.075,upper+.02,-1.87,.03,trim);
  box(batch,-2.39,2.39,porticoTop,porticoTop+.23,-1.86,.02,white);
  for(const y of [upper-.26,porticoTop]){
    batch.quad(point(-2.33,y,-1.81),point(-2.33,y,-.02),point(2.33,y,-.02),point(2.33,y,-1.81),'#9ea494');
  }
  for(const y of [deck,upper]){
    const top=y===deck?upper-.26:porticoTop;
    for(const u of [-2.02,-1.68,1.68,2.02])porchColumn(batch,u,-1.49,y,top-y);
    for(const u of [-2,2])railing(batch,u,-1.52,u,-.1,y);
  }
  railing(batch,-2,-1.52,2,-1.52,upper);
  for(let n=0;n<3;n++)box(batch,-1.55,1.55,deck-.63,deck-.15*n,-2.06-.30*n,-1.38,'#a4a596');
  // The south veranda has a single flat canopy and lattice skirting.
  box(batch,7.44,10.12,deck-.20,deck,2.03,8.58,'#a8a994');
  box(batch,7.39,10.23,upper-.38,upper-.13,1.92,8.68,white);
  for(const u of [7.61,9.94])for(const d of [2.18,8.39])porchColumn(batch,u,d,deck,upper-.38-deck);
  railing(batch,9.94,2.18,9.94,8.39,deck);
  railing(batch,7.65,2.18,9.94,2.18,deck);
  for(let d=2.13;d<8.47;d+=.24)box(batch,10.01,10.04,deck-.73,deck-.17,d,d+.06,'#7e8375');
  for(let y=deck-.68;y<deck-.16;y+=.19)box(batch,10.01,10.045,y,y+.05,2.04,8.5,'#7e8375');
  chimney(batch,-3.83);chimney(batch,3.47);
  // Earth 3D also shows a stack at the rear wing's east end, on its north half.
  {
    const u=-2.4,d=15.75,top=55.75;
    box(batch,u-.3,u+.3,53.4,top,d-.36,d+.36,'#9b8b71');
    box(batch,u-.35,u+.35,top,top+.08,d-.41,d+.41,'#817b68');
  }
  // The south veranda's roof is a low hip, dark like the house roof, lifting to the wall.
  {
    const y0=upper-.13,y1=y0+.6,c='#4f5450';
    batch.quad(point(10.23,y0,1.92),point(10.23,y0,8.68),point(7.45,y1,7.3),point(7.45,y1,3.3),c);
    batch.tri(point(7.39,y0,1.92),point(10.23,y0,1.92),point(7.45,y1,3.3),c);
    batch.tri(point(10.23,y0,8.68),point(7.39,y0,8.68),point(7.45,y1,7.3),c);
  }
  addSurveyRoof(roof,footprint.roofSurvey,'#5a605a');
  const roofMesh=roof.mesh(group);roofMesh.name='Whitin House · surveyed 2021 hipped roofs';roofMesh.userData.walkableRoof=true;
  batch.mesh(group).name='Whitin House · clapboard, sash and porticos';
}

function addClearing(group,hAt){
  const work=new Batch(),grass='#848f65',rng=seeded(2025);
  const site=(x,z,offset=0)=>[x,hAt(x,z)+offset,z];
  // Elliptical gravel turnout and light bench trace the 2025 aerial.
  const ox=257.77,oz=-159.83,angle=Math.PI-whitinBench.angle,c=Math.cos(angle),s=Math.sin(angle);
  const gravel=(a,b)=>site(ox+c*a-s*b,oz+s*a+c*b,.09);
  for(let i=0;i<28;i++){
    const p=i*Math.PI/14,q=(i+1)*Math.PI/14;
    work.tri(gravel(0,0),gravel(2.55*Math.cos(p),5.0*Math.sin(p)),gravel(2.55*Math.cos(q),5.0*Math.sin(q)),'#b9b49c');
  }
  for(let i=0;i<66;i++){
    const x=247.3+19*rng(),z=-167.6+15.5*rng(),a=(x-ox)*c+(z-oz)*s,b=-(x-ox)*s+(z-oz)*c;
    if((a/3.3)**2+(b/5.6)**2<1 || x<249.2 && z> -157.9)continue;
    const rad=.27+rng()*.25,h=.32+rng()*.23;
    for(let j=0;j<6;j++){
      const t=j*Math.PI/3,v=t+Math.PI/3;
      work.tri(site(x+rad*Math.cos(t),z+rad*Math.sin(t),.09),site(x+rad*Math.cos(v),z+rad*Math.sin(v),.09),site(x,z,h),j%2?grass:'#92976b');
    }
  }
  function bench(x,z,a,b,h){return [x+c*a-s*b,hAt(x,z)+h,z+s*a+c*b];}
  const seat=(a,b,h)=>bench(whitinBench.x,whitinBench.z,a,b,h);
  for(let i=0;i<4;i++){const z=-.27+i*.14;
    work.quad(seat(-1,z,.52),seat(1,z,.52),seat(1,z+.11,.52),seat(-1,z+.11,.52),'#c6b48c');
  }
  for(const x of [-.71,.71]){
    work.quad(seat(x-.06,-.21,.03),seat(x+.06,-.21,.03),seat(x+.06,-.21,.53),seat(x-.06,-.21,.53),'#68705d');
    work.quad(seat(x-.06,.20,.03),seat(x+.06,.20,.03),seat(x+.06,.20,.92),seat(x-.06,.20,.92),'#68705d');
  }
  work.quad(seat(-1,.22,.64),seat(1,.22,.64),seat(1,.22,.91),seat(-1,.22,.91),'#c6b48c');
  work.mesh(group).name='Whitin House site · planting and bench (2025)';
}

export function addWhitinHouseSite(scene,footprint,hAt){
  const house=new T.Group(),clearing=new T.Group();house.name='Whitin House (spring 2023)';clearing.name='Whitin House clearing (spring 2025)';
  scene.add(house,clearing);addHouse(house,footprint);addClearing(clearing,hAt);
  house.visible=false;
  return historical=>{house.visible=Boolean(historical);clearing.visible=!house.visible;};
}
