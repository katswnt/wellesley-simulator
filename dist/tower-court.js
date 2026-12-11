// Tower Court, Claflin Hall and Severance Hall. The local axes follow the surveyed
// walls. Heights are campus coordinates fitted to USGS class-6 roof returns.
// Stone & Lime's restoration photographs and Hoffmann's courtyard elevation
// document the dressed-stone bays, slate gables, parapet and copper lanterns.
import * as T from './vendor/three.module.min.js';
import {Batch,seeded,seatedSill} from './landscape-kit.js';
import {makeTowerPassages} from './tower-court-passages.js';
import {addTowerCourtDrive} from './tower-court-drive.js';
import {addTowerFigure} from './tower-court-figure.js';
import {buildDriveArches} from './green-drive-arches.js';

const cs=.99960823,sn=.02798903;
const pt=(u,y,v)=>[-270+u*cs-v*sn,y,41+u*sn+v*cs];
const local=([x,z])=>[(x+270)*cs+(z-41)*sn,-(x+270)*sn+(z-41)*cs];
const masonry='#947369',stone='#ddd2bd',shadow='#b4a898',slate='#737b83',copper='#7ca99d';
const winFrames=['single','pair','triple','four','arch','long','door'];

function fenestration() {
  const cell=128,canvas=document.createElement('canvas');canvas.width=cell*4;canvas.height=cell*2;
  const g=canvas.getContext('2d');
  for(let i=0;i<winFrames.length;i++){
    const x=(i%4)*cell,y=Math.floor(i/4)*cell,kind=winFrames[i],cols=[1,2,3,4,3,3,2][i];
    g.save();g.translate(x,y);
    g.fillStyle='#a99d89';g.fillRect(0,0,cell,cell);
    g.fillStyle='#e0d5bd';g.fillRect(1,1,126,123);
    g.fillStyle='#908271';g.fillRect(4,5,120,116);
    const pane=(118-(cols-1)*4)/cols;
    for(let n=0;n<cols;n++){
      const left=5+n*(pane+4),top=7,w=pane,h=112;
      const grad=g.createLinearGradient(left,top,left+w*.5,top+h);
      grad.addColorStop(0,'#30404a');grad.addColorStop(.53,'#506571');grad.addColorStop(1,'#303d40');
      g.fillStyle=grad;g.fillRect(left,top,w,h);
      const colsGlass=kind==='single'?4:3,rows=kind==='long'?12:8;
      g.strokeStyle='#869596';g.lineWidth=.75;g.beginPath();
      for(let c=1;c<colsGlass;c++){const u=left+c*w/colsGlass;g.moveTo(u,top);g.lineTo(u,top+h);}
      for(let r=1;r<rows;r++){const v=top+r*h/rows;g.moveTo(left,v);g.lineTo(left+w,v);}
      g.stroke();
      if(kind==='door'){g.fillStyle='#5a493f';g.fillRect(left,65,w,54);g.fillStyle='#ad9560';g.fillRect(left+w*.72,74,2,9);}
      if(kind==='long'||kind==='arch'){
        g.fillStyle='#cfc2ab';g.beginPath();g.moveTo(left,top);g.lineTo(left+w,top);g.lineTo(left+w,top+16);
        g.quadraticCurveTo(left+w*.84,top+8,left+w/2,top+3);
        g.quadraticCurveTo(left+w*.16,top+8,left,top+16);g.closePath();g.fill();
      }
    }
    g.fillStyle='#d0c3ad';g.fillRect(4,kind==='long'?48:39,120,kind==='long'?3:2);
    g.fillStyle='#e0d3b9';g.fillRect(1,117,126,5);g.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// Carved limestone is drawn, not photographed. Each sunk shape is filled
// twice, the second pass slipped down, so its upper lip stays in shadow.
const carvedTiles={frieze:[0,0,512,128],arcade:[0,128,512,128],shield:[0,256,256,128],pair:[256,256,256,128]};
function stonework() {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384;
  const g=canvas.getContext('2d'),rng=seeded(1915),TAU=Math.PI*2;
  g.fillStyle=stone;g.fillRect(0,0,512,384);
  for(let i=0;i<700;i++){
    g.fillStyle=rng()>.5?'#e7ddc9':'#d1c5af';g.globalAlpha=.4;g.fillRect(rng()*512,rng()*384,2+rng()*6,1+rng()*2);
  }
  g.globalAlpha=1;
  const sink=path=>{
    g.save();g.beginPath();path();g.clip();g.fillStyle='#8d8170';g.fill();
    g.translate(0,3.2);g.beginPath();path();g.fillStyle='#b3a792';g.fill();g.restore();
  };
  const frame=(x,y,w,h)=>{
    g.lineWidth=3;g.strokeStyle='#a79b87';g.strokeRect(x+3.5,y+3.5,w-7,h-7);
    g.lineWidth=1.2;g.strokeStyle='#f1e8d5';g.strokeRect(x+6.5,y+6.5,w-13,h-13);
  };
  const disc=(x,y,r)=>{g.moveTo(x+r,y);g.arc(x,y,r,0,TAU);};
  const lozenge=(x,y,r)=>{g.moveTo(x,y-r);g.lineTo(x+r*.72,y);g.lineTo(x,y+r);g.lineTo(x-r*.72,y);g.closePath();};
  const boss=(x,y,r)=>{g.beginPath();disc(x,y,r);g.fillStyle='#e9e0cc';g.fill();g.lineWidth=1;g.strokeStyle='#978b78';g.stroke();};
  const quatrefoil=(x,y,r)=>{
    g.beginPath();disc(x,y,r*2.05);g.lineWidth=2.5;g.strokeStyle='#a79b87';g.stroke();
    sink(()=>{for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])disc(x+a*r*.9,y+b*r*.9,r);});
    boss(x,y,r*.34);
  };
  // Frieze of four quatrefoils between small sunk lozenges.
  frame(0,0,512,128);
  for(let i=0;i<4;i++)quatrefoil(64+i*128,64,19);
  for(let i=1;i<4;i++)sink(()=>lozenge(i*128,64,11));
  // Blind arcade: eight cusped lancets under the parapet.
  frame(0,128,512,128);
  for(let i=0;i<8;i++){
    const x0=i*64+11,x1=i*64+53,mid=i*64+32;
    sink(()=>{
      g.moveTo(x0,244);g.lineTo(x0,186);g.quadraticCurveTo(x0+2,154,mid,143);
      g.quadraticCurveTo(x1-2,154,x1,186);g.lineTo(x1,244);g.closePath();
    });
    g.fillStyle=stone;g.beginPath();disc(x0-1,184,8.5);disc(x1+1,184,8.5);g.fill();
    g.fillRect(mid-1.5,196,3,48);
  }
  // Shield between lozenges, for the spandrel under a paired window.
  frame(0,256,256,128);
  for(const x of [46,210]){sink(()=>lozenge(x,320,30));g.beginPath();lozenge(x,321,13);g.fillStyle='#e4dac5';g.fill();}
  sink(()=>{g.moveTo(98,276);g.lineTo(158,276);g.lineTo(158,318);g.quadraticCurveTo(158,352,128,366);g.quadraticCurveTo(98,352,98,318);g.closePath();});
  g.beginPath();g.moveTo(104,282);g.lineTo(152,282);g.lineTo(152,317);g.quadraticCurveTo(152,346,128,358);g.quadraticCurveTo(104,346,104,317);g.closePath();
  g.fillStyle='#e9e0cc';g.fill();g.lineWidth=1.5;g.strokeStyle='#8d8170';g.stroke();
  g.beginPath();g.moveTo(106,306);g.lineTo(128,322);g.lineTo(150,306);g.lineWidth=5;g.strokeStyle='#b3a792';g.stroke();
  // Two quatrefoils for the narrower side spandrels.
  frame(256,256,256,128);
  for(const x of [322,446])quatrefoil(x,320,20);
  sink(()=>lozenge(384,320,13));
  const carving=new T.CanvasTexture(canvas);carving.colorSpace=T.SRGBColorSpace;carving.anisotropy=4;
  // Ashlar courses repeat every 1.8 m: four 45 cm courses of 90 cm blocks.
  const blocks=document.createElement('canvas');blocks.width=blocks.height=128;
  const a=blocks.getContext('2d');
  for(let row=0;row<4;row++)for(let col=-1;col<2;col++){
    const x=col*64+(row%2)*32,y=row*32;
    a.fillStyle=['#d9ceb8','#e2d8c4','#d5c9b3','#ded3be'][(row*3+col+4)%4];a.fillRect(x,y,64,32);
    a.fillStyle='#b9ad98';a.fillRect(x,y,1.5,32);a.fillRect(x,y,64,1.5);
    a.fillStyle='#ece3cf';a.fillRect(x+1.5,y+1.5,62.5,1);
  }
  const coursing=new T.CanvasTexture(blocks);coursing.colorSpace=T.SRGBColorSpace;coursing.anisotropy=4;
  coursing.wrapS=coursing.wrapT=T.RepeatWrapping;
  return {carving,coursing};
}

