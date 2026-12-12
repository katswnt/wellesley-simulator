import * as T from './vendor/three.module.min.js';

export function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function extent(poly) {
  const box = [Infinity,Infinity,-Infinity,-Infinity];
  for (const [x,z] of poly) {
    box[0]=Math.min(x,box[0]); box[1]=Math.min(z,box[1]);
    box[2]=Math.max(x,box[2]); box[3]=Math.max(z,box[3]);
  }
  return box;
}

// A shoreline may have hundreds of vertices. Only edges spanning the
// query latitude can cross its ray; cache them once for each immutable ring.
const ringBands=new WeakMap();
// The lowest ground along an outline. The 2 m survey can dip between two corners, and a
// wall whose foot was taken from the corners alone would hang over the dip.
export function lowestGround(poly,ground,spacing=2) {
  let low=Infinity;
  for(let i=0;i<poly.length;i++) {
    const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%poly.length],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/spacing));
    for(let k=0;k<n;k++)low=Math.min(low,ground(ax+(bx-ax)*k/n,az+(bz-az)*k/n));
  }
  return low;
}

// One rule for every exterior window: it is drawn only where its sill clears the ground
// the building is seated on, at each jamb, by sillClearance. On a slope the lowest row
// then exists only where the ground has fallen away, as in a hillside building; the wall
// and the storey lines stay as they are. Jambs are world points [x, sill, z]. Called once
// per window while the campus is built, never per frame.
export const sillClearance=.15;
export const sillClears=(ground,...jambs)=>jambs.every(([x,y,z])=>y>=ground(x,z)+sillClearance);
// The sill a window keeps: its own where it clears, else raised level to the higher jamb's ground
// plus sillClearance when at least sillMinGlass of glass stays under the unmoved head; null drops it.
export const sillMinGlass=.9;
export function seatedSill(ground,sill,head,...jambs){
  const need=Math.max(...jambs.map(([x,,z])=>ground(x,z)))+sillClearance;
  return sill>=need?sill:head-need>=sillMinGlass?need:null;
}

export function contains(poly,x,z) {
  let edges;
  if(poly.length>32) {
    let bands=ringBands.get(poly);
    if(!bands) {
      bands=new Map();
      for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
        const lo=Math.floor(Math.min(poly[i][1],poly[j][1])/16);
        const hi=Math.floor(Math.max(poly[i][1],poly[j][1])/16);
        for(let k=lo;k<=hi;k++) {
          if(!bands.has(k))bands.set(k,[]);
          bands.get(k).push(i);
        }
      }
      ringBands.set(poly,bands);
    }
    edges=bands.get(Math.floor(z/16));
    if(!edges)return false;
  }
  let inside=false;
  const n=edges?edges.length:poly.length;
  for(let k=0;k<n;k++) {
    const i=edges?edges[k]:k, a=poly[i], b=poly[i===0?poly.length-1:i-1];
    if((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}

export {edgeDistance,foot} from './walk-geometry.js';

// Small spatial bins keep collision and placement queries local to a campus block.
export class Grid {
  constructor(size=32) { this.size=size; this.bins=new Map(); }
  key(x,z) { return Math.floor(x/this.size)+','+Math.floor(z/this.size); }
  add(item,box) {
    for(let x=Math.floor(box[0]/this.size); x<=Math.floor(box[2]/this.size);x++)
      for(let z=Math.floor(box[1]/this.size); z<=Math.floor(box[3]/this.size);z++) {
        const key=x+','+z;
        if(!this.bins.has(key)) this.bins.set(key,[]);
        this.bins.get(key).push(item);
      }
  }
  at(x,z) { return this.bins.get(this.key(x,z)) || []; }
}

const triangleUV = [[0,0],[0,1],[1,1]];
const quadUV = [[0,0],[1,0],[1,1],[0,1]];

// The weather a face is given, by its index in a batch's weatherSurface attribute.
export const weatherSurfaces=['exposed','pavement','sheltered','verge'];

export class Batch {
  constructor() {
    this.pos=[]; this.col=[]; this.uv=[];
    this.palette=new Map();
    // Each marked face as its first vertex and its weatherSurfaces index.
    this.parts=new Map(); this.weather=[];
  }
  // Faces that weather treats apart from the rest of the batch: 'pavement' is
  // ploughed or swept after snow, 'sheltered' stays dry under a roof. A part is
  // this batch in all but its surface. A 'verge' holds snow beside a ploughed
  // path. Each part marks its faces in the same batch (weather.js).
  part(surface) {
    const code=weatherSurfaces.indexOf(surface);
    if(!this.parts.has(surface))this.parts.set(surface,new Proxy(this,{get:(batch,key)=>key==='surface'?code:batch[key]}));
    return this.parts.get(surface);
  }
  tint(color) {
    if(color?.isColor)return color;
    // Keep cached conversions local to this batch and its normal working space.
    if(!T.ColorManagement.enabled || T.ColorManagement.workingColorSpace!==T.LinearSRGBColorSpace) {
      return new T.Color(color);
    }
    let tint=this.palette.get(color);
    if(!tint){tint=new T.Color(color);this.palette.set(color,tint);}
    return tint;
  }
  appendTriangle(
    [ax,ay,az], [bx,by,bz], [cx,cy,cz], {r,g,b},
    [u0,v0], [u1,v1], [u2,v2]
  ) {
    this.pos.push(ax,ay,az,bx,by,bz,cx,cy,cz);
    this.col.push(r,g,b,r,g,b,r,g,b);
    this.uv.push(u0,v0,u1,v1,u2,v2);
    if(this.surface)this.weather.push(this.pos.length/3-3,this.surface);
  }
  tri(a,b,c,color,uv=triangleUV) {
    this.appendTriangle(a,b,c,this.tint(color),uv[0],uv[1],uv[2]);
  }
  quad(a,b,c,d,color,uv=quadUV) {
    const tint=this.tint(color);
    this.appendTriangle(a,b,c,tint,uv[0],uv[1],uv[2]);
    this.appendTriangle(a,c,d,tint,uv[0],uv[2],uv[3]);
  }
  geometry() {
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(this.col,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2)); geom.computeVertexNormals();
    if(this.weather.length){
      const surface=new Float32Array(this.pos.length/3);
      for(let i=0;i<this.weather.length;i+=2)surface.fill(this.weather[i+1],this.weather[i],this.weather[i]+3);
      geom.setAttribute('weatherSurface',new T.BufferAttribute(surface,1));
    }
    return geom;
  }
  mesh(scene,map=null) {
    if(!this.pos.length) return;
    const geom=this.geometry(),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map});
    if(geom.attributes.weatherSurface)mat.userData.weatherSurface='by-face';
    geom.userData.campusBatch=true;
    const mesh=new T.Mesh(geom,mat); mesh.receiveShadow=true; scene.add(mesh);
    return mesh;
  }
}

