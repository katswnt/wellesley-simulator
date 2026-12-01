import {beebeBedroomId,furnishBeebeBedroom} from './beebe-bedroom.js';
import * as T from './vendor/three.module.min.js';
import {roomBuilder,profileFor} from './indoor-kit.js';
import {createRoomDoor} from './indoor-doors.js';
import {furnishResidence} from './residential-props.js';
import {furnishAcademic} from './academic-props.js';

const height=3.12,doorHeight=2.08;
const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const bounds=p=>[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];
const overlaps=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function inside([x,z],poly){
  let yes=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }
  return yes;
}
function crosses(a,b,c,d){
  const side=(x,y,p)=>(y[0]-x[0])*(p[1]-x[1])-(y[1]-x[1])*(p[0]-x[0]);
  return side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0;
}
function fitsRect(box,poly){
  const corners=rect(...box);
  return corners.every(p=>inside(p,poly))&&!poly.some((a,i)=>{
    const b=poly[(i+1)%poly.length];return corners.some((c,j)=>crosses(a,b,c,corners[(j+1)%4]));
  });
}

// The two wood and tile maps are original repeating material studies. DataTexture
// keeps them available to both renderers, including when no DOM canvas exists.
function finish(wood,carpet){
  const w=128,h=128,data=new Uint8Array(w*h*4);
  let seed=wood?73:317;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const timber=[[183,146,104],[192,157,115],[170,137,99],[186,151,110],[177,141,103]];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const row=Math.floor(y/16),joint=wood?(y%16===0||(x+row*29)%64===0):(x%64===0||y%64===0);
    const base=wood?timber[(row*3+Math.floor((x+row*29)/64))%5]:[181,176,156];
    const scatter=wood?Math.sin(y*.9+Math.sin(x/24))*.9+random()*3:random()*12-6;
    const light=carpet?(random()-.5)*16+Math.sin(x*2+y)*2:scatter-(joint?wood?12:10:0),j=(y*w+x)*4;
    for(let c=0;c<3;c++)data[j+c]=(carpet||base)[c]+light;data[j+3]=255;
  }
  const map=new T.DataTexture(data,w,h);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return new T.MeshLambertMaterial({map,side:T.DoubleSide});
}

function surface(group,poly,y,material,name,axis=[1,0]){
  if(poly.length<3)return;
  const pts=poly.map(([x,z])=>new T.Vector2(x,z)),triangles=T.ShapeUtils.triangulateShape(pts,[]);
  const pos=[],uv=[];
  for(const tri of triangles){
    for(const index of y===0?[tri[2],tri[1],tri[0]]:tri){
      const [x,z]=poly[index];pos.push(x,y,z);uv.push((x*axis[0]+z*axis[1])/3.1,(-x*axis[1]+z*axis[0])/1.55);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.name=name;group.add(mesh);
}

function edge(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),tx=dx/length,tz=dz/length;
  return {length,tx,tz,yaw:-Math.atan2(dz,dx),point:t=>[a[0]+t*tx,a[1]+t*tz]};
}
function along(b,run,l,r,y,h,thickness,color){
  if(r-l<.006)return;
  const [x,z]=run.point((l+r)/2);b.box(x,y,z,r-l,h,thickness,color,run.yaw);
}

// Original, unlocated view of trees beyond a fixed sash. One continuous strip
// serves every traced window on the floor and both graphics back ends.
function gardenGlass(){
  const W=384,H=144,pixels=new Uint8Array(W*H*4);let seed=901;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  function pixel(x,y,c){
    y=Math.floor(y);if(y<0||y>=H)return;
    const i=4*(y*W+((Math.floor(x)%W+W)%W));for(let k=0;k<3;k++)pixels[i+k]=c[k];pixels[i+3]=255;
  }
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const h=y/H,treeLine=.29+.039*Math.sin(2*Math.PI*x/W*2)+.024*Math.sin(2*Math.PI*x/W*5);
    const c=h>treeLine?mix([224,230,210],[155,191,211],Math.min(1,(h-.24)/.75)):
      h>treeLine-.07?[143,163,135]:mix([147,162,109],[205,207,164],h/.38);
    pixel(x,y,c.map(v=>v+rand()*2.4));
  }
  function disk(x,y,rx,ry,color){
    for(let yy=Math.floor(y-ry);yy<=y+ry;yy++){
      const cutoff=rx*Math.sqrt(Math.max(0,1-((yy-y)/ry)**2));
      for(let xx=Math.ceil(x-cutoff);xx<x+cutoff;xx++)pixel(xx,yy,color);
    }
  }
  function twig(x,y,X,Y,width,col){
    const steps=Math.ceil(Math.hypot(X-x,Y-y));for(let i=0;i<=steps;i++)disk(x+(X-x)*i/steps,y+(Y-y)*i/steps,width,width,col);
  }
  const colors=[[130,154,120],[104,137,112],[154,169,117],[120,144,111],[142,159,122]];
  for(let i=0;i<20;i++){
    const x=i*W/20+(rand()-.5)*18,y=19+rand()*14,tree=18+rand()*65,wide=7+tree*.13;
    twig(x,y,x+2,y+tree*.77,Math.max(.7,tree*.016),[117,121,95]);
    for(const k of [-1,1])twig(x+1,y+tree*.35,x+k*wide*.63,y+tree*.70,.7,[126,133,102]);
    for(let k=0;k<38;k++){
      const a=rand()*Math.PI*2,r=Math.sqrt(rand()),shade=colors[(i+Math.floor(rand()*3))%5];
      disk(x+Math.cos(a)*r*wide,y+tree*.77+Math.sin(a)*r*wide*1.15,3.1+rand()*4,3.5+rand()*4.3,shade);
    }
  }
  const map=new T.DataTexture(pixels,W,H);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearFilter;map.needsUpdate=true;
  return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}

