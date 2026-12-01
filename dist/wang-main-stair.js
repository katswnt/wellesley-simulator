import * as T from './vendor/three.module.min.js';
import {doorHalf} from './indoor-architecture.js';

// Main stair, Lulu Chow Wang Campus Center, Mack Scogin Merrill Elam Architects.
// Architectural Record, July 2006, pp. 112, 114 (plan, section and interior).
// https://msmearch.com/wp-content/uploads/2006/07/2006-July-Architectural-Record.pdf#page=5
// The timber switchback, exposed dark frames and glazed air shaft open to the
// sky follow the published views. This one-storey traversable segment, its
// dimensions and the surrounding circulation bays are illustrative.
const stairId='campus-center-main-stair';
const wellX=1.62, outerX=4.82, back=-2.50, front=2.50;
const farLanding=-4.72, nearLanding=4.53;
const rise=1.70, lowerEnd=2.35, upperEnd=-1.85, steps=12;
const steel='#424a47',silver='#838b85',plaster='#e5e8e3';
const oak=['#9b6547','#a6704d','#ab7350','#9d6948','#b37c53','#a56d4c'];

// A smooth walk surface follows the average tread tops for both ascent and
// descent. The much flatter circulation strip on each side stays at lobby grade.
export function wangStairHeight(x,z){
  if(Math.abs(x)>outerX||z<farLanding)return 0;
  if(z<=back)return rise;
  const fraction=Math.max(0,Math.min(1,(lowerEnd-z)/(lowerEnd-upperEnd)));
  if(x<=-wellX&&z<=front)return fraction*rise;
  if(x>=wellX&&z<=nearLanding)return (2-fraction)*rise;
  return 0;
}

function bar(b,a,c,width,color,depth=width){
  const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2];
  b.box((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,width,depth,Math.hypot(dx,dy,dz),color,
    Math.atan2(dx,dz),-Math.atan2(dy,Math.hypot(dx,dz)));
}

