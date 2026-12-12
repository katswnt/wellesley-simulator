import {chapelDellMulch,chapelDellPlanting} from './chapel-dell-site.js';
import * as T from './vendor/three.module.min.js';
import {approachBeds,arboretumBeds,botanicBeds,mirrorPondCherry} from './botanic-beds.js';
import {makeMirrorPondCherry} from './mirror-pond-cherry.js';
import {Batch,contains,seeded} from './landscape-kit.js';
import {plantingSeason} from './season.js';

// A tile contains a hand-coded spray of branching stems and leaves, flower
// spikes or needles. Crossing, offset sprays give each clump a volume at eye
// level and keep all planting in a collection in one cutout draw.
const palettes={
  leafyShrub:[0,0,0,13],floweringShrub:[0,2,2,2],
  orchard:[0,0,1,12,13,14], edibles:[12,12,0,1,11,14], berries:[1,1,1,12,14],
  herbs:[12,12,12,13,8,9,11], flowers:[8,8,9,9,10,11,12], pollinator:[8,8,10,10,9,11],
  conifers:[4,4,5,6,7,7],juniper:[6,6,7,4,5],westNeedles:[6,6,6,7],native:[0,0,1,13,13],
  hydrangea:[2,2,2,0],deutzia:[0,0,0,13],smoke:[3,3,3,0],holly:[0,0,0,1],
  perennial:[10,10,11,12,13,8],strappyLeaves:[11,11,12,13],rhododendron:[0,0,0,0,13],azalea:[0,0,0,3,13],wetland:[15,15,11,13]
};
// The tiles that die back each winter: the flower spikes, the herbs and ferns, and the reeds.
// The shrubs and conifers keep their look all year.
export const herbaceousTiles=[8,9,10,11,12,13,15];
const plantSize=[
  [1.18,1.48],[1.04,1.13],[1.32,1.29],[1.55,1.82],[1.1,1.66],[.91,1.28],[1.76,.63],[1.36,.91],
  [.58,1.06],[.54,1.03],[.58,.72],[.55,.81],[.69,.59],[.72,.66],[1.12,1.27],[.36,.45]
];
export function addBotanicPlanting(scene,geo,hAt,isSolid,isWet,nearPath){
  const rng=seeded(31429),groups=new Map(),tiles=[];
  let requested=false;
  const atlas=new T.Texture();
  function loadAtlas(){
    if(requested||typeof Image==='undefined')return;requested=true;
    const photo=new Image();
    photo.onload=()=>{atlas.image=photo;atlas.needsUpdate=true;};
    photo.src='./assets/garden-planting.webp';
  }
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  const material=new T.MeshLambertMaterial({map:atlas,side:T.DoubleSide,alphaTest:.37,vertexColors:true});
  material.alphaToCoverage=true;
  // Herbaceous plants follow the year. Out of flower, whatever in the photograph is not green
  // (the petals) is redrawn in leaf green; dormant, the whole plant dries to straw.
  const bloom={value:1},dormant={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.gardenBloom=bloom;shader.uniforms.gardenDormant=dormant;
    shader.vertexShader='attribute float herb;\nvarying float vHerb;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHerb=herb;');
    shader.fragmentShader='uniform float gardenBloom,gardenDormant;\nvarying float vHerb;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      {
        vec3 plant=diffuseColor.rgb;
        float light=dot(plant,vec3(.3,.59,.11));
        float petal=1.-smoothstep(0.,.05,plant.g-max(plant.r,plant.b));
        plant=mix(plant,vec3(.40,.60,.20)*light*2.1,petal*(1.-gardenBloom)*vHerb);
        plant=mix(plant,vec3(.76,.60,.34)*light*2.3,gardenDormant*vHerb);
        diffuseColor.rgb=plant;
      }
    `);
  };
  material.customProgramCacheKey=()=>'garden-season';
  const tint=new T.Color();
  // Local to this bank: the same alpha-cutout sprays darken in winter and
  // receive light snow only when the ground weather says snow has settled.
  // The bank keeps the garden's own season patch (bloom and dormancy) and adds
  // its winter look after it, so both apply to the bank's herbaceous tiles.
  const bankWinter={value:0},bankSnow={value:0};
  const bankMaterial=material.clone();
  const gardenSeasonPatch=material.onBeforeCompile;
  bankMaterial.onBeforeCompile=(shader,renderer)=>{
    gardenSeasonPatch(shader,renderer);
    shader.uniforms.bankWinter=bankWinter;shader.uniforms.bankSnow=bankSnow;
    shader.fragmentShader='uniform float bankWinter; uniform float bankSnow;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
      vec4 sampledDiffuseColor=texture2D(map,vMapUv);
      float shade=dot(sampledDiffuseColor.rgb,vec3(.299,.587,.114));
      sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,vec3(shade)*vec3(.72,.76,.70),bankWinter*.86);
      float cap=smoothstep(.22,.70,fract(vMapUv.y*4.0))*bankSnow*bankWinter;
      sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,vec3(.88,.91,.88),cap*.95*(.58+.42*shade));
      diffuseColor*=sampledDiffuseColor;
    #endif`);
  };
  bankMaterial.customProgramCacheKey=()=> 'tower-bank-snow-garden-season-v1';
  bankMaterial.userData.bankWinter=bankWinter;bankMaterial.userData.bankSnow=bankSnow;

  function vertex(batch,p,uv,color,herb){batch.pos.push(...p);batch.uv.push(...uv);batch.col.push(color.r,color.g,color.b);batch.herb.push(herb);}
  function spray(batch,x,y,z,w,h,angle,tile,brightness,needleBank){
    const dx=Math.cos(angle)*w/2,dz=Math.sin(angle)*w/2,lean=(rng()-.5)*w*.11;
    if(!batch)return;
    const a=[x-dx,y,z-dz],b=[x+dx,y,z+dz],c=[x+dx+lean,y+h,z+dz],d=[x-dx+lean,y+h,z-dz];
    const u=(tile%4)/4,v=1-(Math.floor(tile/4)+1)/4,margin=.0011;
    const left=u+margin,right=u+.25-margin,lo=v+margin,hi=v+.25-margin;
    const color=tint.setRGB(brightness*(needleBank?1.19:1),brightness,brightness*(needleBank?.68:1)),herb=herbaceousTiles.includes(tile)?1:0;
    for(const [p,uv] of [[a,[left,lo]],[b,[right,lo]],[d,[left,hi]],[b,[right,lo]],[c,[right,hi]],[d,[left,hi]]])vertex(batch,p,uv,color,herb);
  }
  const safe=(x,z,r)=>!isSolid(x,z,r)&&!isWet(x,z)&&!nearPath(x,z,r);
  const ground=(x,z,dy)=>[x,hAt(x,z)+dy,z];
  const blossoms=new Batch(),petal=seeded(6201);
  // Small trusses sit on the outer sprays. Keep their seed separate
  // so spring and summer use the very same shrubs and ground cover.
  function azaleaFlowers(x,y,z,w,h,angle){
    const hue=['#e59195','#ec7a61','#ffe5d3','#da6a89','#e9a2b6'][Math.floor(petal()*5)];
    for(let i=0;i<9;i++){
      const a=angle+2.4*i,r=w*(.12+petal()*.23),u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;
      const top=y+h*(.56+.36*petal()),s=.06+.058*petal();
      const c=[u,top+s*.6,v],p=[u-s,top,v],q=[u,top,v-s],m=[u+s,top,v],n=[u,top,v+s];
      blossoms.tri(c,p,q,hue);blossoms.tri(c,q,m,hue);blossoms.tri(c,m,n,hue);blossoms.tri(c,n,p,hue);
    }
  }
  for(const bed of [...botanicBeds,...approachBeds,...arboretumBeds]){
    const {collection,kind,poly,rx,rz}=bed,area=Math.PI*rx*rz;
    if(!groups.has(collection))groups.set(collection,{pos:[],uv:[],col:[],herb:[],summerFlowers:[],plants:0,soil:new Batch(),stones:new Batch()});
    const batch=groups.get(collection),{soil,stones}=batch,species=palettes[kind];
    const westStair=collection==='Founders west stair';
    const conifer=kind==='conifers'||kind==='juniper'||kind==='westNeedles';
    // Each bed is sampled in square metres, independently of the camera.
    // Grasses and herbaceous perennials form drifts; woody plants are spaced further apart.
    const density=westStair&&conifer?2.1:conifer?.36:['flowers','herbs','pollinator','perennial','wetland','strappyLeaves'].includes(kind)?3.2:1.12;
    const spots=[];
    for(let i=0;i<Math.ceil(area*density*2);i++){
      const a=rng()*Math.PI*2,r=Math.sqrt(rng()),u=rx*r*Math.cos(a),v=rz*r*Math.sin(a);
      const cos=Math.cos(bed.angle),sin=Math.sin(bed.angle),x=bed.x+u*cos-v*sin,z=bed.z+u*sin+v*cos;
      const drift=kind==='flowers'||kind==='pollinator';
      const index=drift&&rng()<.77?Math.floor((u+rx)*1.25+Math.floor((v+rz)*.57)*2.0)%species.length:Math.floor(rng()*species.length);
      const tile=species[index],scale=(.80+rng()*.41)*(collection==='Founders Dell'?1.23:1);
      const w=plantSize[tile][0]*scale*(.85+rng()*.36),h=plantSize[tile][1]*scale*(kind==='westNeedles'?1.45:1);
      if(!contains(poly,x,z)||!safe(x,z,w*(westStair?.30:.38)+.10))continue;
      const spacing=conifer?w*(westStair?.49:.72):w*.45;
      if(spots.some(p=>(p[0]-x)**2+(p[1]-z)**2<spacing*spacing))continue;
      spots.push([x,z]);
      const base=hAt(x,z),turn=rng()*Math.PI;
      // Keep the photographed ground open beneath the cherry. Consume the
      // same seeded samples for culled shrubs so other beds keep their layout.
      const visible=collection!=='mirror'||Math.hypot(x-mirrorPondCherry.x,z-mirrorPondCherry.z)>=mirrorPondCherry.radius+w*.35;
      const n=conifer?6:tile<=3||tile===14?5:4;
      const firstVertex=batch.pos.length/3;
      for(let j=0;j<n;j++){
        const angle=turn+Math.PI*j/n+(rng()-.5)*.17;
        const off=w*(.03+.14*rng()),dx=Math.cos(angle),dz=Math.sin(angle);
        spray(visible?batch:null,x-dz*off,base-.018,z+dx*off,w*(.88+.22*rng()),h*(.84+.18*rng()),angle,tile,.84+.31*rng(),kind==='westNeedles');
      }
      if(visible)batch.plants++;
      if(visible&&kind==='azalea'&&tile===0)azaleaFlowers(x,base,z,w,h,turn);
      if(visible&&kind==='floweringShrub'&&tile===2)batch.summerFlowers.push([firstVertex,batch.pos.length/3]);
    }
    // Scatter low, warm soil between stems only. A tessellated patch cannot
    // cross a mapped path or sloped lawn simply because its centre was clear.
    if(westStair||collection==='edible'||collection==='creighton'||collection==='molly'){
      const rmax=Math.max(rx,rz)*1.11,step=.72;
      for(let x=bed.x-rmax;x<bed.x+rmax;x+=step)for(let z=bed.z-rmax;z<bed.z+rmax;z+=step){
        const corners=[[x,z],[x+step,z],[x+step,z+step],[x,z+step]];
        if(!corners.every(p=>contains(poly,...p)&&safe(...p,.12)))continue;
        soil.quad(...corners.map(p=>ground(...p,.035)),rng()<.51?'#695b43':'#74634a');
      }
    }
    // WCBG's photograph shows large, rough stones along sections of the
    // teaching-garden path. Break the edging where a walking lane enters.
    if(collection==='edible'&&['flowers','herbs'].includes(kind)){
      for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
        if(length<.37||rng()<.30)continue;
        const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
        if(!safe(x,z,.47))continue;
        const width=.12+.11*rng(),n=[dz/length*width,-dx/length*width];
        const points=[[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]],[b[0]-n[0],b[1]-n[1]],[a[0]-n[0],a[1]-n[1]]];
        const high=points.map(p=>ground(...p,.10+.14*rng())),c=rng()<.5?'#9c9985':'#8a8878';
        stones.quad(...high,c);
        for(let j=0;j<4;j++){const k=(j+1)%4;stones.quad(ground(...points[j],-.04),ground(...points[k],-.04),high[k],high[j],c);}
      }
    }
  }
  const dellSoil=groups.get(chapelDellPlanting).soil;
  for(const ring of chapelDellMulch){
    const cx=ring.reduce((sum,p)=>sum+p[0],0)/ring.length;
    const cz=ring.reduce((sum,p)=>sum+p[1],0)/ring.length;
    const center=ground(cx,cz,.044);
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      const a1=ground(...a,.038),b1=ground(...b,.038);
      const half=p=>ground((p[0]+cx)/2,(p[1]+cz)/2,.043);
      dellSoil.tri(center,half(a),half(b),'#61523e');
      dellSoil.quad(half(a),a1,b1,half(b),i%3?'#665541':'#685946');
    }
  }
  for(const [name,b] of groups){
    if(!b.plants)continue;
    const geom=new T.BufferGeometry();
    for(const [key,data,n] of [['position',b.pos,3],['color',b.col,3],['uv',b.uv,2],['herb',b.herb,1]])geom.setAttribute(key,new T.Float32BufferAttribute(data,n));
    // Leaf cards represent foliage lit from above and both sides instead of
    // a flat, dark sheet when the camera walks around a flower head.
    const normals=new Float32Array(b.pos.length);
    for(let i=0;i<normals.length;i+=3)normals[i+1]=1;
    geom.setAttribute('normal',new T.BufferAttribute(normals,3));geom.computeBoundingSphere();
    const mesh=new T.Mesh(geom,['Tower lake bank','Waban House'].includes(name)?bankMaterial:material);mesh.name=(approachBeds.some(bed=>bed.collection===name)?'Approach planting · ':'Garden planting · ')+name;mesh.userData.plantCount=b.plants;
    scene.add(mesh);
    const cover=[mesh,b.soil.mesh(scene),b.stones.mesh(scene)].filter(Boolean);
    // The collection is one visibility unit. Keep its own surface batches out
    // of the generic opaque-building culler, which uses a different region.
    for(const part of cover){part.visible=false;part.geometry.userData.campusBatch=false;}
    tiles.push({cover,ball:geom.boundingSphere,uv:geom.getAttribute('uv'),summerFlowers:b.summerFlowers});
  }
  const azaleas=blossoms.mesh(scene);
  if(azaleas){
    azaleas.name='Azalea Hill · spring bloom';azaleas.visible=false;
    azaleas.geometry.userData.campusBatch=false;
  }
  let cherry,season=null,flowersVisible=true;
  const update=(x,z,range=125)=>{
    const showCherry=Math.hypot(x-mirrorPondCherry.x,z-mirrorPondCherry.z)<range+mirrorPondCherry.radius;
    if(showCherry&&!cherry){
      cherry=makeMirrorPondCherry(hAt);scene.add(cherry);
      if(season!==null)cherry.userData.setSeason(season);
    }
    if(cherry)cherry.visible=showCherry;
    if(azaleas)azaleas.visible=season>=.29&&season<.45&&Math.hypot(x-384,z+215)<range+32;
    for(const tile of tiles){
      const {cover,ball}=tile;
      const shown=(x-ball.center.x)**2+(z-ball.center.z)**2<(ball.radius+range)**2;
      for(const part of cover)part.visible=shown;

      if(shown)loadAtlas();
    }
  };
  // The weeping cherry flowers, turns and goes bare with the year (0 to 1). The herbaceous
  // beds flower from late spring to early autumn and stand dry through the winter, and the
  // flowering shrubs by the approaches show their blossom tile only in summer.
  update.setSeason=progress=>{
    season=progress;cherry?.userData.setSeason(progress);
    const year=plantingSeason(progress);
    bloom.value=year.bedBloom;dormant.value=year.bedDormant;
    bankWinter.value=progress<.20||progress>=.92?1:0;
    const flowering=progress>=.37&&progress<.67;
    if(flowering===flowersVisible)return;
    // Atlas tiles 0 and 2 have the same size: leafy and flowering broadleaf sprays.
    for(const {uv,summerFlowers} of tiles)if(summerFlowers.length){
      for(const [start,end] of summerFlowers)for(let i=start;i<end;i++)uv.setX(i,uv.getX(i)+(flowering?.5:-.5));
      uv.needsUpdate=true;
    }
    flowersVisible=flowering;
  };
  update.season={bloom,dormant};
  update.setBankWeather=ground=>{bankSnow.value=ground==='snow'||ground==='after-snow'?1:0;};
  return update;
}