function wallsAndWindows(group,walls,windows,halls,beebe){
  // Builders are spatially grouped so a corridor view can discard distant
  // portions of the floor. Each clipped shared wall is emitted exactly once.
  const buckets=new Map(),glazing=[],glassUV=[];
  const plaster=beebe?'#f0ebde':'#e2e2d9',baseboard=beebe?'#b9aa94':'#88745f';
  function builderAt(x,z){
    const key=Math.floor(x/9)+','+Math.floor(z/9);
    if(!buckets.has(key)){const g=new T.Group();g.name='Plan · walls and fixed joinery';group.add(g);buckets.set(key,roomBuilder(g));}
    return buckets.get(key);
  }
  function plain(b,r,a,end){
    along(b,r,a,end,height/2,height,.092,plaster);
    along(b,r,a,end,.079,.155,.113,baseboard);
    along(b,r,a,end,height-.077,.105,.109,'#e5dfd0');
  }
  function sash(b,r,a,end){
    const sill=.91,top=2.45;
    along(b,r,a,end,sill/2,sill,.092,plaster);along(b,r,a,end,(height+top)/2,height-top,.092,plaster);
    along(b,r,a,end,.079,.155,.113,baseboard);along(b,r,a,end,height-.077,.105,.109,'#e5dfd0');
    // Place glazing along the window segments of this illustrative study.
    // The daylight and greenery are illustrative rather than a claimed outlook.
    const direction=Math.abs(r.tx)>.15?Math.sign(r.tx):Math.sign(r.tz);
    for(const [d,y] of [[a,sill],[end,sill],[end,top],[a,sill],[end,top],[a,top]]){
      const [x,z]=r.point(d);glazing.push(x,y,z);glassUV.push((x*r.tx+z*r.tz)*direction/12.8,.02+.96*(y-sill)/(top-sill));
    }
    for(const t of [a+.036,end-.036])along(b,r,t-.035,t+.035,(top+sill)/2,top-sill,.121,'#e6e2d3');
    along(b,r,a-.025,end+.025,sill,.085,.169,'#bba78c');along(b,r,a,end,top,.084,.121,'#e7e4d9');
    along(b,r,a,end,sill+(top-sill)*.56,.041,.071,'#d9dccf');
    const bays=Math.max(1,Math.round((end-a)/.89));
    for(let k=1;k<bays;k++){const t=a+(end-a)*k/bays;along(b,r,t-.021,t+.021,(top+sill)/2,top-sill,.075,'#e2e1d3');}
  }
  for(const {a,b} of walls){
    const run=edge(a,b);if(run.length<.01)continue;
    const builder=builderAt(...mid(a,b)),apertures=[];
    for(const [u,v] of windows){
      const signed=p=>(p[0]-a[0])*(-run.tz)+(p[1]-a[1])*run.tx;
      if(Math.abs(signed(u))>.06||Math.abs(signed(v))>.06)continue;
      const dot=p=>(p[0]-a[0])*run.tx+(p[1]-a[1])*run.tz;
      const l=Math.max(0,Math.min(dot(u),dot(v))),r=Math.min(run.length,Math.max(dot(u),dot(v)));
      if(r-l>.16)apertures.push([l,r]);
    }
    apertures.sort((p,q)=>p[0]-q[0]);let from=0;
    for(const [l,r] of apertures){const start=Math.max(from,l);if(r<=start)continue;plain(builder,run,from,start);sash(builder,run,start,r);from=r;}
    plain(builder,run,from,run.length);
    // Painted dado and a timber rail on the circulation side of the partition.
    const m=mid(a,b);
    for(const side of [-1,1]){
      const nx=-run.tz*side,nz=run.tx*side;
      if(beebe||!halls.some(poly=>inside([m[0]+nx*.08,m[1]+nz*.08],poly))||apertures.length)continue;
      builder.box(m[0]+nx*.05,.54,m[1]+nz*.05,run.length,.76,.014,'#c0c5b6',run.yaw);
      builder.box(m[0]+nx*.055,.94,m[1]+nz*.055,run.length,.051,.030,'#9c8a70',run.yaw);
    }
  }
  if(glazing.length){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(glazing,3));g.setAttribute('uv',new T.Float32BufferAttribute(glassUV,2));
    const glass=new T.Mesh(g,gardenGlass());glass.name='Study · sash windows';group.add(glass);
  }
  return {builderAt,finish(){for(const b of buckets.values())b.finish();}};
}

