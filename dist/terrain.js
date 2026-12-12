import {gradeCampusDrives,drivePatches,drivePatchCut} from './drive-grades.js';
import {stoneDavisEntryBounds,stoneDavisTerrainCut} from './stone-davis-site.js';
import {addStoneDavisForecourt} from './stone-davis-exterior.js';
import {hayAmphitheaterBounds,hayTerrainCut} from './hay-amphitheater-site.js';
import {addHayAmphitheater} from './hay-amphitheater.js';
import {iceMargin,iceCoverageShader} from './lake-ice.js';
import {peacePlazaBounds,peacePlazaTerrainCut} from './houghton-peace-plaza.js';
import {gradeQuadForecourts} from './quad-forecourts.js';
import {gradeJewettWalk} from './jewett-stair-site.js';
import {gradeFloraLink} from './global-flora-site.js';
import {gradeWangNorthBank} from './wang-north-entry.js';
import {gradeTowerBankTrails,fillSeveranceHollow} from './tower-court-bank.js';
import {gradeClubBanks} from './college-club-site.js';
import {smoothAlumnaeValley,valleyMarsh,valleyMeadows} from './alumnae-valley.js';
import * as T from './vendor/three.module.min.js';
import { Batch,triangles } from './landscape-kit.js';
import {gradeBanks} from './graded-banks.js';
import {gradeSlaterForecourt} from './slater-entry-site.js';
import {gradeYardWalls,yardWallBounds,yardWallTerrainCut,addYardWalls,alumnaeTerraceGrass,yardWallLawns} from './yard-walls.js';
import {buildWaterQuery,sampleGrid as gridSample,waterShoreline} from './swimming.js';
import {harrisStairBounds,harrisStairTerrainCut} from './harris-stair.js';
import {foundersWestBounds,foundersWestTerrainCut} from './founders-west-stair.js';
import {stairTerrainCut,terrainNeedsStairCut,foundersGroundPatchBounds,foundersGroundPatchCut,foundersTerrainHeight} from './campus-stairs.js';
import {gradeClappApproach,clappTerrainBounds,clappTerrainCut} from './library-and-sculpture.js';
import {gradePendletonEastLanding,pendletonDeckBounds,pendletonPavingBounds,pendletonTerraceLevel} from './pendleton-site.js';
import {garageTerrainBounds,garageTerrainCut} from './davis-garage-entry.js';
import {gradeAcornsApproach} from './acorns-lakeside-site.js';
import {gradeFoundersApproach} from './green-side-steps.js';
import {lakeHouseEntryBounds,lakeHouseTerrainCut} from './lake-house-entry-site.js';
import {horizonHeights,horizonScales} from './horizon-data.js';
import {groundTint as seasonTint,setGroundTint} from './season-tint.js';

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

