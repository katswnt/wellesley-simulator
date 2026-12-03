import * as T from './vendor/three.module.min.js';
import {mirrorPondCherry as site} from './botanic-beds.js';
import {seeded} from './landscape-kit.js';
import {blossomAt,dayOf,foliageAt} from './season.js';

// Original sprays of cherry leaves. Each hangs on its own tapering twig,
// with paired side branches and pointed leaves arrayed along both sides.
// In winter the same whips hang bare: the twigs are drawn and the leaves left out.
function hangingSprays(bare=false){
  const tw=128,h=256,w=tw*3,pixels=new Uint8Array(w*h*4),rand=seeded(753);
  // Retain leaf colour in transparent texels so the fine stems do not pick
  // up a black fringe when adjacent pixels are averaged into lower mipmaps.
  for(let i=0;i<pixels.length;i+=4){pixels[i]=204;pixels[i+1]=204;pixels[i+2]=196;}
  let tile=0;
  function pixel(x,y,v,alpha=255){
    x=Math.round(x);y=Math.round(y);
    if(x<1||x>=tw-1||y<1||y>=h-1)return;
    const i=((h-1-y)*w+tile*tw+x)*4;
    pixels[i]=v;pixels[i+1]=v;pixels[i+2]=v*.96;pixels[i+3]=alpha;
    // Bare whips are drawn two texels wide, or they vanish a few steps away.
    if(bare&&x<tw-2){pixels[i+4]=v;pixels[i+5]=v;pixels[i+6]=v*.96;pixels[i+7]=alpha;}
  }
  function line(ax,ay,bx,by,v){
    const len=Math.ceil(Math.hypot(bx-ax,by-ay));
    for(let i=0;i<=len;i++)pixel(ax+(bx-ax)*i/len,ay+(by-ay)*i/len,v);
  }
  function leaf(ax,ay,dx,dy,r,v){
    const length=Math.hypot(dx,dy),sx=-dy/length,sy=dx/length;
    for(let i=0;i<Math.ceil(length);i++){
      const t=(i+.5)/length,half=r*Math.max(0,Math.sin(t*Math.PI))**.81*(1-.31*t);
      const x=ax+dx*t,y=ay+dy*t;
      for(let j=-Math.ceil(half);j<=Math.ceil(half);j++){
        const cover=Math.min(1,half+.53-Math.abs(j));
        if(cover>0)pixel(x+sx*j,y+sy*j,Math.min(255,v+(j>0?10:-7)+(j===0?7:0)),Math.round(255*cover));
      }
    }
  }
  const blade=bare?()=>{}:leaf;
  for(tile=0;tile<3;tile++){
    const swoop=tile%2?-.09:.1;
    const axis=y=>62+Math.sin(y*.016+tile)*6+(y-120)*swoop;
    for(let y=2;y<247;y++)pixel(axis(y),y,129);
    for(let j=0;j<28;j++){
      const y=4+j*7.55+rand()*3,side=j%2?1:-1;
      const spread=(12+rand()*26)*(1-.30*y/h),run=12+rand()*17,tipX=axis(y)+side*spread;
      line(axis(y),y,tipX,y+run,126+rand()*24);
      for(let i=1;i<=4;i++){
        const t=i/4;
        const a=axis(y)+side*spread*t,b=y+run*t;
        const dir=i%2===0?side:-side*.45;
        const dx=dir*(6+rand()*11),dy=8+rand()*13,len=Math.hypot(dx,dy);
        blade(a,b,dx,dy,len*(.175+rand()*.05),164+rand()*76);
      }
    }
    for(let j=0;j<17;j++){
      const y=28+12.2*j;blade(axis(y),y,(j%2?1:-1)*(5+rand()*11),11+rand()*12,3.8,176+rand()*69);
    }
  }
  const tex=new T.DataTexture(pixels,w,h);
  tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}

