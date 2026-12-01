import * as T from './vendor/three.module.min.js';
import {campusRoomKit} from './campus-room-kit.js';

function randomSequence(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

function texture(pixels,width,height,repeat=false){
  const result=new T.DataTexture(pixels,width,height);
  result.colorSpace=T.SRGBColorSpace;
  result.magFilter=T.LinearFilter;result.minFilter=T.LinearMipmapLinearFilter;
  result.generateMipmaps=true;
  if(repeat)result.wrapS=result.wrapT=T.RepeatWrapping;
  result.needsUpdate=true;
  return result;
}

// An original painted stand of trees continues around the corner panes. The
// published view shows trunks and undergrowth very close to the glazing.
function woodland(){
  const w=900,h=256,data=new Uint8Array(w*h*4),rand=randomSequence(52061);
  function pixel(x,y,r,g,b){const i=(y*w+x)*4;data[i]=r;data[i+1]=g;data[i+2]=b;data[i+3]=255;}
  function mark(x,y,rx,ry,ink){
    const bottom=Math.max(0,Math.floor(y-ry)),top=Math.min(h-1,Math.ceil(y+ry));
    for(let v=bottom;v<=top;v++){
      const span=rx*Math.sqrt(Math.max(0,1-((v-y)/ry)**2));
      for(let u=Math.max(0,Math.ceil(x-span));u<=Math.min(w-1,Math.floor(x+span));u++)pixel(u,v,...ink);
    }
  }
  function branch(x,y,dx,dy,r0,r1,ink){
    const n=Math.ceil(Math.hypot(dx,dy));
    for(let i=0;i<=n;i++){
      const t=i/n,rad=r0+(r1-r0)*t;mark(x+dx*t,y+dy*t,rad,rad,ink);
    }
  }
  function leaves(x,y,rx,ry,count,palette,scale){
    for(let i=0;i<count;i++){
      const a=rand()*Math.PI*2,r=Math.sqrt(rand()),size=(.45+rand())*scale;
      mark(x+Math.cos(a)*r*rx,y+Math.sin(a)*r*ry,size*1.32,size*.82,palette[Math.floor(rand()*palette.length)]);
    }
  }
  const far=[[121,150,109],[152,173,129],[158,181,135],[111,145,109],[174,189,143]];
  const mid=[[84,119,78],[109,142,85],[131,158,88],[146,171,94],[98,134,82],[167,185,107]];
  const close=[[79,101,67],[109,129,73],[97,122,72],[130,150,80],[156,169,93],[115,141,78]];
  for(let x=0;x<w;x++){
    const ground=39+6*Math.sin(x*.016),trail=11+5*Math.sin(x*.012);
    for(let y=0;y<h;y++){
      const n=rand()*11;
      if(y<trail)pixel(x,y,161+n,158+n,140+n);
      else if(y<ground)pixel(x,y,120+n,111+n,85+n);
      else {const k=Math.min(1,(y-ground)/160);pixel(x,y,155+54*k+n,176+46*k+n,143+72*k+n);}
    }
  }
  for(let i=0;i<62;i++)leaves(rand()*w,84+rand()*161,24+rand()*36,20+rand()*45,120,far,3.6);
  for(let i=0;i<39;i++){
    const x=rand()*w,y=26+rand()*19,lean=(rand()-.5)*42,top=160+rand()*160,rad=1.3+rand()*3.1;
    const tone=rand()*29;const bark=[100+tone,101+tone,80+tone];
    branch(x,y,lean,top,rad,rad*.55,bark);
    for(const s of [-1,1])branch(x+lean*.37,y+top*.37,s*(11+rand()*23),top*.33,rad*.66,.5,bark);
  }
  for(let i=0;i<64;i++)leaves(rand()*w,84+rand()*218,21+rand()*51,16+rand()*30,90,mid,2.3);
  for(const x of [37,171,321,461,605,752,865]){
    const lean=(rand()-.5)*35,base=12+rand()*17,rad=4+rand()*4;
    branch(x,base,lean,280,rad,rad*.48,[99,99,82]);
    branch(x-rad*.47,base,lean,280,rad*.32,rad*.16,[135,134,115]);
    for(let j=0;j<5;j++){
      const y=80+rand()*150,s=j%2?1:-1;
      branch(x+lean*(y-base)/280,y,s*(18+rand()*36),34+rand()*55,rad*.37,.55,[106,106,87]);
    }
  }
  for(let i=0;i<59;i++){
    const x=rand()*w,y=18+rand()*35,rx=10+rand()*26,ry=5+rand()*25;
    branch(x,y-7,3,ry,1.3,.5,[100,96,69]);
    leaves(x,y+ry*.54,rx,ry,110,close,1.55);
  }
  for(let i=0;i<29;i++)leaves(rand()*w,220+rand()*60,30,25,64,mid,2.15);
  return texture(data,w,h);
}

function windowCorner(group,k,trees){
  const {W,D,H,b}=k,positions=[],uv=[];
  const sections=[
    {a:[-W,D],c:[-W,-D],length:D*2,panels:5},
    {a:[-W,-D],c:[W,-D],length:W*2,panels:4}
  ];
  let offset=0;
  for(const {a,c,length,panels} of sections){
    const wallPoint=(t,y)=>[a[0]+(c[0]-a[0])*t,y,a[1]+(c[1]-a[1])*t];
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      positions.push(...wallPoint(u,.055+v*(H-.095)));uv.push((offset+u*length)/(2*W+2*D),v);
    }
    const alongX=a[1]===c[1],x=(a[0]+c[0])/2,z=(a[1]+c[1])/2;
    for(const y of [.058,H-.043])b.box(x,y,z,alongX?length:.102,.086,alongX?.102:length,'#303a36');
    for(let i=0;i<=panels;i++){
      const [mx,,mz]=wallPoint(i/panels,0);
      b.box(mx,H/2,mz,.061,H,.082,'#29332f');
    }
    offset+=length;
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,map:trees}));
  m.name='Wooded outlook through the two glass walls';group.add(m);
  b.box(-W+.10,H/2,-D+.10,.23,H,.24,'#d6b78c');
  for(const d of [.032,.09,.163])b.box(-W+d,H/2,-D+.222,.008,H,.006,'#c4a77f');
}

