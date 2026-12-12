import * as T from './vendor/three.module.min.js';

// Directions on the ground: small lantern-coloured chevrons lie on the walk ahead of the explorer,
// about the next 60 m of it, pointing the way. They stay put on the ground as the explorer walks
// on, and a soft glow runs along them toward the destination, unless the visitor asks for less motion.
const spacing=3.2,ahead=60,count=Math.ceil(ahead/spacing)+1;
const warm=new T.Color('#ff9a3d'),glow=new T.Color('#ffe2a6');

// A chevron pointing along +z, lying flat: about a metre across. grow widens it into its dark rim,
// which keeps the lantern colour legible on pale paving in daylight.
function chevron(grow=0){
  const s=new T.Shape(),w=.52+grow,tip=.46+grow*1.4,back=-.36-grow,notch=.14-grow*.6,arm=-.08+grow*.2;
  s.moveTo(0,tip);s.lineTo(w,arm);s.lineTo(w,back);s.lineTo(0,notch);s.lineTo(-w,back);s.lineTo(-w,arm);s.closePath();
  const g=new T.ShapeGeometry(s);
  g.rotateX(Math.PI/2);
  return g;
}

export function createRouteMarks(scene,height){
  const flat={transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,toneMapped:false,side:T.DoubleSide};
  const material=new T.MeshBasicMaterial({...flat,color:'#ffffff',opacity:.95});
  const rimMaterial=new T.MeshBasicMaterial({...flat,color:'#5a2a10',opacity:.5});
  const rim=new T.InstancedMesh(chevron(.09),rimMaterial,count),mesh=new T.InstancedMesh(chevron(),material,count);
  rim.name='route-mark-rims';mesh.name='route-marks';
  for(const m of [rim,mesh]){m.frustumCulled=false;m.visible=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);}
  rim.renderOrder=2;mesh.renderOrder=3;
  for(let i=0;i<count;i++)mesh.setColorAt(i,warm);
  const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const m=new T.Matrix4(),colour=new T.Color(),fitted=new Map();
  let points=null,along=[],total=0;

  function set(next){
    fitted.clear();
    points=next?.length>1?next:null;
    along=[0];total=0;
    if(points)for(let i=1;i<points.length;i++)along.push(total+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
    mesh.visible=rim.visible=Boolean(points);
  }
  function at(d){
    let i=1;while(i<along.length-1&&along[i]<d)i++;
    const a=points[i-1],b=points[i],len=along[i]-along[i-1]||1,t=Math.max(0,Math.min(1,(d-along[i-1])/len));
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[0]-a[0],b[1]-a[1])];
  }
  // Sample the same deck as the route. Fit the longitudinal and cross
  // grades once per mark, then lift just enough to clear every rim vertex.
  // Keep the ground below a deck from tipping the arrow over its edge.
  function surface(d){
    if(fitted.has(d))return fitted.get(d);
    const [x,z,yaw]=at(d),sin=Math.sin(yaw),cos=Math.cos(yaw),base=height(x,z);
    const dy=(u,v)=>{
      const h=height(x+cos*u+sin*v,z-sin*u+cos*v)-base;
      return Math.abs(h)<.5?h:0;
    };
    const du=(dy(.61,0)-dy(-.61,0))/1.22,dv=(dy(0,.586)-dy(0,-.45))/1.036;
    let lift=0;
    for(const geometry of [rim.geometry,mesh.geometry]){
      const positions=geometry.getAttribute('position');
      for(let j=0;j<positions.count;j++){
        const u=positions.getX(j),v=positions.getZ(j);
        lift=Math.max(lift,dy(u,v)-du*u-dv*v);
      }
    }
    const frame={x,y:base+lift+.045,z,sin,cos,du,dv};
    fitted.set(d,frame);
    return frame;
  }
  function nearest(x,z){
    let best=Infinity,where=0;
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz||1;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2));
      const d=(ax+t*dx-x)**2+(az+t*dz-z)**2;
      if(d<best){best=d;where=along[i-1]+t*Math.sqrt(len2);}
    }
    return where;
  }
  function update(t,walker){
    if(!points||!walker||!Number.isFinite(walker.x)){mesh.visible=rim.visible=false;return;}
    mesh.visible=rim.visible=true;
    const here=nearest(walker.x,walker.z),first=Math.ceil((here+1.2)/spacing);
    for(let k=0;k<count;k++){
      const d=(first+k)*spacing,gone=d>total-.5;
      const {x,y,z,sin,cos,du,dv}=surface(Math.min(d,total));
      // Marks shrink away at the far end of what is shown, and are hidden past the destination.
      const fade=gone?0:Math.min(1,(here+ahead-d)/12,(d-here)/2.5);
      const f=Math.max(0,fade);
      m.set(cos*f,0,sin*f,x, du*f,f,dv*f,y, -sin*f,0,cos*f,z, 0,0,0,1);
      mesh.setMatrixAt(k,m);rim.setMatrixAt(k,m);
      const wave=calm?.matches?0:Math.max(0,Math.sin((d-t*6)/9))**6;
      mesh.setColorAt(k,colour.copy(warm).lerp(glow,wave*.7));
    }
    mesh.instanceMatrix.needsUpdate=rim.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
  }
  return {set,update,dispose(){for(const m of [rim,mesh]){scene.remove(m);m.geometry.dispose();m.material.dispose();m.dispose?.();}}};
}