// The hills begin on a ring every 15 m around the edge of the campus ground. That ground is
// drawn at several levels of detail, so the two edges agree at the ring's own vertices and
// differ a little between them. An apron slopes down and inward under the ground from the
// ring, and the edge tiles hang a skirt, so neither edge shows a gap. Both reach a metre
// further than the ground ever stands from the straight edge between two ring vertices.
const seamSpacing=15;
function seamDepth(grid) {
  const {x,z,step,cols,rows}=grid,width=(cols-1)*step,depth=(rows-1)*step;
  let worst=0;
  for(const [ox,oz,dx,dz,length] of [[x,z,1,0,width],[x,z+depth,1,0,width],[x,z,0,1,depth],[x+width,z,0,1,depth]]) {
    const n=Math.max(1,Math.round(length/seamSpacing)),at=d=>gridSample(grid,ox+dx*d,oz+dz*d);
    for(let d=0;d<=length;d+=step) {
      const i=Math.min(n-1,Math.floor(d*n/length)),a=i*length/n,b=(i+1)*length/n;
      worst=Math.max(worst,Math.abs(at(a)+(at(b)-at(a))*(d-a)/(b-a)-at(d)));
    }
  }
  return Math.ceil(worst)+1;
}
function buildHorizon(scene,grid,seamDrop) {
  const width=(grid.cols-1)*grid.step, depth=(grid.rows-1)*grid.step;
  const corners=[[grid.x,grid.z],[grid.x+width,grid.z],
    [grid.x+width,grid.z+depth],[grid.x,grid.z+depth]];
  const midX=grid.x+width/2,midZ=grid.z+depth/2;
  const positions=[],colors=[],indices=[],tint=new T.Color();

  function addRing(scale,heights,color,drop=0) {
    const ring=[];
    for(let side=0;side<4;side++) {
      const [ax,az]=corners[side],[bx,bz]=corners[(side+1)%4];
      const n=heights?heights.length/4:Math.max(1,Math.round(Math.hypot(bx-ax,bz-az)/seamSpacing));
      for(let i=0;i<n;i++) {
        const t=i/n,rx=ax+(bx-ax)*t,rz=az+(bz-az)*t;
        const x=midX+(rx-midX)*scale,z=midZ+(rz-midZ)*scale;
        const y=heights?heights[side*n+i]/10:gridSample(grid,rx,rz)-drop;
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

  // The apron has its own copy of the ring so that it does not tilt the ring's shading.
  connect(addRing(1-1/Math.max(width,depth),null,'#91a268',seamDrop),addRing(1,null,'#91a268'));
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
  // Only a few lawns are mapped, but the College mows the ground around every building and
  // beside every walk: without this the grass at a building's foot bleaches to straw each
  // winter like an unmown field. It goes down first, so a mapped wood keeps its own floor.
  const mown=tone(1.03,1.09,.88);
  g.strokeStyle=mown;g.lineCap='round';
  for(const [alpha,around,beside] of [[.25,70,26],[.35,58,20],[.5,46,14],[.8,34,8]]){
    g.globalAlpha=alpha;g.fillStyle=mown;
    g.lineWidth=around;for(const b of geo.buildings??[]){outline(b);g.fill();g.stroke();}
    g.lineWidth=beside;
    for(const p of geo.paths??[]){g.beginPath();p.points.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));g.stroke();}
  }
  g.globalAlpha=1;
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
export {iceMargin} from './lake-ice.js';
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

// Even-odd fill of the lattice nodes inside a set of closed rings, given as their segments
// {x,z,dx,dz}. A node on an edge is counted the way swimming.js and landscape-kit.js count it.
function fillInside(segments,{x,z,step,cols,rows},mark) {
  const hits=new Map();
  for(const e of segments) {
    if(!e.dz)continue;
    const low=Math.min(e.z,e.z+e.dz),high=Math.max(e.z,e.z+e.dz);
    const last=Math.min(rows-1,Math.ceil((high-z)/step)-1);
    for(let row=Math.max(0,Math.ceil((low-z)/step));row<=last;row++) {
      if(!hits.has(row))hits.set(row,[]);
      hits.get(row).push(e.x+(z+row*step-e.z)*e.dx/e.dz);
    }
  }
  for(const [row,crossings] of hits) {
    crossings.sort((a,b)=>a-b);
    for(let k=crossings.length-1;k>0;k-=2) {
      const from=Math.max(0,Math.ceil((crossings[k-1]-x)/step)),to=Math.min(cols-1,Math.ceil((crossings[k]-x)/step)-1);
      if(from<=to)mark(row,from,to);
    }
  }
}

// The ground a walker stands on: every node of the survey grid, with the lake bed inside mapped
// water and the last 24 m of bank eased down to each shoreline. Also returns each node's
// squared distance to the nearest shoreline, capped at that 24 m, and its height over
// that shore's water.
const shoreReach=24;
// Banks the survey shows rising steeply from Lake Waban. The broad shore blend
// would pull them down toward the water, so within these boxes the survey is
// kept from the distance each box's keep names, a metre or a few from the
// waterline. Each box fades in over its first and last 20 m. Below Tower Court
// the upper gravel walk and the lower lake trail sit on separate benches that
// the blend cut through. In front of Slater the lawn and lakeside walk stand
// 2-3 m above the water, and the survey's eaves (41 m) sit Slater's 4.9 m
// above that lawn, not above the lake.
const steepBanks=[{x:[-385,-365,-250,-230],z:[80,100,211,231],keep:[1,5]},{x:[-175,-155,-115,-95],z:[245,265,315,335],keep:[0,1.5]}];
export function carveGround(source,water) {
  const {cols,rows,step}=source,count=cols*rows,heights=Float32Array.from(source.heights);
  const near=new Float32Array(count).fill(shoreReach*shoreReach),rise=new Float32Array(count).fill(Infinity);
  const nearest=new Int16Array(count).fill(-1),wet=new Int16Array(count).fill(-1);
  const lakes=water.lakes;
  for(const e of water.edges) {
    const lake=lakes.indexOf(e.lake);
    const left=Math.max(0,Math.ceil((Math.min(e.x,e.x+e.dx)-shoreReach-source.x)/step));
    const right=Math.min(cols-1,Math.floor((Math.max(e.x,e.x+e.dx)+shoreReach-source.x)/step));
    const top=Math.max(0,Math.ceil((Math.min(e.z,e.z+e.dz)-shoreReach-source.z)/step));
    const bottom=Math.min(rows-1,Math.floor((Math.max(e.z,e.z+e.dz)+shoreReach-source.z)/step));
    for(let iz=top;iz<=bottom;iz++)for(let ix=left;ix<=right;ix++) {
      const px=source.x+ix*step-e.x,pz=source.z+iz*step-e.z;
      const t=clamp((px*e.dx+pz*e.dz)/e.length2,0,1),d=(px-t*e.dx)**2+(pz-t*e.dz)**2,i=iz*cols+ix;
      if(d<near[i]){near[i]=d;nearest[i]=lake;}
    }
  }
  lakes.forEach((lake,index)=>fillInside(water.edges.filter(e=>e.lake===lake),source,(row,from,to)=>{
    for(let i=row*cols+from;i<=row*cols+to;i++)if(wet[i]<0)wet[i]=index;
  }));
  for(let iz=0,i=0;iz<rows;iz++)for(let ix=0;ix<cols;ix++,i++) {
    if(wet[i]<0&&nearest[i]<0)continue;
    const distance=Math.sqrt(near[i]);
    if(wet[i]>=0){heights[i]=water.bed(lakes[wet[i]],source.x+ix*step,source.z+iz*step,distance);rise[i]=heights[i]-lakes[wet[i]].surface;}
    else {
      const lake=lakes[nearest[i]],shore=lake.surface-.23+Math.max(0,distance-7)*.096;
      let surveyWeight=smooth(9,shoreReach,distance);
      const x=source.x+ix*step,z=source.z+iz*step;
      if(lake.body.name==='Lake Waban')for(const b of steepBanks)if(z>b.z[0]&&z<b.z[3]&&x>b.x[0]&&x<b.x[3]){
        const along=smooth(b.x[0],b.x[1],x)*(1-smooth(b.x[2],b.x[3],x))*smooth(b.z[0],b.z[1],z)*(1-smooth(b.z[2],b.z[3],z));
        surveyWeight=T.MathUtils.lerp(surveyWeight,smooth(...b.keep,distance),along);
      }
      heights[i]=T.MathUtils.lerp(shore,heights[i],surveyWeight);
      rise[i]=heights[i]-lake.surface;
    }
  }
  return {grid:{x:source.x,z:source.z,cols,rows,step,heights},shore:near,rise};
}

// The meadow's colour, one texel for about every 4 m: mottled grass, darker under mapped woods,
// sandy within 10 m of water and 1.6 m of its level. It is a texture so that it does not change when a tile of ground
// is redrawn with fewer vertices. Texels hold the square root of the linear colour.
function tintGround(geo,grid,shore,rise) {
  const every=Math.max(1,Math.round(4/grid.step)),spacing=every*grid.step;
  const w=Math.ceil(grid.cols/every),h=Math.ceil(grid.rows/every),data=new Uint8Array(w*h*4);
  const wooded=new Uint8Array(w*h),lattice={x:grid.x,z:grid.z,step:spacing,cols:w,rows:h};
  for(const wood of geo.woods) {
    const ring=wood.poly.map((p,i)=>{const q=wood.poly[(i+1)%wood.poly.length];return {x:p[0],z:p[1],dx:q[0]-p[0],dz:q[1]-p[1]};});
    fillInside(ring,lattice,(row,from,to)=>wooded.fill(1,row*w+from,row*w+to+1));
  }
  const meadowA=new T.Color('#89a35c'),meadowB=new T.Color('#aab774');
  const forestTint=new T.Color('#718759'), shoreTint=new T.Color('#b4ab7c'), tint=new T.Color();
  for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++,i++) {
    const x=grid.x+k*spacing,z=grid.z+j*spacing;
    const patch=.53+.19*Math.sin(x*.022+z*.013)+.16*Math.sin(x*.032-z*.036)+.105*Math.cos((x+z)*.061);
    tint.copy(meadowA).lerp(meadowB,clamp(patch,0,1));
    if(wooded[i])tint.lerp(forestTint,.64);
    // Sand only at the water's edge: on a steep bank it gives way to grass within 1.6 m of rise.
    const node=j*every*grid.cols+k*every,shoreDistance=Math.sqrt(shore[node]);
    if(shoreDistance<10)tint.lerp(shoreTint,.69*(1-smooth(0,10,shoreDistance))*(1-smooth(.4,1.6,rise[node])));
    data[i*4]=Math.round(Math.sqrt(tint.r)*255);data[i*4+1]=Math.round(Math.sqrt(tint.g)*255);
    data[i*4+2]=Math.round(Math.sqrt(tint.b)*255);data[i*4+3]=255;
  }
  const map=new T.DataTexture(data,w,h);
  map.colorSpace=T.NoColorSpace;map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  // Texel k is centred on the node at grid.x + k × spacing.
  return {map,bounds:new T.Vector4(grid.x-spacing/2,grid.z-spacing/2,w*spacing,h*spacing)};
}

// The ground is drawn in tiles of 64 × 64 survey cells. Each tile is built at one of five levels,
// keeping every node, every 2nd, 4th, 8th or 16th, and is rebuilt when the camera's distance
// calls for another. A walker's height never comes from these meshes: it is read from the full
// grid, which the finest level reproduces triangle for triangle.
const tileCells=64,strides=[1,2,4,8,16],coarsest=strides.length-1;
// A tile nearer than this many metres keeps every node; each doubling of distance allows the
// next level. Smoother tiles change sooner: a level may also be used once its largest departure
// from the full grid is under 1.5 mm for each metre of distance, about a pixel and a half.
const fullDetailWithin=96,tolerance=.0015;
const steps=(from,to,stride)=>{const out=[];for(let i=from;i<to;i+=stride)out.push(i);out.push(to);return out;};

function groundTiles(grid,edgeDrop) {
  const {cols,rows,step,heights}=grid,tiles=[];
  for(let row=0;row<rows-1;row+=tileCells)for(let col=0;col<cols-1;col+=tileCells) {
    const right=Math.min(col+tileCells,cols-1),bottom=Math.min(row+tileCells,rows-1);
    let low=Infinity,high=-Infinity;
    for(let z=row;z<=bottom;z++)for(let x=col;x<=right;x++) {
      const y=heights[z*cols+x];if(y<low)low=y;if(y>high)high=y;
    }
    // How far each level strays from the full grid, measured at every node the level leaves out.
    const errors=strides.map(stride=>{
      if(stride===1)return 0;
      let worst=0;
      const xs=steps(col,right,stride),zs=steps(row,bottom,stride);
      for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++) {
        const x0=xs[i],x1=xs[i+1],z0=zs[j],z1=zs[j+1];
        const nw=heights[z0*cols+x0],ne=heights[z0*cols+x1],sw=heights[z1*cols+x0],se=heights[z1*cols+x1];
        for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++) {
          const u=(x-x0)/(x1-x0),v=(z-z0)/(z1-z0);
          const y=u>v?nw*(1-u)+ne*(u-v)+se*v:nw*(1-v)+sw*(v-u)+se*u,gap=Math.abs(y-heights[z*cols+x]);
          if(gap>worst)worst=gap;
        }
      }
      return worst;
    });
    const outer=col===0||row===0||right===cols-1||bottom===rows-1;
    tiles.push({col,row,right,bottom,errors,stray:Math.max(...errors),drop:outer?edgeDrop:0,level:-1,mesh:null,
      box:new T.Box3(new T.Vector3(grid.x+col*step,low,grid.z+row*step),new T.Vector3(grid.x+right*step,high,grid.z+bottom*step))});
  }
  // Two neighbours at any two levels part along their shared edge by no more than the sum of
  // their errors, so a skirt that deep closes every crack between them.
  const across=Math.ceil((cols-1)/tileCells);
  tiles.forEach((tile,i)=>{
    const x=i%across,beside=[x>0&&tiles[i-1],x<across-1&&tiles[i+1],tiles[i-across],tiles[i+across]].filter(Boolean);
    tile.drop=Math.max(.3,tile.drop,tile.stray+Math.max(...beside.map(other=>other.stray))+.1);
  });
  return tiles;
}