function carpet(group,k){
  const {W,D}=k,n=256,data=new Uint8Array(n*n*4),rand=randomSequence(7681);
  const fields=[8,18,48].map(size=>({size,values:Array.from({length:size*size},rand)}));
  function noise({size,values},u,v){
    const x=u*size,y=v*size,ix=Math.floor(x),iy=Math.floor(y),sx=x-ix,sy=y-iy;
    const at=(i,j)=>values[((iy+j)%size)*size+(ix+i)%size];
    return (at(0,0)*(1-sx)+at(1,0)*sx)*(1-sy)+(at(0,1)*(1-sx)+at(1,1)*sx)*sy;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,broad=noise(fields[0],u,v),mid=noise(fields[1],u,v),fine=noise(fields[2],u,v);
    const curl=Math.cos((mid*.52+broad*.28+v*3)*Math.PI*2),accent=Math.max(0,(curl-.30)*33);
    const fiber=(rand()-.5)*25+(fine-.5)*23;
    const l=25*(mid-.5)+fiber-accent,t=Math.min(1,Math.max(0,(broad-.36)*3));
    const tuft=(y%3===0?5:-3)+(x%7===0?-3:1);
    const stitch=Math.abs(mid-.52)<.035 && x%13<7 ? -19 : 0;
    data.set([178-23*t+l*.73+tuft+stitch,177-9*t+l*.73+tuft+stitch,163-2*t+l*.73+tuft+stitch,255],(y*n+x)*4);
  }
  const map=texture(data,n,n,true);map.repeat.set(W*.84,D*.85);
  const m=new T.Mesh(new T.PlaneGeometry(2*W,2*D),new T.MeshLambertMaterial({map}));
  m.rotation.x=-Math.PI/2;m.name='Mottled blue-green reception carpet';group.add(m);
}

