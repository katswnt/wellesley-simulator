import * as T from './vendor/three.module.min.js';
import {davisPassageOffset,davisPassagePoint,davisSoffit,davisStair} from './arts-campus-walk.js';
import {Batch,seatedSill,seeded,triangles} from './landscape-kit.js';
import {geo} from './map-data.js';
import {paveSurvey} from './paving-clip.js';
import {pieces} from './surface-fit.js';
import {outsidePaving} from './paving-junction.js';
import {davisDoorStation} from './davis-entry-site.js';
import {davisServiceLanding,davisServiceBase} from './davis-service-landing-site.js';
import {collinsBed,davisCafe,davisPavingOutline,davisPavingLift,davisPavingPoint,davisPavingRows,davisPlantingIsland,davisReturnGlass} from './davis-plaza-site.js';

// Moneo's Davis Museum, opened 1993. The staff's courtyard photograph shows
// the blind brick gallery, projecting oriel, inscribed limestone and glass.
// https://commons.wikimedia.org/wiki/File:Davis_Museum_at_Wellesley_College.jpg
// https://www.wellesley.edu/davismuseum/about/history
// The five ridges and their elevations were measured independently in the
// USGS 2021 Massachusetts point cloud, in the frame of the upper footprint.
const brick='#bf8675',trimBrick='#b17b69',stone='#c9c7b9',seam='#a6a69c';
const paneUV=[[.015,.05],[.48,.05],[.48,.95],[.015,.95]];
const cinemaGlyphs=['C','O','L','I','N','S','E','M','A','F','É','and'];
const cinemaCell=42;
const inscriptionUV=[[.995,.53],[.51,.53],[.51,.90],[.995,.90]];

function atlas(){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=160;
  const c=cv.getContext('2d'),shade=c.createLinearGradient(0,0,0,160);
  shade.addColorStop(0,'#90a5ad');shade.addColorStop(.35,'#697d82');
  shade.addColorStop(.60,'#344c4c');shade.addColorStop(1,'#233632');
  c.fillStyle=shade;c.fillRect(0,0,512,160);
  c.fillStyle='#c9c7b9';c.fillRect(512,0,512,82);
  c.font='31px sans-serif';c.textAlign='center';c.textBaseline='middle';
  const text='DAVIS MUSEUM';
  for(let i=0;i<text.length;i++){
    const x=546+i*40;
    c.fillStyle='#ece9db';c.fillText(text[i],x+.9,48.6);
    c.fillStyle='#817e72';c.fillText(text[i],x,47.2);
  }
  // Reuse the unused lower right of the courtyard glass atlas. These glyphs
  // let the existing batch mount separate metal letters on the brick surface.
  for(const [i,glyph] of cinemaGlyphs.entries()){
    const x=512+(i+.5)*cinemaCell;
    c.font=glyph==='and'?'600 20px sans-serif':'600 45px sans-serif';
    c.fillStyle='#363c3b';c.fillText(glyph,x+1.7,121.5,36);
    c.fillStyle='#88929a';c.fillText(glyph,x,120,36);
  }
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}

function aggregateSurface(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'),random=seeded(133);
  ctx.fillStyle='#f1eee6';ctx.fillRect(0,0,128,128);
  for(let i=0;i<1600;i++){
    const c=208+Math.floor(random()*44);
    ctx.fillStyle='rgb('+c+','+(c-2)+','+(c-5)+')';
    ctx.fillRect(random()*128,random()*128,.4+random()*1.5,.4+random()*1.5);
  }
  return canvas;
}