function makeDoor(parent,portal){
  const [a,b]=portal.door,m=mid(a,b),angle=portal.swingSign*Math.PI*.49;
  function leaf(hinge,closedEnd,swing){return createRoomDoor(parent,{hinge,closedEnd,swing,open:false,height:doorHeight,color:'#946f50',panel:'#ae8d68'});}
  if(portal.leaves!==2)return leaf(a,b,angle);
  const pair=[leaf(a,m,angle),leaf(b,m,-angle)];
  const setOpen=value=>pair.forEach(d=>d.setOpen(value));
  return {get isOpen(){return pair[0].isOpen;},setOpen,
    near(x,z){return Math.hypot(x-m[0],z-m[1]);},
    blocks(x,z,r=.21){return pair.some(d=>d.blocks(x,z,r));},
    toggle(x,z,r=.21){const old=pair[0].isOpen;setOpen(!old);if(pair.some(d=>d.blocks(x,z,r))){setOpen(old);return false;}return true;}
  };
}

function doorLabels(group,portals,catalog){
  if(!portals.length||typeof document==='undefined')return;
  const cols=Math.min(4,portals.length),cw=320,ch=72,c=document.createElement('canvas');c.width=cw*cols;c.height=ch*Math.ceil(portals.length/cols);
  const ctx=c.getContext('2d');if(!ctx?.fillText)return;
  const pos=[],uv=[];
  portals.forEach((portal,n)=>{
    const {rooms,door:[a,b]}=portal,gx=n%cols*cw,gy=Math.floor(n/cols)*ch;
    const label=rooms.map(id=>{const r=catalog.get(id);return r?.number?'Room '+r.number:r?.name;}).filter(Boolean).join(' / ');
    if(!label)return;
    ctx.fillStyle='#36534c';ctx.fillRect(gx,gy,cw,ch);ctx.strokeStyle='#a9b39d';ctx.lineWidth=1.4;ctx.strokeRect(gx+4,gy+4,cw-8,ch-8);
    ctx.fillStyle='#fff4d9';ctx.font='600 31px Georgia,serif';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(label,gx+cw/2,gy+ch/2,cw-20);
    const run=edge(a,b),[mx,mz]=mid(a,b),half=Math.min(.46,run.length*.46),py=doorHeight+.20,ph=2*half*ch/cw;
    for(const side of [-1,1]){
      for(const [s,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const along=(s*2-1)*half*side,normal=.058*side;
        pos.push(mx+run.tx*along-run.tz*normal,py+(t-.5)*ph,mz+run.tz*along+run.tx*normal);
        uv.push((gx+.5+s*(cw-1))/c.width,1-(gy+.5+(1-t)*(ch-1))/c.height);
      }
    }
  });
  if(!pos.length)return;
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const faces=new T.Mesh(geometry,new T.MeshBasicMaterial({map,side:T.FrontSide}));faces.name='Plan · doorway signs';group.add(faces);
}

function roomFrame(room,portals){
  const entrance=room.door||portals[0]?.door||[room.outline[0],room.outline[1]],run=edge(...entrance),m=mid(...entrance);
  const side=inside([m[0]-.12*run.tz,m[1]+.12*run.tx],room.outline)?-1:1;
  const tx=run.tx*side,tz=run.tz*side;
  const project=([x,z])=>[x*tx+z*tz,-x*tz+z*tx];
  const [l,t,r,b]=bounds(room.outline.map(project)),cx=(l+r)/2,cz=(t+b)/2;
  const local=p=>{const [x,z]=project(p);return [x-cx,z-cz];};
  const world=([x,z])=>[(x+cx)*tx-(z+cz)*tz,(x+cx)*tz+(z+cz)*tx];
  return {local,world,axis:[tx,tz],yaw:-Math.atan2(tz,tx),width:r-l,depth:b-t};
}

function protectedThresholds(portals,frame){
  return portals.map(({door:[a,b]})=>{
    const r=edge(a,b),depth=Math.max(1.35,Math.min(2.2,r.length+.33));
    const points=[];
    for(const d of [-.28,r.length+.28])for(const h of [-depth,depth]){
      const p=r.point(d);points.push(frame.local([p[0]-r.tz*h,p[1]+r.tx*h]));
    }
    return bounds(points);
  });
}

// Existing furniture builders identify complete fixtures by their collision
// rectangles. Retain whole fixtures that fit the illustrated outline and keep
// clear of the moving door and its approach.
function furnish(group,room,record,portals,frame,beebe){
  const q=profileFor(record),poly=room.outline.map(frame.local),reserved=protectedThresholds(portals,frame),placed=[];
  q.width=Math.max(1,frame.width-.30);q.depth=Math.max(1,frame.depth-.30);
  const operations=[],batch=new T.Group();batch.name='Plan · '+record.name;const origin=frame.world([0,0]);
  batch.position.set(origin[0],0,origin[1]);batch.rotation.y=frame.yaw;group.add(batch);const builder=roomBuilder(batch);
  const capture={box:(...args)=>operations.push(['box',args]),round:(...args)=>operations.push(['round',args])};
  const residential=['bedroom','lounge','kitchen'].includes(q.kind);
  const solids=residential?furnishResidence(capture,q,record):furnishAcademic(capture,q,record);
  const fixtures=solids.map(box=>({box,parts:[]}));
  for(const operation of operations){
    const [,args]=operation,[x,,z]=args;let best=null,score=Infinity;
    for(const f of fixtures){
      const [l,t,r,b]=f.box,dx=Math.max(0,l-x,x-r),dz=Math.max(0,t-z,z-b);
      const gap=100*(dx*dx+dz*dz)+.001*(Math.abs(x-(l+r)/2)+Math.abs(z-(t+b)/2));
      if(gap<score){best=f;score=gap;}
    }
    if(best&&score<6)best.parts.push(operation);
  }
  function allowed(box){return fitsRect(box,poly)&&!reserved.some(r=>overlaps(r,box))&&!placed.some(r=>overlaps(r,box));}
  function withinFixture(f){
    // Include the physical extent of each primitive when deciding whether the
    // fixture may be retained near a notch or doorway, including chair backs.
    const limit=[...f.box];
    for(const [,args] of f.parts){
      const [x,,z,w,,d,,yaw=0]=args,c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
      const hw=(w*c+d*s)/2,hd=(w*s+d*c)/2;
      limit[0]=Math.min(limit[0],x-hw);limit[1]=Math.min(limit[1],z-hd);limit[2]=Math.max(limit[2],x+hw);limit[3]=Math.max(limit[3],z+hd);
    }
    return limit;
  }
  const beebeBedroom=beebe&&q.kind==='bedroom';
  for(const f of fixtures){
    // The Beebe vignette has its own resident-described desk, chair and drawer chest.
    // Keep the common bed and tall wardrobe meshes where they fit.
    if(beebeBedroom&&f.box[3]-f.box[1]<1.90&&!f.parts.some(([,a])=>a[4]>1.83))continue;
    if(!f.parts.length||!allowed(withinFixture(f)))continue;
    for(const [kind,args] of f.parts)builder[kind](...args);placed.push(f.box);
  }
  // An irregular/narrow footprint may reject a full standard arrangement.
  // Look for a real, unobstructed footprint at its perimeter for a compact
  // fixture; leave a small space empty when even that fixture will not fit.
  function compact(kind){
    const sizes={bed:[.93,2.04],counter:[1.32,.60],sofa:[1.58,.74],table:[.96,.56],television:[1.34,.44],desk:[1.06,1.00],chest:[.73,.43],radiator:[.78,.20]};
    const [width,depth]=sizes[kind],W=frame.width/2,D=frame.depth/2;let best=null,score=-Infinity;
    for(const turn of [0,1,2,3]){
      const w=turn%2?depth:width,d=turn%2?width:depth,a=turn*Math.PI/2,backX=-Math.sin(a),backZ=-Math.cos(a);
      const nx=Math.max(1,Math.ceil((2*W-w)/.31)),nz=Math.max(1,Math.ceil((2*D-d)/.31));
      for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
        const x=-W+w/2+.12+(2*W-w-.24)*i/nx,z=-D+d/2+.12+(2*D-d-.24)*j/nz;
        const box=[x-w/2,z-d/2,x+w/2,z+d/2];if(!allowed(box))continue;
        let bias=backX*x/Math.max(W,1)+backZ*z/Math.max(D,1)+.12*Math.abs(x)/W-.05*z/D;
        // In the illustrative Beebe bedroom the pedestal desk faces the entry.
        if(kind==='desk')bias+=(turn===0?.7:0)-Math.abs(x-.73)*.20;
        if(kind==='radiator'&&room.windows?.length){
          const wp=frame.world([x,z]);bias-=Math.min(...room.windows.map(([l,r])=>{const m=mid(l,r);return Math.hypot(wp[0]-m[0],wp[1]-m[1]);}));
        }
        if(bias>score){best={x,z,a,box};score=bias;}
      }
    }
    if(!best)return;
    const {x,z,a,box}=best,s=Math.sin(a),c=Math.cos(a);
    function piece(lx,y,lz,w,h,d,color){builder.box(x+c*lx+s*lz,y,z-s*lx+c*lz,w,h,d,color,a);}
    if(kind==='bed'){
      piece(0,.33,0,.92,.32,2.02,'#9f7957');piece(0,.56,0,.90,.18,1.99,'#e3daca');
      piece(0,.66,.23,.90,.055,1.43,'#789992');piece(0,.69,-.72,.66,.095,.40,'#f0e7d3');
    }else if(kind==='counter'){
      piece(0,.45,0,1.29,.90,.57,'#ad916f');piece(0,.93,0,1.32,.06,.60,'#c1c6b9');
      piece(-.23,.966,0,.42,.017,.37,'#88918c');piece(-.23,1.03,-.18,.035,.15,.035,'#818c87');
    }else if(kind==='sofa'){
      piece(0,.28,0,1.58,.39,.74,'#81958a');piece(0,.68,-.27,1.57,.55,.20,'#718980');
      for(const sign of [-1,1])piece(sign*.71,.49,0,.15,.27,.70,'#81958a');
    }else if(kind==='desk'||kind==='chest'){
      const honey='#b78c57',oak='#ae7e48',edge='#8c673f';
      if(kind==='desk'){
        piece(0,.76,-.21,1.06,.069,.55,honey);piece(-.33,.36,-.21,.31,.72,.51,oak);
        piece(.45,.36,-.21,.055,.72,.50,oak);piece(0,.65,-.43,.85,.15,.055,edge);
        for(let j=0;j<3;j++){piece(-.33,.17+j*.195,.055,.27,.17,.024,honey);piece(-.33,.20+j*.195,.075,.095,.019,.028,edge);}
        piece(.13,.45,.27,.40,.062,.38,honey);
        for(const dx of [-.15,.15])for(const dz of [-.14,.14])piece(.13+dx,.22,.27+dz,.032,.44,.032,oak);
        for(let j=-2;j<=2;j++)piece(.13+j*.071,.68,.449,.026,.43,.027,oak);
        piece(.13,.91,.449,.401,.078,.048,honey);
      }else{
        piece(0,.47,0,.69,.91,.40,oak);piece(0,.946,0,.73,.07,.43,honey);
        for(let j=0;j<4;j++){
          piece(0,.17+j*.201,.201,.63,.17,.023,honey);
          for(const dx of [-.17,.17])piece(dx,.19+j*.201,.212,.072,.023,.027,edge);
        }
      }
    }else if(kind==='radiator'){
      const iron='#8a918c',shade='#727b76';
      for(let j=0;j<9;j++){
        const dx=(j-4)*.077;piece(dx,.38,0,.052,.62,.15,iron);piece(dx,.64,.015,.066,.092,.164,iron);
      }
      for(const yy of [.14,.60])piece(0,yy,0,.75,.055,.079,shade);
      for(const dx of [-.24,.24])piece(dx,.055,0,.059,.11,.17,shade);
    }else if(kind==='television'){
      piece(0,.35,0,1.34,.65,.44,'#9a7759');piece(0,.71,0,.43,.055,.24,'#454b49');
      piece(0,1.18,-.055,1.14,.69,.053,'#414746');piece(0,1.18,-.022,1.07,.62,.014,'#56676d');
    }else{
      piece(0,.75,0,.96,.065,.56,'#ac8e69');for(const sign of [-1,1])piece(sign*.36,.36,0,.061,.72,.44,'#66695c');
    }
    placed.push(box);
  }
  if(q.kind==='bedroom'&&!fixtures.some(f=>placed.includes(f.box)&&f.box[3]-f.box[1]>1.90))compact('bed');
  if(beebeBedroom)for(const item of ['radiator','desk','chest'])compact(item);
  if(!placed.length)compact(q.kind==='kitchen'?'counter':q.kind==='lounge'?'sofa':'table');
  if(/\btv room\b/i.test(record.name))compact('television');
  if(placed.length)builder.finish();
  return placed.map(box=>{const polygon=rect(...box).map(frame.world);return {roomId:room.id,polygon,bounds:bounds(polygon)};});
}

