// Independently modeled from the measured USGS roof returns and public photographs.
// KieranTimberlake: https://kierantimberlake.com/work/pendleton-west/
// Architectural Record, Nov. 2017, pp. 104–107: east terrace and west Arts Passage.
// The podium, frames, visible circulation and low planting are visual approximations.
import * as T from './vendor/three.module.min.js';
import {Batch,sillClears,triangles} from './landscape-kit.js';
import {pendletonBlocks,pendletonHeight,pendletonTerraceLevel as deck,pendletonBeds,pendletonDeckBounds,pendletonFlight} from './pendleton-site.js';

// Weathered board-form concrete. Mipmaps retain the broad boards at walking
// distances without subpixel line geometry on the west face.
function castConcrete(){
  const w=128,h=128,rgba=new Uint8Array(w*h*4);
  for(let x=0;x<w;x++)for(let y=0;y<h;y++){
    const plank=Math.floor(x/8),seam=x%8===0||((y+plank*37)%128===0);
    const grain=Math.sin(x*5.9+.53*Math.sin(y*.10))+Math.sin(x*2.4+y*.025);
    const shade=Math.round(238+4*Math.sin(8.17*plank)+grain*1.7-(seam?8:0)),i=4*(y*w+x);
    rgba.set([shade,shade,shade-2,255],i);
  }
  const tex=new T.DataTexture(rgba,w,h);
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}

// The terrace face of Pendleton Hall's low west block (footprint edge from
// -52.2,-93.1 to -68.9,-93.0) is drawn here, not by the generic window rows.
export const pendletonTerraceWall={a:[-52.2,-93.1],b:[-68.9,-93.0],bays:[-59.7,-63.4,-67.0],
  column:{x:-53.3,windows:[47.4,50.9]}};

