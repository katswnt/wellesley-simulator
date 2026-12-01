import * as T from './vendor/three.module.min.js';
import {davisPassageOffset,davisPassagePoint,davisSoffit,davisStair} from './arts-campus-walk.js';
import {Batch,triangles} from './landscape-kit.js';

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

export function addDavisMuseum(scene,building,ground,{bricks,trim,roofs}){
  const p=building.poly,g=building.volumes?.[0];
  if(!g||p.length!==15)return false;
  const glass=new Batch(),origin=g.poly[0],axis=g.poly[1],l=Math.hypot(axis[0]-origin[0],axis[1]-origin[1]);
  const ux=(axis[0]-origin[0])/l,uz=(axis[1]-origin[1])/l;
  const point=(u,y,v)=>[origin[0]+ux*u-uz*v,y,origin[1]+uz*u+ux*v];
  const atGrade=(u,v)=>{const a=point(u,0,v);a[1]=ground(a[0],a[2])+.175;return a;};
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
  // The common roof over the lower wings is just above 53 m. On the entrance
  // the glazing wraps a 90-degree turn from the museum into the lower wing.
  const survey=building.roofSurvey;
  if(survey){
    const pts=Array.from({length:survey.v.length/3},(_,i)=>survey.v.slice(i*3,i*3+3).map(v=>v/10));
    for(let i=0;i<survey.t.length;i+=3){
      const tri=[pts[survey.t[i]],pts[survey.t[i+1]],pts[survey.t[i+2]]];
      if(tri.every(q=>q[1]<54.2))roofs.tri(...tri,'#aaa89f',tri.map(q=>[q[0]/3,q[2]/3]));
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
  for(let i=0;i<p.length;i++){
    const f=face(p[i],p[(i+1)%p.length],-1),n=f.len;
    // The survey locates the lower notch between the gallery and Collins.
    const top=i===2||i===3?46.6:53.03;
    if(i===2||i===12){
      // Both surveyed bounding faces cross the Davis–Collins outdoor stair.
      // Keep the masonry beside and above each opening solid.
      const a=davisPassageOffset(...p[i]),b=davisPassageOffset(...p[(i+1)%p.length]);
      const atOffset=v=>n*(v-a)/(b-a),half=davisStair.width/2;
      const [left,right]=[atOffset(-half),atOffset(half)].sort((a,b)=>a-b);
      f.rect(bricks,0,left,floor,top,brick);
      f.rect(bricks,right,n,floor,top,brick);
      f.rect(bricks,left,right,davisSoffit,top,brick);
    }else f.rect(bricks,0,n,i===0?45.42:floor,top,brick);
    f.rect(trim,0,n,top-.16,top+.025,'#ae8c7b',.05);
    if(i===4||i===5){
      curtain(f,0,n,42.05,45.25,1.48);
      panels(f,45.26,i===4?52.05:49.78);
      if(i===4){
        for(const x of [3.4,6.4]){
          f.rect(trim,x,x+2.4,44.47,44.56,'#b7c1bb',.115);
          f.rect(trim,x+1.14,x+1.22,42.1,44.49,'#b9c3bc',.119);
          for(const pull of [x+.95,x+1.40])f.rect(trim,pull,pull+.055,42.94,43.43,'#ced0c3',.128);
        }
      }
      if(i===5){
        curtain(f,.40,n-2.20,49.80,51.14,1.48);
        f.rect(trim,.22,n-2.07,51.14,51.34,stone,.22);
      }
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
  const upperTop=65.67,upperBase=51.32;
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
    }else if(i===2){
      f.rect(glass,n*.44,n*.44+.91,53.98,56.10,'#b3bcb5',.035,paneUV);
      f.rect(trim,0,n,57.18,57.30,'#d0c1ad',.047);
    }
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
  const edge=(v)=>21.25+4.6*Math.min(1,Math.max(0,(v-33)/8));
  const paving=(i,v)=>atGrade(edge(v)+(44-edge(v))*i/7,v);
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){
    const v=18.6+3.5*j;
    trim.quad(paving(i,v),paving(i+1,v),paving(i+1,v+3.5),paving(i,v+3.5),'#b9b5a9');
  }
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
  return true;
}