export function buildFloorPlanMesh(group,{plan,catalog,portals,walls}){
  const beebe=plan.buildingId==='beebe-hall';
  const doors=new Map(),furniture=[],wood=finish(true),tile=finish(false),corridor=beebe?finish(false,[139,75,82]):tile,ceiling=new T.MeshLambertMaterial({color:'#e9e6da',side:T.DoubleSide});
  const floorSections=plan.hallFloorSections??plan.halls.map(outline=>({outline}));
  for(const {outline,carpet} of floorSections)
    surface(group,outline,0,carpet?finish(false,carpet):corridor,'Plan · corridor floor');
  for(const hall of plan.halls)surface(group,hall,height,ceiling,'Plan · corridor ceiling');
  const shell=wallsAndWindows(group,walls,plan.rooms.flatMap(r=>r.windows||[]),plan.halls,beebe);
  for(const portal of portals){
    const [a,b]=portal.door,r=edge(a,b),builder=shell.builderAt(...mid(a,b));
    along(builder,r,0,r.length,(doorHeight+height)/2,height-doorHeight,.092,beebe?'#f0ebde':'#e2e2d9');
    for(const end of [0,r.length])along(builder,r,end-.038,end+.038,doorHeight/2,doorHeight,.12,beebe?'#b9aa94':'#a08569');
    along(builder,r,-.04,r.length+.04,doorHeight+.032,.075,.12,beebe?'#b9aa94':'#a08569');
    doors.set(portal.id,makeDoor(group,portal));
  }
  doorLabels(group,portals,catalog);
  for(const room of plan.rooms){
    const links=portals.filter(p=>p.rooms.includes(room.id)),frame=roomFrame(room,links),record=catalog.get(room.id);
    surface(group,room.outline,0,record?.kind==='residence'?wood:tile,'Plan · '+(record?.name||room.id)+' floor',frame.axis);
    surface(group,room.outline,height,ceiling,'Plan · room ceiling');
    // A small number of flush ceiling lights give a sense of scale in each
    // room without adding physical barriers. The floor plans do not specify
    // historical light fixtures, so these fittings are deliberately simple.
    const outline=room.outline.map(frame.local),cols=Math.max(1,Math.floor(frame.width/3.5)),rows=Math.max(1,Math.floor(frame.depth/4));
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const x=frame.width*((i+.5)/cols-.5),z=frame.depth*((j+.5)/rows-.5);
      if(!fitsRect([x-.36,z-.25,x+.36,z+.25],outline))continue;
      const [wx,wz]=frame.world([x,z]),b=shell.builderAt(wx,wz);
      b.box(wx,height-.035,wz,.53,.066,.30,'#a4a495',frame.yaw);b.box(wx,height-.071,wz,.49,.020,.26,'#fff7da',frame.yaw);
    }
    if(room.id===beebeBedroomId)furniture.push(...furnishBeebeBedroom(group));
    else if(record)furniture.push(...furnish(group,room,record,links,frame,beebe));
  }
  shell.finish();
  return {doors,furniture,setDoor(id,open){doors.get(id)?.setOpen(open);}};
}
