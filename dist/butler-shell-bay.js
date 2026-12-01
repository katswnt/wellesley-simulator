// Original model of Butler Boathouse’s wet shell bay. Peterson’s interior
// photographs 01 and 06 show the same three lake doors as the supplied view.
// https://peterson-architects.com/projects/wellesley-college/
import * as T from './vendor/three.module.min.js';
import {interiorTimber} from './campus-room-surfaces.js';

// Winter water, bare wooded bank and bright overcast sky; no photographic pixels.
function winterLake(){
  const w=384,h=144,data=new Uint8Array(w*h*4);
  for(let x=0;x<w;x++){
    const u=x/w,bank=.40+.060*Math.sin(u*8)+.034*Math.cos(u*31)+.022*Math.sin(u*92);
    const twig=Math.sin(x*2.17)+Math.sin(x*.559)*.8;
    for(let y=0;y<h;y++){
      const v=y/h,hash=Math.sin(x*47.12+y*25.71)*1529,noise=hash-Math.floor(hash)-.5;
      const ripple=Math.sin(y*1.8+2*Math.sin(x*.055))*.9;
      let rgb;
      if(v<.28)rgb=[162+v*106+ripple,181+v*80+ripple,185+v*76+ripple];
      else if(v<bank+.045*twig) {
        const pale=15*Math.sin(x*.15+v*16)+20*noise+twig*9;
        rgb=[135+pale,138+pale,127+pale];
      }else rgb=[223-v*9+2*noise,227-v*9+2*noise,221+v*5+2*noise];
      const i=4*(y*w+x);data[i]=rgb[0];data[i+1]=rgb[1];data[i+2]=rgb[2];data[i+3]=255;
    }
  }
  const map=new T.DataTexture(data,w,h);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;return map;
}

