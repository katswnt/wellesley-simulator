import * as T from './vendor/three.module.min.js';
import {doorHalf} from './indoor-architecture.js';
import {grandPiano} from './parlor-furniture.js';

// Pomeroy Hall living room. Finegold Alexander Architects, photographs by Raj
// Das. Opposite views show the fireplace, two timber trusses and the long bay.
// https://www.faainc.com/project/wellesley-college-residences
// https://newenglanddiary.squarespace.com/blog/zu8rld1d8w6sn0ez3szhw46g2n44fq/12/22/2022
// Profiles, joinery, textile patterns and the leafy outlook are original
// approximations. No photographic texture is embedded or downloaded.

const plaster='#f1f3f1',oak='#846043',walnut='#764d36',darkWood='#673b31';
const metal='#424544',frame='#c4c5ba',blue='#8eb5bd';

function painter(width,height,draw){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const c=canvas.getContext('2d');draw(c,width,height);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function randomSeed(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function woodMap(){
  const map=painter(512,256,(c,w,h)=>{
    const random=randomSeed(7193),colors=['#bd8b54','#c99a60','#bc8b57','#c39259','#c69b69','#caa473','#bf9667'];
    c.fillStyle='#966f46';c.fillRect(0,0,w,h);
    for(let j=0;j<16;j++)for(let k=-1;k<4;k++){
      const x=k*144+(j*41)%144,y=j*16;
      c.fillStyle=colors[Math.floor(random()*colors.length)];c.fillRect(x+.7,y+.8,143.3,15.2);
      for(let l=0;l<5;l++){
        const yy=y+1+random()*14;c.strokeStyle=l%2?'rgba(112,70,37,.16)':'rgba(235,202,148,.21)';c.lineWidth=.52;
        c.beginPath();c.moveTo(x+1,yy);c.bezierCurveTo(x+44,yy-2.4,x+79,yy+1.8,x+140,yy-.3);c.stroke();
      }
    }
  });
  map.wrapS=T.RepeatWrapping;map.wrapT=T.RepeatWrapping;map.repeat.set(3.0,3.8);return map;
}

function carpetMap(){
  return painter(600,864,(c,w,h)=>{
    c.fillStyle='#a64535';c.fillRect(0,0,w,h);
    for(const [n,line,color] of [[4,6,'#dad0ad'],[10,5,'#66434a'],[17,5,'#c29976'],[32,23,'#334c59'],[48,6,'#d5b589'],[55,4,'#463f44'],[63,7,'#b96649']]){
      c.strokeStyle=color;c.lineWidth=line;c.strokeRect(n,n,w-2*n,h-2*n);
    }
    function flower(x,y,r,angle,colors){
      c.save();c.translate(x,y);c.rotate(angle);
      for(let k=0;k<8;k++){
        c.rotate(Math.PI/4);c.fillStyle=colors[k%2];c.beginPath();c.ellipse(0,-r*.58,r*.18,r*.37,0,0,Math.PI*2);c.fill();
      }
      c.fillStyle='#dbbc81';c.beginPath();c.arc(0,0,r*.23,0,Math.PI*2);c.fill();c.restore();
    }
    for(const x of [32,w-32])for(let j=0;j<29;j++)flower(x,31+j*(h-62)/28,8,j*.3,['#c79b67','#cb7866']);
    for(const y of [32,h-32])for(let j=1;j<19;j++)flower(32+j*(w-64)/19,y,8,j*.4,['#e0c79b','#b57564']);
    for(let row=0;row<12;row++)for(let col=0;col<8;col++){
      const x=78+col*62+(row%2)*19,y=82+row*63;if(x>w-72)continue;
      const a=-.7+((row+col)%3)*.55;
      c.strokeStyle='#c9ab74';c.lineWidth=2.2;c.beginPath();c.moveTo(x-17,y+21);c.quadraticCurveTo(x+17,y+15,x+5,y-16);c.stroke();
      c.save();c.translate(x-10,y+17);c.rotate(-.8);c.fillStyle='#657a63';c.fillRect(-5,-2,10,4);c.restore();
      flower(x,y,(row+col)%3===0?16:11,a,(row+col)%2?['#ddd0a1','#466576']:['#dbba91','#6b482f']);
    }
    // Finer curling vines interlock the larger rosettes, with a dense dark
    // guard border just inside the central field.
    c.lineWidth=1.15;
    for(let j=0;j<20;j++)for(let i=0;i<13;i++){
      const x=72+i*36+(j%2)*13,y=72+j*37;if(x>w-70||y>h-69)continue;
      c.strokeStyle=(i+j)%2?'#9e865f':'#954f41';c.beginPath();c.moveTo(x-10,y+13);
      c.bezierCurveTo(x+21,y+3,x+6,y-7,x-10,y-12);c.stroke();
      c.save();c.translate(x+3,y+1);c.rotate(i%2?.7:-.4);c.fillStyle=(i+j)%3?'#b99b72':'#68766a';
      c.fillRect(0,0,5,2.3);c.restore();
      if((i+j)%3===0)flower(x+3,y-7,4.8,j*.75,['#dac09b','#776e51']);
    }
    const random=randomSeed(7249);
    for(let i=0;i<9000;i++){
      c.fillStyle=i%2?'rgba(241,218,182,.092)':'rgba(53,34,35,.08)';c.fillRect(random()*w,random()*h,2,.9);
    }
  });
}

function outlookMap(){
  return painter(1024,384,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#c8e0e5');grad.addColorStop(.65,'#d4e3cb');grad.addColorStop(1,'#b0bd8b');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    const random=randomSeed(902);
    // Layers of continuous value noise suggest the many small leaves beyond
    // the panes. A tree is never repeated as a circular decal in each light.
    const layers=[8,19,43,107,229].map(n=>{
      const m=Math.ceil(n*h/w)+2,grid=new Float32Array((n+2)*m);
      for(let i=0;i<grid.length;i++)grid[i]=random();
      return (u,v)=>{
        const px=u*n,py=v*(m-2),x=Math.floor(px),y=Math.floor(py);
        const t=px-x,s=py-y,k=y*(n+2)+x;
        return (grid[k]*(1-t)+grid[k+1]*t)*(1-s)+(grid[k+n+2]*(1-t)+grid[k+n+3]*t)*s;
      };
    });
    const pixels=c.createImageData(w,h);
    if(pixels?.data){
      for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
        const x=xx/w,y=yy/h,k=(yy*w+xx)*4,a=layers[0](x,y),b=layers[1](x,y),e=layers[2](x,y);
        const f=layers[3](x,y),g=layers[4](x,y),tone=.39*a+.27*b+.17*e+.11*f+.06*g;
        const mask=Math.max(0,Math.min(1,(y-.11+(tone-.52)*2.4+(f-.49)*.35)*7));
        const leaf=Math.max(0,Math.min(1,(tone-.28)*2.0+(g-.5)*.45));
        const rgb=[213*(1-mask)+(54+122*leaf)*mask,228*(1-mask)+(83+110*leaf)*mask,227*(1-mask)+(55+93*leaf)*mask];
        for(let n=0;n<3;n++)pixels.data[k+n]=rgb[n];pixels.data[k+3]=255;
      }
      c.putImageData(pixels,0,0);
    }
    for(let i=0;i<13;i++){
      const x=22+i*82+random()*39,split=125+random()*110;
      c.strokeStyle='rgba(69,81,63,.57)';c.lineWidth=1.4+random()*2.5;
      c.beginPath();c.moveTo(x,h);c.quadraticCurveTo(x-12,split+35,x+8,split-46);c.stroke();
      for(const sign of [-1,1]){
        c.lineWidth=1.1;c.beginPath();c.moveTo(x-4,split+13);c.quadraticCurveTo(x+sign*21,split,x+sign*36,split-28-random()*25);c.stroke();
      }
    }
    c.fillStyle='rgba(237,243,222,.11)';c.fillRect(0,0,w,h);
  });
}