export function addTowerCourt(scene,building,hAt,{bricks,stone:ashlar,trim,roofs}) {
  const windows=new Batch(),carved=new Batch(),coursed=new Batch();
  // A carved tile set on a facade frame, and coursed ashlar laid over a plain stone panel.
  function carve(f,kind,a,b,lo,hi,d){
    const [x,y,w,h]=carvedTiles[kind],l=(x+1)/512,r=(x+w-1)/512,t=1-(y+1)/384,u=1-(y+h-1)/384;
    f.panel(carved,a,b,lo,hi,'#ffffff',d,[[l,u],[r,u],[r,t],[l,t]]);
  }
  function course(f,a,b,lo,hi,d){
    f.panel(coursed,a,b,lo,hi,'#ffffff',d,[[a/1.8,lo/1.8],[b/1.8,lo/1.8],[b/1.8,hi/1.8],[a/1.8,hi/1.8]]);
  }
  function points(a){return a.map(([u,y,v])=>pt(u,y,v));}
  function quad(batch,a,color,uv){batch.quad(...points(a),color,uv);}
  function tri(batch,a,color,uv){batch.tri(...points(a),color,uv);}
  const ring=building.poly.map(local),holes=(building.holes??[]).map(h=>h.map(local));
  function ground(u,v){const [x,,z]=pt(u,0,v);return hAt(x,z);}
  // A local facade frame expresses distance along the wall and distance out of it.
  function face(u,v,du,dv,nu,nv){
    const at=(t,y,d=0)=>[u+t*du+d*nu,y,v+t*dv+d*nv];
    const panel=(batch,a,b,lo,hi,color,d=0,uv)=>quad(batch,[at(a,lo,d),at(b,lo,d),at(b,hi,d),at(a,hi,d)],color,uv);
    // crop is the share of the frame cut from below when a sill is raised; the head and mullions keep their place.
    function window(t,y,w,h,kind='triple',d=.09,crop=0){
      const i=winFrames.indexOf(kind),x=(i%4)/4,top=1-Math.floor(i/4)/2;
      const l=x+.001,r=x+.249,hv=top-.001,b=top-.499+.498*crop;
      panel(windows,t-w/2,t+w/2,y,y+h,'#ffffff',d,[[l,b],[r,b],[r,hv],[l,hv]]);
      panel(trim,t-w/2-.12,t+w/2+.12,y-.105,y+.055,stone,d+.065);
    }
    // A pane on the ground keeps its head. Where the ground has risen into it, its sill is raised level to the
    // higher jamb's ground (seatedSill in landscape-kit.js); a pane with too little glass left is not drawn.
    // raise=false keeps the drop-only rule on walls no photograph shows near the ground.
    function seated(t,y,w,h,kind,d,jambs=[t-w/2,t+w/2],raise=true){
      const sill=seatedSill(ground,y,y+h,...jambs.map(s=>at(s,y)));
      if(sill===null||sill>y&&!raise)return;
      window(t,sill,w,h-(sill-y),kind,d,(sill-y)/h);
    }
    return {at,panel,window,seated};
  }
  function box(u,v,w,d,lo,hi,color){
    if(hi<=lo)return;
    const a=u-w/2,b=u+w/2,c=v-d/2,e=v+d/2;
    quad(trim,[[a,lo,c],[b,lo,c],[b,hi,c],[a,hi,c]],color);
    quad(trim,[[a,lo,e],[b,lo,e],[b,hi,e],[a,hi,e]],color);
    quad(trim,[[a,lo,c],[a,lo,e],[a,hi,e],[a,hi,c]],color);
    quad(trim,[[b,lo,c],[b,lo,e],[b,hi,e],[b,hi,c]],color);
    quad(trim,[[a,hi,c],[a,hi,e],[b,hi,e],[b,hi,c]],color);
  }
  function cap(u,v,half,lo,hi,color){
    const sq=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[u+a*half,lo,v+b*half]);
    for(let i=0;i<4;i++)tri(trim,[sq[i],sq[(i+1)%4],[u,hi,v]],color);
  }
  function ridge(u0,v0,u1,v1,eave,peak,alongZ,hips=0,farEave=eave){
    if(building.roofSurvey)return;
    const width=alongZ?u1-u0:v1-v0,run=alongZ?v1-v0:u1-u0;
    const point=(t,s,y)=>alongZ?[u0+s,y,v0+t]:[u0+t,y,v0+s];
    for(const [edge,height] of [[0,eave],[width,farEave]]){
      quad(roofs,[point(0,edge,height),point(run,edge,height),point(run-hips,width/2,peak),point(hips,width/2,peak)],slate,
        [[0,0],[run/3,0],[(run-hips)/3,width/5],[hips/3,width/5]]);
    }
    for(const [end,tip] of [[0,hips],[run,run-hips]]){
      const a=point(end,0,eave),b=point(end,width,farEave),p=point(tip,width/2,peak);
      tri(hips?roofs:bricks,[a,b,p],hips?slate:masonry,[[0,0],[width/3,0],[width/6,(peak-eave)/3]]);
    }
  }
  // The College's 2017 court photograph and the Commons court panorama show three window rows in the
  // wall of each long wing, level with the end pavilions' rows, and a fourth in banded wall dormers
  // that break the eave. Beside the tower the dormers stand over three rows.
  // Indices follow the building outline from the east pavilion to the west.
  const ranges=[
    {first:76,last:77,bays:5,floors:4,eave:59.98,pitch:.96},
    {first:77,last:79,bays:1,floors:3,eave:57.35,pitch:.76},
    {first:82,last:84,bays:1,floors:3,eave:57.35,pitch:.76},
    {first:84,last:85,bays:5,floors:4,eave:59.98,pitch:.96}
  ].map(range=>{
    const [u,v]=ring[range.first],[endU,endV]=ring[range.last];
    const length=Math.hypot(endU-u,endV-v),du=(endU-u)/length,dv=(endV-v)/length;
    return {...range,u,v,du,dv,length,frame:face(u,v,du,dv,dv,-du)};
  });
  // The laser edge includes the dormer heads. Bring the supporting roof
  // down to the continuous eave, retaining the surveyed ridge behind it.
  const longWings=ranges.filter(r=>r.floors===4),shortLinks=ranges.filter(r=>r.floors===3);
  function courtRoof(u,v,height,faces=ranges){
    for(const r of faces){
      const along=(u-r.u)*r.du+(v-r.v)*r.dv,depth=(v-r.v)*r.du-(u-r.u)*r.dv;
      if(along<-.16||along>r.length+.16||depth<-.16||depth>9)continue;
      height=Math.min(height,r.eave+Math.max(0,depth)*r.pitch);
    }
    return height;
  }
  function eavesAt(u,v){
    if(u>-.1&&u<17.3&&v>-.5&&v<18)return 69.9;
    if(u>=-3.2&&u<=3.2&&v<0)return 52.6; // covered north entrance
    if(u> -22.8&&u<38.6&&v<46.3)return 60.85;
    if(u< -25){
      if(v>=80.2)return 53.5;
      if(v>30&&v<44.5&&u> -50&&u< -31)return 60.3;
      return u> -32?56.2:57.5;
    }
    if(v<35 && u>38)return v>3.3&&v<13&&u>57?54.5:50;
    if(v>79)return 52.5;
    if(v>50)return 53.8;
    return 56.2;
  }
  // Claflin's west range over the service court (Street View, July 2017, from (-350, 79) looking east):
  // four bays of paired windows in three rows, the fourth row in four banded wall dormers through the eave,
  // with small roof dormers between them. The dormers are drawn once roofDormer exists, below.
  const claflinWest={edge:8,dormers:[]};
  const passages=makeTowerPassages(hAt);
  const claflinArches=buildDriveArches(building.poly,{routes:[passages.foot]},trim);
  function shell(loop,interior=false){
    const signed=loop.reduce((s,a,i)=>{const b=loop[(i+1)%loop.length];return s+a[0]*b[1]-b[0]*a[1];},0);
    for(let i=0;i<loop.length;i++){
      const a=loop[i],b=loop[(i+1)%loop.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(len<.14)continue;
      const u=(a[0]+b[0])/2,v=(a[1]+b[1])/2;
      const orientation=Math.sign(signed)*(interior?-1:1);
      const f=face(...a,dx/len,dz/len,dz/len*orientation,-dx/len*orientation);
      if(u>-3.3&&u<3.3&&v<-.5)continue;
      const court=interior?null:ranges.find(r=>i>=r.first&&i<r.last);
      const e=court?.eave??eavesAt(u,v),base=Math.min(ground(...a),ground(...b))-1.5;
      const main=!!court||e>60.6;
      const groundFloor=main?47.75:e-3.25*Math.max(2,Math.min(4,Math.round((e-ground(u,v))/3.25)));
      const skirts=Math.max(base+.25,groundFloor+.24);
      const cuts=interior?[0,len]:claflinArches.cuts(i,len).sort((a,b)=>a-b);
      if(cuts.length===2){
        f.panel(bricks,0,len,base,e,masonry,0,[[0,0],[len/3.1,0],[len/3.1,(e-base)/3.1],[0,(e-base)/3.1]]);
        if(e<=68)f.panel(ashlar,0,len,base,skirts,'#bab2a2',.035,[[0,0],[len/3,0],[len/3,2],[0,2]]);
      }else{
        // The OSM footpath terminates at an existing vertex on each side.
        // Register its Gothic opening to both adjacent facade segments.
        const frame={pt:(t,y,d)=>pt(...f.at(t,y,d)),rect:(batch,l,r,lo,hi,d,color)=>f.panel(batch,l,r,lo,hi,color,d)};
        for(let n=1;n<cuts.length;n++){
          const l=cuts[n-1],r=cuts[n];if(r-l<.001)continue;
          const [a,b]=claflinArches.wall(i,frame,l,r,base)??[base,base];
          quad(bricks,[f.at(l,a),f.at(r,b),f.at(r,e),f.at(l,e)],masonry,[[l/3.1,a/3.1],[r/3.1,b/3.1],[r/3.1,e/3.1],[l/3.1,e/3.1]]);
          if(a<skirts&&b<skirts)quad(ashlar,[f.at(l,a,.036),f.at(r,b,.036),f.at(r,skirts,.036),f.at(l,skirts,.036)],'#bab2a2');
        }
      }
      if(e>68)continue;
      f.panel(trim,0,len,e-.18,e+.18,stone,.05);
      const westRange=!interior&&i===claflinWest.edge;
      if((main || len>6)&&!westRange)f.panel(trim,0,len,e-2.85,e-2.63,stone,.065);
      if(court)continue; // One set of bays spans the short wall segments beside the tower.
      if(westRange){
        for(let j=0;j<4;j++){
          const c=(j+.5)*len/4;
          for(const [y,h] of [[e-12.32,1.88],[e-7.5,1.88],[e-4.4,1.75]])for(const side of [-1,1])f.seated(c+side,y,1.4,h,'pair',.09,undefined,false);
          claflinWest.dormers.push([f,c,e]);
        }
        continue;
      }
      if(main&&v>43.9&&v<46.3&&Math.abs(dx)>12)continue; // modeled end bays
      if(len<2.15)continue;
      const bays=Math.max(1,Math.round(len/(main?6.85:4.45))),spacing=len/bays;
      for(let j=0;j<bays;j++){
        const eastBlock=!interior&&u>55.9&&u<57&&v>50&&v<68&&bays===3;
        // On Severance's east block the bays stand under the dormers (z 97.5, 102.5, 107.8).
        const t=eastBlock?[2.45,7.5,12.8][j]:(j+.5)*spacing,w=Math.min(spacing*.72,main?3.65:2);
        // Storeys hang from the surveyed eave, so where the hill rises along a wing the lowest one runs
        // into it. A pane is drawn only where its sill clears the ground at both jambs and the bay's middle.
        // No photograph found shows these outer walls at the ground (Severance's east and lake sides,
        // Claflin's south side, the east light court), so a low pane is left out here, not raised.
        // Google Earth's 3D mesh shows the east block south of the light court (z 95–110) with its
        // lowest row at the grass under the upper row and the wall dormers, so there it is raised.
        // There the mesh centres the rows near 50 and 53 m, and the 2021 survey's flat returns at 49.0 m
        // under the wall dormers give the lower sills: sills 49.0 and 52.1, heads under the eave.
        const meshLow=eastBlock;
        const rows=[];
        if(meshLow)rows.push([49.0,1.88],[52.1,1.5]);
        else for(let y=groundFloor+.68;y+1.55<e-.22;y+=main?3.32:3.25)rows.push([y,main?2.05:1.88]);
        for(const [y,h] of rows){
          if(!interior&&claflinArches.windowOverlap(i,t,y,w))continue;
          f.seated(t,y,w,h,main?'triple':w<1.5?'single':'pair',.09,[t-w/2,t,t+w/2],meshLow);
        }
      }
    }
  }
  shell(ring);for(const hole of holes)shell(hole,true);
  // Aerial LiDAR preserves the stepped ridges and enclosed eastern light court.
  // The original and measured eaves share plan coordinates but vary in height.
  const survey=building.roofSurvey;
  if(survey){
    // LiDAR roof triangulation bridges the vertical sides of the four corner
    // piers. Build their squared faces explicitly above the measured deck.
    const v=survey.v.slice();
    for(let i=0;i<v.length;i+=3){
      const [u,z]=local([v[i]/10,v[i+2]/10]);
      if(u>=-.15&&u<=17.6&&z>=-.8&&z<=18.45)v[i+1]=Math.min(v[i+1],700);
      else v[i+1]=courtRoof(u,z,v[i+1]/10,longWings)*10;
    }
    const vertex=i=>v.slice(3*i,3*i+3).map(c=>c/10);
    function drawFace(a,b,c){
      const ab=b.map((x,j)=>x-a[j]),ac=c.map((x,j)=>x-a[j]);
      const nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0];
      // Vertical faces beneath dormers and tall chimney stacks are masonry.
      if(Math.abs(ny)*2.5<Math.hypot(nx,nz)){
        const across=Math.abs(nx)>Math.abs(nz)?2:0;
        bricks.tri(a,b,c,masonry,[a,b,c].map(p=>[p[across]/3.1,p[1]/3.1]));
      }else roofs.tri(a,b,c,slate,[a,b,c].map(p=>[p[0]/3,p[2]/3]));
    }
    // Triangles at a short link straddle the tower or a taller wing. Cut at
    // those upright walls so a high vertex cannot lift the link's roof plane.
    function split(poly,axis,cut){
      const left=[],right=[];
      for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length],da=a[axis]-cut,db=b[axis]-cut;
        if(da<=0)left.push(a);
        if(da>=0)right.push(a);
        if(da*db<0){
          const cross=a.map((value,j)=>value+(b[j]-value)*da/(da-db));
          left.push(cross);right.push(cross);
        }
      }
      return [left,right];
    }
    function drawPoly(poly){
      for(let i=2;i<poly.length;i++)drawFace(...points([poly[0],poly[i-1],poly[i]]));
    }
    function drawLink(poly,r,west,east){
      const crest=(r.v+.5)/2,peak=r.eave+(r.v-crest)*r.pitch;
      const roofPoint=([u,y,v])=>[u,Math.min(y,v>=crest?r.eave+(r.v-v)*r.pitch:
        60.85+(peak-60.85)*(v-.5)/(crest-.5)),v];
      for(const side of split(poly,2,crest))drawPoly(side.map(roofPoint));
      for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length];
        if(![west,east].some(edge=>Math.abs(a[0]-edge)<.001&&Math.abs(b[0]-edge)<.001))continue;
        const low=roofPoint(a),next=roofPoint(b);
        if(a[1]-low[1]>.025||b[1]-next[1]>.025)quad(bricks,[low,next,b,a],masonry,
          [low,next,b,a].map(p=>[p[2]/3.1,p[1]/3.1]));
      }
    }
    for(let i=0;i<survey.t.length;i+=3){
      const face=survey.t.slice(i,i+3).map(vertex);
      const poly=face.map(([x,y,z])=>{const [u,v]=local([x,z]);return [u,y,v];});
      const link=shortLinks.find(r=>poly.some(p=>p[0]>ring[r.last][0])&&poly.some(p=>p[0]<r.u));
      // The only other roofs at these eastings are the low entrance porch
      // and distant annexes. Their original geometry stays in its own batch.
      if(!link||poly.every(p=>p[2]>18.5)||poly.every(p=>p[2]<0)||poly.every(p=>p[1]<55)){
        drawFace(...face);continue;
      }
      const west=ring[link.last][0],east=link.u;
      const [left,rest]=split(poly,0,west),[middle,right]=split(rest,0,east);
      drawPoly(left);drawLink(middle,link,west,east);drawPoly(right);
    }
    for(const edge of survey.edges){
      for(let i=0;i<edge.length;i++){
        const a=vertex(edge[i]),b=vertex(edge[(i+1)%edge.length]);
        for(const p of [a,b])p[1]=courtRoof(...local([p[0],p[2]]),p[1]);
        const mid=local([(a[0]+b[0])/2,(a[2]+b[2])/2]);
        const e=courtRoof(...mid,eavesAt(...mid));
        if(Math.max(a[1],b[1])<=e+.025)continue;
        const len=Math.hypot(a[0]-b[0],a[2]-b[2]);
        bricks.quad([a[0],Math.min(e,a[1]),a[2]],[b[0],Math.min(e,b[1]),b[2]],b,a,masonry,
          [[0,e/3.1],[len/3.1,e/3.1],[len/3.1,b[1]/3.1],[0,a[1]/3.1]]);
      }
    }
  }

  // With no survey the wings still meet the same north and south eaves.
  // The short roofs between each wing and the tower have their own lower ridge.
  const [eastWing,eastLink,westLink,westWing]=ranges;
  ridge(-20.2,.5,-6.1,44.9,60.85,66.55,true,0,westWing.eave);
  ridge(23.65,1.05,37.75,45.8,eastWing.eave,66.55,true,0,60.85);
  for(const link of [eastLink,westLink]){
    const front=link.v,rear=.5,peak=link.eave+(front-rear)*.5*link.pitch;
    ridge(ring[link.last][0],rear,link.u,front,60.85,peak,false,0,link.eave);
  }
  const outerStone='#c7bba5';
  function stripeGable(f,center,half,base,top,depth=.08,ridgeAt=center){
    const a=f.at(center-half,base,depth),b=f.at(center+half,base,depth),p=f.at(ridgeAt,top,depth);
    tri(bricks,[a,b,p],masonry,[[0,0],[half*2/3.1,0],[half/3.1,(top-base)/3.1]]);
    for(const side of [-1,1]){
      const end=center+side*half;
      quad(trim,[f.at(end,base,depth+.04),f.at(ridgeAt,top,depth+.04),f.at(ridgeAt,top+.17,depth+.04),f.at(end,base+.17,depth+.04)],outerStone);
    }
    f.panel(trim,center-half*.58,center+half*.58,base+(top-base)*.43,base+(top-base)*.43+.15,stone,depth+.04);
  }
  // Coped steps rise from both corners to a narrower triangular gable.
  function endElevation(u,v,w,ridgeAt){
    const f=face(u,v,1,0,0,1),c=ridgeAt-u,base=60.68,top=66.55;
    f.panel(bricks,0,w,47.65,base,masonry,.08,[[0,0],[w/3,0],[w/3,4.5],[0,4.5]]);
    for(const end of [0,w]){
      const steps=[[0,base+.35],[.16,base+.35],[.16,base+1.37],[.33,base+1.37],
        [.33,base+2.34],[.51,base+2.34],[.51,base+2.80],[1,top]];
      for(let i=1;i<steps.length;i++){
        const [t0,y]=steps[i-1],[t1,h]=steps[i],a=end+t0*(c-end),b=end+t1*(c-end);
        if(a!==b){
          quad(bricks,[f.at(a,base,.13),f.at(b,base,.13),f.at(b,h,.13),f.at(a,y,.13)],masonry,
            [[a/3.1,base/3.1],[b/3.1,base/3.1],[b/3.1,h/3.1],[a/3.1,y/3.1]]);
          quad(trim,[f.at(a,y-.16,.19),f.at(b,h-.16,.19),f.at(b,h,.19),f.at(a,y,.19)],stone);
        }
        quad(trim,[f.at(a,y,.19),f.at(b,h,.19),f.at(b,h,-.27),f.at(a,y,-.27)],outerStone);
      }
    }
    // The two flanks project in front of the carved, recessed centre.
    const left=c-w*.246,right=c+w*.246;
    for(const [l,r,win] of [[.05,left,w*.12],[right,w-.05,w*.89]]){
      const center=(l+r)/2,[x,,z]=f.at(center,0,.19);
      box(x,z,r-l,.38,47.65,base+.24,masonry);
      f.panel(bricks,l,r,47.65,base+.24,masonry,.388,
        [[l/3.1,0],[r/3.1,0],[r/3.1,(base-47.41)/3.1],[l/3.1,(base-47.41)/3.1]]);
      for(const y of [57.72,59.81,60.77])f.panel(trim,l,r,y,y+.27,stone,.41);
      for(const y of [48.28,51.68,55.10])f.window(win,y,1.03,2.10,'single',.42);
    }
    // Paired windows on both facades, each under a carved limestone spandrel:
    // a shield at the centre and quatrefoils to either side.
    for(const y of [48.25,51.68,55.10]){
      for(const t of [left+.70,c,right-.70]){
        const half=t===c?.84:.74;
        f.window(t,y,1.48,2.05,'pair',.17);
        f.panel(trim,t-half,t+half,y+2.11,y+3.00,stone,.20);
        carve(f,t===c?'shield':'pair',t-half+.03,t+half-.03,y+2.14,y+2.97,.215);
      }
    }
    f.panel(trim,left,right,58.36,60.94,stone,.15);
    course(f,left,right,58.36,60.94,.162);
    for(const t of [left+.75,c,right-.75])f.window(t,58.58,1.48,2.08,'pair',.22);
    f.window(c,62.02,w*.23,1.92,'four',.20);
    f.panel(trim,c-1.12,c+1.12,64.77,65.04,stone,.18);
  }
  endElevation(-21.55,44.88,15.45,-12.3);endElevation(23.68,45.81,14.0,31.7);
  // sill: where the dormer's window starts. Under the eave, the dormer face comes down to frame it.
  // top and shoulder: the gable's apex and the feet of its coping, where a survey has measured them.
  function roofDormer(f,t,e,w,pitch,sill=e+.12,height=1.48,kind='triple',top=e+3.25,shoulder=e+1.75){
    const faceY=Math.min(e-.08,sill-.2);
    f.panel(bricks,t-w/2,t+w/2,faceY,shoulder,masonry,.09);
    stripeGable(f,t,w/2,shoulder,top,.10);
    const ridgeDepth=pitch?(top-e)/pitch:4.2,sideDepth=pitch?(shoulder-e)/pitch:2;
    const ridgeBack=f.at(t,top,-ridgeDepth);
    for(const side of [-1,1]){
      quad(roofs,[f.at(t+side*w/2,shoulder,.1),f.at(t,top,.1),ridgeBack,f.at(t+side*w/2,shoulder,-sideDepth)],slate);
      if(pitch)tri(bricks,[f.at(t+side*w/2,e,.1),f.at(t+side*w/2,shoulder,.1),
        f.at(t+side*w/2,shoulder,-sideDepth)],masonry);
    }
    f.window(t,sill,w*.74,height,kind,.19);
    f.panel(trim,t-w/2-.12,t+w/2+.12,shoulder-.12,shoulder+.1,stone,.16);
  }
  for(const r of ranges){
    const spacing=r.length/r.bays;
    for(let i=0;i<r.bays;i++){
      const t=(i+.5)*spacing;
      // The storeys are level along the court. They used to start 0.3 m over the ground at each bay, so where
      // the court rises toward the tower the top row stood over the surveyed eave; the lowest row now meets the grass.
      // A long wing's rows match the pavilions' (51.68, 55.10, 58.58); its fourth is the dormer's.
      const wing=r.floors===4,step=wing?3.36:3.08;
      for(let floor=0;floor<3;floor++)r.frame.seated(t,48.50+step*floor,3.25,1.95,'triple');
      roofDormer(r.frame,t,r.eave,Math.min(4.15,spacing*.72),r.pitch,...(wing?[48.50+step*3,1.95]:[]));
    }
  }
  for(const [u,start,end,dir] of [[-20.16,13,32.8,-1],[37.75,17.2,41.5,1]]){
    const f=face(u,start,0,1,dir,0),len=end-start,n=Math.round(len/7.2);
    for(let i=0;i<n;i++)roofDormer(f,(i+.5)*len/n,60.85,4.45);
  }

  // The Great Hall tower has a three-bay limestone front and open tracery
  // between masonry corner piers. The taller north stair housing is on the roof.
  function towerFace(v,dir){
    const f=face(.5,v,1,0,0,dir),w=16.4;
    f.panel(bricks,0,w,47.2,70.2,masonry,.02,[[0,0],[5.3,0],[5.3,7.5],[0,7.5]]);
    for(const t of [2.75,6.49,9.9,13.61]){
      const [u,,z]=f.at(t,0,.24);
      box(u,z,.34,.64,47.45,69.85,stone);
      box(u,z,.48,.86,47.45,54.4,stone);
      for(const y of [54.38,61.12,69.77])box(u,z,.50,.82,y,y+.16,shadow);
      if(dir<0)cap(u,z,.23,69.91,70.7,stone);
    }
    for(const t of [4.65,8.2,11.8]){
      f.panel(trim,t-1.70,t+1.70,47.65,69.6,stone,.12);
      course(f,t-1.70,t+1.70,54.08,69.6,.132);
      const [x,,z]=f.at(t,0,.41);
      box(x,z,3.10,.7,47.6,54.08,stone);
      course(f,t-1.55,t+1.55,47.6,54.08,.772);
      // Quatrefoil friezes fill the spandrels between the window tiers.
      for(const [lo,hi] of [[57.07,57.75],[60.42,61.09],[63.76,64.60]])carve(f,'frieze',t-1.36,t+1.36,lo,hi,.262);
      carve(f,'arcade',t-1.52,t+1.52,68.55,69.52,.262);
      for(const y of [48.45,53.64])box(x,z,3.30,.90,y,y+.29,shadow);
      f.window(t,48.75,2.79,4.65,'long',.81);
      for(const y of [54.65,58.0,61.34]){
        f.window(t,y,2.65,2.38,'triple',.25);
        if(dir>0){
          // The courtyard photograph resolves projecting pale stone mullions
          // and a horizontal transom across each three-light window.
          for(const u of [t-.45,t+.45])f.panel(trim,u-.045,u+.045,y+.03,y+2.35,stone,.315);
          f.panel(trim,t-1.27,t+1.27,y+1.18,y+1.24,stone,.316);
        }
        f.panel(trim,t-1.5,t+1.5,y-.22,y-.10,shadow,.31);
      }
      const upperWidth=dir>0&&t===8.2?3.02:2.75;
      f.window(t,64.68,upperWidth,2.8,dir>0?'triple':'arch',.26);
      if(dir>0){
        for(const u of [t-upperWidth/6,t+upperWidth/6])f.panel(trim,u-.045,u+.045,64.72,67.28,stone,.32);
        f.panel(trim,t-upperWidth*.46,t+upperWidth*.46,65.88,65.94,stone,.321);
      }
      const archBase=67.0,archHalf=dir>0&&t===8.2?1.62:1.5;
      for(const side of [-1,1]){
        quad(trim,[f.at(t+side*archHalf,archBase,.35),f.at(t,archBase+1.27,.35),
          f.at(t,archBase+1.47,.35),f.at(t+side*archHalf,archBase+.25,.35)],outerStone);
      }
    }
    for(const t of [.7,15.7]){
      const [cx,,cz]=f.at(t,70,.10);
      box(cx,cz,1.45,1.0,47.4,71.9,masonry);
      for(const y of [55.2,62.0,66.05,68.05,69.72])box(cx,cz,1.5,1.04,y,y+.32,stone);
      const top=dir>0?73.52:72.0;
      box(cx,cz,1.53,1.02,70.3,top-.18,stone);
      box(cx,cz,1.63,1.12,top-.20,top-.08,outerStone);
      box(cx,cz,1.48,1.02,top-.08,top,stone);
      if(dir>0)box(cx,cz,.63,.65,top,top+.14,stone);
    }
  }
  towerFace(17.42,1);towerFace(-.34,-1);
  for(const [u,dir] of [[.5,-1],[16.9,1]]){
    const f=face(u,-.34,0,1,dir,0);
    f.panel(bricks,0,17.76,60.8,70.03,masonry,.015,[[0,0],[5.73,0],[5.73,2.97],[0,2.97]]);
    for(const h of [66.0,68.0,69.7])f.panel(trim,0,17.76,h,h+.22,stone,.09);
    for(const t of [3.0,7.0,11.0,15.0])f.window(t,66.85,1.1,1.8,'single',.105);
  }
  ridge(.51,-.34,16.9,17.43,69.93,69.93,true);
  function railing(f,length,base){
    f.panel(trim,0,length,base,base+.28,stone,.04);
    f.panel(trim,0,length,base+1.28,base+1.47,stone,.04);
    const n=Math.max(1,Math.round(length/.73));
    for(let i=0;i<n;i++){
      const a=i*length/n,b=(i+1)*length/n,mid=(a+b)/2;
      f.panel(trim,a,a+.12,base,base+1.46,stone,.045);
      for(const side of [-1,1]){
        const end=side<0?a+.12:b;
        quad(trim,[f.at(end,base+.73,.052),f.at(mid,base+1.18,.052),f.at(mid,base+1.31,.052),f.at(end,base+.93,.052)],stone);
      }
    }
  }
  // Court-facing crown: three open panels with tall rectangular lights below
  // a continuous transom and pointed tracery, joined into the end piers.
  // Heights are fitted to the owner photograph; the back and side rails retain
  // their independent roof geometry and the taller rear stair-house remains.
  {
    const f=face(.5,17.42,1,0,0,1),base=69.97,posts=[1.44,5.94,10.46,14.96];
    f.panel(trim,posts[0],posts.at(-1),base-.40,base+.20,stone,.10);
    f.panel(trim,posts[0],posts.at(-1),base+1.62,base+1.80,stone,.10);
    f.panel(trim,posts[0],posts.at(-1),base+2.26,base+2.44,stone,.10);
    for(const t of posts){
      f.panel(trim,t-.15,t+.15,base,base+2.48,stone,.13);
      f.panel(trim,t+.10,t+.15,base,base+2.48,outerStone,.145);
      f.panel(trim,t-.20,t+.20,base+2.42,base+2.55,outerStone,.15);
    }
    for(let bay=0;bay<3;bay++){
      const l=posts[bay]+.12,r=posts[bay+1]-.12,n=bay===1?4:3;
      for(let i=0;i<n;i++){
        const a=l+(r-l)*i/n,b=l+(r-l)*(i+1)/n,mid=(a+b)/2;
        if(i)f.panel(trim,a-.07,a+.07,base+.20,base+2.29,stone,.12);
        for(const side of [-1,1]){
          const edge=side<0?a:b;
          quad(trim,[f.at(edge,base+1.78,.13),f.at(mid,base+2.18,.13),
            f.at(mid,base+2.31,.13),f.at(edge,base+1.92,.13)],stone);
        }
      }
    }
  }
  railing(face(.5,-.34,1,0,0,-1),16.4,69.97);
  for(const u of [.5,16.9])railing(face(u,-.34,0,1,u<1?-1:1,0),17.76,69.97);
  // Rear roof housings remain behind the court-facing piers, not above the
  // open screen. In particular the taller northeast stair-house is retained.
  for(const [u,v,w,d,top] of [[.95,1.98,1.18,2.05,74.8],[16.25,1.73,1.18,2.42,77.7]]){
    box(u,v,w,d,69.72,top-.22,stone);box(u,v,w+.16,d+.16,top-.25,top,shadow);
    for(const y of [top-2.9,top-1.35])box(u,v,w+.035,d+.035,y,y+.12,outerStone);
  }
  box(6.12,9.65,3.1,1.40,69.75,72.25,shadow);
  // A square slate-and-copper lantern at either end of each courtyard roof ridge.
  function lantern(u,v,lo){
    box(u,v,.85,.85,lo-.35,lo+.48,'#66736e');
    box(u,v,1.08,1.08,lo+.45,lo+.63,copper);
    for(const x of [-.36,.36])for(const z of [-.36,.36])box(u+x,v+z,.11,.11,lo+.61,lo+1.46,copper);
    box(u,v,.92,.92,lo+1.44,lo+1.61,copper);cap(u,v,.53,lo+1.6,lo+2.05,copper);
    box(u,v,.045,.045,lo+2.03,lo+3.1,shadow);
  }
  for(const u of [-13.1,30.7])for(const v of [10.6,39.6])lantern(u,v,66.5);
  // The sundial on the courtyard lawn, east of the centre path: a stone pedestal on a step, with a bronze gnomon.
  {
    const u=15.4,v=31,y=ground(u,v);
    box(u,v,1.1,1.1,y-.05,y+.12,shadow);box(u,v,.46,.46,y+.12,y+.26,stone);
    box(u,v,.3,.3,y+.26,y+.98,stone);box(u,v,.52,.52,y+.98,y+1.08,stone);
    tri(trim,[[u,y+1.085,v-.2],[u,y+1.085,v+.2],[u,y+1.33,v-.2]],'#5d6b62');
  }
  // Annex roofs step with the hillside, leaving the open court beside Severance.
  ridge(-48.6,38,-35.2,80.5,57.5,63.3,true);
  ridge(-54.2,80.3,-19.0,91.05,53.5,59.0,false,3.3);
  ridge(-56.2,33.0,-21.4,43.1,56.2,61.1,false,2.0);
  ridge(-46.7,30.2,-36.8,44.1,60.3,65.25,true,1.7);
  ridge(48.6,-16.3,58.2,38.7,50.0,54,true,1.8);
  ridge(46.55,-20.1,61.0,-11.3,51.2,55.6,false,2.0);
  ridge(48.8,3.65,62.2,12.14,54.5,58.15,false,2.0);
  ridge(37.72,1.05,48.59,15.85,50.1,50.45,false);
  ridge(37.72,36.0,62.25,49.6,56.15,61.6,false,2.0);
  ridge(48.0,49.5,58.2,83.25,53.8,59.05,true);
  ridge(46.5,66.95,77.55,76.1,53.8,59.0,false,2.3);
  ridge(38.15,80.95,57.5,90.0,52.5,56.8,false,2.0);
  for(const [u,v,e] of [[-48.53,44.05,57.5],[-35.22,44.06,57.5]]){
    const f=face(u,v,0,1,u===-48.53?-1:1,0);
    // On Claflin's west range the small dormers sit between the wall dormers.
    for(const t of u===-48.53?[8.44,17.74,27.04]:[4.5,13.5,23])roofDormer(f,t,e,2.75);
  }
  // A stone slab standing out from a wall, `top` its upper face, `out` its depth, `length` its run along the
  // wall centred on t, carried on a tapered corbel 0.2 m wide under each end, so it is open underneath.
  function ledge(f,t,length,top,out){
    const lo=top-.15,half=length/2;
    f.panel(trim,t-half,t+half,lo,top,stone,out);
    quad(trim,[f.at(t-half,top,.01),f.at(t+half,top,.01),f.at(t+half,top,out),f.at(t-half,top,out)],stone);
    quad(trim,[f.at(t-half,lo,.01),f.at(t+half,lo,.01),f.at(t+half,lo,out),f.at(t-half,lo,out)],shadow);
    for(const side of [-1,1]){
      quad(trim,[f.at(t+side*half,lo,.01),f.at(t+side*half,lo,out),f.at(t+side*half,top,out),f.at(t+side*half,top,.01)],stone);
      const m=t+side*(half-.2);
      for(const s of [m-.1,m+.1])tri(trim,[f.at(s,lo,.01),f.at(s,lo-.42,.01),f.at(s,lo,out-.12)],stone);
      quad(trim,[f.at(m-.1,lo-.42,.01),f.at(m+.1,lo-.42,.01),f.at(m+.1,lo,out-.12),f.at(m-.1,lo,out-.12)],shadow);
    }
  }
  {
    // Severance's east block (z 95–110), from the 2021 class-6 returns: eave lip 53.8 m, as fitted, with the
    // wall about 0.4 m behind it (x −215.0 to −215.5), where Google Earth's 3D mesh also puts it. Two gabled
    // wall dormers break the eave, each about 3 m wide, centred near z 97.5 and 107.8: apex 58.2 m, coping
    // feet about 56.5, the cheeks running back into the 45° roof, and a flat sill return at 54.85 under the
    // gable window (Earth: a pair of lights high in the gable). A shed dormer sits between them near
    // z 102.5, its front about 0.4 m up the slope. Under each wall dormer a flat return at 49.0 m, 1.05 m
    // over the grass (47.95), 2.2 m long and 0.4 m out from the wall, is a stone slab: too high for a seat,
    // and open underneath, since under the south one the survey has ground returns 0.27 m in from the wall
    // line (x −215.17, z 108.3–108.7) beside slab returns further out. Earth's mesh shows a pale mass at the
    // wall foot there but cannot show what carries it. It was drawn on a stone post at each end down to the
    // grass, which from the lawn read as an empty frame stuck to the wall; it is now drawn as a deep sill on
    // two corbels (ledge, below), which keeps it open underneath and clear of the uneven grass.
    const f=face(56.59,52.2,-.0061,1,1,.0061),e=53.8;
    roofDormer(f,23,e,2.75);
    for(const t of [2.69,13.0]){
      roofDormer(f,t,e,3.0,.98,54.85,1.4,'pair',58.2,56.5);
      f.panel(bricks,t-1.5,t+1.5,53.6,53.75,masonry,.09); // the gable's brick runs through the eave course
      ledge(f,t,2.2,49.0,.3);
    }
    // The small dormer is a shed dormer: across its 3 m width (z 101–104) the returns stand level, 1.2 to
    // 1.5 m over the slope at its front (x −215.6) and falling to nothing by x −217.5, so its roof runs
    // back nearly level from about 56.85 m into the slope at about 57.0 m, with no ridge. Google Earth's
    // mesh shows the same flat-topped box with a band of lights.
    {
      const d=face(56.14,52.2,0,1,1,0),t=7.69,w=3.0,top=56.85,back=-1.9,foot=54.4;
      d.panel(bricks,t-w/2,t+w/2,foot,top,masonry,.09);
      d.window(t,55.2,w*.74,1.1,'four',.19);
      d.panel(trim,t-w/2-.08,t+w/2+.08,top-.1,top+.08,stone,.16);
      quad(roofs,[d.at(t-w/2-.08,top+.08,.25),d.at(t+w/2+.08,top+.08,.25),d.at(t+w/2+.08,57.05,back),d.at(t-w/2-.08,57.05,back)],slate);
      for(const side of [-1,1])tri(bricks,[d.at(t+side*w/2,foot,.09),d.at(t+side*w/2,top,.09),d.at(t+side*w/2,57.0,back)],masonry);
    }
  }
  for(const [f,t,e] of claflinWest.dormers)roofDormer(f,t,e,4.15,0,e-1.3,1.75,'four');
  {
    // In front of Severance's north block, on its east wall (x −211.9), ten level returns at 49.1 m run from
    // z 88.7 to 92.3, over a dip to 46.4 m in the survey that is filled level with the lawn (fillSeveranceHollow
    // in tower-court-bank.js), so about 1.3 m over the grass: the same stone slab as under the east block's wall
    // dormers, here 3.6 m long and 0.3 m out. It is drawn the same way, on two corbels, so nothing stands in
    // the dip or in the walk along the wall.
    const toLocal=(x,z)=>[(x+270)*cs+(z-41)*sn,-(x+270)*sn+(z-41)*cs],[u,v]=toLocal(-211.9,90.5);
    ledge(face(u,v,0,1,1,0),0,3.6,49.1,.3);
  }
  // Severance's east side north of the light court (Google Earth 3D mesh, July 2014, from the east;
  // counted, not measured): two narrow gabled wall dormers with paired lights over the middle block,
  // a small dormer beside each, and on the end block's gable a four-light window at the eave and a
  // slit under the apex.
  {
    const f=face(58.23,-12,0,1,1,0);
    for(const t of [5.47,13.17])roofDormer(f,t,50,2.4,0,49.5,1.45,'pair');
    for(const t of [2.37,8.87])roofDormer(f,t,50,2.5,0,50.12,1.2,'triple');
    const end=face(60.9,-15.6,0,1,1,0);
    end.seated(0,50.0,2.6,1.5,'four',.09);
    end.seated(0,52.6,.36,.9,'single',.09);
  }
  // Claflin's garden fronts show grouped chimney flues, banded brick gables
  // and a pale pointed arch at the end of the lawn.
  function chimneyStack(u,v,top,w=1.55){
    const start=top-5.6;
    box(u,v,w,1.04,start,top-.53,masonry);
    for(const y of [top-3.05,top-1.12,top-.65])box(u,v,w+.12,1.14,y,y+.16,stone);
    for(const offset of [-.24,.24]){
      box(u+offset*w,v,w*.40,.83,top-.54,top+.13,'#765348');
      box(u+offset*w,v,w*.45,.93,top+.10,top+.32,outerStone);
    }
  }
  chimneyStack(-35.6,48.3,62.38);chimneyStack(-35.7,74.0,62.28);
  chimneyStack(-32.15,39.55,65.45);chimneyStack(-49.8,39.0,65.62);
  function pointedEntrance(f,t,base,w){
    const half=w/2,shoulder=base+2.23,crown=shoulder+.93;
    f.panel(ashlar,t-half-.38,t+half+.38,base-.14,shoulder+.26,outerStone,.2);
    f.window(t,base+.04,w,2.28,'door',.24);
    for(const side of [-1,1]){
      tri(trim,[f.at(t+side*half,shoulder,.25),f.at(t,crown,.25),f.at(t,shoulder,.25)],'#514b40');
      quad(trim,[f.at(t+side*half,shoulder,.28),f.at(t,crown,.28),
        f.at(t,crown+.34,.28),f.at(t+side*(half+.38),shoulder+.1,.28)],stone);
    }
  }
  // The lawn falls across this doorway: its threshold stands on the higher jamb's ground, not the middle's.
  pointedEntrance(face(-34.3,43.94,1,0,0,1),.9,Math.max(...[-34.38,-33.4,-32.42].map(u=>ground(u,44.3))),1.95);
  // The eastern ranges of Severance rise behind the green in steps. Paired
  // chimney flues at the cross-wing mark the break to the lower north range.
  chimneyStack(57.0,12.78,60.09,1.92);
  for(const [u,v,w,e,peak] of [[62.26,3.68,8.5,54.48,58.15],[77.55,67.22,8.9,53.8,58.95]]){
    const f=face(u,v,0,1,1,0);
    stripeGable(f,w/2,w/2,e,peak,.12);f.window(w/2,e+.11,2.15,1.55,'pair',.21);
  }
  const porch=addTowerCourtDrive({ashlar,trim,roofs,face,ground,hAt,box,quad});
  if(!building.roofSurvey)porch.roof();
  addTowerFigure(trim,ground);
  const windowMesh=windows.mesh(scene,fenestration());
  if(windowMesh)windowMesh.name='Tower Court stone-mullioned windows';
  const {carving,coursing}=stonework();
  const carvedMesh=carved.mesh(scene,carving),coursedMesh=coursed.mesh(scene,coursing);
  carvedMesh.name='Tower Court carved limestone spandrels';coursedMesh.name='Tower Court coursed limestone bays';

  // The restoration contractor's courtyard photographs show low shrubs at the
  // bases of the western range and central tower. These share the trim batch.
  const random=seeded(1915);
  function shrub(u,v,rx,rz,height){
    const y=ground(u,v),sides=8,rings=[[],[]];
    for(let i=0;i<sides;i++){
      const theta=(i+random()*.24)/sides*Math.PI*2,r=.84+random()*.23;
      const x=Math.cos(theta)*r*rx,z=Math.sin(theta)*r*rz;
      rings[0].push([u+x*.82,y+.02,v+z*.82]);
      rings[1].push([u+x,y+height*(.52+.17*random()),v+z]);
    }
    const crown=[u+rx*(random()-.5)*.25,y+height,v+rz*(random()-.5)*.25];
    const greens=['#63724b','#586c46','#657951','#526942','#738454'];
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides,color=greens[Math.floor(random()*greens.length)];
      quad(trim,[rings[0][i],rings[0][j],rings[1][j],rings[1][i]],color);
      tri(trim,[rings[1][i],rings[1][j],crown],color);
    }
  }
  for(let v=18;v<44;v+=1.6+random()*.5)shrub(-5.35+random()*.35,v,.72,1.42,.76+random()*.48);
  for(let u=3;u<16;u+=1.78)shrub(u,18.42+random()*.42,1.25,.81,.88+random()*.48);

  // Pale stone pedestal on the central lawn in the architect’s courtyard photograph.
  const y=ground(8.6,55.2);
  box(8.6,55.2,.69,.69,y-.04,y+.17,shadow);box(8.6,55.2,.38,.38,y+.15,y+.87,stone);
  box(8.6,55.2,.74,.74,y+.85,y+.98,stone);
}