export function buildButlerShellBay(group,k){
  const {b,W,D,H,face}=k,water=-.18,step=W/3,landing=D-2,halfDock=.705;
  const skins={pos:[],col:[],uv:[]},windows={pos:[],uv:[]},glassTints=[];
  const colour=new T.Color(),reflection=y=>2*water-y;
  function wood(a,c,d,e,color,uv){
    colour.set(color);
    for(const [i,v] of [[0,a],[1,c],[2,d],[0,a],[2,d],[3,e]]){
      const depth=(v[2]+D)/(2*D);
      const shade=v[1]>H-1.2?.72-.42*depth:v[1]<.10?.98-.32*depth:.88-.25*depth;
      skins.pos.push(...v);skins.uv.push(...uv[i]);skins.col.push(colour.r*shade,colour.g*shade,colour.b*shade);
    }
  }
  const textureRect=(w,h)=>[[0,0],[w,0],[w,h],[0,h]];
  const height=(i,z)=>{
    const t=(z+D)/(2*D);
    return i%2?H+.72-t*1.14:H-.53+t*.53;
  };
  const beams=['#5d483a','#6d5543','#635040'];
  const bayX=i=>-W+i*step;
  // Seven longitudinal glued-laminated girders frame the alternating roof
  // slopes. Each pair of timber roof panels twists slightly along its span.
  for(let i=0;i<7;i++){
    const x=bayX(i),front=height(i,-D),rear=height(i,D),r=.13;
    const joist=(s,z,under)=>[x+s*r,height(i,z)-(under?.47:0),z];
    for(const side of [-1,1])wood(joist(side,-D,0),joist(side,D,0),joist(side,D,1),joist(side,-D,1),beams[i%3],textureRect(D/.9,.5));
    wood(joist(-1,-D,1),joist(1,-D,1),joist(1,D,1),joist(-1,D,1),'#504539',textureRect(.3,D));
    if(i===6)continue;
    const nx=bayX(i+1);
    for(let j=0;j<16;j++){
      const z=-D+j*2*D/16,end=z+D/8;
      const one=[x,height(i,z)+.024,z],two=[nx,height(i+1,z)+.024,z];
      wood(one,two,[nx,height(i+1,end)+.024,end],[x,height(i,end)+.024,end],
        j%5===0?'#554b42':'#615043',textureRect(1.48,.61));
      const a=height(i,z)-.105,c=height(i+1,z)-.105;
      k.beam(x,a,nx,c,z,.17,.079,z< -D*.35?'#645342':z<D*.25?'#574b40':'#463d35');
    }
  }
  // Narrow continuous uplights leave the exposed wood visible between them.
  for(const x of [-W+1.05,-1.12,W-1.05]){
    b.box(x,H-.87,0,.045,.060,2*D-.54,'#58554a');
    b.box(x,H-.902,0,.035,.012,2*D-.61,'#c9bc9e');
  }

  // Mirror just the bay end and its side walls below lake level. On both
  // renderers, these forms move in perspective with each step along the dock.
  function endFace(a,c,d,e,color,refl){
    const v=[a,c,d,e].map(([x,y,z])=>[x,refl?reflection(y):y,z]);face(...v,color);
  }
  function lakePanel(points,refl){
    const quad=points.map(([x,y])=>[x,refl?reflection(y):y,-D+.079]);
    for(const idx of [0,1,2,0,2,3]){
      const [x,y]=points[idx];
      windows.pos.push(...quad[idx]);windows.uv.push((x+W)/(2*W),.09+.15*y);
      // Surface attenuation of reflected daylight keeps the boats legible.
      const glow=refl?.62:1.28;glassTints.push(glow,glow,glow);
    }
  }
  for(const refl of [false,true]){
    const plate=(x1,y1,x2,y2,z,color)=>endFace([x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z],color,refl);
    for(let i=0;i<3;i++){
      const mid=bayX(2*i+1),l=mid-step,r=mid+step,top=height(2*i+1,-D)-.27,low=height(2*i,-D)-.20;
      const left=mid-step*.79,right=mid+step*.79,bottom=water+.12,head=2.59,cler=3.11;
      const wall=refl?'#252c2b':'#554f43',trim=refl?'#202728':'#323633';
      endFace([l,water,-D],[mid,water,-D],[mid,top,-D],[l,low,-D],wall,refl);
      endFace([mid,water,-D],[r,water,-D],[r,low,-D],[mid,top,-D],wall,refl);
      lakePanel([[left,bottom],[right,bottom],[right,head],[left,head]],refl);
      for(let j=0;j<5;j++){
        const x=left+(right-left)*j/4;
        plate(x-.030,bottom,x+.030,head+.045,-D+.12,trim);
        const y=bottom+(head-bottom)*j/4;
        plate(left-.04,y-.032,right+.04,y+.032,-D+.12,trim);
      }
      const gl=left+.07,gr=right-.07;
      lakePanel([[gl,cler],[mid,cler],[mid,top-.12],[gl,low+.012]],refl);
      lakePanel([[mid,cler],[gr,cler],[gr,low+.012],[mid,top-.12]],refl);
      plate(mid-.038,cler,mid+.038,top-.11,-D+.13,trim);
      for(const u of [-.55,.55]){
        const x=mid+u*(right-mid),y=top+(low-top)*Math.abs(u)-.12;
        plate(x-.023,cler,x+.023,y,-D+.13,trim);
      }
      plate(left-.05,cler-.08,right+.05,cler+.04,-D+.13,trim);
      if(!refl){
        for(let y=.14;y<cler-.10;y+=.23){
          plate(l,y,left-.06,y+.018,-D+.045,'#47433b');plate(right+.06,y,r,y+.018,-D+.045,'#47433b');
        }
      }
    }
  }
  const panes=new T.BufferGeometry();panes.setAttribute('position',new T.Float32BufferAttribute(windows.pos,3));
  panes.setAttribute('uv',new T.Float32BufferAttribute(windows.uv,2));panes.setAttribute('color',new T.Float32BufferAttribute(glassTints,3));
  const glass=new T.Mesh(panes,new T.MeshBasicMaterial({map:winterLake(),vertexColors:true,side:T.DoubleSide}));
  glass.name='Butler wet bay · gridded lake doors, clerestories and reflections';group.add(glass);
  // The dark virtual wall closes the gaps outside the reflected roof line.
  face([-W,-7,-D-.05],[W,-7,-D-.05],[W,water,-D-.05],[-W,water,-D-.05],'#111c20');

  // A cross rail and soft loops hang against the bright high windows. The
  // cords use continuous small strips so their outline survives phone scaling.
  for(const z of [-D*.43,D*.46]){
    const rail=H-1.06;
    b.box(0,rail,z,2*W,.066,.065,'#373e3b');
    for(const x of [-step*1.6,.18,step*1.65]){
      b.box(x,(rail+H-.12)/2,z,.019,H-.12-rail,.019,'#57564a');
      const pos=t=>[x-.24+.48*t,rail-.04-.29*Math.sin(t*Math.PI),z-.015];
      for(let i=0;i<8;i++){
        const a=pos(i/8),c=pos((i+1)/8);face(a,c,[c[0],c[1]-.023,c[2]],[a[0],a[1]-.023,a[2]],'#363831');
      }
    }
  }

  k.rear(2*W,H-.32,'#746950');
  for(const side of [-1,1]){
    const x=side*W;
    wood([x,water,-D],[x,water,D],[x,H-.32,D],[x,H-.70,-D],'#806d56',textureRect(2*D/1.82,H/.85));
    face([x,water,-D],[x,water,D],[x,-7,D],[x,-7,-D],'#141e20');
    // Peterson's broadside view shows navy cantilever racks on dark uprights.
    for(const z of [-D+.92,-D*.40,.30,D*.45]){
      b.box(x-side*.14,1.49,z,.11,2.77,.105,'#35474b');
      for(const y of [.74,1.20,1.66,2.14])b.box(x-side*.49,y,z,.81,.075,.094,'#355569');
    }
  }
  // Slats run across each low floating finger; only the rear landing and
  // these three storage channels' bordering docks support the walker.
  function planks(x,z,w,d){
    const count=Math.ceil(d/.165),start=z-d/2,l=x-w/2,r=x+w/2;
    for(let i=0;i<count;i++){
      const a=start+i*d/count+.006,c=start+(i+1)*d/count-.006;
      wood([l,0,a],[r,0,a],[r,0,c],[l,0,c],i%9===3?'#928b7e':i%4===1?'#777670':'#827f75',textureRect(w*.65,.11));
    }
    for(const edge of [l,r])face([edge,0,start],[edge,0,start+d],[edge,water-.075,start+d],[edge,water-.075,start],'#4a4943');
  }
  planks(0,(landing+D)/2,2*W,D-landing);
  const length=landing+D-.18,z=(landing-D+.18)/2;
  for(const side of [-1,1]){
    planks(side*step,z,halfDock*2,length);
    planks(side*(W-.31),z,.62,length);
  }
  function shell(x,lane){
    const len=2*D-3.12,cz=.26,span=t=>Math.pow(Math.max(.0004,Math.sin(Math.PI*t)),.58)*.48;
    const hull=(t,s,top)=>{
      const curve=Math.sin(t*Math.PI);
      return [x+s*span(t),top?water+.23+.10*(1-curve):water-.19*curve,cz+(t-.5)*len];
    };
    const hullColor=['#4d3b32','#624a37','#523e33','#654b34'][lane];
    for(let i=0;i<32;i++){
      const a=i/32,c=(i+1)/32;
      for(const s of [-1,1]){
        const lo=hull(a,0,0),end=hull(c,0,0),hi=hull(a,s,1),far=hull(c,s,1);
        face(lo,end,far,hi,hullColor);
        const inner=p=>[x+(p[0]-x)*.83,p[1]-.11,p[2]];
        face(hi,far,inner(far),inner(hi),'#8b7356');
      }
      if(i<3||i>28)face(hull(a,-1,1),hull(a,1,1),hull(c,1,1),hull(c,-1,1),'#816743');
      else face(hull(a,-.83,0),hull(a,.83,0),hull(c,.83,0),hull(c,-.83,0),'#3f3a32');
    }
    for(let j=0;j<8;j++){
      const t=.14+.101*j,w=span(t),z=cz+(t-.5)*len,s=j%2?1:-1;
      b.box(x,.093,z,w*1.60,.075,.17,'#81705b');b.box(x,.143,z+.025,w*.83,.055,.185,'#494037');
      b.box(x,.048,z-.37,w*.91,.19,.077,'#847964',0,-.46);
      // One triangular metal outrigger beside each rowing station.
      const ox=x+s*(w+.23),at=(dx,dz)=>[x+dx,.142,z+dz];
      for(const v of [-.27,.27]){
        const a=at(s*w,v),e=[ox,.235,z];face(a,e,[ox,.26,z+.016],[a[0],.164,a[2]+.016],'#aca898');
      }
      b.box(ox,.255,z,.046,.096,.046,'#74756d');
    }
  }
  // The supplied view leaves the right-hand channel open; four shells still
  // fit side by side in the two water channels to the left of that finger.
  for(const [i,x] of [-W+1.32,-step-1.20,-step+1.18,step-1.18].entries())shell(x,i);

  const mat=new T.MeshLambertMaterial({map:interiorTimber('#e3e2dd'),vertexColors:true,side:T.DoubleSide});
  const g=new T.BufferGeometry();
  for(const [key,list,size] of [['position',skins.pos,3],['color',skins.col,3],['uv',skins.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(list,size));
  g.computeVertexNormals();const timbers=new T.Mesh(g,mat);timbers.name='Butler wet bay · seven glulam girders and plank docks';group.add(timbers);

  face([-W,-5.8,-D],[W,-5.8,-D],[W,-5.8,D],[-W,-5.8,D],'#121c20');
  const lake=new T.Mesh(new T.PlaneGeometry(2*W,2*D),new T.MeshBasicMaterial({color:'#222e33',transparent:true,opacity:.27,depthWrite:false}));
  lake.rotation.x=-Math.PI/2;lake.position.y=water;lake.name='Butler wet bay · water above reflected glazing';group.add(lake);
  const config=k.finish();
  config.contains=(x,z)=>z>landing+.17||Math.abs(Math.abs(x)-step)<halfDock-.13||Math.abs(x)>W-.46;
  return config;
}