// Keep the lighted cutting and the shaded underside in a single foliage draw.
// The branch and foliage batches only exist when a visitor approaches the tree.
export function makeMirrorPondCherry(hAt){
  const group=new T.Group(),rand=seeded(74897),base=hAt(site.x,site.z);
  group.name=site.name;group.position.set(site.x,base,site.z);
  const bark=[],woodColors=[],blade=[],colors=[],normals=[],uv=[],indices=[];
  const paint=new T.Color(),tau=2*Math.PI;
  const land=(x,z)=>hAt(site.x+x,site.z+z)-base;
  function tube(points,radii,sides,tint){
    const rings=[],cross=new T.Vector3(),other=new T.Vector3(),dir=new T.Vector3();
    const root=new T.Color(tint);
    let previous=new T.Vector3(0,0,1);
    for(let j=0;j<points.length;j++){
      const from=points[Math.max(0,j-1)],to=points[Math.min(points.length-1,j+1)];
      dir.set(to[0]-from[0],to[1]-from[1],to[2]-from[2]).normalize();
      cross.copy(previous).addScaledVector(dir,-previous.dot(dir));
      if(cross.lengthSq()<.01)cross.set(1,0,0).cross(dir);
      cross.normalize();other.crossVectors(dir,cross);previous=cross.clone();
      const ring=[];
      for(let i=0;i<sides;i++){
        const t=i*tau/sides,r=radii[j]*(.96+.085*Math.sin(i*2.3+j*.24));
        ring.push(points[j].map((v,k)=>v+r*(cross.getComponent(k)*Math.cos(t)+other.getComponent(k)*Math.sin(t))));
      }
      rings.push(ring);
    }
    for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++){
      const n=(i+1)%sides,shade=.80+.19*Math.sin(i*1.7+.61)+.04*j/points.length;
      for(const pt of [rings[j-1][i],rings[j-1][n],rings[j][n],rings[j-1][i],rings[j][n],rings[j][i]]){
        bark.push(...pt);woodColors.push(root.r*shade,root.g*shade,root.b*shade);
      }
    }
  }
  const rootR=site.trunkDiameter/2;
  tube([[0,-.12,0],[.012,.17,.028],[-.11,.97,.071],[-.20,1.48,.15],[-.21,2.07,.19],[-.045,2.61,.16]],[.48,.37,rootR,rootR*.96,.233,.15],12,'#62544a');
  for(let i=0;i<6;i++){
    const a=tau*(i+.19*rand())/6,r=.65+.42*rand(),x=Math.cos(a),z=Math.sin(a);
    tube([[x*.06,.21,z*.05],[x*.40,.091,z*.40],[x*r,land(x*r,z*r)+.02,z*r]],[.17,.114,.011],6,'#655747');
  }
  // A handful of crooked scaffolds, each forking far above eye height.
  const silhouette=a=>site.radius*(.95+.057*Math.sin(a*3+.88)+.044*Math.cos(a*5-.33));
  for(let i=0;i<6;i++){
    const a=tau*(i+.30*(rand()-.5))/6,x=Math.cos(a),z=Math.sin(a),s=(rand()-.5)*.55;
    const y=1.4+rand()*.80,knuckle=[x*1.12-z*s,y+.98,z*1.12+x*s],fork=[x*1.88-z*s,3.34+rand()*.48,z*1.88+x*s];
    tube([[-.16,y,.13],[.38*x-.14,y+.48,.38*z+.16],knuckle,fork],[.18,.16,.144,.102],8,'#66594d');
    for(const delta of [-.27,.21]){
      const t=a+delta+.11*rand(),c=Math.cos(t),s=Math.sin(t),r=silhouette(t);
      const elbow=[c*(r*.67),3.9+rand()*.52,s*(r*.67)],tip=[c*r*.86,3.88+rand()*.44,s*r*.86];
      tube([fork,elbow,tip,[c*r*.96,3.11+rand()*.56,s*r*.96]],[.10,.077,.047,.012],7,'#6d6151');
      for(const side of [-1,1]){
        const q=t+side*.13,px=Math.cos(q)*r*.91,pz=Math.sin(q)*r*.91;
        tube([elbow,[.5*(px+tip[0]),4.13,.5*(pz+tip[2])],[px,2.43+rand()*.97,pz]],[.044,.029,.008],5,'#7a6e56');
      }
    }
  }
  const crownColors=['#839d42','#94aa4c','#778f41','#a4af55','#6e893c','#96a04e','#859c44'];
  function shoot(x,z,y,width,drop,reach,heading,tone,tile,bias){
    const cx=Math.cos(heading),cz=Math.sin(heading),angle=heading+bias;
    const dx=-Math.sin(angle),dz=Math.cos(angle),i0=blade.length/3;
    const bottom=Math.max(y-drop,land(x+cx*reach,z+cz*reach)+.07),sway=(rand()-.5)*width*.40;
    paint.set(tone);
    for(let j=0;j<=3;j++){
      const t=j/3,arc=Math.sin(t*Math.PI*.65),scale=1-.14*t;
      const rad=reach*arc,offset=sway*t*t;
      const px=x+cx*rad+dx*offset,pz=z+cz*rad+dz*offset;
      const py=y+(bottom-y)*t+Math.sin(t*Math.PI)*Math.min(.23,drop*.11);
      const shine=.86+.21*(y/site.height)+.055*Math.cos(heading-1.2)-.12*t;
      for(let side=0;side<2;side++){
        const off=(side-.5)*width*scale;
        blade.push(px+dx*off,py,pz+dz*off);
        normals.push(cx*.28,.95,cz*.28);
        colors.push(paint.r*shine,paint.g*shine,paint.b*shine);
        uv.push((tile+.015+.97*side)/3,.993-t*.986);
      }
      if(j){const n=i0+2*j;indices.push(n-2,n-1,n,n-1,n+1,n);}
    }
  }
  // Pendulous sprays follow a domed envelope. Outer branches fall below a
  // metre in places while the shaded interior remains open around the trunk.
  const zones=[
    {count:202,in:.74,out:.945,width:.89,short:2.62,long:4.04,reach:.48},
    {count:180,in:.42,out:.83,width:.83,short:1.42,long:2.29,reach:.72},
    {count:122,in:.10,out:.64,width:.86,short:.87,long:1.74,reach:.78},
    {count:43,in:.0,out:.26,width:.78,short:.51,long:1.17,reach:.67}
  ];
  for(const {count,in:inner,out,width,short,long,reach} of zones){
    for(let i=0;i<count;i++){
      const a=tau*(i*.618034+rand()*.009),f=inner+(out-inner)*Math.sqrt(rand());
      const radius=silhouette(a)*f,top=site.height*(.965-.36*f*f)+.17*Math.sin(a*5+f*4)+.12*(rand()-.5);
      const drop=short+(long-short)*rand()+(inner>.7?.33*Math.sin(3*a+.4):0);
      shoot(Math.cos(a)*radius,Math.sin(a)*radius,top,width*(.88+.45*rand()),drop,
        reach*(.48+.79*rand()),a,crownColors[Math.floor(rand()*crownColors.length)],i%3,(rand()-.5)*1.32);
    }
  }
  const wood=new T.BufferGeometry();
  wood.setAttribute('position',new T.Float32BufferAttribute(bark,3));wood.setAttribute('color',new T.Float32BufferAttribute(woodColors,3));wood.computeVertexNormals();
  const stems=new T.Mesh(wood,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));stems.name='Weeping cherry · branching trunk';group.add(stems);
  const leaves=new T.BufferGeometry();leaves.setIndex(indices);
  leaves.setAttribute('position',new T.Float32BufferAttribute(blade,3));leaves.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  leaves.setAttribute('uv',new T.Float32BufferAttribute(uv,2));leaves.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  const leafMat=new T.MeshLambertMaterial({map:hangingSprays(),vertexColors:true,alphaTest:.29,side:T.DoubleSide});leafMat.alphaToCoverage=true;
  const canopy=new T.Mesh(leaves,leafMat);canopy.name='Weeping cherry · hanging shoots';group.add(canopy);
  // The tree through the year. It flowers pale pink from mid-April into May,
  // before its leaves, turns gold in October and hangs bare all winter. The
  // sprays are painted summer green, so each look is a tint over that green.
  const summer=new T.Color('#869b46'),looks={fresh:new T.Color('#a9c25a'),petal:new T.Color('#f6d5e0'),gold:new T.Color('#dba33e'),twig:new T.Color('#a3907c')};
  const leafMap=leafMat.map,shown=new T.Color();
  let bareMap=null;
  group.userData.setSeason=progress=>{
    const {leaf,fresh,turn}=foliageAt(progress,{spring:4,autumn:-3}),bloom=blossomAt(progress,[dayOf(4,12),dayOf(5,4)]);
    const bare=leaf<.3&&bloom<.25;
    if(bare&&!bareMap)bareMap=hangingSprays(true);
    leafMat.map=bare?bareMap:leafMap;
    if(bare)shown.copy(looks.twig);
    else shown.copy(summer).lerp(looks.fresh,fresh*.7).lerp(looks.gold,turn).lerp(looks.petal,bloom);
    leafMat.color.setRGB(shown.r/summer.r,shown.g/summer.g,shown.b/summer.b);
    shade.material.opacity=bare?.45:1;
  };
  leafMat.addEventListener('dispose',()=>bareMap?.dispose());
  // Soft, terrain-following contact shade under the low canopy.
  const soil=[],rgba=[],si=[];
  for(const [j,[radius,alpha]] of [[.04,.05],[1.3,.20],[3.40,.24],[4.52,.17],[5.4,0]].entries()){
    for(let i=0;i<32;i++){
      const a=i*tau/32,r=radius*silhouette(a)/site.radius,x=r*Math.cos(a),z=r*Math.sin(a);
      soil.push(x,land(x,z)+.035,z);rgba.push(.055,.050,.027,alpha);
      const k=j*32+i,n=j*32+(i+1)%32;
      if(j)si.push(k-32,k,n-32,n-32,k,n);
    }
  }
  const sg=new T.BufferGeometry();sg.setIndex(si);sg.setAttribute('position',new T.Float32BufferAttribute(soil,3));sg.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  const shade=new T.Mesh(sg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));shade.name='Weeping cherry · ground shade';group.add(shade);
  return group;
}
