import {butlerShoreline} from './butler-waterfront.js';
import {valleyMarsh,valleyMeadows} from './alumnae-valley.js';
import * as T from './vendor/three.module.min.js';
import { Grid, contains, extent, triangles } from './landscape-kit.js';
import {buildWaterQuery,sampleGrid as gridSample} from './swimming.js';
import {stairTerrainCut,terrainNeedsStairCut,foundersGroundPatchBounds,foundersGroundPatchCut,foundersTerrainHeight} from './campus-stairs.js';
import {clappTerrainBounds,clappTerrainCut} from './library-and-sculpture.js';
import {garageTerrainBounds,garageTerrainCut} from './davis-garage-entry.js';
import {horizonHeights,horizonScales} from './horizon-data.js';
import {groundTint,setGroundTint} from './season-tint.js';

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
  return hills;
}

// Ground tones in map metres, north at the top of the canvas. Each texel is a
// multiplier on the vertex-coloured meadow: mid grey leaves it unchanged.
const tone=(r,g,b,a=1)=>'rgba('+[r,g,b].map(v=>Math.round(v*127.5)).join(',')+','+a+')';
export function groundPaintKinds(geo) {
  const greens=geo.greens??[],field=f=>f.kind==='pitch'||f.kind==='recreation_ground';
  return {fields:greens.filter(field),lawns:greens.filter(f=>!field(f)&&f.kind!=='nature_reserve')};
}
export function paintGround(geo,size=2048) {
  if(typeof document==='undefined')return null;
  const [west,north,east,south]=geo.bounds,k=size/(east-west);
  const cv=document.createElement('canvas');cv.width=size;cv.height=Math.round((south-north)*k);
  const g=cv.getContext('2d');
  if(!g)return null;
  g.fillStyle=tone(1,1,1);g.fillRect(0,0,cv.width,cv.height);
  g.setTransform(k,0,0,k,-west*k,-north*k);g.lineJoin='round';
  const outline=f=>{g.beginPath();f.poly.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));g.closePath();};
  // Faint margins of decreasing width under the full tone feather each edge.
  const lay=(features,color,soft)=>{
    for(const [alpha,width] of [[.22,soft*3],[.3,soft*2],[.42,soft],[1,0]]){
      g.globalAlpha=alpha;g.fillStyle=g.strokeStyle=color;g.lineWidth=width;
      for(const f of features){outline(f);g.fill();if(width)g.stroke();}
    }
    g.globalAlpha=1;
  };
  const {fields,lawns}=groundPaintKinds(geo);
  lay(geo.woods,tone(.78,.83,.74,.8),12);
  lay(lawns,tone(1.03,1.09,.88,.8),5);
  lay(valleyMeadows,tone(1.14,1.02,.79,.82),1.5);
  lay([valleyMarsh],tone(.80,.89,.68,.92),1.3);
  lay(fields,tone(.93,1.12,.84,.92),3);
  // Mowing bands follow the first edge of each playing field.
  for(const f of fields){
    const [a,b]=f.poly;
    g.save();outline(f);g.clip();g.translate(a[0],a[1]);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
    g.fillStyle=tone(1.08,1.24,.94,.5);
    for(let band=-400;band<400;band+=11)g.fillRect(-400,band,800,5.5);
    g.restore();
  }
  const map=new T.CanvasTexture(cv);
  map.colorSpace=T.NoColorSpace;map.flipY=false;map.anisotropy=4;
  return map;
}

// Where ice lies in deep winter: white over each lake and pond, falling to
// black within a few metres of every shore and island, where the water stays
// open. Map metres, north at the top, like the ground paint.
export const iceMargin={open:2.5,solid:7};
export function paintIce(geo,outlines,size=1024) {
  if(typeof document==='undefined')return null;
  const [west,north,east,south]=geo.bounds,k=size/(east-west);
  const cv=document.createElement('canvas');cv.width=size;cv.height=Math.round((south-north)*k);
  const g=cv.getContext('2d');
  if(!g)return null;
  g.fillStyle='#000';g.fillRect(0,0,cv.width,cv.height);
  g.setTransform(k,0,0,k,-west*k,-north*k);g.lineJoin=g.lineCap='round';
  const trace=()=>{g.beginPath();for(const {poly,holes=[]} of outlines)for(const ring of [poly,...holes]){ring.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));g.closePath();}};
  trace();g.fillStyle='#fff';g.fill('evenodd');
  // Wider, fainter strokes under a narrow full one ramp the sheet in from the bank.
  g.strokeStyle='#000';
  for(const [alpha,reach] of [[.4,iceMargin.solid],[.55,(iceMargin.open+iceMargin.solid)/2],[1,iceMargin.open]]){g.globalAlpha=alpha;g.lineWidth=reach*2;trace();g.stroke();}
  const map=new T.CanvasTexture(cv);
  map.colorSpace=T.NoColorSpace;map.flipY=false;
  return map;
}

