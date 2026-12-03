import * as T from './vendor/three.module.min.js';
import {contains,edgeDistance,extent} from './landscape-kit.js';

// Lamplight in the residence halls after dusk. Nothing here draws a wall or a
// window. It reads the glass the building modules have already drawn and lays
// light over it, so each hall stays exactly as it was modelled.

// The share of rooms with a light on, by the hour in Wellesley (0 to 24):
// most at half past eight in the evening, a few at three in the morning.
const evening=[[0,.24],[1,.15],[2,.08],[3,.05],[4.5,.05],[5.5,.08],[6.5,.14],[8,.16],[16,.16],[17.5,.28],[19,.46],[20.5,.6],[22,.5],[23,.36],[24,.24]];
// The hour each fixed setting shows on the clock.
export const nominalHour={day:15.5,dusk:18.75,night:22};
export function litShare(hour){
  const h=((hour%24)+24)%24;
  for(let i=1;i<evening.length;i++){
    const [a,low]=evening[i-1],[b,high]=evening[i];
    if(h<=b)return low+(high-low)*(h-a)/(b-a);
  }
  return evening[0][1];
}

// One room's switch. Most rooms hold steady and go dark in a fixed order as
// the share falls. One in five comes and goes, each on its own clock. The
// vertex shader below does the same sums on the graphics card; this copy is
// for reading and for the tests.
const fract=x=>x-Math.floor(x),hash=n=>fract(Math.sin(n*91.3458)*47453.5453);
const restless=.2,shortest=30,spread=90,keen=1.15;
export const isRestless=seed=>hash(seed+.37)<restless;
export function roomLit(seed,share,seconds){
  if(!isRestless(seed))return seed<share;
  const slot=Math.floor(seconds/(shortest+hash(seed+.71)*spread)+hash(seed+.13)*7);
  return hash(seed*13.7+slot)<share*keen;
}

// Window glass painted as a flat colour: grey-green to grey-blue. Roof slate,
// copper and painted shutters fall outside it.
export function isPane(r,g,b){
  return r>=0x60&&r<=0x88&&g-r>=0x10&&g-r<=0x1e&&b-r>=-0x0c&&b-g>=-0x12;
}
// In a painted window texture the glass is the part that leans blue. Stone
// frames, glazing bars, sills and timber doors all lean red.
export const isGlass=(r,g,b,a=255)=>a>128&&b-r>8;

// White where a window texture is glass and black elsewhere, or null when
// under an eighth of the picture is glass: brick, slate and stone textures.
export function glassMask(map){
  const image=map?.image;
  if(!image?.getContext)return null;
  const {width,height}=image,{data}=image.getContext('2d').getImageData(0,0,width,height);
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d'),picture=ctx.createImageData(width,height);
  let glass=0;
  for(let i=0;i<data.length;i+=4){
    const on=isGlass(data[i],data[i+1],data[i+2],data[i+3]);
    if(on)glass++;
    picture.data[i]=picture.data[i+1]=picture.data[i+2]=on?255:0;picture.data[i+3]=255;
  }
  if(glass<width*height/8)return null;
  ctx.putImageData(picture,0,0);
  const mask=new T.CanvasTexture(canvas);
  mask.wrapS=map.wrapS;mask.wrapT=map.wrapT;mask.flipY=map.flipY;mask.anisotropy=map.anisotropy;
  return mask;
}

const srgb=c=>Math.round(255*(c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055));
// Batches store colour as linear light. Glass has a red between these two
// values, which rules out most of half a million triangles before any
// conversion back to the painted colour.
const dullest=.115,brightest=.25;
const paneAt=(color,i)=>color[i]>dullest&&color[i]<brightest&&isPane(srgb(color[i]),srgb(color[i+1]),srgb(color[i+2]));
const seedAt=(x,y,z)=>fract(Math.sin(Math.round(x*10)*12.9898+Math.round(y*10)*78.233+Math.round(z*10)*37.719)*43758.5453);
// A hall's bays, towers and pavilions stand up to this far outside its mapped outline.
const reach=8,gap=.22;

