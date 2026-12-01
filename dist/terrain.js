import {butlerShoreline} from './butler-waterfront.js';
import {loadSurveyPhoto} from './aerial-photo.js';
import * as T from './vendor/three.module.min.js';
import { Grid, contains, extent, triangles } from './landscape-kit.js';
import {buildWaterQuery,sampleGrid as gridSample} from './swimming.js';
import {stairTerrainCut,terrainNeedsStairCut} from './campus-stairs.js';
import {horizonHeights,horizonScales} from './horizon-data.js';

const clamp = T.MathUtils.clamp;
function smooth(a,b,t) {
  const n=clamp((t-a)/(b-a),0,1);
  return n*n*(3-2*n);
}

function positionVarying(shader) {
  shader.vertexShader='varying vec3 vCampusPosition;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\nvCampusPosition = position;'
  );
  shader.fragmentShader='varying vec3 vCampusPosition;\n'+shader.fragmentShader;
}

function buildHorizon(scene,grid) {
  const width=(grid.cols-1)*grid.step, depth=(grid.rows-1)*grid.step;
  const corners=[[grid.x,grid.z],[grid.x+width,grid.z],
    [grid.x+width,grid.z+depth],[grid.x,grid.z+depth]];
  const midX=grid.x+width/2,midZ=grid.z+depth/2;
  const positions=[],colors=[],indices=[],tint=new T.Color();

  function addRing(scale,heights,color) {
    const ring=[];
    for(let side=0;side<4;side++) {
      const [ax,az]=corners[side],[bx,bz]=corners[(side+1)%4];
      const n=heights?heights.length/4:side%2?grid.rows-1:grid.cols-1;
      for(let i=0;i<n;i++) {
        const t=i/n,rx=ax+(bx-ax)*t,rz=az+(bz-az)*t;
        const x=midX+(rx-midX)*scale,z=midZ+(rz-midZ)*scale;
        const y=heights?heights[side*n+i]/10:gridSample(grid,rx,rz);
        if(!heights && i%2===1) {
          // The campus mesh omits collinear half-cells. Preserve any shoreline
          // half-cells that changed elevation where the two meshes meet.
          const dx=(bx-ax)/n,dz=(bz-az)/n;
          const mid=(gridSample(grid,rx-dx,rz-dz)+gridSample(grid,rx+dx,rz+dz))/2;
          if(Math.abs(y-mid)<.001)continue;
        }
        ring.push({t:side+t,index:positions.length/3});
        positions.push(x,y,z);
        tint.set(color).multiplyScalar(.89+.12*Math.sin(x*.006+z*.008));
        colors.push(tint.r,tint.g,tint.b);
      }
    }
    return ring;
  }

  // The first strip joins each campus boundary vertex to the 48 survey
  // intervals per side. Later strips have matching interval counts.
  function connect(inner,outer) {
    let i=0,j=0;
    while(i<inner.length || j<outer.length) {
      const a=inner[i%inner.length].index,c=outer[j%outer.length].index;
      const nextI=i+1<inner.length?inner[i+1].t:i===inner.length-1?4:Infinity;
      const nextJ=j+1<outer.length?outer[j+1].t:j===outer.length-1?4:Infinity;
      if(nextI<=nextJ) {
        i++;indices.push(a,inner[i%inner.length].index,c);
      } else {
        j++;indices.push(a,outer[j%outer.length].index,c);
      }
    }
  }

  let inner=addRing(1,null,'#91a268');
  for(let j=0;j<horizonScales.length;j++) {
    const outer=addRing(horizonScales[j],horizonHeights[j],j===0?'#7c9769':'#63856b');
    connect(inner,outer);inner=outer;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3)); g.setIndex(indices); g.computeVertexNormals();
  const hills=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  hills.name='Distant wooded hills'; scene.add(hills);
}