export function buildTerrain(scene,geo) {
  const source=geo.dem;
  const grid={x:source.x,z:source.z,cols:2*source.cols-1,rows:2*source.rows-1,step:source.step/2};
  const groundHeight=(x,z)=>foundersTerrainHeight((u,v)=>gridSample(grid,u,v),x,z);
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
    if(lake)y=waterSample.bed(lake,x,z,shoreDistance);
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
  // Mown lawns, playing fields and the wood floor are painted once from the
  // mapped polygons. The 7.5 m vertex grid is too coarse to carry their edges.
  const paint={value:paintGround(geo)??new T.DataTexture(new Uint8Array([128,128,128,255]),1,1)};
  paint.value.needsUpdate=true;
  let released=false;
  lawnMaterial.addEventListener('dispose',()=>{if(!released){released=true;paint.value.dispose();}});
  function shadeLawn(shader,stairCut) {
    positionVarying(shader);
    const [left,top,right,bottom]=geo.bounds;
    shader.uniforms.groundPaint=paint;
    shader.uniforms.paintBounds={value:new T.Vector4(left,top,right-left,bottom-top)};
    shader.uniforms.seasonLawn=groundTint.lawn;shader.uniforms.seasonMeadow=groundTint.meadow;
    shader.fragmentShader='uniform sampler2D groundPaint;\nuniform vec4 paintBounds;\nuniform vec3 seasonLawn,seasonMeadow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=vCampusPosition.xz;
      ${stairCut}
      vec3 paintTone=texture2D(groundPaint,(p-paintBounds.xy)/paintBounds.zw).rgb*2.;
      // Mown lawns and playing fields are the paint's brightest greens: they take
      // the lawn's season, and the meadow, the wood floor and the marsh the meadow's.
      diffuseColor.rgb*=paintTone*mix(seasonMeadow,seasonLawn,smoothstep(1.03,1.08,paintTone.g));
      float mottling=sin(p.x*.66+p.y*.39+sin(p.y*.81))*sin(p.y*.59-p.x*.22);
      float grass=sin(p.x*4.1+p.y*3.8)*sin(p.x*2.9-p.y*4.8);
      float distanceFade=1.-smoothstep(15.,130.,length(cameraPosition-vCampusPosition));
      diffuseColor.rgb *= 1.+.055*mottling+.028*grass*distanceFade;
    `);
  };
  const stairLawn=lawnMaterial.clone();
  lawnMaterial.onBeforeCompile=shader=>shadeLawn(shader,'');
  stairLawn.onBeforeCompile=shader=>shadeLawn(shader,stairTerrainCut+clappTerrainCut+garageTerrainCut+foundersGroundPatchCut);
  const localLawn=lawnMaterial.clone();
  localLawn.onBeforeCompile=shader=>shadeLawn(shader,stairTerrainCut+clappTerrainCut+garageTerrainCut);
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
    const [west,north,east,south]=clappTerrainBounds;
    const nearClapp=b.min.x<=east&&b.max.x>=west&&b.min.z<=south&&b.max.z>=north;
    const [gw,gn,ge,gs]=garageTerrainBounds;
    const nearGarage=b.min.x<=ge&&b.max.x>=gw&&b.min.z<=gs&&b.max.z>=gn;
    const [fw,fn,fe,fs]=foundersGroundPatchBounds;
    const nearFounders=b.min.x<=fe&&b.max.x>=fw&&b.min.z<=fs&&b.max.z>=fn;
    const land=new T.Mesh(tile,nearClapp||nearGarage||nearFounders||terrainNeedsStairCut(b.min.x,b.min.z,b.max.x,b.max.z)?stairLawn:lawnMaterial);
    land.name='Wellesley campus terrain';land.receiveShadow=true;scene.add(land);
  }
  // Fill the small cut with a one-metre mesh of the sampled 2021 ground.
  // Its perimeter blends to the unchanged campus DEM, so no separate
  // trapezoidal grass bank is piled up around the stair.
  {
    const [west,north,east,south]=foundersGroundPatchBounds,w=east-west+1,h=south-north+1;
    const position=[],color=[],index=[],patchTint=new T.Color();
    for(let z=north;z<=south;z++)for(let x=west;x<=east;x++){
      position.push(x,groundHeight(x,z)+.004,z);
      const patch=.53+.19*Math.sin(x*.022+z*.013)+.16*Math.sin(x*.032-z*.036)+.105*Math.cos((x+z)*.061);
      patchTint.copy(meadowA).lerp(meadowB,clamp(patch,0,1));
      if(forest.at(x,z).some(wood=>contains(wood.poly,x,z)))patchTint.lerp(forestTint,.64);
      color.push(patchTint.r,patchTint.g,patchTint.b);
    }
    for(let z=0;z<h-1;z++)for(let x=0;x<w-1;x++){
      const i=z*w+x;index.push(i,i+w,i+w+1,i,i+w+1,i+1);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(color,3));
    geometry.setIndex(index);geometry.computeVertexNormals();
    const patch=new T.Mesh(geometry,localLawn);
    patch.name='Founders measured south bank';patch.receiveShadow=true;scene.add(patch);
  }
  const hills=buildHorizon(scene,grid);

  const surfacePositions=[],shores=[];
  for(const lake of geo.water) {
    const y=waterSample.levels.get(lake),shore=butlerShoreline(lake);
    shores.push({poly:shore,holes:lake.holes});
    for(const t of triangles(shore,lake.holes)) {
      const [a,b,c]=t;
      // All facets face up, regardless of the input polygon winding.
      const winding=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      for(const [x,z] of winding<0?t:[a,c,b]) surfacePositions.push(x,y,z);
    }
  }
  const waterGeometry=new T.BufferGeometry();
  waterGeometry.setAttribute('position',new T.Float32BufferAttribute(surfacePositions,3)); waterGeometry.computeVertexNormals();
  const time={value:0};
  const open={color:'#489794',specular:'#a1c8c5',shininess:32},frozen={specular:'#59636a',shininess:9};
  const waterMaterial=new T.MeshPhongMaterial(open);
  // Ice is a pale, matte sheet over the same surface: it does not move, and
  // the water shows only along the thawed margin. Walking, swimming and boats
  // are untouched by it.
  const iced={value:0},iceTone={value:new T.Color('#c9dde9')};
  const sheet={value:paintIce(geo,shores)??new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)};
  sheet.value.needsUpdate=true;
  waterMaterial.addEventListener('dispose',()=>sheet.value.dispose());
  waterMaterial.onBeforeCompile=shader=>{
    positionVarying(shader);
    const [left,top,right,bottom]=geo.bounds;
    Object.assign(shader.uniforms,{lakeTime:time,lakeIced:iced,iceTone,iceSheet:sheet,iceBounds:{value:new T.Vector4(left,top,right-left,bottom-top)}});
    shader.fragmentShader='uniform float lakeTime,lakeIced;\nuniform vec3 iceTone;\nuniform sampler2D iceSheet;\nuniform vec4 iceBounds;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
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
      if(lakeIced>0.){
        // Wind-swept snow dust and darker clear ice drift across the sheet.
        float dust=sin(p.x*.031+p.y*.047+2.*sin(p.y*.013))*sin(p.x*.011-p.y*.019);
        float grain=sin(p.x*.41+p.y*.23)*sin(p.x*.17-p.y*.37);
        float cover=texture2D(iceSheet,(p-iceBounds.xy)/iceBounds.zw).r+.09*grain;
        float ice=lakeIced*smoothstep(.34,.6,cover);
        vec3 pale=iceTone*(1.+.07*dust+.03*grain)+.05*ice*(1.-smoothstep(.6,.8,cover));
        diffuseColor.rgb=mix(diffuseColor.rgb,pale,ice);
      }
    `);
  };
  const waterMesh=new T.Mesh(waterGeometry,waterMaterial);
  waterMesh.name='Lake Waban and campus ponds'; waterMesh.receiveShadow=true; scene.add(waterMesh);
  // The year on the ground: tints from groundSeason() in season.js for the
  // lawn, the meadow and the far hills, and the lake's ice in deep winter.
  function setSeason(ground) {
    setGroundTint(ground);
    const [r,g,b]=ground.meadow;
    hills.material.color.setRGB(1+(r-1)*.7,1+(g-1)*.7,1+(b-1)*.7);
    const ice=Boolean(ground.lakeIced);
    iced.value=ice?1:0;
    if(ground.ice)iceTone.value.set(ground.ice);
    waterMaterial.specular.set(ice?frozen.specular:open.specular);
    waterMaterial.shininess=ice?frozen.shininess:open.shininess;
  }
  return {groundHeight,waterAt,waterSample,bridgeHeight:waterSample.deckAt,waterHeights:waterSample.levels,setSeason,get lakeIced(){return iced.value>0;},update:elapsed=>{time.value=elapsed;}};
}
