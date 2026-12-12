import * as T from './vendor/three.module.min.js';
import {Grid,contains,extent,seeded} from './landscape-kit.js';
import {foot} from './walk-geometry.js';
import {onFloraPaving} from './global-flora-site.js';
import {atGreenSideSteps} from './green-side-steps.js';
import {geo} from './map-data.js';
import {bedKinds,bedSeason} from './season.js';
import {atlasSize,drawPlantAtlas,mulchRow,plantTiles} from './campus-planting-atlas.js';
import {bedMixes,doorBeds,entranceStyles,ivyWalls,laterDoors,placeBeds,wallAt,woodlandBeds} from './campus-beds.js';

// The kind of planting (season.js bedKinds) each atlas tile follows through the year.
const kindOf=Object.fromEntries(bedKinds.map((kind,i)=>[kind,i]));
export const tileKind=[
  'bulbs','bulbs','annuals','annuals','perennials','perennials','perennials','mums',
  'evergreen','evergreen','azalea','hydrangea','ivy','stems','perennials','grasses'
].map(kind=>kindOf[kind]);
// Width and height in metres of a full-grown plant drawn from each tile.
const tileSize=[[.42,.46],[.40,.50],[.44,.30],[.44,.36],[.62,.82],[.72,.50],[.62,.76],[.52,.44],
  [.95,.80],[.62,.22],[1.15,1.05],[1.10,1.05],[0,0],[0,0],[.56,.50],[.78,.96]];
// A layered spot holds one of each: a spring bulb, a summer annual and an autumn chrysanthemum.
const seasonalLayer=[[plantTiles.daffodil,plantTiles.tulip],[plantTiles.impatiens,plantTiles.marigold],[plantTiles.mum]];

// Nothing grows across a door's approach: a corridor this deep and this wide each side of
// the line out from the door. Plants also keep this far from a walk's edge.
export const doorClearance=Object.freeze({depth:4.5,half:1.3});
export const walkClearance=.25;
// The most the ground may fall across one plant's spread before the spot is left as lawn.
export const plantSlope=.32;

// Every bed: those at the doors of the buildings listed in campus-beds.js and the others.
// solid says where a building stands, so door beds can be moved out to its wall.
export function campusBeds(buildings,solid=()=>false,woods=[]){
  const doors=buildings.filter(b=>entranceStyles[b.id]).flatMap(b=>{
    const beds=doorBeds(b.id,b.door,b.arrival,entranceStyles[b.id]);
    // Both rows on one side move out together, by the wall behind the back row.
    return beds.map((bed,i)=>{
      const back=beds[i%2],shift=wallAt(solid,back,back.v);
      return {...bed,x:bed.x+bed.out[0]*shift,z:bed.z+bed.out[1]*shift,source:b.id,later:laterDoors.includes(b.id)};
    });
  });
  return [...doors,...placeBeds,...woods.map(bed=>({...bed,later:true}))];
}