// Every pane of glass on a residence hall, as triangles: where it is, where
// it sits in its window (for shading) and which room switches it.
// sources are batches as drawn: {position, color, uv, textured, glazed}.
// halls and others are footprint outlines. A pane belongs to the nearest
// footprint. glazed, where given, says whether a textured batch is windows.
export function collectWindows(sources,halls,others=[]){
  const lots=[...halls.map(poly=>({poly,hall:true})),...others.map(poly=>({poly,hall:false}))].map(lot=>({...lot,box:extent(lot.poly)}));
  const hallBoxes=lots.filter(lot=>lot.hall).map(lot=>lot.box);
  const within=(box,x,z,d)=>x>box[0]-d&&x<box[2]+d&&z>box[1]-d&&z<box[3]+d;
  const onHall=(x,z)=>{
    if(!hallBoxes.some(box=>within(box,x,z,reach)))return false;
    let best=reach,hall=false;
    for(const lot of lots){
      if(!within(lot.box,x,z,best))continue;
      const d=contains(lot.poly,x,z)?0:edgeDistance(lot.poly,x,z);
      if(d<best){best=d;hall=lot.hall;}
    }
    return hall;
  };
  return sources.map(({position:p,color,uv,textured,glazed})=>{
    // A pane is one triangle or the two that make a rectangle.
    const panes=[];
    for(let i=0;i+8<p.length;i+=9){
      const ux=p[i+3]-p[i],uy=p[i+4]-p[i+1],uz=p[i+5]-p[i+2],vx=p[i+6]-p[i],vy=p[i+7]-p[i+1],vz=p[i+8]-p[i+2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,square=nx*nx+ny*ny+nz*nz;
      // Glass stands upright, within five degrees.
      if(square<1e-12||ny*ny>square*.0064)continue;
      if(!textured&&!(color&&paneAt(color,i)))continue;
      const last=panes.at(-1),j=i-9;
      // Batch.quad writes a,b,c then a,c,d: the second half of a pane already found.
      if(last&&last.tris.length===1&&last.tris[0]===j&&[0,1,2].every(k=>p[j+k]===p[i+k]&&p[j+6+k]===p[i+3+k])){last.tris.push(i);continue;}
      if(!onHall((p[i]+p[i+3]+p[i+6])/3,(p[i+2]+p[i+5]+p[i+8])/3))continue;
      // Brick and stone are textured too. Ask once, at the first face on a hall.
      if(!panes.length&&glazed&&!glazed())break;
      const length=Math.sqrt(square);
      // Flip the normal to one side so both windings of a wall share a plane.
      const side=nx>0||nx===0&&nz>0?1:-1,ax=side*nx/length,az=side*nz/length;
      panes.push({tris:[i],ax,az,d:p[i]*ax+p[i+2]*az});
    }
    for(const pane of panes){
      pane.box=[Infinity,Infinity,-Infinity,-Infinity];
      for(const i of pane.tris)for(let k=0;k<9;k+=3){
        const u=p[i+k+2]*pane.ax-p[i+k]*pane.az,y=p[i+k+1];
        pane.box=[Math.min(pane.box[0],u),Math.min(pane.box[1],y),Math.max(pane.box[2],u),Math.max(pane.box[3],y)];
      }
    }
    // A textured rectangle is a whole window. Flat panes on one wall that
    // touch or nearly touch are one window with glazing bars between them.
    const kept=textured?panes:panes.filter(({box})=>box[2]-box[0]<4.2&&box[3]-box[1]>.3&&box[3]-box[1]<4.6);
    const group=kept.map((_,i)=>i),find=i=>group[i]===i?i:group[i]=find(group[i]);
    if(!textured){
      const walls=new Map();
      kept.forEach((pane,i)=>{
        const key=Math.round(Math.atan2(pane.az,pane.ax)*20)+'/'+Math.round(pane.d*4);
        if(!walls.has(key))walls.set(key,[]);
        walls.get(key).push(i);
      });
      for(const wall of walls.values())for(let a=0;a<wall.length;a++)for(let b=a+1;b<wall.length;b++){
        const m=kept[wall[a]].box,n=kept[wall[b]].box;
        if(m[0]<n[2]+gap&&n[0]<m[2]+gap&&m[1]<n[3]+gap&&n[1]<m[3]+gap)group[find(wall[a])]=find(wall[b]);
      }
    }
    const frames=new Map();
    kept.forEach((pane,i)=>{
      const f=frames.get(find(i)),b=pane.box;
      if(f)f.box=[Math.min(f.box[0],b[0]),Math.min(f.box[1],b[1]),Math.max(f.box[2],b[2]),Math.max(f.box[3],b[3])];
      else frames.set(find(i),{box:[...b],pane});
    });
    for(const frame of frames.values()){
      const {box,pane}=frame,u=(box[0]+box[2])/2;
      // Back from wall coordinates to the map, to name the room by where it is.
      frame.seed=seedAt(pane.d*pane.ax-u*pane.az,(box[1]+box[3])/2,pane.d*pane.az+u*pane.ax);
    }
    const out={position:[],uv:[],room:[],windows:frames.size,textured:Boolean(textured)};
    kept.forEach((pane,i)=>{
      const {box,seed}=frames.get(find(i));
      for(const t of pane.tris)for(let k=0;k<3;k++){
        const x=p[t+3*k],y=p[t+3*k+1],z=p[t+3*k+2];
        out.position.push(x,y,z);
        out.uv.push(uv?uv[t/9*6+2*k]:0,uv?uv[t/9*6+2*k+1]:0);
        out.room.push(seed,(z*pane.ax-x*pane.az-box[0])/(box[2]-box[0]||1),(y-box[1])/(box[3]-box[1]||1),textured?0:1);
      }
    });
    return out;
  });
}

const vertexShader=`attribute vec4 room;uniform float seconds,share;
varying vec2 vUv;varying vec4 vRoom;varying float vLit,vDepth;
float hash(float n){return fract(sin(n*91.3458)*47453.5453);}
// Whether a restless room is lit in one stretch of its own clock.
float turn(float seed,float slot){return step(hash(seed*13.7+slot),share*${keen});}
void main(){
  float seed=room.x,period=${shortest}.+hash(seed+.71)*${spread}.,phase=seconds/period+hash(seed+.13)*7.,slot=floor(phase);
  // A switch is thrown in under half a second.
  float coming=mix(turn(seed,slot-1.),turn(seed,slot),smoothstep(0.,.4/period,fract(phase)));
  vLit=mix(step(seed,share),coming,step(hash(seed+.37),${restless}));
  vUv=uv;vRoom=room;
  vec4 eye=modelViewMatrix*vec4(position,1.);vDepth=-eye.z;gl_Position=projectionMatrix*eye;
}`;
const fragmentShader=`precision highp float;
uniform sampler2D mask;uniform float gain,haze;uniform vec3 warm,pale,mist;
varying vec2 vUv;varying vec4 vRoom;varying float vLit,vDepth;
float hash(float n){return fract(sin(n*91.3458)*47453.5453);}
void main(){
  if(vLit<.004)discard;
  // In a window texture only the glass lights. Frames and bars stay stone.
  float glass=vRoom.w>.5?1.:texture2D(mask,vUv).r;
  // Lamp-yellow, some rooms paler than others.
  vec3 col=mix(warm,pale,hash(vRoom.x+.5));
  // Brightest low in the window, where the lamp is, under a half-drawn shade.
  col*=(.7+.3*hash(vRoom.x+.21))*mix(.6,1.,smoothstep(1.,.3,vRoom.z))*gain;
  float veil=1.-exp(-haze*haze*vDepth*vDepth);
  gl_FragColor=vec4(mix(col,mist,veil*.55),glass*vLit*(1.-veil*.45));
  #include <colorspace_fragment>
}`;

// halls: footprint outlines of the residence halls. others: every other
// building's outline. Call once the campus is built.
export function addWindowLights(scene,halls,others=[],maskOf=glassMask){
  const sources=[],masks=new Map(),mask=map=>{
    if(!masks.has(map))masks.set(map,maskOf(map));
    return masks.get(map);
  };
  scene.traverse(mesh=>{
    const geometry=mesh.geometry,map=mesh.material?.map??null;
    if(!mesh.isMesh||!geometry?.userData?.campusBatch)return;
    sources.push({position:geometry.attributes.position.array,color:geometry.attributes.color?.array,uv:geometry.attributes.uv?.array,textured:Boolean(map),map,glazed:map&&(()=>Boolean(mask(map)))});
  });
  const uniforms={seconds:{value:0},share:{value:0},gain:{value:1},haze:{value:0},mist:{value:new T.Color()},
    warm:{value:new T.Color(0xffbf64)},pale:{value:new T.Color(0xffdfa6)}};
  // One mesh for each window texture, and one for all the flat panes.
  const parts=new Map();
  collectWindows(sources,halls,others).forEach((found,i)=>{
    if(!found.position.length)return;
    const key=sources[i].map??'flat';
    if(!parts.has(key))parts.set(key,{position:[],uv:[],room:[],windows:0});
    const part=parts.get(key);
    for(const name of ['position','uv','room'])part[name]=part[name].concat(found[name]);
    part.windows+=found.windows;
  });
  const lights=[];let rooms=0;
  for(const [key,part] of parts){
    rooms+=part.windows;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(part.position,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(part.uv,2));
    geometry.setAttribute('room',new T.Float32BufferAttribute(part.room,4));
    // Drawn on the glass itself, a hair nearer the eye. The uniforms are
    // shared, so one setTime reaches every mesh.
    const material=new T.ShaderMaterial({uniforms:{...uniforms,mask:{value:key==='flat'?null:mask(key)}},vertexShader,fragmentShader,
      transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    const mesh=new T.Mesh(geometry,material);mesh.name='Residence hall window lights';mesh.visible=false;mesh.renderOrder=2;
    scene.add(mesh);lights.push(mesh);
  }
  return {
    lights,rooms,
    // fog is the scene's, after the weather has thickened it.
    setTime(time,hour=nominalHour[time]??nominalHour.day,fog=null){
      const lit=time==='dusk'||time==='night';
      for(const mesh of lights)mesh.visible=lit;
      uniforms.share.value=lit?litShare(hour):0;
      uniforms.gain.value=time==='night'?1:.9;
      uniforms.haze.value=fog?.density??0;
      if(fog)uniforms.mist.value.copy(fog.color);
    },
    update(seconds){uniforms.seconds.value=seconds;},
    dispose(){for(const made of masks.values())made?.dispose();}
  };
}