function tileGeometry(grid,tile,level) {
  const {cols,rows,step,heights}=grid,stride=strides[level];
  const xs=steps(tile.col,tile.right,stride),zs=steps(tile.row,tile.bottom,stride),w=xs.length,h=zs.length;
  const count=w*h+2*(w+h),position=new Float32Array(count*3),normal=new Float32Array(count*3);
  const index=new Uint16Array(((w-1)*(h-1)+2*(w-1)+2*(h-1))*6);
  for(let j=0,v=0;j<h;j++)for(let i=0;i<w;i++,v+=3) {
    const ix=xs[i],iz=zs[j],n=iz*cols+ix;
    const west=Math.max(ix-stride,0),east=Math.min(ix+stride,cols-1),north=Math.max(iz-stride,0),south=Math.min(iz+stride,rows-1);
    const dx=(heights[iz*cols+east]-heights[iz*cols+west])/((east-west)*step);
    const dz=(heights[south*cols+ix]-heights[north*cols+ix])/((south-north)*step),length=Math.hypot(dx,1,dz);
    position[v]=grid.x+ix*step;position[v+1]=heights[n];position[v+2]=grid.z+iz*step;
    normal[v]=-dx/length;normal[v+1]=1/length;normal[v+2]=-dz/length;
  }
  let used=0,next=w*h;
  for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++) {
    const a=j*w+i;
    index[used++]=a;index[used++]=a+w;index[used++]=a+w+1;index[used++]=a;index[used++]=a+w+1;index[used++]=a+1;
  }
  // A skirt hangs from each edge and faces outward, shaded like the ground it hangs from.
  const hang=(edge,flip)=>{
    const first=next;
    for(const v of edge) {
      position[next*3]=position[v*3];position[next*3+1]=position[v*3+1]-tile.drop;position[next*3+2]=position[v*3+2];
      normal[next*3]=normal[v*3];normal[next*3+1]=normal[v*3+1];normal[next*3+2]=normal[v*3+2];next++;
    }
    for(let k=0;k<edge.length-1;k++) {
      const a=flip?edge[k+1]:edge[k],b=flip?edge[k]:edge[k+1],a2=first+k+(flip?1:0),b2=first+k+(flip?0:1);
      index[used++]=a;index[used++]=b;index[used++]=b2;index[used++]=a;index[used++]=b2;index[used++]=a2;
    }
  };
  const along=Array.from({length:w},(_,i)=>i),down=Array.from({length:h},(_,j)=>j*w);
  hang(along,false);hang(along.map(i=>i+(h-1)*w),true);hang(down,true);hang(down.map(i=>i+w-1),false);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(position,3));
  geometry.setAttribute('normal',new T.BufferAttribute(normal,3));
  geometry.setIndex(new T.BufferAttribute(index,1));
  geometry.boundingBox=tile.box.clone();geometry.boundingBox.min.y-=tile.drop;
  geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new T.Sphere());
  return geometry;
}

