import * as T from './vendor/three.module.min.js';

// Roads, roofs and windows share materials across campus. Retain one draw per
// material, with an index containing only triangles in visible 128 m cells.
// Cell boxes bound all three vertices, even where a long facade crosses a tile.
function prepare(mesh){
  const g=mesh.geometry,pos=g.attributes.position.array,count=g.attributes.position.count;
  const indices=count>65535?new Uint32Array(count):new Uint16Array(count);
  const cells=new Map(),runs=[];
  for(let vertex=0;vertex<count;vertex+=3){
    const i=vertex*3,ax=pos[i],ay=pos[i+1],az=pos[i+2],bx=pos[i+3],by=pos[i+4],bz=pos[i+5],cx=pos[i+6],cy=pos[i+7],cz=pos[i+8];
    const col=Math.floor((ax+bx+cx)/(3*128)),row=Math.floor((az+bz+cz)/(3*128));
    const key=col*4096+row;
    let cell=cells.get(key);
    if(!cell){cell={box:new T.Box3(),visible:true};cells.set(key,cell);}
    const {min,max}=cell.box;
    min.x=Math.min(min.x,ax,bx,cx);min.y=Math.min(min.y,ay,by,cy);min.z=Math.min(min.z,az,bz,cz);
    max.x=Math.max(max.x,ax,bx,cx);max.y=Math.max(max.y,ay,by,cy);max.z=Math.max(max.z,az,bz,cz);
    const previous=runs.at(-1);
    if(previous?.cell===cell)previous.end=vertex+3;
    else runs.push({cell,start:vertex,end:vertex+3});
    indices[vertex]=vertex;indices[vertex+1]=vertex+1;indices[vertex+2]=vertex+2;
  }
  const tiles=[...cells.values()];
  if(tiles.length<4)return null;
  for(const cell of tiles)cell.box.expandByScalar(.03);
  const index=new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage);
  g.setIndex(index);g.userData.culledTriangleList=true;
  return frustum=>{
    let changed=false;
    for(const cell of tiles){
      const visible=frustum.intersectsBox(cell.box);
      if(visible!==cell.visible){cell.visible=visible;changed=true;}
    }
    if(!changed)return;
    // Preserve the original primitive order, including coplanar trim. Nothing
    // is uploaded when movement leaves the set of visible cells unchanged.
    let used=0;
    for(const run of runs)if(run.cell.visible){
      for(let i=run.start;i<run.end;i++)indices[used++]=i;
    }
    mesh.visible=used>0;g.setDrawRange(0,used);
    if(used){index.clearUpdateRanges();index.addUpdateRange(0,used);index.needsUpdate=true;}
  };
}
export function createCampusBatchCulling(scene){
  const updates=[],identity=new T.Matrix4(),frustum=new T.Frustum();
  const projection=new T.Matrix4(),last=new T.Matrix4();
  scene.updateMatrixWorld(true);
  scene.traverse(mesh=>{
    const g=mesh.geometry;
    if(g?.userData.campusBatch && !g.index && g.attributes.position.count>=18000 && mesh.matrixWorld.equals(identity)){
      const update=prepare(mesh);if(update)updates.push(update);
    }
  });
  return camera=>{
    camera.updateWorldMatrix(true,false);projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(last.equals(projection))return;
    last.copy(projection);frustum.setFromProjectionMatrix(projection);
    for(const update of updates)update(frustum);
  };
}