function panelMesh(group,panels,material,name){
  const pos=[],uv=[];
  for(const panel of panels){
    const corners=panel.points,[u,v,U,V]=panel.uv||[0,0,1,1];
    for(const [index,s,t] of [[0,u,v],[1,U,v],[2,U,V],[0,u,v],[2,U,V],[3,u,V]]){
      pos.push(...corners[index]);uv.push(s,t);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  material.side=T.DoubleSide;const m=new T.Mesh(g,material);m.name=name;group.add(m);return m;
}
function carpet(group,x,z,w,d,map,name){
  return panelMesh(group,[{points:[[x-w/2,.014,z+d/2],[x+w/2,.014,z+d/2],[x+w/2,.014,z-d/2],[x-w/2,.014,z-d/2]]}],
    new T.MeshLambertMaterial({map}),name);
}
function faceBox(b,x,y,z,width,height,depth,angle,color){
  b.box(x,y,z,width,height,depth,color,angle);
}

function parlor(group,b,p){
  const W=p.width/2,D=p.depth/2,H=p.height,solids=[],panes=[],plasterFaces=[],hood=[];
  function solid(x,z,w,d){solids.push([x-w/2,z-d/2,x+w/2,z+d/2]);}
  function addFloor(){
    const map=woodMap();
    panelMesh(group,[{points:[[-W,0,D],[W,0,D],[W,0,-D],[-W,0,-D]]}],new T.MeshLambertMaterial({map}),'Pomeroy · hardwood floor');
    carpet(group,0,-.31,W*.77,D*1.14,carpetMap(),'Pomeroy · original floral rug');
  }

  // Apertures use a continuous original tree view across adjacent casements.
  function windowUnit(a,e,base,head,parts,start,end){
    const len=Math.hypot(e[0]-a[0],e[1]-a[1]),dx=(e[0]-a[0])/len,dz=(e[1]-a[1])/len,angle=Math.atan2(-dz,dx);
    const at=(t,y,n=0)=>[a[0]+t*dx-n*dz,y,a[1]+t*dz+n*dx];
    function bar(l,r,y,h,depth,color,n=.04){
      const q=at((l+r)/2,y+h/2,n);faceBox(b,q[0],q[1],q[2],r-l,h,depth,angle,color);
    }
    panes.push({points:[at(0,base),at(len,base),at(len,head),at(0,head)],uv:[start,0,end,1]});
    const transom=base+(head-base)*.69;
    for(let k=0;k<=parts;k++){
      const t=len*k/parts;bar(t-.044,t+.044,base,head-base,.09,frame,.055);
      if(k<parts){
        const mid=t+len/(parts*2);bar(mid-.012,mid+.012,base+.025,head-base-.05,.033,metal,.058);
      }
    }
    for(let i=1;i<8;i++){
      const y=base+(head-base)*i/8;
      if(Math.abs(y-transom)>.10)bar(0,len,y,.018,.033,metal,.056);
    }
    bar(-.035,len+.035,transom-.061,.122,.09,frame,.067);
    bar(-.045,len+.045,base-.076,.105,.16,'#bec1b4',.065);
    bar(-.04,len+.04,head-.016,.093,.10,frame,.045);
  }

  addFloor();b.box(0,H+.045,0,p.width,.09,p.depth,'#f4f3ee');
  b.box(W,H/2,0,.11,H,p.depth,plaster);
  const frontWall=-D+.78,archOffset=W*.725,archW=W*.337;
  // Recessed arched corners on either side of the fireplace are painted blue.
  b.box(0,H/2,-D,p.width,H,.10,blue);
  const leftOuter=archOffset+archW/2,leftInner=archOffset-archW/2;
  b.box(0,H/2,frontWall,2*leftInner,H,.11,plaster);
  solid(0,(frontWall-D)/2,2*leftInner,D+frontWall+.11);
  const spring=H*.613,crown=H*.685;
  for(const s of [-1,1]){
    const x=s*archOffset,outer=(W+leftOuter)/2;
    b.box(s*outer,H/2,frontWall,W-leftOuter,H,.11,plaster);
    solid(s*outer,(frontWall-D)/2,W-leftOuter,D+frontWall+.11);
    for(const q of [-1,1])b.box(x+q*archW/2,spring/2,(-D+frontWall)/2,.10,spring,D+frontWall+.06,blue);
    for(let i=0;i<12;i++){
      const a=i/12,j=(i+1)/12,x0=x+archW*(a-.5),x1=x+archW*(j-.5);
      const y0=spring+(crown-spring)*Math.sin(Math.PI*a),y1=spring+(crown-spring)*Math.sin(Math.PI*j);
      plasterFaces.push({points:[[x0,y0,frontWall+.065],[x1,y1,frontWall+.065],[x1,H,frontWall+.065],[x0,H,frontWall+.065]]});
      plasterFaces.push({points:[[x0,y0,frontWall+.065],[x1,y1,frontWall+.065],[x1,y1,-D+.045],[x0,y0,-D+.045]]});
    }
    const wf=archW*.64;
    windowUnit([x-wf/2,-D+.068],[x+wf/2,-D+.068],.51,H*.647,2,s<0?.08:.60,s<0?.28:.81);
    const cx=s*W*.355,width=W*.185;
    windowUnit([cx-width/2,frontWall+.068],[cx+width/2,frontWall+.068],.51,H*.69,2,s<0?.29:.47,s<0?.46:.65);
    b.box(cx,.265,frontWall+.17,width+.13,.45,.21,'#cbccbe');
    for(let k=0;k<17;k++)b.box(cx+width*(k/17-.47),.26,frontWall+.286,.018,.19,.014,'#95978b');
  }
  panelMesh(group,plasterFaces,new T.MeshLambertMaterial({color:plaster}),'Pomeroy · arched reveals');
  // Opposite the bookcase the wide bay has angled ends and a continuous sill.
  const bx=-W+.51,bayL=D*.58,bayH=H*.72,base=.54;
  for(const s of [-1,1]){
    b.box(bx,H/2,s*(D+bayL)/2,.13,H,D-bayL,plaster);
    b.box(bx+.05,.065,s*(D+bayL)/2,.11,.13,D-bayL,'#86918b');
  }
  b.box(bx,(bayH+H)/2,0,.13,H-bayH,2*bayL,plaster);
  const face=[[-W+.115,-bayL+.43],[-W+.115,bayL-.43]];
  windowUnit([bx,bayL],face[1],base,bayH,1,.01,.14);
  windowUnit(face[1],face[0],base,bayH,4,.14,.80);
  windowUnit(face[0],[bx,-bayL],base,bayH,1,.80,.98);
  b.box(-W+.26,base/2,0,.50,base,bayL*2,plaster);
  b.box(bx+.01,base-.02,0,.23,.13,bayL*2,'#a79b81');
  for(let k=0;k<38;k++)b.box(bx+.026,.23,bayL*2*(k/38-.487),.055,.16,.024,'#8d9184');
  solid(-W+.28,0,.56,p.depth);
  panelMesh(group,panes,new T.MeshBasicMaterial({map:outlookMap()}),'Pomeroy · divided-light casements');

  // The common doorway stays aligned to the simulator hall. The stepped,
  // round-headed dark wooden surround is visible in the architect's side view.
  const doorH=2.35;
  for(const s of [-1,1]){
    const w=W-doorHalf;b.box(s*(doorHalf+w/2),H/2,D,w,H,.10,plaster);
    b.box(s*(doorHalf+w/2),.068,D-.065,w,.136,.055,'#89928d');
    for(let j=0;j<3;j++)b.box(s*(doorHalf+.048+j*.063),doorH/2,D-.068-j*.018,.07,doorH,.13,darkWood);
  }
  b.box(0,(H+doorH)/2,D,2*doorHalf,H-doorH,.10,plaster);
  b.box(0,doorH,D-.09,2*doorHalf+.49,.21,.18,darkWood);
  for(let j=0;j<16;j++){
    const a=j*Math.PI/16,e=(j+1)*Math.PI/16,r=doorHalf+.115,mid=(a+e)/2;
    const y=doorH+.08+.45*Math.sin(mid),xx=r*Math.cos(mid);
    b.box(xx,y,D-.082,r*Math.PI/16+.047,.095,.17,walnut,0,0,-.48*Math.cos(mid));
  }

  function beamZ(x,z0,y0,z1,y1,w,h,color){
    const dz=z1-z0,dy=y1-y0;b.box(x,(y0+y1)/2,(z0+z1)/2,w,h,Math.hypot(dy,dz),color,0,-Math.atan2(dy,dz));
  }
  const tie=H*.735;
  for(const s of [-1,1]){
    const x=s*W*.37,z0=-D+.72,z1=D-.13,mid=(z0+z1)/2;
    b.box(x,tie,mid,.21,.29,z1-z0,walnut);
    for(const dir of [-1,1]){
      const end=dir<0?z0:z1,quarter=(mid+end)/2;
      beamZ(x,end,tie+.10,mid,H-.09,.155,.195,oak);
      beamZ(x,quarter,tie+.12,mid,H-.14,.13,.15,walnut);
      b.box(x,tie+(H-tie)*.26,quarter,.127,(H-tie)*.52,.115,walnut);
      b.box(x,tie+.17,end,.30,.66,.15,'#64422f');
      for(let k=0;k<4;k++)b.box(x,tie-.23-k*.058,end-dir*(.21-k*.041),.30,.065,.33-k*.063,'#65442c');
      for(const side of [-1,1]){
        b.box(x+side*.113,tie+.015,end-dir*.14,.025,.37,.13,'#47433a');
        for(const h of [-.09,.10])b.round(x+side*.144,tie+h,end-dir*.14,.045,.023,.045,'#363630',0,0,Math.PI/2);
      }
    }
    b.box(x,(tie+H)/2,mid,.17,H-tie,.14,walnut);
    for(const z of [z0,(z0*3+z1)/4,mid,(z0+z1*3)/4,z1])b.box(x,tie-.132,z,.235,.064,.12,'#493b30');
  }
  for(const z of [-D+.62,-D*.41,0,D*.44,D-.13])b.box(0,H-.078,z,p.width,.154,.13,walnut);
  for(const x of [-W+.50,-W*.37,0,W*.37,W-.09])b.box(x,H-.07,0,.12,.14,p.depth,walnut);
  for(const s of [-1,1])for(const z of [-D*.52,D*.32]){
    b.round(s*W*.70,H-.11,z,.18,.16,.18,'#dddcd1');b.round(s*W*.70,H-.2,z,.145,.032,.145,'#faf5db');
  }

  function sconce(x,y,z,angle){
    const dx=Math.sin(angle),dz=Math.cos(angle);
    faceBox(b,x,y,z,.105,.60,.05,angle,'#514b42');
    faceBox(b,x+dx*.069,y+.012,z+dz*.069,.205,.292,.137,angle,'#f1ddb1');
    faceBox(b,x+dx*.069,y-.153,z+dz*.069,.21,.021,.145,angle,'#8e7d60');
  }
  for(const s of [-1,1]){
    sconce(s*W*.215,H*.405,frontWall+.098,0);
    sconce(s*W*.60,H*.43,D-.075,Math.PI);
  }
  sconce(bx+.09,H*.43,D*.68,Math.PI/2);sconce(W-.07,H*.43,-D*.54,-Math.PI/2);

  // The hearth hood is a tapering wooden enclosure with a recessed front
  // field. The lower horizontal mantel is deeper than its two upright jambs.
  const hz=frontWall+.12,hwidth=W*.276,ledge=H*.286,hoodTop=H*.524;
  b.box(0,.04,hz+.53,hwidth+.54,.08,.98,'#a17159');
  b.box(0,ledge*.44,hz+.26,hwidth*.83,ledge*.87,.12,'#373331');
  for(const s of [-1,1])b.box(s*hwidth*.464,ledge*.45,hz+.39,hwidth*.105,ledge*.89,.53,darkWood);
  b.box(0,ledge-.19,hz+.40,hwidth,.37,.55,darkWood);
  b.box(0,ledge-.014,hz+.43,hwidth+.14,.115,.68,'#965e47');
  const low=hwidth*.51,top=hwidth*.315,near=hz+.72,far=hz+.32;
  hood.push({points:[[-low,ledge+.046,near],[low,ledge+.046,near],[top,hoodTop,far],[-top,hoodTop,far]]});
  for(const s of [-1,1])hood.push({points:[[s*low,ledge+.046,hz],[s*low,ledge+.046,near],[s*top,hoodTop,far],[s*top,hoodTop,hz]]});
  const casing=painter(256,384,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,h),random=randomSeed(4337);
    gradient.addColorStop(0,'#8f583f');gradient.addColorStop(.5,'#a26e51');gradient.addColorStop(1,'#85563f');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    for(let i=0;i<320;i++){
      const x=random()*w,drift=random()*5;c.strokeStyle=i%2?'rgba(69,40,26,.19)':'rgba(215,156,110,.19)';c.lineWidth=.45+random()*.7;
      c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+drift,h*.3,x-drift*1.2,h*.7,x+drift*.45,h);c.stroke();
    }
  });
  panelMesh(group,hood,new T.MeshLambertMaterial({map:casing}),'Pomeroy · tapered wooden fire hood');
  for(const s of [-1,1]){
    const start=new T.Vector3(s*(low-.10),ledge+.13,near+.015),end=new T.Vector3(s*(top-.105),hoodTop-.09,far+.015);
    const v=end.clone().sub(start),center=start.clone().lerp(end,.5),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()),e=new T.Euler().setFromQuaternion(q,'YXZ');
    b.box(center.x,center.y,center.z,.055,v.length(),.05,'#7c503e',e.y,e.x,e.z);
  }
  b.box(0,hoodTop+.015,far-.12,top*2+.10,.11,.40,'#925f49');
  b.box(0,ledge*.69,hz+.374,hwidth*.72,.037,.052,'#b3955e');
  for(const s of [-1,1]){
    b.round(s*hwidth*.29,.24,hz+.48,.036,.39,.036,'#b29a66');
    b.round(s*hwidth*.29,.446,hz+.48,.062,.062,.062,'#c3a567');
  }
  solid(0,hz+.49,hwidth+.55,1.00);

  // The photographs show opposing charcoal sofas, gold easy chairs, dark tub
  // chairs at study tables, and a low rectangular table in front of the hearth.
  // Rounded upholstery is merged into one mesh so the fabric edges remain
  // readable in the phone renderer as well.
  const cushionPos=[],cushionColors=[];
  function upholstered(x,y,z,w,h,d,yaw,color){
    const radius=Math.min(.10,w*.13,d*.18,h*.34),rim=Math.min(.029,radius*.41);
    const stations=[[-1,-1,Math.PI],[1,-1,-Math.PI/2],[1,1,0],[-1,1,Math.PI/2]];
    const cs=Math.cos(yaw),sn=Math.sin(yaw),tone=new T.Color(color);
    function ring(drop,at){
      const points=[];
      for(const [xx,zz,a] of stations)for(let j=0;j<3;j++){
        const u=xx*(w/2-radius)+Math.cos(a+j*Math.PI/4)*(radius-drop);
        const v=zz*(d/2-radius)+Math.sin(a+j*Math.PI/4)*(radius-drop);
        points.push([x+u*cs+v*sn,at,z-u*sn+v*cs]);
      }
      return points;
    }
    const rim0=ring(0,y-h/2),rim2=ring(0,y+h/2-rim),rim3=ring(rim,y+h/2);
    const tri=(a,e,f)=>{cushionPos.push(...a,...e,...f);for(let k=0;k<3;k++)cushionColors.push(tone.r,tone.g,tone.b);};
    for(let i=0;i<rim0.length;i++){
      const j=(i+1)%rim0.length;
      for(const [lo,hi] of [[rim0,rim2],[rim2,rim3]]){tri(lo[i],hi[i],hi[j]);tri(lo[i],hi[j],lo[j]);}
      tri([x,y+h/2,z],rim3[j],rim3[i]);
    }
  }
  const printed=[];
  function sitting(x,z,yaw,width,seats,gold=false,high=false){
    const cs=Math.cos(yaw),sn=Math.sin(yaw),depth=seats>1?.92:.79;
    const at=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs];
    function soft(u,y,v,w,h,d,col){const a=at(u,v);upholstered(a[0],y,a[1],w,h,d,yaw,col);}
    const tone=gold?'#b18f56':seats>1?'#525759':'#55585a';
    const backH=high?.65:seats>1?.45:.46,armW=seats>1?.12:.084;
    soft(0,.265,0,width,.32,depth,tone);
    soft(0,.51,-depth*.39,width-.06,.47,.19,gold?'#a17f50':'#484b4c');
    for(let k=0;k<seats;k++){
      const pitch=(width-2*armW-.025)/seats,u=(k+.5-seats/2)*pitch;
      soft(u,.47,.07,pitch-.019,.14,depth-.24,tone);
      soft(u,.495+backH/2,-depth*.31,pitch-.026,backH,.16,gold?'#c7a063':tone);
      if(gold){
        const left=at(u-pitch*.45,-depth*.31+.085),right=at(u+pitch*.45,-depth*.31+.085);
        printed.push({points:[[left[0],.505,left[1]],[right[0],.505,right[1]],[right[0],.487+backH,right[1]],[left[0],.487+backH,left[1]]]});
      }
    }
    for(const s of [-1,1]){
      soft(s*(width/2-armW/2),.50,-.014,armW,.37,depth*.94,tone);
      for(const t of [-1,1]){
        const a=at(s*(width/2-.13),t*(depth/2-.12));b.box(a[0],.084,a[1],.074,.16,.080,'#594538',yaw);
      }
    }
    if(seats>1){
      const u=-width*.255,shade=cs+sn>0?'#ba9d66':'#c2bdac';
      const pad=at(u,-depth*.08);upholstered(pad[0],.694,pad[1],.43,.35,.16,yaw+.23,shade);
    }
    const ex=Math.abs(cs)*width+Math.abs(sn)*depth,ez=Math.abs(sn)*width+Math.abs(cs)*depth;
    solid(x,z,ex,ez);
  }
  sitting(-W*.263,.09,Math.PI/2,3.31,3);sitting(W*.263,.09,-Math.PI/2,3.31,3);
  sitting(-W*.173,-D*.57,.18,.74,1,true,true);sitting(W*.173,-D*.57,-.18,.74,1,true,true);
  if(printed.length){
    const map=painter(128,128,(c,w,h)=>{
      c.fillStyle='#b99a67';c.fillRect(0,0,w,h);
      for(let j=-1;j<8;j++)for(let k=-1;k<8;k++){
        const x=k*18+(j%2)*8,y=j*18;c.strokeStyle='#816b49';c.lineWidth=1.2;
        c.beginPath();c.moveTo(x,y+7);c.quadraticCurveTo(x+12,y-5,x+9,y+7);c.quadraticCurveTo(x+4,y+13,x+1,y+9);c.stroke();
        c.fillStyle='#dbc59a';c.beginPath();c.arc(x+5,y+7,1.75,0,Math.PI*2);c.fill();
      }
    });
    panelMesh(group,printed,new T.MeshLambertMaterial({map}),'Pomeroy · patterned gold upholstery');
  }
  const coffeeW=1.08,coffeeD=1.55;
  b.box(0,.39,.08,coffeeW,.095,coffeeD,'#936c4d');
  for(const sx of [-1,1])for(const sz of [-1,1])b.box(sx*.43,.19,.08+sz*.66,.08,.38,.08,darkWood);
  b.round(0,.457,.08,.27,.045,.27,'#aa9c76');solid(0,.08,coffeeW,coffeeD);

  function studyTable(x,z,circular){
    const width=circular?1.10:1.48,depth=circular?1.10:.83;
    if(circular)b.round(x,.754,z,width,.066,depth,'#91694d');else b.box(x,.754,z,width,.068,depth,'#987357');
    if(circular){
      b.round(x,.375,z,.092,.74,.092,'#514d46');b.round(x,.035,z,.53,.070,.53,'#4f4d47');
    }else{
      for(const s of [-1,1])for(const t of [-1,1])b.box(x+s*(width/2-.07),.376,z+t*(depth/2-.07),.052,.75,.052,'#494945');
    }
    solid(x,z,width,depth);
    for(const s of [-1,1]){
      const cz=z+s*(depth/2+.34);
      sitting(x,cz,s===1?Math.PI:0,.62,1);
    }
  }
  // The wool and graphite mats around each study group are separate from the
  // large patterned carpet in the middle.
  for(const s of [-1,1]){
    const x=s*W*.645,z=D*.22;
    b.box(x,.008,z,2.69,.012,2.88,'#89887c');
    studyTable(x,z,false);
  }
  studyTable(-W*.685,-D*.48,true);
  solids.push(grandPiano(b,W*.704,-D+.92,Math.PI*.5));

  // A long bookcase stands along the wall opposite the bay. Individual
  // wood-fronted radiator grilles sit below the shelves in both source views.
  const shelfLength=D*.90,bookX=W-.28,bookZ=.45,rng=randomSeed(2195);
  b.box(W-.088,1.0,bookZ,.092,1.98,shelfLength,'#744a37');
  for(const y of [.42,.94,1.44,1.93])b.box(bookX,y,bookZ,.44,.066,shelfLength+.07,'#945e43');
  b.box(bookX,2.005,bookZ,.48,.09,shelfLength+.13,'#9b694c');
  b.box(bookX,.20,bookZ,.45,.40,shelfLength,'#88583f');
  for(let bay=0;bay<=4;bay++){
    const a=bookZ-shelfLength/2+bay*shelfLength/4;
    b.box(bookX,1.17,a,.43,1.52,.062,'#935e45');
    if(bay===4)break;
    const span=shelfLength/4;
    b.box(W-.515,.21,a+span/2,.02,.25,span-.18,'#685242');
    for(let j=0;j<14;j++)b.box(W-.532,.21,a+.12+j*(span-.24)/13,.022,.244,.018,'#957354');
    for(let row=0;row<3;row++){
      let cur=a+.067;const stop=a+span-.073-(bay+row)%3*.13;
      while(cur<stop-.042){
        const thick=Math.min(stop-cur,.032+rng()*.056),h=.22+rng()*.15;
        const col=['#76504b','#ab6059','#a69474','#586c72','#ab9e7d','#b59869','#715645'][Math.floor(rng()*7)];
        // Adjacent books conceal each other's broad faces. Only the spine and
        // top are submitted; the dark wood backing fills the thin gaps.
        const bx=W-.454-rng()*.032,by=.457+row*.505,end=cur+thick-.004,tint=new T.Color(col);
        const faces=[[[bx,by,cur],[bx,by,end],[bx,by+h,end],[bx,by+h,cur]],
          [[bx,by+h,cur],[bx,by+h,end],[bx+.26,by+h,end],[bx+.26,by+h,cur]]];
        for(const f of faces)for(const k of [0,1,2,0,2,3]){
          cushionPos.push(...f[k]);cushionColors.push(tint.r,tint.g,tint.b);
        }
        cur+=thick;
      }
    }
  }
  solid(bookX,bookZ,.54,shelfLength+.14);
  const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(cushionPos,3));
  cg.setAttribute('color',new T.Float32BufferAttribute(cushionColors,3));cg.computeVertexNormals();
  const upholstery=new T.Mesh(cg,new T.MeshLambertMaterial({vertexColors:true}));upholstery.name='Pomeroy · upholstered lounge seating';group.add(upholstery);

  // Reflected daylight from the large bay lights the timber and plaster.
  const light=new T.PointLight('#e9f1f1',2.15,Math.max(11,W*1.7),0);light.position.set(-W*.52,H*.64,-.48);group.add(light);
  return solids;
}

export function buildQuadParlor(group,b,p,room){
  return room.id==='pomeroy-hall-living-room'?parlor(group,b,p):null;
}