function sheet(group,name,quads,material){
  const position=[],uv=[];
  for(const quad of quads){
    for(const i of [0,1,2,0,2,3]){
      position.push(...quad[i]);uv.push(i===0||i===3?0:1,i<2?0:1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);mesh.name=name;group.add(mesh);return mesh;
}

function floorRect(b,x0,z0,x1,z1,y,depth,color){
  b.box((x0+x1)/2,y-depth/2,(z0+z1)/2,x1-x0,depth,z1-z0,color);
}

function floorRing(b,W,D,gx,gz,y,depth,color){
  floorRect(b,-W,-D,-gx,D,y,depth,color);floorRect(b,gx,-D,W,D,y,depth,color);
  floorRect(b,-gx,-D,gx,-gz,y,depth,color);floorRect(b,-gx,gz,gx,D,y,depth,color);
}

// One original low-contrast plank texture is shared by both flights and the
// landings. The stair treads run across the flight, like the broad timber noses
// in Timothy Hursley's interior photograph.
function hardwood(){
  const c=document.createElement('canvas');c.width=384;c.height=128;
  const ctx=c.getContext('2d');let seed=24085;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let n=0;n<8;n++){
    const y=n*16;ctx.fillStyle=oak[n%oak.length];ctx.fillRect(0,y,c.width,16);
    for(let k=0;k<16;k++){
      const h=y+rand()*15,offset=rand()*3;
      ctx.strokeStyle=k%2?'rgba(80,44,29,.13)':'rgba(224,187,135,.12)';ctx.lineWidth=.45+rand()*.5;
      ctx.beginPath();ctx.moveTo(0,h);ctx.bezierCurveTo(44,h+offset,110,h-2,195,h);
      ctx.bezierCurveTo(236,h+2,315,h+offset,384,h+1);ctx.stroke();
    }
    ctx.fillStyle='rgba(84,49,33,.23)';ctx.fillRect(0,y,384,.75);
    ctx.fillRect((37+n*113)%384,y,.9,16);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  return new T.MeshLambertMaterial({map,side:T.DoubleSide});
}

function woodFloor(group,rects){
  const p=[],uv=[];
  for(const [x0,z0,x1,z1,y] of rects){
    for(const [x,z] of [[x0,z0],[x0,z1],[x1,z1],[x0,z0],[x1,z1],[x1,z0]]){
      p.push(x,y+.003,z);uv.push(x/3.45,z/1.30);
    }
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.computeVertexNormals();
  const planks=new T.Mesh(geom,hardwood());planks.name='Wang · timber tread tops and landings';group.add(planks);
}

function flights(group,b){
  const panels=[],span=lowerEnd-upperEnd,step=span/steps;
  for(const side of [-1,1]){
    const x0=side<0?-outerX:wellX,x1=side<0?-wellX:outerX;
    const start=side<0?lowerEnd:upperEnd,end=side<0?upperEnd:lowerEnd;
    const base=side<0?0:rise;
    for(let n=0;n<steps;n++){
      const z0=start+side*n*step,z1=start+side*(n+1)*step;
      const y=base+(n+.5)*rise/steps;
      floorRect(b,x0,Math.min(z0,z1),x1,Math.max(z0,z1),y,.118,oak[(3*n+(side+1))%oak.length]);
      const nose=z0-side*.014;
      b.box((x0+x1)/2,y-.034,nose,x1-x0,.062,.032,'#b57f56');
      panels.push([x0,Math.min(z0,z1),x1,Math.max(z0,z1),y]);
    }
    // At the inner flight edge the metal handrail is fixed to the shaft frame.
    const handX=side*(wellX+.105);
    bar(b,[handX,base+.9,start],[handX,base+rise+.9,end],.055,steel);
    for(const t of [.06,.49,.94]){
      const z=start+(end-start)*t,y=base+rise*t+.9;
      bar(b,[side*wellX,y-.062,z],[handX,y,z],.035,silver);
    }
    for(const dx of [.17,x1-x0-.17])bar(b,[x0+dx,base-.15,start],[x0+dx,base+rise-.15,end],.095,steel,.18);
    for(const [z0,z1,y] of [[back,upperEnd,rise],[lowerEnd,side<0?front:nearLanding,side<0?0:2*rise]]){
      floorRect(b,x0,z0,x1,z1,y,.19,'#956e50');panels.push([x0,z0,x1,z1,y]);
    }
  }
  floorRect(b,-outerX,farLanding,outerX,back,rise,.21,'#a07858');
  panels.push([-outerX,farLanding,outerX,back,rise]);
  bar(b,[-outerX,rise-.23,farLanding+.04],[outerX,rise-.23,farLanding+.04],.16,steel);
  for(const x of [-outerX+.12,outerX-.12]){
    b.box(x,rise/2-.12,farLanding+.13,.135,rise-.24,.135,silver);
  }
  woodFloor(group,panels);
}

// Rails and their collision strips both come from these same plan edges.
// The near end of the lower (left) flight is deliberately open to the lobby.
function protectiveRails(b){
  const solids=[[-wellX,back,wellX,front]];
  function rail(x0,z0,y0,x1,z1,y1){
    const len=Math.hypot(x1-x0,z1-z0),postCount=Math.max(1,Math.ceil(len/1.34));
    for(let n=0;n<=postCount;n++){
      const t=n/postCount,x=x0+t*(x1-x0),z=z0+t*(z1-z0),y=y0+t*(y1-y0);
      b.box(x,y+.51,z,.044,1.02,.044,steel);
    }
    for(const h of [.31,.59,.85,1.025]){
      const w=h>1?.058:.021;
      bar(b,[x0,y0+h,z0],[x1,y1+h,z1],w,h>1?steel:silver);
    }
    solids.push([Math.min(x0,x1)-.03,Math.min(z0,z1)-.03,Math.max(x0,x1)+.03,Math.max(z0,z1)+.03]);
  }
  rail(-outerX,farLanding,rise,outerX,farLanding,rise);
  for(const side of [-1,1]){
    const x=side*outerX,y=side<0?0:2*rise;
    rail(x,farLanding,rise,x,upperEnd,rise);
    rail(x,upperEnd,rise,x,lowerEnd,y);
    rail(x,lowerEnd,y,x,side<0?front:nearLanding,y);
  }
  rail(wellX,front,2*rise,wellX,nearLanding,2*rise);
  rail(wellX,nearLanding,2*rise,outerX,nearLanding,2*rise);
  return solids;
}

// A few broad reflected bands give the clear panels their reading as glass even
// on a phone without a reflection pass. The great majority of each pane is clear.
function glassReflections(){
  const c=document.createElement('canvas');c.width=256;c.height=384;const g=c.getContext('2d');
  const sheen=g.createLinearGradient(0,0,256,35);sheen.addColorStop(0,'rgba(228,239,233,.20)');
  sheen.addColorStop(.38,'rgba(231,243,243,.025)');sheen.addColorStop(.70,'rgba(212,232,239,.13)');sheen.addColorStop(1,'rgba(231,239,231,.02)');
  g.fillStyle=sheen;g.fillRect(0,0,256,384);
  g.save();g.transform(1,-.40,0,1,0,68);g.fillStyle='rgba(221,234,225,.14)';g.fillRect(0,0,256,30);
  g.fillStyle='rgba(100,121,120,.14)';g.fillRect(0,29,256,3);g.restore();
  for(const y of [54,113,175,238,298]){g.fillStyle='rgba(75,88,89,.16)';g.fillRect(0,y,256,1.5);}
  g.fillStyle='rgba(79,99,102,.12)';g.fillRect(196,0,2.5,384);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false});
}

function shaft(group,b,h){
  const lows=-2.93,high=h+.12;
  const glass=new T.MeshBasicMaterial({color:'#a3c8c7',opacity:.15,transparent:true,depthWrite:false,side:T.DoubleSide});
  const sideGlass=glass.clone();sideGlass.color.set('#739baf');sideGlass.opacity=.20;
  const reflection=glassReflections();
  for(const side of [-1,1]){
    const x=side*wellX,z=side*front;
    sheet(group,'Wang · clear air-intake shaft — long glass face',[[[x,lows,back],[x,lows,front],[x,high,front],[x,high,back]]],sideGlass);
    sheet(group,'Wang · clear air-intake shaft — end glass face',[[[-wellX,lows,z],[wellX,lows,z],[wellX,high,z],[-wellX,high,z]]],glass);
    const zSheen=z+side*.008,xSheen=x+side*.008;
    sheet(group,'Wang · diffuse glass reflection',[[[-wellX,lows,zSheen],[wellX,lows,zSheen],[wellX,high,zSheen],[-wellX,high,zSheen]],
      [[xSheen,lows,back],[xSheen,lows,front],[xSheen,high,front],[xSheen,high,back]]],reflection);
    for(const zz of [back,front])b.box(x,(high+lows)/2,zz,.064,high-lows,.064,steel);
    b.box(x,(high+lows)/2,0,.041,high-lows,.043,steel);
    for(const y of [lows,-1.42,.035,1.72,3.42,5.14,6.84,high]){
      b.box(x,y,0,.061,.055,2*front,steel);b.box(0,y,z,2*wellX,.055,.061,steel);
    }
  }
  // The shaft continues below lobby grade. A louvred base lies well below
  // foot level and the roof opening above it remains wholly unobstructed.
  floorRect(b,-wellX,back,wellX,front,-2.97,.12,'#6a7571');
  for(let k=0;k<9;k++)b.box(0,-2.9,back+.28+k*.53,2*wellX-.10,.07,.11,'#8e9790');
  for(const side of [-1,1]){
    // Daylit circulation on the storey visible below lobby grade.
    const x=side*(wellX+.83),z=side*(front+.79);
    b.box(x,-1.55,0,.10,3.10,2*front+1.64,'#ada998');
    b.box(0,-1.55,z,2*wellX+1.72,3.10,.10,'#b6b3a1');
    b.box(0,-1.55,z-side*.066,wellX*1.68,2.08,.03,'#c5cabe');
    b.box(-.56,-1.75,z-side*.098,.87,1.66,.032,'#8a9387');
    b.box(side*.80,-1.23,z-side*.10,.43,.99,.034,'#e5ddc8');
  }
  floorRect(b,-wellX-.84,back-.80,wellX+.84,front+.80,-2.99,.12,'#b5af95');
  // Distant painted daylight is visible solely through the roof aperture;
  // no texture in this scene was sampled or projected from a photograph.
  const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');
  const sky=ctx.createLinearGradient(0,0,128,100);sky.addColorStop(0,'#b8d7e4');sky.addColorStop(.55,'#c5dfeb');sky.addColorStop(1,'#edf1e7');
  ctx.fillStyle=sky;ctx.fillRect(0,0,128,128);
  const skyMap=new T.CanvasTexture(c);skyMap.colorSpace=T.SRGBColorSpace;
  const skyX=wellX+1.55,skyZ=front+1.55;sheet(group,'Wang · daylight beyond the open roof shaft',[[[-skyX,h+1.24,-skyZ],[skyX,h+1.24,-skyZ],[skyX,h+1.24,skyZ],[-skyX,h+1.24,skyZ]]],new T.MeshBasicMaterial({map:skyMap,side:T.DoubleSide}));
}

// Views through the interior curtain wall. These original perspective studies
// supply depth beyond the modeled public stair, without inventing named rooms or
// storing a photograph. The foreground mullions and slab bands are geometry.
function circulationBay(wall){
  const c=document.createElement('canvas');c.width=768;c.height=192;
  const g=c.getContext('2d'),w=c.width,h=c.height,vx=wall===0?435:wall===1?235:512,vy=h*.46;
  const polygon=(color,points)=>{
    g.fillStyle=color;g.beginPath();points.forEach(([x,y],n)=>n?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
  };
  const line=(color,weight,x0,y0,x1,y1)=>{g.strokeStyle=color;g.lineWidth=weight;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();};
  // A shallow corridor with pale floor reflections, deep jambs and clerestories.
  const plaster=g.createLinearGradient(0,0,w,h);plaster.addColorStop(0,'#b6b7a5');plaster.addColorStop(.56,'#efecdc');plaster.addColorStop(1,'#bfc6bd');
  g.fillStyle=plaster;g.fillRect(0,0,w,h);
  const ceiling=g.createLinearGradient(0,0,0,vy);ceiling.addColorStop(0,'#b6b7ac');ceiling.addColorStop(1,'#eeeee0');
  polygon(ceiling,[[0,0],[w,0],[w*.78,h*.32],[w*.27,h*.29]]);
  const floor=g.createLinearGradient(0,h*.62,0,h);floor.addColorStop(0,'#d3d1be');floor.addColorStop(1,'#a69c84');
  polygon(floor,[[0,h],[w,h],[w*.78,h*.65],[w*.27,h*.63]]);
  for(let n=0;n<7;n++)line('rgba(104,102,82,.14)',1,n*w/5-.18*w,h,vx+(n-3)*14,vy+24);
  function at(x,y,d){return [vx+(x-vx)/d,vy+(y-vy)/d];}
  for(const side of [-1,1]){
    const x=side<0?-52:w+80;
    for(let i=5;i>=0;i--){
      const front=1+i*.45,back=front+.26;
      polygon(i%2?'#9bada7':'#b2bdb5',[at(x,18,front),at(x,18,back),at(x,175,back),at(x,175,front)]);
      polygon('#808a82',[at(x,12,front),at(x,12,front+.034),at(x,178,front+.034),at(x,178,front)]);
      const a=at(x,113,front),b=at(x,113,back);line('#a8b1a8',1.7,...a,...b);
      const u=at(x,176,front),v=at(x,176,back);line('#878978',2,...u,...v);
    }
  }
  // A recessed passage at one end and the tall light panels beside it.
  const left=vx-70;
  g.fillStyle='#929a8c';g.fillRect(left,62,51,61);
  g.fillStyle='#e3e5d5';g.fillRect(left+6,66,36,53);
  g.fillStyle='#bcc2b0';g.fillRect(left+8,69,18,40);
  g.fillStyle='#7d8981';g.fillRect(left+42,62,4,61);
  for(let i=0;i<4;i++){
    g.fillStyle=['#c9d5d0','#dce3d7','#b9c8c4','#c5d3c9'][i];g.fillRect(vx+i*17-2,62,15,42);
  }
  for(const [dx,dy,len] of [[-142,20,32],[100,27,23],[-74,41,14],[58,44,13]]){
    g.fillStyle='#f9f5df';g.fillRect(vx+dx,dy,len,2.5);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}

function circulationViews(group,p){
  const W=p.width/2-.123,D=p.depth/2-.10;
  const rooms=[0,1,2].map(circulationBay);
  for(let i=0;i<3;i++){
    const y=[.15,3.55,6.95][i],top=Math.min(p.height-.15,y+2.53),target=new T.Group();group.add(target);
    target.name='Wang · circulation seen through the glazing';
    sheet(target,'Recessed corridor beyond rear glazing',[[[-5.44,y,-D],[5.44,y,-D],[5.44,top,-D],[-5.44,top,-D]]],rooms[i]);
    for(const side of [-1,1]){
      // The horizontal transoms and mullions remain in front on both sides.
      const x=side*W,z0=-5.85,z1=5.85;
      sheet(target,'Circulation beyond lateral glazing',[[[x,y,z0],[x,y,z1],[x,top,z1],[x,top,z0]]],rooms[(i+1+(side+1)/2)%3]);
    }
  }
}

function lobbyFinish(group,p){
  const W=p.width/2,D=p.depth/2,c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d');g.fillStyle='#b8b09b';g.fillRect(0,0,512,512);
  let seed=418;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<17000;i++){
    g.fillStyle=i%2?'rgba(227,221,204,.19)':'rgba(94,87,73,.10)';g.fillRect(rand()*512,rand()*512,1+rand()*1.1,1);
  }
  g.strokeStyle='#a39d8e';g.lineWidth=1.1;
  for(let i=0;i<4;i++)for(let k=0;k<4;k++)g.strokeRect(i*128+.4,k*128+.4,128,128);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  const pos=[],uv=[],colors=[];
  // Vertex values give the shaft a soft contact shadow and the public bays a
  // little natural side light, even in the software renderer.
  for(const [x0,z0,x1,z1] of [[-W,-D,-wellX,D],[wellX,-D,W,D],[-wellX,-D,wellX,back],[-wellX,front,wellX,D]]){
    const nx=Math.ceil(x1-x0),nz=Math.ceil(z1-z0);
    for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){
      for(const [a,b] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
        const x=x0+(ix+a)*(x1-x0)/nx,z=z0+(iz+b)*(z1-z0)/nz;
        pos.push(x,.002,z);uv.push(x/4.05,z/4.05);
        const distance=Math.hypot(Math.max(0,Math.abs(x)-wellX),Math.max(0,Math.abs(z)-front));
        const shade=.80+.12*Math.min(1,distance/1.2)+.05*Math.min(1,Math.abs(x)/W);
        colors.push(shade,shade,shade);
      }
    }
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
  const mesh=new T.Mesh(geom,new T.MeshLambertMaterial({map,vertexColors:true}));mesh.name='Wang · finished lobby floor';group.add(mesh);
}

function enclosure(b,p){
  const W=p.width/2,D=p.depth/2,h=p.height;
  floorRing(b,W,D,wellX,front,0,.22,'#c6bb9f');
  floorRing(b,W,D,wellX+.02,front+.02,h+.10,.14,'#e5e4d9');
  for(const side of [-1,1]){
    b.box(side*W,h/2,0,.09,h,p.depth,plaster);
    const entrySpan=W-doorHalf;
    b.box(side*(doorHalf+entrySpan/2),h/2,D,entrySpan,h,.10,plaster);
    b.box(side*(doorHalf+.025),1.13,D-.05,.065,2.26,.16,'#858a7c');
  }
  b.box(0,(h+2.28)/2,D,doorHalf*2,h-2.28,.10,plaster);
  b.box(0,2.29,D-.05,doorHalf*2+.1,.09,.16,'#858a7c');
  b.box(0,h/2,-D,p.width,h,.10,'#deddd0');
  // Layers of glazed circulation bays and slab fascias are visible behind
  // the stair in the photograph. Give those bays real reveals and structure.
  for(const side of [-1,1]){
    const x=side*(W-.06);
    for(const y of [.25,3.64,6.96]){
      for(let n=0;n<5;n++){
        const z=(n-2)*2.38,wh=Math.min(2.4,h-y-.18);
        b.box(x-side*.026,y+wh/2,z,.06,wh,2.22,'#b4c5be');
        b.box(x-side*.075,y+wh*.53,z,.047,.045,2.24,'#798780');
        b.box(x-side*.077,y+wh/2,z-.46,.042,wh,.041,'#8a9388');
        for(const k of [-1,1])b.box(x-side*.085,y+wh/2,z+k*1.11,.10,wh,.062,'#727b75');
      }
    }
    for(const y of [3.40,6.80]){
      floorRect(b,side<0?-W:outerX+.28,-D,side<0?-outerX-.28:W,D,y,.29,'#d0cfbf');
      b.box(side*(W-.39),y-.29,0,.53,.16,p.depth,'#c1beb0');
    }
  }
  for(const y of [.15,3.55,6.95]){
    const wh=Math.min(2.53,h-y-.14);
    for(let k=0;k<6;k++){
      const x=(k-2.5)*1.82;
      b.box(x,y+wh/2,-D+.062,1.69,wh,.053,k%3===0?'#b7c9c3':k%3===1?'#c9d1c3':'#9eaead');
      b.box(x-.85,y+wh/2,-D+.12,.076,wh+.1,.115,'#b1b1a3');
      b.box(x,y+wh*.78,-D+.10,1.69,.045,.058,'#87918b');
    }
    b.box(0,y+wh,-D+.13,11.1,.102,.17,'#bcbeb2');
  }
  // Slender angled structure is seen beyond the black shaft frames in the
  // architect's published upper-floor glazing view.
  bar(b,[-W+.29,3.42,-D+2.1],[-W+.29,6.8,-D+4.72],.093,'#a2a9a1',.17);
  bar(b,[W-.29,3.42,D-3.59],[W-.29,6.8,D-1.92],.093,'#a2a9a1',.17);
  for(const y of [3.40,6.80])floorRect(b,-W,-D,W,-D+.68,y,.27,'#cfcec0');
  // Restrained square recessed lighting in off-white perimeter soffits.
  for(const x of [-W+.58,W-.58])for(const z of [-4.8,-1.6,1.6,4.8]){
    for(const y of [3.24,6.64,h])b.box(x,y-.15,z,.24,.027,.24,'#f8f0d8');
  }
}

export function buildWangMainStair(group,b,p,room){
  if(room.id!==stairId)return null;
  enclosure(b,p);circulationViews(group,p);lobbyFinish(group,p);shaft(group,b,p.height);flights(group,b);
  return {solids:protectiveRails(b),heightAt:wangStairHeight};
}
