import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';

// The campus as world.js lays it out, without a GPU: the terrain, the buildings and the grounds.
// Canvas textures are drawn into a context that does nothing.
const context=new Proxy(function(){},{get:(_,key)=>key==='canvas'?{width:1,height:1}:key==='measureText'?()=>({width:1}):
  key==='getImageData'||key==='createImageData'?(...size)=>{const [w,h]=size.length>2?size.slice(2):size;return {data:new Uint8ClampedArray(w*h*4),width:w,height:h};}:
  ()=>context,set:()=>true});
const previous={document:globalThis.document,localStorage:globalThis.localStorage};
globalThis.document={createElement:()=>({getContext:()=>context,width:1,height:1,style:{}})};
globalThis.localStorage={getItem:()=>null,setItem(){}};
const {geo}=await import('../dist/map-data.js');
const {buildTerrain}=await import('../dist/terrain.js');
const {buildCampus}=await import('../dist/campus-buildings.js');
const {campusCollision}=await import('../dist/world.js');
const {makeGrounds}=await import('../dist/campus-grounds.js');
const {onSportGround}=await import('../dist/sport-ground-site.js');
const {createWeather}=await import('../dist/weather.js');
const {weatherSurfaces}=await import('../dist/landscape-kit.js');
const {inStairTerrainCut}=await import('../dist/campus-stairs.js');
const {jewettStair,jewettStairPoint}=await import('../dist/jewett-stair-site.js');
const scene=new T.Scene(),terrain=buildTerrain(scene,geo);
const {hAt,paving,rooted}=campusCollision(terrain.groundHeight);
buildCampus(scene,geo,terrain.groundHeight);
const grounds=makeGrounds(scene,geo,hAt,(x,z,m)=>rooted(x,z,m)||onSportGround(x,z),terrain.waterAt,terrain.bridgeHeight,paving,terrain.groundHeight);
if(previous.document)globalThis.document=previous.document;else delete globalThis.document;
if(previous.localStorage)globalThis.localStorage=previous.localStorage;else delete globalThis.localStorage;
// Where a visitor stands, as world.js has it: the pavement where there is one, the ground elsewhere.
const standing=(x,z)=>Math.max(hAt(x,z),grounds.surface.groundAt(x,z)??-Infinity);
const meshes=[];scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.position)meshes.push(o);});

// Calls fn(a,b,c,mesh) with each triangle's world corners.
function eachTriangle(mesh,fn){
  const g=mesh.geometry,p=g.attributes.position,index=g.index,n=index?index.count:p.count;
  mesh.updateMatrixWorld(true);
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),m=mesh.matrixWorld;
  for(let i=0;i+2<n;i+=3){
    const at=k=>index?index.getX(i+k):i+k;
    a.fromBufferAttribute(p,at(0)).applyMatrix4(m);b.fromBufferAttribute(p,at(1)).applyMatrix4(m);c.fromBufferAttribute(p,at(2)).applyMatrix4(m);
    fn(a,b,c,at(0));
  }
}

// The height of a triangle over (x, z), or null when (x, z) is outside it.
function heightIn({a,b,c},x,z){
  const d=(b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z);if(Math.abs(d)<1e-9)return null;
  const u=((x-a.x)*(c.z-a.z)-(c.x-a.x)*(z-a.z))/d,v=((b.x-a.x)*(z-a.z)-(x-a.x)*(b.z-a.z))/d;
  return u<-1e-6||v<-1e-6||u+v>1+1e-6?null:a.y+u*(b.y-a.y)+v*(c.y-a.y);
}
const drawn=mesh=>mesh.visible!==false&&[].concat(mesh.material).some(m=>!m.transparent&&m.visible!==false);