// Horizontal rounded profiles produce the upholstered slipper seats, curved
// backs and broad sofa arms without adding a draw call for each cushion.
function furniture(group,k){
  const pos=[],uv=[],rgb=[],color=new T.Color(),{b}=k;
  function cushion(x,z,yaw,layers,tone){
    const f=k.faceOnWall(x,z,yaw),rings=[];
    for(const [y,width,depth,radius,shift=0] of layers){
      const ring=[],r=Math.min(radius,width/2,depth/2);
      for(let c=0;c<4;c++){
        const xSign=c===0||c===3?1:-1,zSign=c<2?1:-1;
        for(let j=0;j<4;j++){
          const a=(c+j/3)*Math.PI/2;
          ring.push(f(xSign*(width/2-r)+r*Math.cos(a),y,shift+zSign*(depth/2-r)+r*Math.sin(a)));
        }
      }
      rings.push(ring);
    }
    color.set(tone);
    function tri(a,b,c,top=false){
      for(const p of [a,b,c]){
        pos.push(...p);rgb.push(color.r,color.g,color.b);
        uv.push((p[0]+(top?0:p[2]))*1.65,(top?p[2]:p[1])*1.65);
      }
    }
    for(let j=1;j<rings.length;j++)for(let i=0;i<16;i++){
      const n=(i+1)%16,a=rings[j-1],b=rings[j];
      tri(a[i],b[i],b[n]);tri(a[i],b[n],a[n]);
    }
    for(let i=1;i<15;i++)tri(rings.at(-1)[0],rings.at(-1)[i+1],rings.at(-1)[i],true);
  }
  function chair(x,z,yaw){
    const f=k.faceOnWall(x,z,yaw),fabric='#d49368';
    for(const u of [-.304,.304])for(const d of [-.27,.27])b.box(...f(u,.14,d),.044,.28,.050,'#543d31',yaw,d*.39,-u*.23);
    cushion(x,z,yaw,[[.225,.71,.74,.10],[.29,.80,.80,.14],[.43,.80,.79,.16],[.49,.73,.72,.15]],fabric);
    cushion(x,z,yaw,[[.40,.756,.196,.089,-.27],[.51,.78,.205,.093,-.30],[.85,.755,.18,.086,-.37],[.96,.67,.147,.067,-.40],[.99,.53,.111,.053,-.405]],fabric);
    k.solid(x,z,.80,.85);
  }
  for(const z of [1.13,-2.19]){
    chair(-2.18,z,-.055);chair(-.37,z,.055);
    const x=-1.275;
    b.round(x,.031,z,.43,.059,.43,'#6c6a63');
    const top=.56;
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,c=(i+1)*Math.PI/8;
      const p=(t,r,y)=>[x+Math.cos(t)*r,y,z+Math.sin(t)*r];
      k.face(p(a,.212,.053),p(c,.212,.053),p(c,.292,top),p(a,.292,top),i%4===0?'#906c4f':'#977458');
    }
    b.round(x,top+.012,z,.59,.029,.59,'#e7dfcc');k.solid(x,z,.59,.59);
  }
  const sx=-1.26,sz=-.44;
  // The rear of the low sofa faces the first pair of peach chairs. Three
  // individual back pads and the shaped outer arms are visible in the photo.
  cushion(sx,sz,0,[[.047,2.95,.70,.13],[.19,3.05,.84,.17],[.42,3.04,.84,.16]],'#a3a695');
  for(let n=-1;n<=1;n++){
    cushion(sx+n*.913,sz,0,[[.396,.895,.55,.09,-.074],[.46,.912,.56,.10,-.072],[.492,.84,.52,.095,-.07]],'#b4b4a2');
    cushion(sx+n*.955,sz,0,[[.245,.959,.19,.075,.28],[.62,.972,.205,.079,.285],[.77,.935,.19,.082,.254],[.80,.86,.13,.061,.239]],'#b4b4a3');
  }
  for(const s of [-1,1])cushion(sx+s*1.445,sz,0,[[.17,.162,.72,.073],[.54,.179,.81,.080],[.63,.164,.75,.066]],'#a8ab98');
  k.solid(sx,sz,3.075,.85);
  const n=64,data=new Uint8Array(n*n*4),rand=randomSequence(1401);
  for(let i=0;i<n*n;i++){const value=232+rand()*23-(rand()<.12?30:0);data.set([value,value,value,255],i*4);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const upholstery=new T.Mesh(g,new T.MeshLambertMaterial({map:texture(data,n,n,true),vertexColors:true,side:T.DoubleSide}));
  upholstery.name='Peach slipper chairs and sage sofa';group.add(upholstery);
  for(const z of [-2.08,-.42]){
    const x=.75;
    b.box(x,.024,z,.41,.028,.42,'#b7b9b0');
    b.box(x,.328,z,.026,.62,.026,'#6f706a');
    b.box(x,.65,z,.5,.034,.45,'#655144');
    b.box(x,.672,z,.49,.015,.44,'#eae3d6');k.solid(x,z,.50,.45);
  }
}

