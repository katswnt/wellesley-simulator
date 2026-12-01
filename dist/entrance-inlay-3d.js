import * as T from './vendor/three.module.min.js';
import {entranceInlay} from './entrance-inlay.js';

// Sample the pavement or exterior steps actually rendered at the threshold.
// The nearby roof, shrub, and vertical wall faces cannot serve as the surface.
function inlayVertices(scene,portal,heightAt){
  const points=entranceInlay(portal).flat().map(([x,z])=>{
    const ground=heightAt(x,z);return {x,z,ground,y:ground};
  });
  const xs=points.map(p=>p.x),zs=points.map(p=>p.z),xmin=Math.min(...xs),xmax=Math.max(...xs),zmin=Math.min(...zs),zmax=Math.max(...zs);
  scene.traverse(mesh=>{
    const g=mesh.geometry;
    if(!g?.userData.campusBatch||mesh.parent!==scene)return;
    if(!g.boundingBox)g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    if(max.x<xmin||min.x>xmax||max.z<zmin||min.z>zmax)return;
    const a=g.attributes.position.array;
    for(let i=0;i<a.length;i+=9){
      const ax=a[i],az=a[i+2],bx=a[i+3],bz=a[i+5],cx=a[i+6],cz=a[i+8];
      if(Math.min(ax,bx,cx)>xmax||Math.max(ax,bx,cx)<xmin||Math.min(az,bz,cz)>zmax||Math.max(az,bz,cz)<zmin)continue;
      const ux=bx-ax,uz=bz-az,vx=cx-ax,vz=cz-az,det=ux*vz-uz*vx;
      if(Math.abs(det)<.001)continue;
      for(const p of points){
        const dx=p.x-ax,dz=p.z-az,s=(dx*vz-dz*vx)/det,t=(ux*dz-uz*dx)/det;
        if(s<0||t<0||s+t>1)continue;
        const y=a[i+1]+s*(a[i+4]-a[i+1])+t*(a[i+7]-a[i+1]);
        if(y>p.y&&y<p.ground+.68)p.y=y;
      }
    }
  });
  return points.flatMap(p=>[p.x,p.y+.016,p.z]);
}

export function addEntranceInlay(scene,heightAt){
  const geometry=new T.BufferGeometry();
  const position=new T.Float32BufferAttribute(new Float32Array(12*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',position);
  geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11]);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color:'#decc99',side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  mesh.name='Active entrance inlay';mesh.visible=false;scene.add(mesh);
  const cache=new WeakMap();let last;
  return portal=>{
    if(last===portal)return;
    last=portal;mesh.visible=Boolean(portal);
    if(!portal)return;
    let vertices=cache.get(portal);
    if(!vertices){vertices=inlayVertices(scene,portal,heightAt);cache.set(portal,vertices);}
    position.array.set(vertices);position.needsUpdate=true;geometry.computeBoundingSphere();
  };
}