test('every paved floor a visitor walks on is ploughed or sheltered in snow',()=>{
  // The top of what is drawn where a visitor stands on ground the walking rules call paved (the
  // path and road surfaces, and the hand-laid forecourts, yards, terraces and porches) must not
  // hold snow, which weather.js lays on anything facing the sky. Grey there is paving; lawn,
  // beds, mulch, gravel and timber are other colours. A stoop may hold snow; a drive, a yard or a
  // forecourt drawn outside the pavement batches is reported by the 8 m square it lies in.
  const edge1=new T.Vector3(),edge2=new T.Vector3(),normal=new T.Vector3(),color=new T.Color(),hsl={};
  const candidates=[],near=new Set(),key=(x,z)=>Math.floor(x/2)+','+Math.floor(z/2);
  for(const mesh of meshes){
    const materials=[].concat(mesh.material);
    if(!drawn(mesh)||!materials.some(m=>m.isMeshLambertMaterial))continue;
    if(materials.some(m=>m.userData.weatherSurface==='pavement'))continue;
    const colors=mesh.geometry.attributes.color,marked=mesh.geometry.attributes.weatherSurface;
    eachTriangle(mesh,(a,b,c,first)=>{
      if(marked?.getX(first))return;
      normal.crossVectors(edge1.subVectors(b,a),edge2.subVectors(c,a));
      const area=normal.length()/2;
      if(area<1e-4||Math.abs(normal.y)/(2*area)<.8)return;
      const x=(a.x+b.x+c.x)/3,y=(a.y+b.y+c.y)/3,z=(a.z+b.z+c.z)/3;
      if(Math.abs(y-standing(x,z))>.1)return;
      if(!paving(x,z)&&grounds.surface.groundAt(x,z)==null)return;
      if(colors)color.fromBufferAttribute(colors,first);else color.copy(materials[0].color);
      color.getHSL(hsl);
      if(hsl.s>=.2||hsl.l>.97)return;
      candidates.push({x,y,z,area,color:'#'+color.getHexString(T.SRGBColorSpace)});near.add(key(x,z));
    });
  }
  // Only the top surface shows: a box's underside, or a floor under a planter, a bench or a
  // column base, holds no snow that anyone sees.
  const cover=new Map();
  for(const mesh of meshes){
    if(!drawn(mesh))continue;
    eachTriangle(mesh,(a,b,c)=>{
      const x0=Math.floor(Math.min(a.x,b.x,c.x)/2),x1=Math.floor(Math.max(a.x,b.x,c.x)/2);
      const z0=Math.floor(Math.min(a.z,b.z,c.z)/2),z1=Math.floor(Math.max(a.z,b.z,c.z)/2);
      if((x1-x0+1)*(z1-z0+1)>400)return;
      let t=null;
      for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
        const k=i+','+j;if(!near.has(k))continue;
        t??={a:a.clone(),b:b.clone(),c:c.clone()};
        if(!cover.has(k))cover.set(k,[]);cover.get(k).push(t);
      }
    });
  }
  const cells=new Map();
  for(const f of candidates){
    const above=standing(f.x,f.z)+1;
    if((cover.get(key(f.x,f.z))??[]).some(t=>{const y=heightIn(t,f.x,f.z);return y!==null&&y>f.y+.005&&y<above;}))continue;
    const k=Math.floor(f.x/8)+','+Math.floor(f.z/8),cell=cells.get(k)??{area:0,x:f.x,z:f.z,color:f.color};
    cell.area+=f.area;cells.set(k,cell);
  }
  const snowed=[...cells.values()].filter(cell=>cell.area>6).map(cell=>`${cell.area.toFixed(1)} m² of ${cell.color} near ${cell.x.toFixed(1)}, ${cell.z.toFixed(1)}`);
  assert.deepEqual(snowed,[],'paving that is whitened by snow; draw it into batch.part("pavement") or, under a roof, batch.part("sheltered")');
});

test('Tower Court’s service loop is ploughed and the floor under its porte cochère stays dry',()=>{
  const surfaces=new Set();
  for(const mesh of meshes){
    const colors=mesh.geometry.attributes.color,marked=mesh.geometry.attributes.weatherSurface;
    if(!colors||!marked)continue;
    const color=new T.Color();
    eachTriangle(mesh,(a,b,c,first)=>{
      if(Math.hypot(a.x+272,a.z-34)>22)return;
      color.fromBufferAttribute(colors,first);
      const hex=color.getHexString(T.SRGBColorSpace);
      if(hex==='747573'||hex==='737472')surfaces.add(hex+' '+weatherSurfaces[marked.getX(first)]);
    });
  }
  assert.deepEqual([...surfaces].sort(),['737472 sheltered','747573 pavement']);
});

test('covering the campus for snow keeps each material’s own shader',()=>{
  // three.js names a shader program by the source of onBeforeCompile unless a material says
  // otherwise. The terrain's stair cuts live in one such function; if the snow cover gave every
  // lawn the same name, the cut-out lawn would be drawn with the plain one's shader, over the stairs.
  const materials=[...new Set(meshes.flatMap(m=>[].concat(m.material)))].filter(m=>m.isMeshLambertMaterial&&!m.transparent);
  const before=new Map(materials.map(m=>[m,m.customProgramCacheKey()]));
  const weather=createWeather(scene);weather.set('snow');
  const named=new Map();
  for(const m of materials){
    const key=m.customProgramCacheKey();
    if(!named.has(key))named.set(key,before.get(m));
    assert.equal(named.get(key),before.get(m),'two materials with different shaders now share one: '+key.slice(0,80));
  }
  weather.dispose();
});

