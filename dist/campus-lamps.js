import * as T from './vendor/three.module.min.js';

// The College lighting study gives a 10 ft lantern mounting height. The crook,
// ballast plinth and diffuser proportions follow the Archives drawing and the
// present-day College Road photograph. Dimensions are in metres.
const iron='#26282a', rim='#3d4141';
// The steepest sampled plinth corner is 23.3 cm below its centre.
// Carry the foot into the soil without raising or lowering the lantern.
export const lampFootDepth=.25;
function builder(){
  const positions=[],colors=[],indices=[];
  const vertex=(x,y,z)=>{positions.push(x,y,z);return positions.length/3-1;};
  function rings(rows,tint){
    const n=rows[0].length,color=new T.Color(tint);
    let last;
    for(const row of rows){
      const current=row.map(p=>{colors.push(color.r,color.g,color.b);return vertex(...p);});
      if(last)for(let j=0;j<n;j++){
        const k=(j+1)%n;indices.push(last[j],current[j],last[k],last[k],current[j],current[k]);
      }
      last=current;
    }
  }
  function profile(cx,sections,sides,tint,angle=0){
    rings(sections.map(([y,r])=>Array.from({length:sides},(_,i)=>{
      const a=i*2*Math.PI/sides+angle;return [cx+Math.cos(a)*r,y,Math.sin(a)*r];
    })),tint);
  }
  function tube(line,sides,tint){
    rings(line.map(([x,y,r],i)=>{
      const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)];
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      return Array.from({length:sides},(_,j)=>{
        const t=2*Math.PI*j/sides,c=r*Math.cos(t)/len;
        return [x+c*(b[1]-a[1]),y-c*(b[0]-a[0]),r*Math.sin(t)];
      });
    }),tint);
  }
  function geometry(){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
  }
  return {geometry,tube,profile,rings};
}

export function campusLampGeometry(detail=true){
  const frame=builder(),panes=builder(),head=-.275,glassSides=6;
  const box=(y,r)=>[y,r*Math.SQRT2];
  if(!detail){
    // At these distances the diffuser is about one pixel wide. Keep the
    // plinth, taper, curved arm, six glass faces, cap and pointed finial.
    frame.profile(0,[box(-lampFootDepth,.258),box(0,.258),box(.535,.198),box(.539,.035)],4,iron,Math.PI/4);
    frame.profile(0,[[.534,.085],[.67,.045],[3.49,.028]],5,iron);
    frame.tube([[0,3.48,.028],[-.015,3.74,.027],[-.16,3.85,.026],[-.33,3.78,.024],[-.425,3.60,.023],[-.39,3.49,.022],[head,3.474,.018],[-.207,3.55,.015],[-.239,3.641,.009]],4,iron);
    frame.profile(head,[[3.257,.164],[3.29,.15],[3.34,.026],[3.47,.012]],glassSides,iron);
    panes.profile(head,[[2.914,.098],[3.257,.152]],glassSides,'#e3e0cf');
    frame.profile(head,[[2.748,.003],[2.85,.071],[2.927,.105]],glassSides,iron);
    return {frame:frame.geometry(),panes:panes.geometry()};
  }
  frame.profile(0,[box(-lampFootDepth,.258),box(0,.258),box(.025,.263),box(.51,.207),box(.535,.198),box(.539,.035)],4,iron,Math.PI/4);
  frame.profile(0,[[.534,.108],[.57,.078],[.67,.045],[2.75,.035],[3.49,.028]],8,iron);
  frame.profile(0,[[2.74,.036],[2.746,.043],[2.77,.042],[2.778,.035]],8,rim);
  const line=[[0,3.465],[.001,3.64],[-.012,3.76],[-.087,3.845],[-.18,3.86],[-.282,3.821],[-.377,3.735],[-.426,3.635],[-.432,3.54],[-.408,3.484],[-.354,3.463],[head,3.474],[-.223,3.514],[-.198,3.565],[-.203,3.614],[-.227,3.645],[-.251,3.643],[-.274,3.621]];
  frame.tube(line.map(([x,y],i)=>[x,y,(i===line.length-1?.004:i<3?.028:.023)]),6,iron);
  frame.profile(head,[[3.29,.070],[3.32,.034],[3.35,.025],[3.39,.012],[3.463,.01]],6,iron);
  frame.profile(head,[[3.257,.164],[3.278,.166],[3.297,.149],[3.326,.048],[3.345,.024]],glassSides,iron);
  const lower=2.914,upper=3.257,r0=.098,r1=.152;
  panes.profile(head,[[lower,r0],[upper,r1]],glassSides,'#e3e0cf');
  for(let i=0;i<glassSides;i++){
    const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
    const ring=(r,y,w)=>[[-w,0],[0,w],[w,0],[0,-w]].map(([u,v])=>[head+c*(r+v)-s*u,y,s*(r+v)+c*u]);
    frame.rings([ring(r0,lower,.009),ring(r1,upper,.012)],rim);
  }
  frame.profile(head,[[2.748,.003],[2.772,.023],[2.81,.033],[2.834,.042],[2.855,.077],[lower,.106],[lower+.018,.104]],glassSides,iron);
  return {frame:frame.geometry(),panes:panes.geometry()};
}