export function triangles(poly,holes=[]) {
  const pt=p=>new T.Vector2(p[0],p[1]);
  const rings=[poly,...holes].map(r=>r.filter((p,i)=>!i||p[0]!==r[0][0]||p[1]!==r[0][1]));
  const flat=rings.flat();
  return T.ShapeUtils.triangulateShape(rings[0].map(pt),rings.slice(1).map(r=>r.map(pt))).map(face=>face.map(i=>flat[i]));
}

export function texture(type) {
  const canvas=document.createElement('canvas'),size=256; canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'), random=seeded(842);
  ctx.fillStyle=type==='roof'?'#b6b8b8':type==='stone'?'#a3a29f':'#bdb4a8'; ctx.fillRect(0,0,size,size);
  const rows=type==='glass'?3:type==='brick'?30:type==='stone'?13:19;
  for(let row=0;row<rows;row++) {
    const h=size/rows, width=type==='glass'?64:type==='brick'?23:type==='stone'?32:17;
    let x=type==='glass'?0:-(row%2)*width/2;
    while(x<size) {
      const w=width*(type==='stone'?0.55+random()*0.9:1),tone=Math.floor(209+random()*43);
      ctx.fillStyle='rgb('+tone+','+tone+','+(tone-1)+')';
      ctx.fillRect(x+.6,row*h+.7,w-.7,h-1); x+=w;
    }
  }
  const tex=new T.CanvasTexture(canvas); tex.colorSpace=T.SRGBColorSpace; tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.anisotropy=4; return tex;
}

export class Instances {
  constructor(geometry,material) {this.geometry=geometry; this.material=material; this.items=[];}
  add(x,y,z,sx,sy,sz,color,rotation=0,tilt=0,pitch=0) {
    this.items.push([x,y,z,sx,sy,sz,color,rotation,tilt,pitch]);
  }
  mesh(scene) {
    if(!this.items.length)return;
    const mesh=new T.InstancedMesh(this.geometry,this.material,this.items.length),obj=new T.Object3D(),tint=new T.Color();
    this.items.forEach(([x,y,z,sx,sy,sz,color,rotation,tilt,pitch],i)=>{
      obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);obj.rotation.set(pitch,rotation,tilt,'YXZ');obj.updateMatrix();
      mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,tint.set(color));
    });
    mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);return mesh;
  }
}