test('walking up under Jewett, the walker’s feet stay on the topmost drawn surface',()=>{
  // Up the Jewett stair from the Davis side, under the gallery bridge, to the Quad landing.
  // Nothing drawn may stand over the feet: the terrain is left out only inside the cut the
  // stair makes in it (campus-stairs.js), which the terrain shader discards. On the lower flights
  // the walker rises on an even ramp rather than step by step, so that a walk up them does not
  // jolt (campus-stairs.test.mjs), and the feet may pass up to half a riser under a tread's nosing.
  const route=[],rows=jewettStair.rows;
  const slack=s=>{
    const i=rows.findIndex(row=>row[0]>=s),row=rows[i];
    return row?.[2]&&rows[i-1][1]!=null&&row[1]!=null?Math.abs(rows[i-1][1]-row[1])/row[2]/2+.05:.05;
  };
  // A station on a riser's line, where either tread is the right answer, is left out.
  const risers=rows.flatMap((row,i)=>row[2]?Array.from({length:row[2]+1},(_,k)=>rows[i-1][0]+(row[0]-rows[i-1][0])*k/row[2]):[row[0]]);
  for(let s=63;s>=-4;s-=.25)if(risers.every(r=>Math.abs(r-s)>.02))for(const v of [-3,0,3])route.push([...jewettStairPoint(s,v),slack(s)]);
  const [x0,z0,x1,z1]=route.reduce(([l,n,r,f],[x,z])=>[Math.min(l,x),Math.min(n,z),Math.max(r,x),Math.max(f,z)],[Infinity,Infinity,-Infinity,-Infinity]);
  const near=[];
  for(const mesh of meshes){
    if(!drawn(mesh))continue;
    const terrainTile=mesh.name==='Wellesley campus terrain';
    eachTriangle(mesh,(a,b,c)=>{
      if(Math.max(a.x,b.x,c.x)<x0||Math.min(a.x,b.x,c.x)>x1||Math.max(a.z,b.z,c.z)<z0||Math.min(a.z,b.z,c.z)>z1)return;
      near.push({a:a.clone(),b:b.clone(),c:c.clone(),terrainTile,name:mesh.name});
    });
  }
  const buried=[];
  for(const [x,z,allowed] of route){
    const feet=standing(x,z);
    let top=-Infinity,what='';
    for(const t of near){
      if(t.terrainTile&&inStairTerrainCut(x,z))continue;
      const y=heightIn(t,x,z);
      if(y!==null&&y<feet+1.5&&y>top){top=y;what=t.name||'unnamed batch';}
    }
    if(top>feet+allowed)buried.push(`${(top-feet).toFixed(2)} m of ${what} over the feet at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  assert.deepEqual(buried.slice(0,8),[]);
});

test('the four mapped Green passages stay dry, with snow along the open kerbs',()=>{
  const ways=geo.paths.filter(p=>p.greenDrive&&p.tunnel==='building_passage');
  assert.equal(ways.length,4);
  const probes=ways.map(way=>{
    const i=Math.floor((way.points.length-1)/2),[x,z]=way.points[i],[u,v]=way.points[i+1];
    return {x:(x+u)/2,z:(z+v)/2,y:-Infinity};
  });
  probes.push({x:60.71,z:19.39,y:-Infinity});
  let kerbs=0;
  for(const mesh of meshes){
    if(!mesh.geometry.userData.campusBatch)continue;
    const marked=mesh.geometry.attributes.weatherSurface;
    eachTriangle(mesh,(a,b,c,first)=>{
      if(a.x<10||a.x>80||a.z< -25||a.z>55)return;
      const finish=marked?weatherSurfaces[marked.getX(first)]:mesh.material.userData.weatherSurface;
      if(finish==='verge')kerbs++;
      for(const q of probes){
        const y=heightIn({a,b,c},q.x,q.z);
        if(y!==null&&y>q.y&&Math.abs(y-standing(q.x,q.z))<.06){q.y=y;q.finish=finish;}
      }
    });
  }
  assert.ok(kerbs>25);
  assert.deepEqual(probes.map(p=>p.finish),['sheltered','sheltered','sheltered','sheltered','pavement']);
});