export function buildTerrain(scene,geo) {
  const source=geo.dem;
  const grid={x:source.x,z:source.z,cols:2*source.cols-1,rows:2*source.rows-1,step:source.step/2};
  const groundHeight=(x,z)=>gridSample(grid,x,z);
  const waterSample=buildWaterQuery(geo,groundHeight);
  const waterAt=(x,z)=>waterSample.waterBody(x,z)?.body??null;
  const {cols,rows,step}=grid;
  grid.heights=new Float32Array(cols*rows);
  const positions=new Float32Array(cols*rows*3), colors=new Float32Array(cols*rows*3), indices=[];
  const forest=new Grid(56);
  for(const wood of geo.woods) forest.add(wood,extent(wood.poly));
  const meadowA=new T.Color('#89a35c'),meadowB=new T.Color('#aab774');
  const forestTint=new T.Color('#718759'), shoreTint=new T.Color('#b4ab7c'), tint=new T.Color();
  for(let iz=0;iz<rows;iz++) for(let ix=0;ix<cols;ix++) {
    const x=grid.x+ix*step,z=grid.z+iz*step,i=iz*cols+ix;
    let y=gridSample(source,x,z);
    const lake=waterSample.waterBody(x,z);
    const {lake:nearest,distance:shoreDistance}=waterSample.shoreAt(x,z);
    if(lake)y=lake.surface-.30-Math.min(shoreDistance,15)*.14;
    else if(nearest&&shoreDistance<24){
      const level=nearest.surface-.05;
      const shore=level-.18+Math.max(0,shoreDistance-7)*.096;
      y=T.MathUtils.lerp(shore,y,smooth(9,24,shoreDistance));
    }
    grid.heights[i]=y; positions.set([x,y,z],i*3);
    const patch=.53+.19*Math.sin(x*.022+z*.013)+.16*Math.sin(x*.032-z*.036)+.105*Math.cos((x+z)*.061);
    tint.copy(meadowA).lerp(meadowB,clamp(patch,0,1));
    if(forest.at(x,z).some(wood=>contains(wood.poly,x,z))) tint.lerp(forestTint,.64);
    tint.lerp(shoreTint,.69*(1-smooth(0,10,shoreDistance)));
    colors.set([tint.r,tint.g,tint.b],i*3);
    if(ix+1<cols && iz+1<rows) indices.push(i,i+cols,i+cols+1,i,i+cols+1,i+1);
  }
  const ground=new T.BufferGeometry();
  ground.setAttribute('position',new T.BufferAttribute(positions,3));
  ground.setAttribute('color',new T.BufferAttribute(colors,3));
  ground.setIndex(indices); ground.computeVertexNormals();
  const lawnMaterial=new T.MeshLambertMaterial({vertexColors:true});
  // The local photograph and simulated ground share the same metre bounds.
  // Keep the vertex-colour fallback usable while the optional image decodes.
  const neutral=new T.DataTexture(new Uint8Array([133,147,108,255]),1,1);
  neutral.colorSpace=T.SRGBColorSpace;neutral.needsUpdate=true;
  const aerial={value:neutral},aerialReady={value:0};
  let released=false;
  if(typeof Image!=='undefined'){
    const picture=new Image();
    picture.onload=()=>{
      if(released)return;
      const map=new T.Texture(picture);
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true;
      aerial.value=map;aerialReady.value=1;
    };
    loadSurveyPhoto(picture);
  }
  lawnMaterial.addEventListener('dispose',()=>{
    if(released)return;
    released=true;
    if(aerial.value!==neutral)aerial.value.dispose();
    neutral.dispose();
  });
  function shadeLawn(shader,stairCut) {
    positionVarying(shader);
    const [left,top,right,bottom]=geo.atlasBounds??geo.bounds;
    shader.uniforms.campusAerial=aerial;
    shader.uniforms.aerialReady=aerialReady;
    shader.uniforms.aerialBounds={value:new T.Vector4(left,top,right-left,bottom-top)};
    shader.fragmentShader='uniform sampler2D campusAerial;\nuniform float aerialReady;\nuniform vec4 aerialBounds;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=vCampusPosition.xz;
      ${stairCut}
      vec2 uv=(p-aerialBounds.xy)/aerialBounds.zw;
      vec3 surveyed=texture2D(campusAerial,vec2(uv.x,1.-uv.y)).rgb;
      float within=step(0.,min(uv.x,uv.y))*step(max(uv.x,uv.y),1.);
      // Colour carries pavement, exposed rock and the pattern of the greens.
      // Keep some local grass colour and soften shadows already in the photo.
      diffuseColor.rgb=mix(diffuseColor.rgb,surveyed*1.08+vec3(.014),
        (.56+.26*smoothstep(22.,135.,length(cameraPosition-vCampusPosition)))*within*aerialReady);
      float mottling=sin(p.x*.66+p.y*.39+sin(p.y*.81))*sin(p.y*.59-p.x*.22);
      float grass=sin(p.x*4.1+p.y*3.8)*sin(p.x*2.9-p.y*4.8);
      float distanceFade=1.-smoothstep(15.,130.,length(cameraPosition-vCampusPosition));
      diffuseColor.rgb *= 1.+.037*mottling+.018*grass*distanceFade;
    `);
  };
  const stairLawn=lawnMaterial.clone();
  lawnMaterial.onBeforeCompile=shader=>shadeLawn(shader,'');
  stairLawn.onBeforeCompile=shader=>shadeLawn(shader,stairTerrainCut);
  // Keep one position, normal and colour buffer. Tile only the indices so the
  // renderer can skip terrain behind a walking camera without vertex seams.
  const cellsPerTile=64;
  for(let row=0;row<rows-1;row+=cellsPerTile)for(let col=0;col<cols-1;col+=cellsPerTile) {
    const right=Math.min(col+cellsPerTile,cols-1),bottom=Math.min(row+cellsPerTile,rows-1);
    const indices=[],tile=new T.BufferGeometry();
    let low=Infinity,high=-Infinity;
    for(let z=row;z<=bottom;z++)for(let x=col;x<=right;x++) {
      const i=z*cols+x,y=grid.heights[i];low=Math.min(low,y);high=Math.max(high,y);
    }
    const pair=(i,n)=>indices.push(i,i+cols*n,i+cols*n+n,i,i+cols*n+n,i+n);
    for(let z=row;z<bottom;z+=2)for(let x=col;x<right;x+=2) {
      const i=z*cols+x,h=grid.heights;
      const nw=h[i],ne=h[i+2],sw=h[i+cols*2],se=h[i+cols*2+2];
      // Inland, the 7.5 m samples often subdivide exactly the two original DEM
      // triangles. Keep detail wherever shoreline shaping changed a midpoint.
      const error=Math.max(Math.abs(h[i+1]-(nw+ne)/2),Math.abs(h[i+cols]-(nw+sw)/2),
        Math.abs(h[i+cols+1]-(nw+se)/2),Math.abs(h[i+cols+2]-(ne+se)/2),
        Math.abs(h[i+cols*2+1]-(sw+se)/2));
      if(error<.001)pair(i,2);
      else {pair(i,1);pair(i+1,1);pair(i+cols,1);pair(i+cols+1,1);}
    }
    for(const key of ['position','color','normal'])tile.setAttribute(key,ground.getAttribute(key));
    tile.setIndex(indices);
    tile.boundingBox=new T.Box3(new T.Vector3(grid.x+col*step,low,grid.z+row*step),new T.Vector3(grid.x+right*step,high,grid.z+bottom*step));
    tile.boundingSphere=tile.boundingBox.getBoundingSphere(new T.Sphere());
    const b=tile.boundingBox;
    const land=new T.Mesh(tile,terrainNeedsStairCut(b.min.x,b.min.z,b.max.x,b.max.z)?stairLawn:lawnMaterial);
    land.name='Wellesley campus terrain';land.receiveShadow=true;scene.add(land);
  }
  buildHorizon(scene,grid);

  const surfacePositions=[];
  for(const lake of geo.water) {
    const y=waterSample.levels.get(lake);
    for(const t of triangles(butlerShoreline(lake),lake.holes)) {
      const [a,b,c]=t;
      // All facets face up, regardless of the input polygon winding.
      const winding=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      for(const [x,z] of winding<0?t:[a,c,b]) surfacePositions.push(x,y,z);
    }
  }
  const waterGeometry=new T.BufferGeometry();
  waterGeometry.setAttribute('position',new T.Float32BufferAttribute(surfacePositions,3)); waterGeometry.computeVertexNormals();
  const time={value:0};
  const waterMaterial=new T.MeshPhongMaterial({color:'#489794',specular:'#a1c8c5',shininess:32});
  waterMaterial.onBeforeCompile=shader=>{
    positionVarying(shader);
    shader.uniforms.lakeTime=time;
    shader.fragmentShader='uniform float lakeTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=vCampusPosition.xz;
      float phase=p.y*1.76+p.x*.12+1.5*sin(p.x*.17+p.y*.11)+lakeTime*.62;
      float wave=sin(phase);
      float bands=sin(p.y*.077+p.x*.010+sin(p.x*.036));
      vec3 gaze=normalize(cameraPosition-vCampusPosition);
      float skyReflection=pow(1.-max(0.,gaze.y),2.);
      float crest=smoothstep(.95,1.,wave)*smoothstep(.6,.91,sin(p.x*.37+p.y*.27-lakeTime*.16));
      crest*=1.-smoothstep(65.,320.,length(cameraPosition-vCampusPosition));
      diffuseColor.rgb *= 1.+.12*bands+.045*wave;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.67,.69),.31*skyReflection);
      diffuseColor.rgb+=vec3(.21,.27,.245)*crest;
    `);
  };
  const waterMesh=new T.Mesh(waterGeometry,waterMaterial);
  waterMesh.name='Lake Waban and campus ponds'; waterMesh.receiveShadow=true; scene.add(waterMesh);
  return {groundHeight,waterAt,waterSample,bridgeHeight:waterSample.deckAt,waterHeights:waterSample.levels,update:elapsed=>{time.value=elapsed;}};
}