// This verge is visible in the College Road photograph. Its point on the
// mapped road is approximate. Other lamp sites follow the simulated paths.
export const beebeRoadLamp={x:-248.9,z:-181.6,yaw:-.88};

function lampMeshGeometry(detail){
  const {frame,panes}=campusLampGeometry(detail),result=new T.BufferGeometry();
  const count=frame.attributes.position.count;
  for(const name of ['position','normal','color']){
    const a=frame.attributes[name],b=panes.attributes[name];
    const values=new Float32Array(a.array.length+b.array.length);
    values.set(a.array);values.set(b.array,a.array.length);
    result.setAttribute(name,new T.BufferAttribute(values,a.itemSize));
  }
  const glass=new Uint8Array(count+panes.attributes.position.count);glass.fill(1,count);
  result.setAttribute('lampGlass',new T.BufferAttribute(glass,1));
  const indices=[...frame.index.array,...panes.index.array.map(i=>i+count)];
  result.setIndex(indices);result.computeBoundingSphere();return result;
}

export function addCampusLamps(scene,sites){
  // Each tile needs one instanced draw at either distance. A per-vertex mask
  // restricts the shared material's evening emission to the diffuser panes.
  const material=new T.MeshLambertMaterial({vertexColors:true,emissive:0xffe1aa,emissiveIntensity:0,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float lampGlass; varying float vLampGlass;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLampGlass=lampGlass;');
    shader.fragmentShader='varying float vLampGlass;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vLampGlass;');
  };
  const near=lampMeshGeometry(true),far=lampMeshGeometry(false),cells=new Map();
  for(const s of sites){
    const x=Math.floor(s.x/180),z=Math.floor(s.z/180),key=`${x},${z}`;
    if(!cells.has(key))cells.set(key,{x:(x+.5)*180,z:(z+.5)*180,sites:[]});
    cells.get(key).sites.push(s);
  }
  const matrix=new T.Object3D(),slots=[];
  // A single close-up draw keeps the metal bands and complete crook of each
  // nearby lamp. Distant lanterns share one smaller instanced draw per tile.
  const close=new T.InstancedMesh(near,material,sites.length);
  close.instanceMatrix.setUsage(T.DynamicDrawUsage);close.name='Wellesley lantern detail';
  close.count=0;close.visible=false;scene.add(close);
  for(const cell of cells.values()){
    const mesh=new T.InstancedMesh(far,material,cell.sites.length);mesh.name='Wellesley lantern';
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    cell.sites.forEach(({x,y,z,yaw},i)=>{
      matrix.position.set(x,y,z);matrix.rotation.y=yaw;matrix.updateMatrix();mesh.setMatrixAt(i,matrix.matrix);
      const slot={x,z,detail:false,matrix:matrix.matrix.clone(),cell};slots.push(slot);
    });
    mesh.computeBoundingSphere();cell.mesh=mesh;scene.add(mesh);
  }
  function update(x,z){
    let changed=false;
    for(const cell of cells.values()){
      const d=(x-cell.x)**2+(z-cell.z)**2;
      cell.mesh.visible=cell.mesh.count>0&&d<570**2;
    }
    // A little hysteresis keeps a stationary lamp from flickering at the switch.
    for(const slot of slots){
      const detail=(x-slot.x)**2+(z-slot.z)**2<(slot.detail?78:72)**2;
      if(detail!==slot.detail){changed=true;slot.detail=detail;slot.cell.changed=true;}
    }
    if(!changed)return;
    close.count=0;
    for(const cell of cells.values())if(cell.changed)cell.mesh.count=0;
    for(const slot of slots){
      if(slot.detail)close.setMatrixAt(close.count++,slot.matrix);
      else if(slot.cell.changed)slot.cell.mesh.setMatrixAt(slot.cell.mesh.count++,slot.matrix);
    }
    close.visible=close.count>0;
    if(close.visible){close.instanceMatrix.needsUpdate=true;close.computeBoundingSphere();}
    for(const cell of cells.values())if(cell.changed){
      cell.mesh.instanceMatrix.needsUpdate=true;cell.changed=false;
      cell.mesh.visible=cell.mesh.count>0&&(x-cell.x)**2+(z-cell.z)**2<570**2;
    }
  }
  function setTime(time){material.emissiveIntensity=time==='night'?1.15:time==='dusk'?.55:0;}
  return {update,setTime};
}