// The level a tile should be drawn at from a point that many metres away.
export function tileLevel(errors,distance) {
  let level=clamp(Math.floor(Math.log2(Math.max(distance,1)/fullDetailWithin))+1,0,coarsest);
  while(level<coarsest&&errors[level+1]<=tolerance*distance)level++;
  return level;
}

// A raised patch in the 2 m surface blocks the photographed drive-side view
// of Cheever House. Join the intact lawn and drive grades on either side.
function gradeCheeverApproach(grid) {
  const west=156,east=166,north=1040,south=1050;
  const {x,z,step,cols,rows,heights}=grid;
  for(let row=Math.max(0,Math.floor((north-z)/step)+1);row<rows&&z+row*step<south;row++){
    const station=z+row*step;
    const low=gridSample(grid,west,station),high=gridSample(grid,east,station);
    for(let col=Math.max(0,Math.floor((west-x)/step)+1);col<cols&&x+col*step<east;col++){
      const t=(x+col*step-west)/(east-west),i=row*cols+col;
      heights[i]=Math.min(heights[i],low+(high-low)*t);
    }
  }
}

export function buildTerrain(scene,geo) {
  const source=geo.dem;
  // The carved grid is filled in below. The water query only needs the ground once it is asked.
  let grid=source,bank;
  const groundHeight=(x,z)=>bank?.(x,z)??foundersTerrainHeight((u,v)=>gridSample(grid,u,v),x,z);
  const waterSample=buildWaterQuery(geo,groundHeight);
  const waterAt=(x,z)=>waterSample.waterBody(x,z)?.body??null;
  const carved=carveGround(source,waterSample);
  grid=carved.grid;
  smoothAlumnaeValley(grid,geo.paths);
  gradeTowerBankTrails(grid,geo.paths);
  fillSeveranceHollow(grid);
  gradeClubBanks(grid,waterSample);
  gradeAcornsApproach(grid,groundHeight);
  gradeFoundersApproach(grid,groundHeight);
  gradeClappApproach(grid,groundHeight);
  gradeCheeverApproach(grid);
  gradeQuadForecourts(grid);
  gradePendletonEastLanding(grid);
  gradeJewettWalk(grid);
  gradeWangNorthBank(grid);
  gradeFloraLink(grid);
  gradeYardWalls(grid);
  gradeBanks(grid);
  gradeSlaterForecourt(grid,groundHeight);
  bank=gradeCampusDrives(grid,geo.paths,waterAt);
  const {step}=grid;
  const lawnMaterial=new T.MeshLambertMaterial();
  // Mown lawns, playing fields and the wood floor are painted once from the
  // mapped polygons, over a meadow tint that is too soft to carry their edges.
  const paint={value:paintGround(geo)??new T.DataTexture(new Uint8Array([128,128,128,255]),1,1)};
  paint.value.needsUpdate=true;
  const meadow=tintGround(geo,grid,carved.shore,carved.rise);
  let released=false;
  lawnMaterial.addEventListener('dispose',()=>{if(!released){released=true;paint.value.dispose();meadow.map.dispose();}});
  function shadeLawn(shader,stairCut) {
    positionVarying(shader);
    const [left,top,right,bottom]=geo.bounds;
    shader.uniforms.groundPaint=paint;
    shader.uniforms.paintBounds={value:new T.Vector4(left,top,right-left,bottom-top)};
    shader.uniforms.groundTint={value:meadow.map};
    shader.uniforms.tintBounds={value:meadow.bounds};
    // Every tile is drawn with one of three materials that read this shared tint, so a tile
    // built later, at any level of detail, takes the season of the tiles already on screen.
    shader.uniforms.seasonLawn=seasonTint.lawn;shader.uniforms.seasonMeadow=seasonTint.meadow;
    shader.fragmentShader='uniform sampler2D groundPaint;\nuniform vec4 paintBounds;\nuniform sampler2D groundTint;\nuniform vec4 tintBounds;\nuniform vec3 seasonLawn,seasonMeadow;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=vCampusPosition.xz;
      ${stairCut}
      vec3 meadow=texture2D(groundTint,(p-tintBounds.xy)/tintBounds.zw).rgb;
      diffuseColor.rgb*=meadow*meadow;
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
  const peacePlazaCut=peacePlazaTerrainCut(groundHeight);
  // The north flight is excavated across its full width. The raised deck
  // only needs the crown of the bank removed above its mortar bed.
  const [deckWest,deckNorth,deckEast,deckSouth]=pendletonDeckBounds;
  const pendletonCut=`if(p.x>=${deckWest}&&p.x<=${deckEast}&&p.y>=${pendletonPavingBounds[1]}&&p.y<=${deckSouth}&&(p.y<${deckNorth}||vCampusPosition.y>=${(pendletonTerraceLevel-.022).toFixed(3)}))discard;`;
  lawnMaterial.onBeforeCompile=shader=>shadeLawn(shader,'');
  stairLawn.onBeforeCompile=shader=>shadeLawn(shader,stairTerrainCut+clappTerrainCut+garageTerrainCut+foundersGroundPatchCut+drivePatchCut+pendletonCut+lakeHouseTerrainCut+peacePlazaCut+hayTerrainCut+harrisStairTerrainCut+foundersWestTerrainCut+stoneDavisTerrainCut+yardWallTerrainCut);
  const localLawn=lawnMaterial.clone();
  localLawn.onBeforeCompile=shader=>shadeLawn(shader,stairTerrainCut+clappTerrainCut+garageTerrainCut+harrisStairTerrainCut);
  const seamDrop=seamDepth(grid),tiles=groundTiles(grid,seamDrop+1);
  const touches=(b,[west,north,east,south])=>b.min.x<=east&&b.max.x>=west&&b.min.z<=south&&b.max.z>=north;
  function draw(tile,level) {
    const geometry=tileGeometry(grid,tile,level);
    tile.level=level;
    if(tile.mesh){tile.mesh.geometry.dispose();tile.mesh.geometry=geometry;return;}
    const b=tile.box,cut=touches(b,clappTerrainBounds)||touches(b,garageTerrainBounds)||touches(b,foundersGroundPatchBounds)||drivePatches.some(patch=>touches(b,patch.bounds))||touches(b,pendletonPavingBounds)||touches(b,lakeHouseEntryBounds)||touches(b,peacePlazaBounds)||touches(b,hayAmphitheaterBounds)||touches(b,harrisStairBounds)||touches(b,foundersWestBounds)||touches(b,stoneDavisEntryBounds)||yardWallBounds.some(box=>touches(b,box))||
      terrainNeedsStairCut(b.min.x,b.min.z,b.max.x,b.max.z);
    tile.mesh=new T.Mesh(geometry,cut?stairLawn:lawnMaterial);
    tile.mesh.name='Wellesley campus terrain';tile.mesh.receiveShadow=true;scene.add(tile.mesh);
  }
  // Every tile starts at its coarsest level, so the ground is whole before the first frame.
  for(const tile of tiles)draw(tile,coarsest);
  const hayLawn=lawnMaterial.clone();
  hayLawn.side=T.DoubleSide;
  hayLawn.onBeforeCompile=shader=>shadeLawn(shader,'');
  addHayAmphitheater(scene,groundHeight,hayLawn);
  // Alumnae's west terrace is level to the back of its wall, over the grid's ramp, and Founders'
  // south bank stands at its grass behind the strip's wall, and Stone-Davis's forecourt walls carry
  // a strip of lawn behind them: their grass takes the lawn's own shading (dist/yard-walls.js).
  const terraceGrass=new Batch();
  alumnaeTerraceGrass(terraceGrass);
  yardWallLawns(terraceGrass);
  const terraceMesh=terraceGrass.mesh(scene);
  if(terraceMesh){terraceMesh.material.dispose();terraceMesh.material=hayLawn;terraceMesh.name='Retaining wall terrace grass';terraceMesh.receiveShadow=true;}
  // The retaining walls at the Davis/Jewett yard and Shafer's east court, in one mesh: split,
  // both halves stay in the frustum from the bench views and cost a draw call each.
  const yardWalls=new Batch();
  addYardWalls(yardWalls,groundHeight);
  addStoneDavisForecourt(yardWalls,groundHeight);
  const yardWallMesh=yardWalls.mesh(scene);
  if(yardWallMesh)yardWallMesh.name='Yard retaining walls';
  const seen=new T.Vector3(Infinity,Infinity,Infinity);
  function refine(eye) {
    // Tiles are 128 m across: a few metres of travel cannot change which level one needs.
    if(eye.distanceToSquared(seen)<9)return;
    seen.copy(eye);
    for(const tile of tiles) {
      const distance=tile.box.distanceToPoint(eye);
      let level=tileLevel(tile.errors,distance);
      // Coarsen late, so that pacing across a threshold does not rebuild a tile on every pass.
      if(level>tile.level)level=Math.max(tile.level,tileLevel(tile.errors,distance*.85));
      if(level!==tile.level)draw(tile,level);
    }
  }
  // Finer grids for the banks where both nearby levels need to be kept.
  // Their perimeter nodes use the same survey as the neighbouring ground.
  function groundPatch(bounds,spacing,name){
    const [west,north,east,south]=bounds,w=(east-west)/spacing+1,h=(south-north)/spacing+1;
    const position=[],index=[];
    for(let z=north;z<=south;z+=spacing)for(let x=west;x<=east;x+=spacing)position.push(x,groundHeight(x,z)+.004,z);
    for(let z=0;z<h-1;z++)for(let x=0;x<w-1;x++){
      const i=z*w+x;index.push(i,i+w,i+w+1,i,i+w+1,i+1);
    }
    // A skirt 0.3 m deep hangs from the patch's edge, so where a coarser tile of the grid meets it a
    // little lower no crack of sky opens along the seam.
    const rim=[];
    for(let x=0;x<w-1;x++)rim.push([x,x+1],[(h-1)*w+x+1,(h-1)*w+x]);
    for(let z=0;z<h-1;z++)rim.push([z*w+w-1,(z+1)*w+w-1],[(z+1)*w,z*w]);
    // Its own vertices, both ways round, so it neither bends the edge's shading nor shows only one side;
    // it is lit as the grass above it is, so a sliver of it seen along the seam reads as grass.
    const sources=[];
    for(const [a,b] of rim)for(const [p,q] of [[a,b],[b,a]]){
      const base=position.length/3,top=[...position.slice(p*3,p*3+3),...position.slice(q*3,q*3+3)];
      position.push(...top,...top);
      position[base*3+7]-=.3;position[base*3+10]-=.3;
      index.push(base,base+1,base+3,base,base+3,base+2);
      sources.push(p,q,p,q);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
    geometry.setIndex(index);geometry.computeVertexNormals();
    const normal=geometry.attributes.normal,first=w*h;
    // The ground's own slope across each node, reaching past the edge, so the patch is shaded as the
    // grid beside it is and no line of lighter grass shows where they meet.
    for(let z=north,i=0;z<=south;z+=spacing)for(let x=west;x<=east;x+=spacing,i++){
      const nx=groundHeight(x-1,z)-groundHeight(x+1,z),nz=groundHeight(x,z-1)-groundHeight(x,z+1),l=Math.hypot(nx,2,nz);
      normal.setXYZ(i,nx/l,2/l,nz/l);
    }
    sources.forEach((source,i)=>normal.setXYZ(first+i,normal.getX(source),normal.getY(source),normal.getZ(source)));
    const patch=new T.Mesh(geometry,localLawn);
    patch.name=name;patch.receiveShadow=true;scene.add(patch);
  }
  groundPatch(foundersGroundPatchBounds,1,'Founders measured south bank');
  for(const patch of drivePatches)groundPatch(patch.bounds,patch.step,patch.name);
  const hills=buildHorizon(scene,grid,seamDrop);

  const surfacePositions=[],shores=[];
  for(const lake of geo.water) {
    const y=waterSample.levels.get(lake),shore=waterShoreline(lake);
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
  const [left,top,right,bottom]=geo.bounds;
  const lakeIceMap={iceSheet:sheet,iceBounds:{value:new T.Vector4(left,top,right-left,bottom-top)}};
  waterMaterial.addEventListener('dispose',()=>sheet.value.dispose());
  waterMaterial.onBeforeCompile=shader=>{
    positionVarying(shader);
    Object.assign(shader.uniforms,{lakeTime:time,lakeIced:iced,iceTone,...lakeIceMap});
    shader.fragmentShader='uniform float lakeTime,lakeIced;\nuniform vec3 iceTone;\n'+iceCoverageShader+shader.fragmentShader.replace('#include <color_fragment>',`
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
        float ice=lakeIced*iceCoverage(p);
        vec3 pale=iceTone*(1.+.07*dust+.03*grain)+.05*ice*(1.-ice);
        diffuseColor.rgb=mix(diffuseColor.rgb,pale,ice);
      }
    `);
  };
  const waterMesh=new T.Mesh(waterGeometry,waterMaterial);
  waterMesh.name='Lake Waban and campus ponds'; waterMesh.receiveShadow=true; scene.add(waterMesh);
  // update takes the camera so that the ground near it is drawn in full; without one the tiles stay as they are.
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
  return {groundHeight,waterAt,waterSample,lakeIceMap,bridgeHeight:waterSample.deckAt,waterHeights:waterSample.levels,seamDrop,setSeason,get lakeIced(){return iced.value>0;},
    tiles,update:(elapsed,camera)=>{time.value=elapsed;if(camera)refine(camera.position);}};
}