// ground is the height a visitor stands at, land the surveyed ground: where they differ a
// stair, landing or terrace is built and nothing is planted. doors are [door, arrival] pairs.
// obstacles are planting already placed by hand, as [x, z, radius]. outlines are the building
// footprints: nothing grows under an arcade or a passage even where a visitor may walk.
// trees and ways, the surveyed trees and mapped walks, say where a walk runs under close trees.
export function addCampusPlanting(scene,{buildings,outlines=[],trees=geo.trees,ways=geo.paths,ground,land=ground,isSolid,isWet,nearPath,pavedAt=()=>false,surfaceAt=()=>null,doors=[],obstacles=[]}){
  const first=seeded(52813),cells=new Map(),plants=[],ivy=[];
  let random=first;
  const corridors=doors.map(([door,arrival])=>{
    const dx=arrival[0]-door[0],dz=arrival[1]-door[1],l=Math.hypot(dx,dz)||1;
    return {a:door,b:[door[0]+dx/l*doorClearance.depth,door[1]+dz/l*doorClearance.depth]};
  });
  const footprints=new Grid(32);
  for(const b of outlines)footprints.add(b,extent(b.poly));
  const under=(x,z)=>footprints.at(x,z).some(b=>contains(b.poly,x,z)&&!(b.holes||[]).some(h=>contains(h,x,z)));
  // The middle of a plant and eight points round the edge of its spread.
  const ring=(x,z,r)=>[[x,z],...Array.from({length:8},(_,k)=>[x+Math.cos(k*Math.PI/4)*r,z+Math.sin(k*Math.PI/4)*r])];
  function clear(x,z,r){
    // Include the full card, its offset from the stem and the leaf lean.
    if(atGreenSideSteps(x,z,1.6*r+.06)||onFloraPaving(x,z,1.6*r+.06))return false;
    if(isWet(x,z)||isSolid(x,z,Math.max(.05,r*.5))||nearPath(x,z,r+walkClearance)||under(x,z))return false;
    if(Math.abs(ground(x,z)-land(x,z))>.04)return false;
    const around=ring(x,z,r),heights=around.map(p=>land(...p));
    if(Math.max(...heights)-Math.min(...heights)>plantSlope)return false;
    if(around.some(p=>pavedAt(...p)||surfaceAt(...p)!==null))return false;
    for(const {a,b} of corridors){
      if(Math.abs(x-a[0])>8||Math.abs(z-a[1])>8)continue;
      const q=foot(x,z,a,b);
      if(Math.hypot(x-q[0],z-q[1])<doorClearance.half+r*.4)return false;
    }
    return !obstacles.some(([ox,oz,or])=>Math.hypot(x-ox,z-oz)<or+r*.4);
  }
  // The foot of a plant sits at the lowest ground under it, so no side of it floats.
  const footing=(x,z,r)=>Math.min(...ring(x,z,r).map(p=>land(...p)))-.02;
  function cell(x,z){
    const key=Math.floor(x/160)+','+Math.floor(z/160);
    if(!cells.has(key))cells.set(key,{pos:[],uv:[],col:[],nrm:[],kind:[],lift:[]});
    return cells.get(key);
  }
  function card(c,corners,uvs,normal,kind,lifts,brightness){
    for(const i of [0,1,3,1,2,3]){
      c.pos.push(...corners[i]);c.uv.push(...uvs[i]);c.nrm.push(...normal);
      c.col.push(brightness,brightness,brightness);c.kind.push(kind);c.lift.push(lifts[i]);
    }
  }
  function tileUV(tile,top=1,bottom=0){
    const u=(tile%4)/4,v=1-(Math.floor(tile/4)+1)/4,m=.0012;
    const lo=v+.25*bottom+m,hi=v+.25*top-m;
    return [[u+m,lo],[u+.25-m,lo],[u+.25-m,hi],[u+m,hi]];
  }
  const up=[0,1,0];
  function plant(x,z,tile,scale,place){
    const [tw,th]=tileSize[tile],w=tw*scale*(.88+.28*random()),h=th*scale*(.86+.24*random()),r=w*.4;
    if(!clear(x,z,r))return false;
    const y=footing(x,z,r),c=cell(x,z),n=tile===plantTiles.groundcover?3:tw>.9?5:3,turn=random()*Math.PI;
    for(let j=0;j<n;j++){
      const a=turn+Math.PI*j/n+(random()-.5)*.2,dx=Math.cos(a)*w/2,dz=Math.sin(a)*w/2,lean=(random()-.5)*w*.1;
      const off=w*.08*random(),ox=x-Math.sin(a)*off,oz=z+Math.cos(a)*off,hh=h*(.88+.2*random());
      card(c,[[ox-dx,y,oz-dz],[ox+dx,y,oz+dz],[ox+dx+lean,y+hh,oz+dz],[ox-dx+lean,y+hh,oz-dz]],tileUV(tile),up,tileKind[tile],[0,0,hh,hh],.86+.28*random());
    }
    plants.push({x,z,y,r,height:h,tile,place});
    return true;
  }
  const mulchUV=(s,t)=>{const u=(plantTiles.stems%4)/4+.01,v=1-(Math.floor(plantTiles.stems/4)+1)/4+.002;return [u+.23*s,v+.25*mulchRow*.9*t];};
  for(const bed of campusBeds(buildings,isSolid,woodlandBeds(trees,ways,outlines))){
    // One sequence per bed. A moved post or a new stair cannot reshuffle the
    // plantings outside that bed, or the ivy on a different wall.
    random=seeded((bed.later?91127:52813)^Math.imul(Math.round(bed.x*100),73856093)^Math.imul(Math.round(bed.z*100),19349663));
    const mix=bedMixes[bed.mix],spots=[];
    const a=bed.angle*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a),area=Math.PI*bed.rx*bed.rz;
    for(let i=0;i<Math.ceil(area*mix.density*2.4);i++){
      const t=random()*Math.PI*2,s=Math.sqrt(random()),u=bed.rx*s*Math.cos(t),v=bed.rz*s*Math.sin(t);
      const x=bed.x+u*cos-v*sin,z=bed.z+u*sin+v*cos;
      const tile=mix.tiles[Math.floor(random()*mix.tiles.length)],scale=.82+.36*random(),r=tileSize[tile][0]*scale*.4;
      const spacing=tileSize[tile][0]*scale*(mix.clipped?.34:.5);
      if(spots.some(([px,pz,ps])=>Math.hypot(px-x,pz-z)<Math.max(spacing,ps)))continue;
      if(!clear(x,z,r)||!plant(x,z,tile,scale,bed.place))continue;
      spots.push([x,z,spacing]);
      if(mix.layered&&random()<(bed.mix==='bedding'?1:.5)){
        const lx=x+(random()-.5)*.24,lz=z+(random()-.5)*.24;
        for(const layer of seasonalLayer)plant(lx,lz,layer[Math.floor(random()*layer.length)],.8+.3*random(),bed.place);
      }
    }
    // Dark mulch between the stems of a dug bed, laid on the ground in half-metre squares.
    if(bed.mix==='hedge'||mix.wild||!spots.length)continue;
    const reach=Math.max(bed.rx,bed.rz)+.5,step=.5,c=cell(bed.x,bed.z),inside=(px,pz)=>{
      const du=(px-bed.x)*cos+(pz-bed.z)*sin,dv=-(px-bed.x)*sin+(pz-bed.z)*cos;
      return (du/bed.rx)**2+(dv/bed.rz)**2<=1;
    };
    for(let x=bed.x-reach;x<bed.x+reach;x+=step)for(let z=bed.z-reach;z<bed.z+reach;z+=step){
      const corners=[[x,z],[x+step,z],[x+step,z+step],[x,z+step]];
      if(!corners.every(p=>inside(...p)&&clear(...p,.05)))continue;
      card(c,corners.map(([px,pz])=>[px,land(px,pz)+.03,pz]),[mulchUV(0,0),mulchUV(1,0),mulchUV(1,1),mulchUV(0,1)],up,kindOf.stems,[0,0,0,0],.8+.2*random());
    }
  }
  random=first;
  // Ivy: woody stems against the wall and a mat of leaf cards over them, ragged at the top.
  for(const wall of ivyWalls){
    const f=wall.faces*Math.PI/180,nx=Math.sin(f),nz=-Math.cos(f),[ax,az]=wall.a,[bx,bz]=wall.b;
    const length=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/length,tz=(bz-az)/length,c=cell(ax,az),normal=[nx,0,nz];
    const at=(s,y,out)=>[ax+tx*s+nx*out,y,az+tz*s+nz*out];
    const foot=s=>land(ax+tx*s+nx*.3,az+tz*s+nz*.3)-.05;
    const from=wall.from??0,taperAt=s=>Math.min(1,(s-from)/1.8,(length-s)/1.8);
    for(let s=from+.9;s<length-.9;s+=1.1){
      const top=wall.height*taperAt(s)*(.72+.28*random()),w=1.25,y=foot(s);
      card(c,[at(s-w/2,y,.06),at(s+w/2,y,.06),at(s+w/2,y+top+.3,.06),at(s-w/2,y+top+.3,.06)],tileUV(plantTiles.stems,1,mulchRow+.02),normal,kindOf.stems,[0,0,0,0],.9);
    }
    for(let s=from+.6;s<length-.6;s+=.42){
      const taper=taperAt(s),reach=wall.height*taper*(.74+.2*Math.sin(s*1.7)+.14*random());
      for(let lift=0;lift<reach;lift+=.38){
        const size=(.55+.3*random())*(.7+.3*taper),y=foot(s)+lift,out=.17+.09*random(),spin=(random()-.5)*.5;
        const ux=Math.cos(spin)*size/2,uy=Math.sin(spin)*size/2,cs=s+(random()-.5)*.2;
        const corner=(du,dv)=>at(cs+du*ux-dv*uy,y+size/2+du*uy+dv*ux,out);
        card(c,[corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)],tileUV(plantTiles.ivy),normal,kindOf.ivy,[0,0,0,0],.84+.3*random());
        ivy.push({place:wall.place,x:ax+tx*cs,z:az+tz*cs,bottom:y,ground:land(ax+tx*cs+nx*.3,az+tz*cs+nz*.3),lift});
      }
    }
  }
  // One material for every bed and wall: the atlas, cut out, and the season worked in the shader.
  const atlas=new T.Texture();
  // Uploaded premultiplied so the mipmaps do not darken the edges of petals and leaves.
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;atlas.premultiplyAlpha=true;
  let drawn=false;
  function drawAtlas(){
    if(drawn||typeof document==='undefined')return;drawn=true;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=atlasSize;
    const context=canvas.getContext('2d');if(!context)return;
    drawPlantAtlas(context,atlasSize);atlas.image=canvas;atlas.needsUpdate=true;
  }
  const uniforms=Object.fromEntries(['grow','bloom','straw','bare','turn'].map(k=>[k,{value:new Array(bedKinds.length).fill(k==='grow'||k==='bloom'?1:0)}]));
  const material=new T.MeshLambertMaterial({map:atlas,side:T.DoubleSide,alphaTest:.4,vertexColors:true});
  material.alphaToCoverage=true;
  material.onBeforeCompile=shader=>{
    for(const k in uniforms)shader.uniforms['bed'+k[0].toUpperCase()+k.slice(1)]=uniforms[k];
    const n=bedKinds.length;
    shader.vertexShader=`attribute float bedKind;\nattribute float bedLift;\nuniform float bedGrow[${n}],bedBloom[${n}],bedStraw[${n}],bedBare[${n}],bedTurn[${n}];\nvarying float vBloom,vStraw,vBare,vTurn,vIvy;\n`+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      int kind=int(bedKind+.5);
      transformed.y-=bedLift*(1.-bedGrow[kind]);
      vBloom=bedBloom[kind];vStraw=bedStraw[kind];vBare=bedBare[kind];vTurn=bedTurn[kind];vIvy=kind==${kindOf.ivy}?1.:0.;`);
    shader.fragmentShader='varying float vBloom,vStraw,vBare,vTurn,vIvy;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      {
        diffuseColor.rgb/=max(diffuseColor.a,.001);
        vec3 plant=diffuseColor.rgb;
        float light=dot(plant,vec3(.3,.59,.11));
        float petal=1.-smoothstep(0.,.05,plant.g-max(plant.r,plant.b));
        plant=mix(plant,vec3(.36,.56,.22)*light*2.1,petal*(1.-vBloom));
        // Autumn comes leaf by leaf: each patch of the texture turns at its own pace and colour,
        // amber in the shrubs and crimson to scarlet in the ivy.
        float pace=fract(sin(dot(floor(vMapUv*48.),vec2(39.3,11.7)))*24634.6);
        vec3 autumn=mix(mix(vec3(.84,.46,.12),vec3(.74,.28,.10),pace),mix(vec3(.74,.10,.08),vec3(.90,.36,.10),pace),vIvy);
        plant=mix(plant,autumn*light*2.7,(1.-petal)*clamp(vTurn*1.3-pace*.3,0.,1.));
        plant=mix(plant,vec3(.74,.58,.36)*light*2.2,vStraw);
        if(vBare>.001&&fract(sin(dot(floor(vMapUv*160.),vec2(12.9898,78.233)))*43758.5453)<vBare*.94)discard;
        diffuseColor.rgb=plant;
      }`);
  };
  material.customProgramCacheKey=()=>'campus-beds-season';
  const meshes=[];
  for(const [key,c] of cells){
    if(!c.pos.length)continue;
    const geometry=new T.BufferGeometry();
    for(const [name,data,size] of [['position',c.pos,3],['uv',c.uv,2],['normal',c.nrm,3],['color',c.col,3],['bedKind',c.kind,1],['bedLift',c.lift,1]])
      geometry.setAttribute(name,new T.Float32BufferAttribute(data,size));
    geometry.computeBoundingSphere();
    const mesh=new T.Mesh(geometry,material);
    mesh.name='Campus beds · '+key;mesh.visible=false;mesh.receiveShadow=true;
    scene.add(mesh);meshes.push(mesh);
  }
  const update=(x,z,range=125)=>{
    for(const mesh of meshes){
      const {center,radius}=mesh.geometry.boundingSphere;
      mesh.visible=(x-center.x)**2+(z-center.z)**2<(radius+range)**2;
      if(mesh.visible)drawAtlas();
    }
  };
  update.setSeason=progress=>{
    const look=bedSeason(progress);
    bedKinds.forEach((kind,i)=>{for(const k in uniforms)uniforms[k].value[i]=look[kind][k];});
  };
  update.season=uniforms;update.plants=plants;update.ivy=ivy;update.meshes=meshes;
  return update;
}