function counter(group,k,trees){
  const {b,W,H}=k,front=W-1.04,start=-2.56,end=2.69,length=end-start,z=(start+end)/2;
  // Only the visitor face, public ledge and glazed reception screen are in
  // view. The wall behind the screen closes the modeled space on this side.
  b.box(W,H/2,0,.10,H,k.D*2,'#e5e0d5');
  k.floor(W-.73,z,1.45,length+.93,'#b48e67',.016);
  b.box(front+.43,.083,z,.83,.16,length,'#887561');
  b.box(front+.43,.546,z,.86,.86,length,'#d3ab7e');
  for(let i=0;i<8;i++){
    const pane=length/8,u=start+(i+.5)*pane;
    b.box(front-.008,.55,u,.017,.846,pane-.014,['#d5ad81','#d3aa7b','#d9b48b'][i%3]);
    for(let j=0;j<4;j++)b.box(front-.018,.55,u+(j-1.5)*.11,.004,.825,.005,'#cda77f');
  }
  b.box(front+.40,1.004,z,.96,.072,length+.07,'#f1e9da');
  const screenX=front+.31;
  for(const zz of [start+.07,end-.07])b.box(screenX,(1.05+H)/2,zz,.072,H-1.05,.10,'#a69b86');
  for(const zz of [start+1.57,end-1.54])b.box(screenX,(1.05+H)/2,zz,.032,H-1.05,.024,'#5c6157');
  b.box(screenX,1.057,z,.057,.031,length-.13,'#8f958d');
  // The clear panels in the published photograph catch the wooded outlook.
  // A partial dark reflection keeps the uprights and the open ledge distinct.
  const reflections=[],reflectedUV=[];
  for(const [zz,w] of [[start+.82,1.43],[start+2.57,1.81],[end-.84,1.50]]){
    const p=(u,y,d)=>[screenX+d,y,zz+u*w];
    k.face(p(-.5,1.08,.018),p(.5,1.08,.018),p(.5,H-.021,.018),p(-.5,H-.021,.018),'#c7ccc1');
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      reflections.push(...p(u-.5,1.08+v*(H-1.11),.008));
      reflectedUV.push(.80-(zz-start+(u-.5)*w)*.061,.20+v*.70);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(reflections,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(reflectedUV,2));
  const screen=new T.Mesh(g,new T.MeshBasicMaterial({map:trees,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false}));
  screen.name='Woodland reflection in the public reception screen';group.add(screen);
  for(const zz of [start+.95,end-.90]){
    b.box(front+.04,1.068,zz,.12,.047,.17,'#41433d',0,0,-.12);
    b.box(front+.12,1.11,zz-.12,.12,.084,.13,'#c7c4b7');
  }
  k.solid(front+.43,z,.97,length+.07);
}

export function buildKaoReception(group,b,p){
  const k=campusRoomKit(group,b,p),{W,D,H}=k;
  k.rear(p.width,H,'#e9e7dd');
  b.box(0,H+.038,0,p.width,.074,p.depth,'#e6e5dc');
  for(let i=1;i<9;i++)b.box(0,H-.003,-D+p.depth*i/9,p.width,.008,.008,'#c5c7ba');
  for(let i=1;i<6;i++)b.box(-W+p.width*i/6,H-.004,0,.008,.01,p.depth,'#c5c7ba');
  for(const x of [-1.66,1.13])for(const z of [-2.54,.33,2.65])b.round(x,H-.012,z,.079,.015,.079,'#f9f4dd');
  const trees=woodland();
  carpet(group,k);windowCorner(group,k,trees);furniture(group,k);counter(group,k,trees);
  return k.finish();
}

export {woodland as kaoWoodland,carpet as kaoCarpet};