export function addDavisMuseum(scene,building,ground,{bricks,trim,roofs}){
  const p=building.poly,g=building.volumes?.[0];
  if(!g||p.length!==15)return false;
  const glass=new Batch(),plinth=new Batch(),origin=g.poly[0],axis=g.poly[1],l=Math.hypot(axis[0]-origin[0],axis[1]-origin[1]);
  const ux=(axis[0]-origin[0])/l,uz=(axis[1]-origin[1])/l;
  const point=(u,y,v)=>[origin[0]+ux*u-uz*v,y,origin[1]+uz*u+ux*v];
  const atGrade=(u,v)=>{const a=point(u,0,v);a[1]=ground(a[0],a[2])+davisPavingLift;return a;};
  const floor=Math.min(...p.map(q=>ground(...q)))-.24;
  function face(a,b,normal=1){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
    const at=(t,y,out=0)=>[a[0]+dx*t+normal*dz*out,y,a[1]+dz*t-normal*dx*out];
    function rect(batch,x,r,y,h,col,out=0,uv){
      if(h<=y||r<=x)return;
      if(batch===bricks)uv=[[x/2.8,y/2.8],[r/2.8,y/2.8],[r/2.8,h/2.8],[x/2.8,h/2.8]];
      batch.quad(at(x,y,out),at(r,y,out),at(r,h,out),at(x,h,out),col,uv);
    }
    return {len,at,rect};
  }
  const lowBlockStep=tri=>{
    if(!tri.every(q=>q[0]<-150&&q[2]>-48&&q[2]<-35))return false;
    const ax=tri[1][0]-tri[0][0],ay=tri[1][1]-tri[0][1],az=tri[1][2]-tri[0][2];
    const bx=tri[2][0]-tri[0][0],by=tri[2][1]-tri[0][1],bz=tri[2][2]-tri[0][2];
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    return Math.abs(ny)<.45*Math.hypot(nx,ny,nz);
  };
  // The common roof over the lower wings is just above 53 m. On the entrance
  // the glazing wraps a 90-degree turn from the museum into the lower wing.
  const survey=building.roofSurvey;
  if(survey){
    const pts=Array.from({length:survey.v.length/3},(_,i)=>survey.v.slice(i*3,i*3+3).map(v=>v/10));
    for(let i=0;i<survey.t.length;i+=3){
      const tri=[pts[survey.t[i]],pts[survey.t[i+1]],pts[survey.t[i+2]]];
      if(!tri.every(q=>q[1]<54.2))continue;
      // Between the stair passage and the cinema block the survey drops to a
      // low block at 47.3 m. Its steep step up to the cinema roof is the
      // cinema block's north wall, so it is laid in brick, not roofing.
      if(lowBlockStep(tri))bricks.tri(...tri,brick,tri.map(q=>[q[0]/2.8,q[1]/2.8]));
      else roofs.tri(...tri,'#aaa89f',tri.map(q=>[q[0]/3,q[2]/3]));
    }
  }else{
    for(const [a,b,c] of triangles(p))roofs.tri(...[a,b,c].map(q=>[q[0],53.03,q[1]]),'#a69e8f');
  }
  function curtain(wall,x,r,y,h,bay){
    wall.rect(glass,x,r,y,h,'#e7e8df',.057,paneUV);
    const count=Math.max(1,Math.round((r-x)/bay));
    for(let i=0;i<=count;i++){
      const c=x+(r-x)*i/count;
      wall.rect(trim,c-.061,c+.061,y,h,'#c9ccc3',.106);
    }
    wall.rect(trim,x,r,y,y+.095,'#a9aaa1',.109);
    wall.rect(trim,x,r,h-.09,h,'#cccec4',.109);
  }
  // The raised concrete base belongs to the fixed panes. Its bottom meets
  // the plaza, while the glazing itself sits above an exposed, jointed edge.
  const glassFoot=.08,baseFace=.153,glassHead=45.25;
  function foot(wall,station,out=baseFace){
    const [x,,z]=wall.at(station,0,out);
    return ground(x,z)+davisPavingLift;
  }
  function fixedPanes(wall,begin,end){
    const bays=Math.ceil((end-begin)/1.17);
    const sill=x=>foot(wall,x)+.205;
    for(let i=0;i<bays;i++){
      const x=begin+(end-begin)*i/bays,r=begin+(end-begin)*(i+1)/bays;
      const a=sill(x),b=sill(r);
      const render=(station,y)=>wall.at(station,y,glassFoot);
      glass.quad(render(x,a),render(r,b),render(r,glassHead),render(x,glassHead),'#e7e8df',paneUV);
      plinth.quad(wall.at(x,a-.31,baseFace),wall.at(r,b-.31,baseFace),wall.at(r,b,baseFace),wall.at(x,a,baseFace),'#d8d4c8');
      plinth.quad(wall.at(x,a,baseFace),wall.at(r,b,baseFace),render(r,b),render(x,a),'#dedbd0');
      if(i>0)plinth.quad(wall.at(x-.008,a-.205,.154),wall.at(x+.008,a-.205,.154),
        wall.at(x+.008,a,.154),wall.at(x-.008,a,.154),'#ada99d');
      wall.rect(trim,x-.034,x+.034,a,glassHead,'#c5c9c2',.102);
    }
    wall.rect(trim,end-.034,end+.034,sill(end),glassHead,'#c5c9c2',.102);
    wall.rect(trim,begin,end,glassHead-.075,glassHead,'#c9ccc3',.102);
  }
  function vestibule(wall){
    const left=davisDoorStation-1.08,right=davisDoorStation+1.08;
    const start=left-.62,display=right+.17,end=display+1.22;
    const height=44.77,leaf=foot(wall,davisDoorStation,0);
    const threshold=(x,out)=>wall.at(x,foot(wall,x,out)+.005,out);
    wall.rect(trim,0,start,floor,glassHead,'#59584e',-.28);
    wall.rect(trim,start,display,height,glassHead,'#807f73',-.13);
    // Glazed left splay, door pair, and the solid presentation bay at the turn.
    glass.quad(threshold(start,.34),threshold(left,0),wall.at(left,height,0),
      wall.at(start,height,.34),'#969e90',paneUV);
    glass.quad(threshold(left,0),threshold(right,0),wall.at(right,height,0),
      wall.at(left,height,0),'#a3a89d',paneUV);
    for(const x of [left,davisDoorStation,right]){
      wall.rect(trim,x-.041,x+.041,foot(wall,x,0),height,'#babcaf',.029);
    }
    wall.rect(trim,left,right,44.68,height,'#c4c6ba',.032);
    wall.rect(trim,left,right,leaf+.88,leaf+.936,'#b5b6aa',.035);
    for(const x of [davisDoorStation-.18,davisDoorStation+.15]){
      wall.rect(trim,x,x+.045,leaf+.81,leaf+1.22,'#c7c7b9',.063);
    }
    const splay=(x,y,out)=>wall.at(x,y,out);
    glass.quad(threshold(right,0),threshold(display,.23),splay(display,height,.23),
      splay(right,height,0),'#afb5ac',paneUV);
    wall.rect(trim,display,end,foot(wall,display)+.19,glassHead,'#736a5c',.225);
    wall.rect(trim,display+.055,end-.055,foot(wall,display)+.33,glassHead-.11,'#8b8273',.233);
    wall.rect(trim,display-.035,display+.035,foot(wall,display)+.19,glassHead,'#c4c6ba',.247);
    wall.rect(trim,end-.035,end+.035,foot(wall,end)+.19,glassHead,'#c4c6ba',.247);
    plinth.quad(threshold(display,.255),threshold(end,.255),wall.at(end,foot(wall,end)+.19,.255),
      wall.at(display,foot(wall,display)+.19,.255),'#d8d4c8');
    fixedPanes(wall,end,wall.len);
  }
  function panels(wall,bottom,top){
    wall.rect(trim,0,wall.len,bottom,top,stone,.13);
    const rows=Math.ceil((top-bottom)/1.36);
    for(let j=1;j<rows;j++){
      const y=bottom+(top-bottom)*j/rows;
      wall.rect(trim,0,wall.len,y,y+.018,seam,.146);
    }
    const cols=Math.ceil(wall.len/3.25);
    for(let j=1;j<cols;j++){
      const x=wall.len*j/cols;wall.rect(trim,x,x+.016,bottom,top,seam,.145);
    }
  }
  // Street View from the north drive (2017) shows the few openings in the
  // otherwise blind brick: a stacked column of tall windows near the west
  // corner, small square lights near the east end of the gallery block, and
  // one narrow light above the loading canopy at the low east end.
  function punched(wall,t,w,sill,head){
    const half=w/2,seated=seatedSill(ground,sill,head,wall.at(t-half,sill),wall.at(t+half,sill));
    if(seated===null)return;
    wall.rect(trim,t-half-.09,t+half+.09,seated-.02,head+.09,'#5d4c45',.035);
    wall.rect(trim,t-half,t+half,seated,head,'#566674',.06);
    wall.rect(trim,t-half-.06,t+half+.06,seated-.11,seated,'#cfc6b4',.10);
  }
  function loadingDock(wall){
    // Flat concrete canopy over a grey loading door and a white service door
    // on a concrete landing with a pipe rail, reached by steps falling east
    // along the wall. davis-service-landing-site.js gives them footing.
    const g=wall.at(9,0),grade=ground(g[0],g[2]),slab=grade+3.4,deep=1.9;
    const box=(l,r,y,t,d,col)=>{
      wall.rect(trim,l,r,y,t,col,d);
      trim.quad(wall.at(l,t,0),wall.at(r,t,0),wall.at(r,t,d),wall.at(l,t,d),col);
      for(const x of [l,r])trim.quad(wall.at(x,y,0),wall.at(x,y,d),wall.at(x,t,d),wall.at(x,t,0),'#a9a79d');
    };
    box(5.6,12.0,slab,slab+.24,deep,'#bdbab0');
    trim.quad(wall.at(5.6,slab,deep),wall.at(12.0,slab,deep),wall.at(12.0,slab,0),wall.at(5.6,slab,0),'#8e8c84');
    wall.rect(trim,8.7,10.9,grade-.1,grade+2.95,'#76797b',.04);
    const {from,to,depth,run,rise,risers,foot,door,rail}=davisServiceLanding,base=davisServiceBase(ground),top=base+rise*risers;
    // Concrete down to the lowest ground beside the flight, so no edge hangs.
    const low=Math.min(...[foot,from,to].map(t=>{const q=wall.at(t,0,depth+.15);return ground(q[0],q[2]);}),...[0,depth].map(d=>{const q=wall.at(to+.15,0,d);return ground(q[0],q[2]);}))-.2;
    box(from,to,low,top,depth,'#c3c0b6');
    for(let k=1;k<risers;k++)box(foot+(k-1)*run,foot+k*run,low,base+rise*k,depth,'#c3c0b6');
    wall.rect(trim,door[0],door[1],top,top+2.2,'#dcd9cf',.05);
    // Pipe rail on the open front and the west end: posts, top rail, mid rail.
    const metal='#9c9e9a',pipe=(p,q,r=.025)=>{
      const [a0,a1]=[wall.at(p[0],p[1],p[2]),wall.at(q[0],q[1],q[2])];
      trim.quad([a0[0],a0[1]-r,a0[2]],[a1[0],a1[1]-r,a1[2]],[a1[0],a1[1]+r,a1[2]],[a0[0],a0[1]+r,a0[2]],metal);
      trim.quad([a0[0],a0[1]+r,a0[2]],[a1[0],a1[1]+r,a1[2]],[a1[0],a1[1]-r,a1[2]],[a0[0],a0[1]-r,a0[2]],metal);
    };
    const post=(t,dd,y)=>{
      const h=y+rail;for(const e of [dd-.025,dd+.025])wall.rect(trim,t-.025,t+.025,y,h,metal,e);
      for(const x of [t-.025,t+.025])trim.quad(wall.at(x,y,dd-.025),wall.at(x,y,dd+.025),wall.at(x,h,dd+.025),wall.at(x,h,dd-.025),metal);
    },d=depth-.06,heightAt=t=>t>=from?top:base+rise*Math.max(1,Math.ceil((t-foot)/run-1e-9));
    for(const t of [foot+.15,from,(from+to)/2,to-.06])post(t,d,heightAt(t));
    for(const dd of [.08,depth/2])post(to-.06,dd,top);
    for(const lift of [rail,rail*.5])pipe([foot+.15,heightAt(foot+.15)+lift,d],[from,top+lift,d]);
    for(const lift of [rail,rail*.5]){pipe([from,top+lift,d],[to-.06,top+lift,d]);pipe([to-.06,top+lift,d],[to-.06,top+lift,.08]);}
  }
  const lowTop=47.3,lowRun=5.0,lowBack=1.0,davisWestStrips=[4.9,9.1,13.3,17.5];
  const upperTop=65.67,upperBase=51.32,band=[57.18,57.30];
  // The gallery's west wall stands on the mapped west wall (edges 9 and 10),
  // not 3 m behind it: the west drive view (July 2017) shows one plane from the
  // pale base to the coping, the strips unbroken from the base to the band, and
  // no ledge; from the south-west corner (September 2012) the gallery's west
  // face lines up with the cinema block's west wall; the Earth 3D mesh shows it
  // straight down to the ground. Those two edges rise to the gallery's top.
  const galleryFront=new Set([9,10]);
  for(let i=0;i<p.length;i++){
    const f=face(p[i],p[(i+1)%p.length],-1),n=f.len;
    // The survey locates the lower notch between the gallery and Collins.
    // Edge 12, south of the stair passage, is the front of the low block the
    // survey roof puts at 47.3 m; the west drive view shows it about two
    // storeys high in front of the taller cinema block.
    const top=i===2||i===3?46.6:i===12?47.3:galleryFront.has(i)?upperTop:53.03;
    if(i===2||i===12){
      // Both surveyed bounding faces cross the Davis–Collins outdoor stair.
      // Keep the masonry beside and above each opening solid.
      const a=davisPassageOffset(...p[i]),b=davisPassageOffset(...p[(i+1)%p.length]);
      const atOffset=v=>n*(v-a)/(b-a),half=davisStair.width/2;
      const [left,right]=[atOffset(-half),atOffset(half)].sort((a,b)=>a-b);
      f.rect(bricks,0,left,floor,top,brick);
      f.rect(bricks,right,n,floor,top,brick);
      f.rect(bricks,left,right,davisSoffit,top,brick);
    }else if(i===4||i===5){
      f.rect(bricks,0,n,floor,45.26,brick,-.49);
      f.rect(bricks,0,n,45.26,top,brick);
    }else if(i===13){
      // The west drive view (July 2017) shows the low block's front running on
      // south past this corner, about 5 m, in front of the cinema block. The
      // walking outline stays on the footprint, so the low block's front is
      // drawn on it and the cinema wall above the low block stands back.
      f.rect(bricks,0,lowRun,floor,lowTop,brick);
      f.rect(bricks,lowRun,n,floor,top,brick);
      f.rect(bricks,0,lowRun,lowTop,top,brick,-lowBack);
      bricks.quad(f.at(lowRun,lowTop,-lowBack),f.at(lowRun,lowTop,0),f.at(lowRun,top,0),f.at(lowRun,top,-lowBack),brick,
        [[0,lowTop/2.8],[lowBack/2.8,lowTop/2.8],[lowBack/2.8,top/2.8],[0,top/2.8]]);
      roofs.quad(f.at(0,lowTop,0),f.at(lowRun,lowTop,0),f.at(lowRun,lowTop,-lowBack),f.at(0,lowTop,-lowBack),'#aaa89f');
      f.rect(trim,0,lowRun,lowTop-.16,lowTop+.025,'#ae8c7b',.05);
    }else f.rect(bricks,0,n,i===0?45.42:floor,top,brick);
    if(i===13){
      f.rect(trim,0,lowRun,top-.16,top+.025,'#ae8c7b',.05-lowBack);
      f.rect(trim,lowRun,n,top-.16,top+.025,'#ae8c7b',.05);
    }else f.rect(trim,0,n,top-.16,top+.025,'#ae8c7b',.05);
    // Street View from the south-west corner (September 2012) shows the cinema
    // block blind but for one pale louvre on each face beside the corner, the
    // west one higher and narrower, and a wide white door at grade towards the
    // north end of the west wall. Stations are read off the view by bearing.
    const louvre=(t,w,lo,hi)=>{
      f.rect(trim,t-w/2-.06,t+w/2+.06,lo-.06,hi+.06,'#bdb8ab',.03);
      f.rect(trim,t-w/2,t+w/2,lo,hi,'#8d8a82',.04);
      for(let y=lo+.1;y<hi-.05;y+=.15)f.rect(trim,t-w/2,t+w/2,y,y+.06,'#c9c5b8',.06);
    };
    if(i===14)louvre(1.9,1.8,46.6,48.9);
    if(i===13){
      louvre(n-2.0,1.2,50.3,52.0);
      const d=f.at(3.4,0),foot=ground(d[0],d[2])-.05;
      f.rect(trim,2.32,4.48,foot,foot+2.56,'#9c958a',.03);
      f.rect(trim,2.4,4.4,foot,foot+2.5,'#dcd9cf',.05);
    }
    if(i===12){
      // From the west drive (July 2017): a large white panel just south of
      // the passage and one small square window beside it, both at the
      // height of the upper storey. Spacing is read off the view.
      f.rect(trim,5.62,8.68,42.62,45.88,'#b9b4a8',.03);
      f.rect(trim,5.7,8.6,42.7,45.8,'#e8e6df',.05);
      punched(f,9.45,.9,43.75,44.75);
    }
    if(i===10){
      // The gallery block's west wall from the west drive (July 2017): a pale
      // concrete base about three metres high, four pale strips rising from
      // the base to the white band about four metres apart, and a framed
      // louvre box standing on the band.
      const pale='#d6d2c6';
      f.rect(trim,0,n,floor,43.0,'#bdb9ae',.04);
      f.rect(trim,0,n,43.0,43.08,'#cfcabe',.06);
      for(const t of davisWestStrips)f.rect(trim,t-.15,t+.15,43.0,band[0],pale,.05);
      const c=15.3;
      f.rect(trim,c-1,c+1,57.33,59.7,'#e4e1d8',.12);
      f.rect(trim,c-.85,c+.85,57.48,59.55,'#4a4744',.14);
      for(let y=57.6;y<59.5;y+=.18)f.rect(trim,c-.85,c+.85,y,y+.06,'#8f8b84',.16);
    }
    if(galleryFront.has(i))f.rect(trim,0,n,...band,'#d0c1ad',.047);
    if(i===4||i===5){
      panels(f,45.26,i===4?52.05:49.78);
      if(i===4)vestibule(f);
      else{
        fixedPanes(f,0,davisReturnGlass);
        f.rect(trim,davisReturnGlass,n,floor,45.27,stone,.13);
        for(let x=davisReturnGlass+2.4;x<n-.30;x+=2.4){
          f.rect(trim,x,x+.015,floor,45.26,seam,.146);
        }
        curtain(f,.40,n-2.20,49.80,51.14,1.48);
        f.rect(trim,.22,n-2.07,51.14,51.34,stone,.22);
      }
    }else if(i===7){
      for(const [sill,head] of [[45.4,47.9],[50.25,52.75]])punched(f,n-3.8,1.3,sill,head);
      punched(f,2.8,.6,49.15,50.45);
      loadingDock(f);
    }else if(i===6){
      f.rect(trim,1.9,3.45,47.4,48.93,'#8c796b',.06);
      f.rect(glass,2.03,3.32,47.55,48.84,'#bbc0b5',.083,paneUV);
    }else if(i===0){
      // Moran's courtyard photograph shows Collins' broad brick block above
      // a pale concrete pier, sheltered glass front and separate glazed entrance.
      const pier=3.25,recess=-.48,head=44.83,band=45.42,sill=42.48,entry=n-1.49;
      f.rect(trim,0,pier,floor,head,stone);
      f.rect(trim,0,n,head,band,stone,.082);
      trim.quad(f.at(pier,head,.082),f.at(n,head,.082),f.at(n,head,recess),f.at(pier,head,recess),'#999788');
      trim.quad(f.at(pier,floor),f.at(pier,head),f.at(pier,head,recess),f.at(pier,floor,recess),'#aba799');
      f.rect(trim,pier,entry,floor,sill,stone,recess);
      f.rect(glass,pier,entry,sill,head,'#9ea9a7',recess,paneUV);
      f.rect(glass,entry,n,41.97,head,'#778a84',recess,paneUV);
      for(let j=0;j<=6;j++){
        const t=pier+(entry-pier)*j/6;
        f.rect(trim,t-.047,t+.047,j===6?42.02:sill,head,'#bfc2b6',recess+.034);
      }
      f.rect(trim,entry,n,44.20,44.28,'#b7b9ab',recess+.035);
      f.rect(trim,n-.22,n-.173,42.96,43.35,'#ced0c5',recess+.06);
      // The corner lettering appears on the College's FY2007–08 report cover.
      // Both historical photographs show these stacked letters.
      const words=['COLLINS','CINEMA',['and'],'CAFÉ'];
      let y=52.91;
      for(const word of words){
        for(const letter of word){
          const col=cinemaGlyphs.indexOf(letter),u=(512+cinemaCell*col+.5)/1024,v=u+(cinemaCell-1)/1024;
          const uv=[[u,.035],[v,.035],[v,.448],[u,.448]];
          f.rect(glass,n-.64,n-.15,y-.36,y,'#ffffff',.042,uv);y-=.379;
        }
        y-=.053;
      }
    }
  }
  // The east landing projects out to the canopy. The side returns follow
  // the stair inside the link and terminate at the two cut facade faces.
  const half=davisStair.width/2;
  const passageVertex=(s,v,y)=>{const [x,z]=davisPassagePoint(s,v);return [x,y,z];};
  const stationOnFace=(i,v)=>{
    const a=p[i],b=p[i+1],lo=davisPassageOffset(...a),hi=davisPassageOffset(...b),t=(v-lo)/(hi-lo);
    return (a[0]+(b[0]-a[0])*t-davisStair.x)*davisStair.dx+(a[1]+(b[1]-a[1])*t-davisStair.z)*davisStair.dz;
  };
  for(const side of [-half+.018,half-.018]){
    const a=stationOnFace(2,side),b=stationOnFace(12,side);
    bricks.quad(passageVertex(a,side,floor),passageVertex(b,side,floor),
      passageVertex(b,side,davisSoffit),passageVertex(a,side,davisSoffit),'#b27b68',
      [[0,floor/2.8],[(b-a)/2.8,floor/2.8],[(b-a)/2.8,davisSoffit/2.8],[0,davisSoffit/2.8]]);
  }
  trim.quad(passageVertex(1.6,-half,davisSoffit),passageVertex(1.6,half,davisSoffit),
    passageVertex(stationOnFace(12,half),half,davisSoffit),passageVertex(stationOnFace(12,-half),-half,davisSoffit),'#b7b4a7');
  for(let i=0;i<4;i++){
    const f=face(g.poly[i],g.poly[(i+1)%4]),n=f.len;
    f.rect(bricks,0,n,upperBase,upperTop,brick);
    f.rect(trim,0,n,upperTop-.1,upperTop+.025,'#966e5e',.025);
    if(i===1){
      // One projecting oriel punctuates the upper main facade.
      const x=21.2,y=57.35,w=1.48,h=3.28,d=.66;
      f.rect(trim,x-w/2,x+w/2,y,y+h,'#918d85',d);
      f.rect(glass,x-w/2+.12,x+w/2-.12,y+.14,y+h-.12,'#c7d0cf',d+.025,paneUV);
      for(const side of [x-w/2,x+w/2])trim.quad(f.at(side,y),f.at(side,y,d),f.at(side,y+h,d),f.at(side,y+h),'#86847b');
      trim.quad(f.at(x-w/2,y,d),f.at(x+w/2,y,d),f.at(x+w/2,y),f.at(x-w/2,y),'#66685f');
      trim.quad(f.at(x-w/2,y+h),f.at(x+w/2,y+h),f.at(x+w/2,y+h,d),f.at(x-w/2,y+h,d),'#a39f92');
      f.rect(trim,0,n,57.18,57.30,'#d7cabb',.075);
      for(const x of [9.7,16.2,24.0])f.rect(trim,x-.12,x+.12,upperBase,57.2,'#d5cabc',.075);
    }else if(i===0){
      punched(f,3.8,1.3,55.9,58.4);
      for(const sill of [54.0,57.2,60.4])punched(f,n-2.5,.55,sill,sill+.55);
    }else if(i===2){
      f.rect(glass,n*.44,n*.44+.91,53.98,56.10,'#b3bcb5',.035,paneUV);
      f.rect(trim,0,n,57.18,57.30,'#d0c1ad',.047);
    }else if(i===3){
      // Only the north end of this face shows, behind edge 8, where the west
      // wall steps back at edge 9; the band runs on along it.
      const q=f.at(0,0),r=p[9];
      const from=Math.hypot(r[0]-q[0],r[1]-q[2]);
      f.rect(trim,from,n,...band,'#d0c1ad',.047);
    }
  }
  // Where the west wall stands forward of the gallery outline, the gallery's
  // south face runs on to it and a flat lid closes the top at the coping.
  {
    const sw=p[11],corner=g.poly[3],end=face([corner[0],corner[1]],[sw[0],sw[1]]);
    end.rect(bricks,0,end.len,53.03,upperTop,brick);
    end.rect(trim,0,end.len,...band,'#d0c1ad',.047);
    end.rect(trim,0,end.len,upperTop-.1,upperTop+.025,'#966e5e',.025);
    const lid=[p[9],p[10],p[11],corner].map(q=>[q[0],upperTop,q[1]]);
    roofs.quad(...lid,'#afa99e');roofs.quad(lid[3],lid[2],lid[1],lid[0],'#afa99e');
  }
  // The measured gallery extends beyond the lower entrance facade. Model its
  // limestone plinth, soffit and piers so the glass remains recessed behind it.
  const e=face(g.poly[1],g.poly[2]),project=face(g.poly[2],g.poly[3]);
  for(const wall of [e,project]){
    panels(wall,45.28,upperBase+.025);
    trim.quad(wall.at(0,45.28,.13),wall.at(wall.len,45.28,.13),wall.at(wall.len,45.28,-3),wall.at(0,45.28,-3),'#a9a99c');
  }
  // The adjoining office wing meets this pale façade at station 18.27.
  // The staff photograph places the full inscription between that joint
  // and the outer corner, just above the entrance glass.
  e.rect(glass,18.48,e.len-.65,45.34,46.21,0xffffff,.158,inscriptionUV);
  // Support the gallery where the low north and west facades meet the grade.
  for(const i of [0,3]){
    const wall=face(g.poly[i],g.poly[(i+1)%4]);wall.rect(bricks,0,wall.len,floor,upperBase,trimBrick);
  }
  // Integral gallery roof with five asymmetrical north lights. Classified
  // USGS returns put their tracks at v=3.9, 8.2, 12.5, 16.9 and 21.2 m;
  // the blind perimeter parapet is distinctly lower than the lanterns.
  const depth=Math.hypot(g.poly[2][0]-axis[0],g.poly[2][1]-axis[1]);
  const perimeter=[[0,0],[l,0],[l,depth],[0,depth]];
  const inset=[[3.05,3.9],[l-2.78,3.9],[l-2.78,25.53],[3.05,25.53]];
  const low=g.roofY-2.46,high=g.roofY+.82;
  for(let i=0;i<4;i++){
    const j=(i+1)%4,q=(a,y)=>point(a[0],y,a[1]);
    roofs.quad(q(perimeter[i],upperTop),q(perimeter[j],upperTop),q(inset[j],low),q(inset[i],low),'#afa99e');
  }
  const west=inset[0][0],east=inset[1][0],pace=(25.53-3.9)/5;
  for(let i=0;i<5;i++){
    const north=3.9+i*pace,south=north+pace,crest=north+.30;
    roofs.quad(point(west,high,crest),point(east,high,crest),point(east,low,south),point(west,low,south),'#9b9f9f');
    roofs.quad(point(west,low,north),point(east,low,north),point(east,high,crest),point(west,high,crest),'#b9c6ca');
    for(const u of [west,east])trim.tri(point(u,low,north),point(u,high,crest),point(u,low,south),'#aeb6ba');
    for(let k=0;k<=6;k++){
      const u=west+(east-west)*k/6;
      trim.quad(point(u-.035,low,north-.018),point(u+.035,low,north-.018),point(u+.035,high,crest-.018),point(u-.035,high,crest-.018),'#d7d8cf');
    }
  }
  // The staff photograph looks across this light aggregate forecourt toward
  // the low glazing. It ends before Jewett's raised gallery and stairs.
  const aggregate=new Batch();
  const pave=(i,j)=>davisPavingPoint(i/7,davisPavingRows[j]);
  // The fine joints follow the same surveyed planes as the stone on each
  // side. Trim both against the actual circular bed, drawn by Collins.
  function panel(face){
    const fill=(ring,rise,emit)=>{
      for(const tri of paveSurvey(ring,geo.dem,ground,davisPavingLift+rise)){
        for(const part of outsidePaving(tri,davisPlantingIsland))
          for(let k=1;k+1<part.length;k++)emit(part[0],part[k],part[k+1]);
      }
    };
    fill(face,0,(a,b,c)=>aggregate.tri(a,b,c,'#c8c2b3',[a,b,c].map(([x,,z])=>[x/1.84,z/1.84])));
    for(const [a,b] of [[face[0],face[1]],[face[0],face[3]]]){
      const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),w=.012;
      const at=(p,t)=>[p[0]+t*dz*w/l,p[1]-t*dx*w/l];
      fill([at(a,1),at(b,1),at(b,-1),at(a,-1)],.003,(a,b,c)=>trim.tri(a,b,c,'#a8a397'));
    }
  }
  for(let i=0;i<7;i++)for(let j=0;j<davisPavingRows.length-1;j++)
    panel([pave(i,j),pave(i+1,j),pave(i+1,j+1),pave(i,j+1)]);
  panel(davisCafe);
  // Return the raised edge into the lawn. The survey also varies along
  // these long edges, so a single straight fascia would miss the corners.
  for(const [i,u] of davisPavingOutline.entries()){
    const v=davisPavingOutline[(i+1)%davisPavingOutline.length];
    const row=pieces(u,v,ground),at=([x,z],h)=>[x,ground(x,z)+h,z];
    for(let j=1;j<row.length;j++){
      const a=row[j-1],b=row[j];
      trim.quad(at(a,davisPavingLift),at(b,davisPavingLift),at(b,-.16),at(a,-.16),'#aaa596');
    }
  }
  // The soil cap is slightly proud of the aggregate. Close its cut face
  // too, so the low view across the café has no lawn-coloured slit.
  for(const [i,u] of davisPlantingIsland.entries()){
    const v=davisPlantingIsland[(i+1)%davisPlantingIsland.length];
    const at=([x,z],h)=>[x,ground(x,z)+h,z];
    trim.quad(at(u,collinsBed.lift),at(v,collinsBed.lift),at(v,-.08),at(u,-.08),'#72674e');
    const inner=([x,z])=>[x+.09*(collinsBed.x-x)/collinsBed.r,z+.09*(collinsBed.z-z)/collinsBed.r];
    for(const face of paveSurvey([u,v,inner(v),inner(u)],geo.dem,ground,collinsBed.lift+.004))
      trim.tri(...face,'#72674e');
  }
  const aggregateMap=new T.CanvasTexture(aggregateSurface());
  aggregateMap.colorSpace=T.SRGBColorSpace;
  aggregateMap.wrapS=aggregateMap.wrapT=T.RepeatWrapping;
  aggregateMap.anisotropy=4;
  // Low round granite bollards mark the approach in the museum photograph.
  for(let i=0;i<4;i++){
    const cx=28.4+i*3.9,cz=32.9-i*.4,c=atGrade(cx,cz),top=c[1]+.34,r=.32;
    for(let j=0;j<12;j++){
      const end=(k,y)=>point(cx+r*Math.cos(k*Math.PI/6),y,cz+r*Math.sin(k*Math.PI/6));
      trim.quad(end(j,c[1]-.025),end(j+1,c[1]-.025),end(j+1,top),end(j,top),'#bcbab0');
      trim.tri(end(j,top),end(j+1,top),point(cx,top,cz),'#ccc9bd');
    }
  }
  const mesh=glass.mesh(scene,atlas());mesh.material.alphaTest=.30;mesh.name='Davis Museum · courtyard glass and incised inscription';
  // The forecourt is a walk, ploughed after snow (weather.js).
  const plaza=aggregate.mesh(scene,aggregateMap);
  plaza.name='Davis Museum · aggregate plaza';plaza.material.userData.weatherSurface='pavement';
  plinth.mesh(scene).name='Davis Museum · fixed glass plinth';
  return true;
}