export function addPendletonWest(scene,ground,{trim,roofs,bricks}){
  const glass=new Batch(),cast=new Batch();
  const horizontal=(batch,x0,z0,x1,z1,y,c)=>batch.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],c);
  const faceX=(x,z0,z1,y0,y1,c,batch=trim)=>batch.quad([x,y0,z0],[x,y1,z0],[x,y1,z1],[x,y0,z1],c);
  const faceZ=(z,x0,x1,y0,y1,c,batch=trim)=>batch.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],c);
  function box(x0,z0,x1,z1,bottom,top,c,batch=trim){
    faceX(x0,z0,z1,bottom,top,c,batch);faceX(x1,z1,z0,bottom,top,c,batch);
    faceZ(z0,x1,x0,bottom,top,c,batch);faceZ(z1,x0,x1,bottom,top,c,batch);
    horizontal(batch,x0,z0,x1,z1,top,c);
  }
  const zinc='#acafa8',concrete='#b2b0a4',metal='#a2b3b5';
  function lid(block,c){
    const ring=block.poly;
    for(const [a,b,d] of triangles(ring)){
      roofs.tri([a[0],block.roofY,a[1]],[b[0],block.roofY,b[1]],[d[0],block.roofY,d[1]],c);
    }
  }
  function mass(block,base,c){
    const ring=block.poly;
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[xx,zz]=ring[(i+1)%ring.length];
      const u=Math.hypot(xx-x,zz-z)/3.65,v=(block.roofY-base)/5.8;
      cast.quad([x,base,z],[xx,base,zz],[xx,block.roofY,zz],[x,block.roofY,z],c,[[0,0],[u,0],[u,v],[0,v]]);
    }
    lid(block,'#c7c8bd');
  }
  const [hall,atrium,link,bridge]=pendletonBlocks;
  mass(hall,38.5,concrete);
  // Cast plank impressions break the surface into vertical boards on the
  // rehearsal volume. Its high, recessed slots face the Arts Passage and lawn.
  faceX(-92.47,-102.8,-94.1,56.1,59.96,'#465455');
  for(let z=-102.82;z<-94;z+=.88)box(-92.68,z,-92.45,z+.11,56.06,60.08,'#c9c6b4');
  faceZ(-87.025,-89.1,-80.22,56.15,59.98,'#465455');
  for(let x=-89.14;x<-80.15;x+=.9)box(x,-87.08,x+.12,-86.83,56.05,60.09,'#c9c6b4');
  // The low glazing steps down the slope: a bay is glazed only where its sill clears the ground.
  for(let z=-99.9;z< -93.9;z+=1.48){
    const z1=Math.min(z+1.48,-93.83);
    if(!sillClears(ground,[-92.48,42.62,z],[-92.48,42.62,z1]))continue;
    faceX(-92.48,z,z1,42.62,45.67,'#606f6d');faceX(-92.50,z,z+.045,42.62,45.67,'#a7a89a');faceX(-92.49,z,z1,44.55,44.62,'#9a9b8c');
  }
  mass(link,40.7,'#a6a596');
  mass(bridge,bridge.soffit,'#aaa99d');
  cast.mesh(scene,castConcrete()).name='Pendleton West cast concrete';
  for(const [a,b,d] of triangles(bridge.poly)){
    trim.tri([a[0],bridge.soffit,a[1]],[b[0],bridge.soffit,b[1]],[d[0],bridge.soffit,d[1]],'#827f72');
  }

  // Build the landings and interior behind translucent glass. A visitor moving
  // along the terrace can see the jamb depth and the stairs shift between bays.
  const north=-101.9,south=-86.98,skin=-73.08,top=atrium.roofY,back=-78.9;
  faceZ(north,-79.98,skin,39.6,top,concrete);
  faceZ(south,skin,-79.98,41.2,top,concrete);
  faceX(skin,north,south,39.2,deck-.03,'#a2a394');
  faceX(back,north,south,deck,top,'#8a7661');
  for(let floor=0;floor<3;floor++){
    const h=deck+floor*4.05;
    box(back,north,skin-.08,south,h-.22,h+.02,'#9d9888');
    const lo=floor===1?-100.25:-100.72,hi=floor===1?-95.38:-95.1;
    // The pale oak enclosure turns into the atrium. Its bevels catch the
    // daylight differently as visitors move, and the glass stays in front.
    const timber=[[lo,-76.82],[lo+.42,-76.18],[hi-.54,-76.18],[hi,-76.64]];
    for(let j=0;j<timber.length-1;j++){
      const [z0,x0]=timber[j],[z1,x1]=timber[j+1];
      trim.quad([x0,h+.03,z0],[x0,h+3.86,z0],[x1,h+3.86,z1],[x1,h+.03,z1],['#d5ba82','#e1bd81','#ceb380'][j]);
    }
    for(let z=lo+.62;z<hi-.54;z+=.28)faceX(-76.16,z,z+.014,h+.04,h+3.86,'#c19c68');
    faceX(-77.33,-94.85,-89.4,h+.04,h+3.85,'#555451');
    horizontal(trim,back,north+.08,skin-.25,south-.12,h+3.86,'#985d42');
    faceX(-74.2,north+.08,south-.12,h+3.6,h+3.88,'#955c49');
    if(floor<2){
      for(let i=0;i<18;i++){
        const z=-93.7+i*.245,rise=h+.2+i*.209;
        box(-76.7,z,-75.22,z+.247,rise-.19,rise,'#b2a797');
      }
    }
  }
  const bays=12,spacing=(south-north)/bays;
  for(let i=0;i<=bays;i++){
    const z=north+i*spacing;
    box(skin-.04,z-.046,skin+.115,z+.046,deck-.02,top,metal);
    if(i===bays)break;
    for(let f=0;f<3;f++){
      const lo=deck+4.05*f,hi=Math.min(top,lo+4.05);
      faceX(skin-.022,z+.043,z+spacing-.043,lo+.055,hi-.068,
        (i+f)%5===0?'#7898a5':'#afc9c9',glass);
    }
  }
  for(let f=0;f<=3;f++){
    const y=Math.min(top-.055,deck+4.05*f);
    box(skin-.035,north,skin+.1,south,y-.045,y+.05,metal);
  }
  // Glazed entrance pair within the curtain wall.
  for(const z of [-95.68,-95.06,-94.44])faceX(skin+.13,z-.025,z+.025,deck,deck+2.31,'#53666c');
  faceX(skin+.13,-95.69,-94.43,deck+2.27,deck+2.33,'#53666c');
  faceX(skin+.142,-95.55,-95.28,deck+.97,deck+1.003,'#c2c7bb');
  lid(atrium,'#c7c9bc');faceX(skin+.013,north,south,top-.19,top+.025,zinc);
  const panes=glass.mesh(scene);
  panes.name='Pendleton West east curtain wall';
  panes.material.transparent=true;panes.material.opacity=.26;panes.material.depthWrite=false;
  panes.material.side=T.DoubleSide;
  // The high panes reflect the sky and wooded terrace edge, while the lower
  // panes reveal the stairs. Reflections change with eye position and use the
  // world's own daylight level. No captured imagery or additional texture.
  panes.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vGlazingWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\n vGlazingWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 vGlazingWorld;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(normalize(vGlazingWorld-cameraPosition),vec3(1.,0.,0.));
      float crown=.08+.08*sin(ray.z*11.)+.035*sin(ray.z*27.)+.018*sin(ray.z*61.);
      float sky=smoothstep(crown-.035,crown+.035,ray.y);
      float daylight=1.;
      #if NUM_HEMI_LIGHTS > 0
        daylight=clamp(dot(hemisphereLights[0].skyColor,vec3(.28,.56,.16)),.06,1.08);
      #endif
      vec3 reflection=mix(vec3(.075,.145,.115),vec3(.34,.58,.67)+.13*ray.y,sky);
      outgoingLight=mix(outgoingLight,reflection*daylight,.74);
      diffuseColor.a=mix(.13,.25,sky)+.10*(1.-abs(ray.x));
      #include <opaque_fragment>`);
  };

  // The renovated 1934 wing flanking the terrace has flat-headed paired
  // studio windows, pale lintels and sills, which are visible up close.
  const facadeZ=-93.2;
  bricks.quad([-68.88,deck-.21,facadeZ],[-52.25,deck-.21,facadeZ],[-52.25,53.5,facadeZ],[-68.88,53.5,facadeZ],'#855e52',[[0,0],[5.0,0],[5.0,2.65],[0,2.65]]);
  // Turn the final bay into the recessed glazed link beside the landing.
  faceZ(facadeZ-.018,-72.97,-69.02,deck+.24,52.46,'#536567');
  for(const x of [-72.94,-71.63,-70.33,-69.05])faceZ(facadeZ-.065,x-.036,x+.036,deck+.24,52.52,metal);
  faceZ(facadeZ-.071,-72.97,-69.01,48.35,48.52,'#9b9c8e');
  // Google Earth's 3D mesh from the north (heading 180, tilt 78, imagery June
  // 2022), pinned with the status-bar probe, shows this face in two parts: under
  // the planted roof's coping, three window groups in two rows (centres at
  // x -59.7, -63.4 and -67.0); east of x -57.6, under the gable block, one column
  // 1.1 m from the corner with a glazed door at the terrace and two windows above
  // it, on its own levels. The places are good to about half a metre.
  const studio=(x,w,y,h)=>{
    if(!sillClears(ground,[x-w/2,y,facadeZ],[x+w/2,y,facadeZ]))return;
    faceZ(facadeZ-.022,x-w/2-.11,x+w/2+.11,y-.1,y+h+.09,'#c0b7a2');
    faceZ(facadeZ-.043,x-w/2,x+w/2,y,y+h,'#627477');
    faceZ(facadeZ-.055,x-.032,x+.032,y,y+h,'#c3bba4');
    faceZ(facadeZ-.055,x-w/2,x+w/2,y+h*.75,y+h*.75+.045,'#a99f8c');
  };
  for(const x of pendletonTerraceWall.bays)for(const y of [deck+.58,deck+4.54])studio(x,2.02,y,2.29);
  const {column}=pendletonTerraceWall;
  for(const y of column.windows)studio(column.x,1.3,y,1.75);
  faceZ(facadeZ-.022,column.x-.6,column.x+.6,deck,deck+2.4,'#c0b7a2');
  faceZ(facadeZ-.043,column.x-.5,column.x+.5,deck,deck+2.3,'#53666c');
  faceZ(facadeZ-.055,column.x-.5,column.x+.5,deck+.95,deck+1.0,'#c3bba4');

  const height=(x,z)=>pendletonHeight(x,z,ground)??deck;
  const paving=['#c3c0b3','#c6c3b7','#c0bdb0','#c7c4b9'];
  const [west,deckNorth,east,sEdge]=pendletonDeckBounds;
  const {north:nEdge,head,toe,count}=pendletonFlight;
  // Joints are actual narrow gaps over a continuous mortar-colored podium.
  // The terrace and its steps are cleared after snow.
  const paved=trim.part('pavement');
  horizontal(paved,west,deckNorth,east,sEdge,deck-.018,'#92958c');
  for(let ix=0;ix<16;ix++)for(let iz=0;iz<9;iz++){
    const x0=west+ix*1.305,x1=Math.min(east,x0+1.295);
    const z0=deckNorth+iz*.86,z1=Math.min(sEdge,z0+.852);
    horizontal(paved,x0,z0,x1,z1,deck+.01,paving[(ix*3+iz*7)%4]);
  }
  // The old treads followed the bank at their centre only. Along the
  // opposite edge, earth rose through the stone and the risers left holes.
  // Give each tread a full-width riser. Both landings share its end levels.
  const capAt=x=>deck+.72+(height(toe,-102.25)-deck)*Math.max(0,(x-head)/(toe-head));
  let previous=deck+.01;
  for(let i=-1;i<count;i++){
    const x=i<0?west:head+(toe-head)*i/count,xx=head+(toe-head)*(i+1)/count;
    const h=height((x+xx)/2,-102.25)+.01;
    horizontal(paved,x,nEdge,xx,deckNorth,h,paving[(i+4)%4]);
    if(i>=0)faceX(x,nEdge,deckNorth,h-.025,previous,'#a49f90');
    const cap=capAt(x),end=capAt(xx);
    trim.quad([x,ground(x,nEdge)-.3,nEdge],[xx,ground(xx,nEdge)-.3,nEdge],[xx,end,nEdge],[x,cap,nEdge],'#a9a799');
    trim.quad([x,cap,nEdge-.05],[xx,end,nEdge-.05],[xx,end,nEdge+.15],[x,cap,nEdge+.15],'#c4c3b7');
    previous=h;
  }
  // The last landing spreads back to the grade of the drive.
  const at=(x,z)=>[x,height(x,Math.min(z,deckNorth-.001))+.01,z];
  for(let i=0;i<10;i++)for(let j=0;j<5;j++){
    const x=toe+(east-toe)*i/10,xx=toe+(east-toe)*(i+1)/10;
    const z=nEdge+(deckNorth-nEdge)*j/5,next=nEdge+(deckNorth-nEdge)*(j+1)/5;
    paved.quad(at(x,z),at(x,next),at(xx,next),at(xx,z),paving[i%4]);
    if(!j)trim.quad(at(x,z),at(xx,z),[xx,ground(xx,z)-.2,z],[x,ground(x,z)-.2,z],'#aaa595');
    if(i===9)trim.quad(at(xx,z),at(xx,next),[xx,ground(xx,next)-.2,next],[xx,ground(xx,z)-.2,z],'#aaa595');
  }
  // The glazed circulation block stops short of the top landing. Close
  // the exposed west end down to the bank, clear of the lower passage.
  faceX(west,nEdge,pendletonBlocks[1].poly[0][1],ground(west,nEdge)-.25,deck+.035,'#a9a799');
  // The high deck rests against the glass, the east wing and this
  // retaining wall. Close both ends, including the return at the foot.
  faceZ(deckNorth,head,east,39.5,deck+.01,'#a7a698');
  faceX(east,deckNorth,sEdge,39.5,deck+.01,'#a7a698');
  faceZ(sEdge,west,east,39.5,deck+.01,'#a7a698');
  // Low groundcover beds and a young deciduous tree, without assigning species.
  for(const [x0,z0,x1,z1] of pendletonBeds){
    box(x0,z0,x1,z1,deck+.014,deck+.107,'#adae9f');
    horizontal(trim,x0+.14,z0+.13,x1-.14,z1-.13,deck+.117,'#555940');
    for(let x=x0+.26,row=0;x<x1-.2;x+=.45,row++)for(let z=z0+.27,col=0;z<z1-.17;z+=.44,col++){
      const shift=Math.sin(row*12.77+col*23.43),y=deck+.18+.06*shift;
      const c=['#788759','#818c5b','#646f49','#8b9165'][(row+3*col)%4];
      trim.tri([x-.21,y-.07,z],[x+.21,y-.07,z],[x+.06,y+.16,z+.06],c);
      trim.tri([x,y-.075,z-.20],[x,y-.075,z+.20],[x-.07,y+.14,z-.04],c);
    }
  }
  const treeX=-70.35,treeZ=-93.62;
  box(treeX-.05,treeZ-.05,treeX+.05,treeZ+.05,deck+.10,deck+2.92,'#766a51');
  // A small irregular, open canopy leaves the foreground glazing visible.
  for(let i=0;i<15;i++){
    const a=i*2.4,r=.24+.38*Math.sin(i*.84)**2;
    const x=treeX+Math.cos(a)*r,z=treeZ+Math.sin(a)*r,y=deck+2.2+(i%5)*.32;
    trim.tri([x-.36,y,z],[x+.35,y+.11,z+.1],[x+.06,y+.57,z+.22],i%2?'#728352':'#6c8054');
    trim.tri([x,y+.57,z],[x+.1,y+.05,z-.35],[x-.08,y+.17,z+.36],'#829163');
  }
}
