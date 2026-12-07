import assert from 'node:assert/strict';
import test from 'node:test';
import {Batch,Instances} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {addHazardQuad} from '../dist/quad-exteriors.js';
import {sampleGrid} from '../dist/swimming.js';
import {Group,Raycaster,Vector3} from '../dist/vendor/three.module.min.js';
import {addBeebeFoundationPlanting} from '../dist/beebe-pavilion.js';
import {beebeRoadFoot,beebeRoadPathRail,beebeRoadPoint,beebeRoadStair,createBeebeRoadSite} from '../dist/beebe-road-site.js';
import {addBeebeRoadGround} from '../dist/beebe-road-exterior.js';
import {createPavementSurface} from '../dist/path-surface.js';
import {campusCollision} from '../dist/world.js';

test('each Quad hall retains its surveyed corner turrets and the shared link has one lantern',()=>{
  const evidence={
    'Beebe Hall':[-214.22,-207.31,69.23],
    'Shafer Hall':[-145.87,-210.18,69.32],
    'Cazenove Hall':[-211.74,-292.68,69.66],
    'Pomeroy Hall':[-155.55,-295.16,69.64]
  };
  let lanterns=0;
  const arcade=[];
  for(const [name,[east,south,crown]] of Object.entries(evidence)){
    const building=geo.buildings.find(b=>b.name===name),packed=building.roofSurvey.v.slice();
    const batches=Object.fromEntries(['bricks','trim','roofs','plainWindows','doors'].map(key=>[key,new Batch()]));
    const height=(x,z)=>sampleGrid(geo.dem,x,z);
    assert.equal(addHazardQuad(building,height,batches),true);
    assert.deepEqual(building.roofSurvey.v,packed);
    const p=batches.trim.pos;let finial=false,hasLantern=false;
    for(let i=0;i<p.length;i+=3){
      if(Math.hypot(p[i]-east,p[i+2]-south)<.025&&Math.abs(p[i+1]-(crown+.77))<.025)finial=true;
      if(Math.hypot(p[i]+183.65,p[i+2]+288.85)<.025&&p[i+1]>72.50)hasLantern=true;
    }
    assert.equal(finial,true,name+' corner cupola');
    if(hasLantern)lanterns++;
    for(const [material,batch] of Object.entries(batches))assert.ok(batch.pos.every(Number.isFinite),name+' '+material);
    assert.ok(batches.roofs.pos.length>0);
    if(name==='Pomeroy Hall'||name==='Cazenove Hall'){
      const positions=batches.roofs.pos,pointX=-184.25,pointZ=-280.45;
      for(let i=0;i<positions.length;i+=9){
        const [x0,y0,z0,x1,y1,z1,x2,y2,z2]=positions.slice(i,i+9);
        const area=(x1-x0)*(z2-z0)-(x2-x0)*(z1-z0);
        if(Math.abs(area)<.00001)continue;
        const s=((pointX-x0)*(z2-z0)-(pointZ-z0)*(x2-x0))/area;
        const t=((pointZ-z0)*(x1-x0)-(pointX-x0)*(z1-z0))/area;
        if(s>=0&&t>=0&&s+t<=1)arcade.push(y0+s*(y1-y0)+t*(y2-y0));
      }
    }
  }
  assert.equal(lanterns,1);
  assert.ok(arcade.length>0&&Math.abs(Math.max(...arcade)-53.5)<.15,'arcade has its own low roof below the lantern tower');
  assert.equal(addHazardQuad({name:'Munger Hall'},()=>0,{}),false);
});

test('Beebe’s copper domes sit on the surveyed octagonal shafts and its road wing has a downhill window row',()=>{
  const b=geo.buildings.find(v=>v.name==='Beebe Hall');
  const batches=Object.fromEntries(['bricks','trim','roofs','plainWindows','doors'].map(k=>[k,new Batch()]));
  addHazardQuad(b,(x,z)=>sampleGrid(geo.dem,x,z),batches);
  const {trim,plainWindows}=batches;
  for(const [cx,cz] of [[-213.72,-196.72],[-225.79,-196.05]]){
    const band=new Set(),neck=new Set();
    for(let j=0;j<trim.pos.length;j+=3){
      const x=trim.pos[j]-cx,y=trim.pos[j+1],z=trim.pos[j+2]-cz,r=Math.hypot(x,z);
      if(Math.abs(y-68.39)<.001&&Math.abs(r-2.12*.71)<.001){band.add(x.toFixed(3)+','+z.toFixed(3));}
      if(Math.abs(y-69.44)<.001&&r>.19&&r<.21)neck.add(x.toFixed(3)+','+z.toFixed(3));
    }
    assert.equal(band.size,24,'round copper dome at the surveyed crown station');
    assert.equal(neck.size,8,'faceted copper finial knop');
  }
  assert.ok(plainWindows.pos.some((x,i,p)=>i%3===0&&x< -230&&Math.abs(p[i+1]-46.12)<.001&&Math.abs(p[i+2]+194.44)<.12));
  // 7800 until the west wing face was counted from the 2012 service-court panorama (about 90 more);
  // 7900 until the road wing's end crest, quoins and medallion were drawn from the Central Street view (7938).
  assert.ok(trim.pos.length/9<8000,'shared trim including the sculpted entrance remains bounded');
});

test('the Beebe road stairs and continuous asphalt branch share their drawn footing',()=>{
  const ground=(x,z)=>sampleGrid(geo.dem,x,z);
  const site=createBeebeRoadSite(ground),world=campusCollision(ground),paving=new Batch(),wood=new Batch();
  const surface=createPavementSurface(),scene=new Group();
  addBeebeRoadGround(paving,wood,surface,ground);
  const meshes=[paving.mesh(scene),wood.mesh(scene)];
  scene.updateMatrixWorld(true);
  for(const [a,b,c,d] of site.faces){
    for(const edge of [[a,b],[b,c],[c,d],[d,a],[a,c]]){
      const [x,y,z]=edge[0].map((value,i)=>(value+edge[1][i])/2);
      assert.ok(y>=ground(x,z),'grade-following asphalt remains above the local ground');
    }
  }
  for(const px of [
    [-219.62,-180.24],[-212.0,-177.19],[-202.72,-188.05],[-195.72,-203.2],
    beebeRoadPoint(0,.56),...[.56,1.41,1.72,2.20,2.52,3.42,beebeRoadFoot+.06].map(d=>beebeRoadPoint(beebeRoadStair.shift,d))
  ]){
    const feet=world.hAt(...px);
    assert.ok(site.paving(...px)&&world.canTraverse(...px,feet),String(px));
    const [x,z]=px,ray=new Raycaster(new Vector3(x,feet+.05,z),new Vector3(0,-1,0));
    assert.ok(Math.abs((ray.intersectObjects(meshes)[0]?.point.y??0)-feet)<.001,'drawn surface supports the avatar');
  }
  for(const direction of [-1,1]){
    let previous;
    for(let i=0;i<94;i++){
      const d=2.9+direction*(i-46)*.049,x=beebeRoadPoint(beebeRoadStair.shift,d),y=world.hAt(...x);
      assert.ok(world.canTraverse(...x,y));
      if(previous!==undefined)assert.ok(Math.abs(y-previous)<.18);
      previous=y;
    }
  }
  const {shift,rail,landing}=beebeRoadStair;
  for(const p of [beebeRoadPathRail[3],beebeRoadPoint(shift-rail,2),beebeRoadPoint(shift+rail,2),beebeRoadPoint(0,landing),beebeRoadPoint(0,.13)]){
    assert.equal(world.canTraverse(...p,world.hAt(...p)),false,'rail or exterior wall stays solid');
  }
  // From the door the deck runs west to the head of the flight.
  for(let s=0;s>=shift;s-=.1){const p=beebeRoadPoint(s,.65);assert.ok(world.canTraverse(...p,world.hAt(...p)),'deck open at '+s.toFixed(1));}
  assert.equal(site.height(-208.5,-211.7),null,'front threshold stays independent');
});

test('the College Road side of Beebe shows its brick upper wall and sash above a continuous low roof',()=>{
  const beebe=geo.buildings.find(b=>b.name==='Beebe Hall');
  const batches=Object.fromEntries(['bricks','trim','roofs','plainWindows','doors'].map(key=>[key,new Batch()]));
  addHazardQuad(beebe,(x,z)=>sampleGrid(geo.dem,x,z),batches);
  const scene=new Group();
  for(const [name,batch] of Object.entries(batches))batch.mesh(scene).name=name;
  const ray=new Raycaster();
  function firstHit(origin,direction){
    ray.set(new Vector3(...origin),new Vector3(...direction));
    return ray.intersectObjects(scene.children,false)[0];
  }
  for(const [z,material] of [[-203.28,'plainWindows'],[-201,'bricks'],[-199.75,'plainWindows']]){
    const hit=firstHit([-245,60.4,z],[1,0,0]);
    assert.equal(hit?.object.name,material,'west elevation at z = '+z);
    assert.ok(hit.point.x> -227.3&&hit.point.x< -226.9,'wall follows the measured break');
  }
  for(const x of [-229,-227.8,-227.10,-227.05]){
    const hit=firstHit([x,58,-201],[0,-1,0]);
    assert.equal(hit?.object.name,'roofs','lower wing closes up to the wall');
    assert.ok(hit.point.y>54.9&&hit.point.y<55.2);
  }
});

test('the two Beebe planting groups stay within the observed low growth north of the Quad door',()=>{
  const near=new Instances(),far=new Instances(),sites=[];
  const ground=(x,z)=>sampleGrid(geo.dem,x,z);
  addBeebeFoundationPlanting(near,far,sites,ground);
  assert.deepEqual(far.items,near.items,'distance detail preserves the same planting envelope');
  assert.deepEqual(sites,near.items.map(([x,,z])=>[x,z]));
  const groups=new Set();
  for(const [x,y,z,rx,ry,rz] of near.items){
    assert.ok(x-rx> -212.5&&x+rx< -207.9,'within the planted strip east of the wall');
    const south=z> -228;
    assert.ok(south?z-rz> -226.7&&z+rz< -220.9:z-rz> -234&&z+rz< -227.9);
    assert.ok(Math.abs(y-ry-ground(x,z))<1e-6&&ry*2>=1&&ry*2<=2);
    groups.add(south);
  }
  assert.equal(groups.size,2);
});

test('the canted Beebe bay faces the court and only closes the glass projection to walking',async()=>{
  const {currentBuildingFootprint}=await import('../dist/kao-site.js');
  const {contains}=await import('../dist/landscape-kit.js');
  const original=geo.buildings.find(b=>b.name==='Beebe Hall'),walk=currentBuildingFootprint(original);
  assert.ok(contains(walk.poly,-213.1,-201.90)&&!contains(original.poly,-213.1,-201.90));
  for(const [x,z] of [[-211.98,-201.9],[-212.2,-211.7],[-185,-219]])assert.ok(!contains(walk.poly,x,z));
  const batches=Object.fromEntries(['bricks','trim','roofs','plainWindows','doors'].map(k=>[k,new Batch()]));
  addHazardQuad(original,(x,z)=>sampleGrid(geo.dem,x,z),batches);
  const scene=new Group();for(const [key,batch] of Object.entries(batches))batch.mesh(scene).name=key;
  const ray=new Raycaster(),hit=(y,z)=>{
    ray.set(new Vector3(-201,y,z),new Vector3(-1,0,0));
    return ray.intersectObjects(scene.children,false)[0];
  };
  const center=hit(50.25,-202.40),north=hit(50.25,-204.48),south=hit(50.25,-199.60);
  for(const h of [center,north,south])assert.equal(h?.object.name,'plainWindows','three glazed faces');
  assert.ok(center.point.x>north.point.x+.30&&center.point.x>south.point.x+.22,'canted returns project behind central glass');
  assert.equal(hit(49.02,-202.4).object.name,'trim','paneled base above the paved grade');
  assert.equal(hit(51.92,-202.4).object.name,'trim','cap at the pale first-storey belt');
});

test('Shafer has a solid, canted glazed bay between the two west turrets',async()=>{
  const {currentBuildingFootprint}=await import('../dist/kao-site.js');
  const {campusCollision}=await import('../dist/world.js');
  const {gradeQuadForecourts}=await import('../dist/quad-forecourts.js');
  const dem={...geo.dem,heights:Float32Array.from(geo.dem.heights)};
  gradeQuadForecourts(dem);
  const ground=(x,z)=>sampleGrid(dem,x,z),hall=geo.buildings[41];
  const outline=currentBuildingFootprint(hall,41);
  assert.ok(outline.poly.some(([x,z])=>x<-147.35&&z> -207&&z< -206));
  const batches=Object.fromEntries(['bricks','trim','roofs','plainWindows','doors'].map(k=>[k,new Batch()]));
  addHazardQuad(hall,ground,batches);
  const scene=new Group();for(const [key,batch] of Object.entries(batches))batch.mesh(scene).name=key;
  const ray=new Raycaster(),hit=(y,z)=>{
    ray.set(new Vector3(-152,y,z),new Vector3(1,0,0));
    return ray.intersectObjects(scene.children,false)[0];
  };
  const rules=campusCollision(ground);
  for(const z of [-207,-206.23,-205.35,-204.46,-203.57,-202.70]){
    const glass=hit(50.3,z);
    assert.equal(glass?.object.name,'plainWindows',`glazed light at z ${z}`);
    assert.ok(rules.solid(glass.point.x+.10,z,0),'the walker stops at the drawn projection');
    assert.ok(!rules.solid(glass.point.x-.60,z,.35),'the front of the bay can be approached');
  }
  for(const z of [-206,-204.5,-203.5]){
    assert.equal(hit(48.9,z)?.object.name,'trim','the paneled plinth rises from the local grade');
    assert.ok(ground(-147.4,z)>48.12&&ground(-147.4,z)<48.47);
  }
  ray.set(new Vector3(-147.15,53,-205.1),new Vector3(0,-1,0));ray.far=2;
  assert.equal(ray.intersectObjects(scene.children,false)[0]?.object.name,'trim','the bay has a continuous metal cap');
});

test('the Beebe cartouche and divided fanlight clear the brickwork above its walkable front steps',async()=>{
  const {beebeThreshold}=await import('../dist/beebe-quad-door.js');
  const {campusStairHeight}=await import('../dist/campus-stairs.js');
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),z=-211.7;
  const batches=Object.fromEntries(['bricks','trim','roofs','plainWindows','doors'].map(key=>[key,new Batch()]));
  addHazardQuad(geo.buildings[40],ground,batches);
  const scene=new Group(),ray=new Raycaster();
  for(const [name,batch] of Object.entries(batches))batch.mesh(scene).name=name;
  function first(y,offset){
    ray.set(new Vector3(-205,beebeThreshold+y,z+offset),new Vector3(-1,0,0));
    return ray.intersectObjects(scene.children,false)[0];
  }
  for(const u of [-.56,-.08,.3,.65])assert.equal(first(2.63,u).object.name,'trim','clear amber fanlight');
  assert.equal(first(2.85,.10).object.name,'trim','arched head above the former brick band');
  assert.ok(first(3.49,0).point.x> -212.19,'stone tablet projects from facade');
  for(const u of [-.445,.445])assert.ok(first(1.07,u).point.x> -212.42,'paired raised diamonds');
  assert.equal(campusStairHeight(ground,-212.3,z),beebeThreshold);
  assert.ok(campusStairHeight(ground,-211.5,z)>campusStairHeight(ground,-211.1,z));
});

test('the Beebe pirate flag flies from a pole above the name stone, clear of the stone and the sash',async()=>{
  const {beebeThreshold}=await import('../dist/beebe-quad-door.js');
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),z=-211.7;
  const batches=Object.fromEntries(['bricks','trim','roofs','plainWindows','doors'].map(key=>[key,new Batch()]));
  addHazardQuad(geo.buildings[40],ground,batches);
  const scene=new Group(),ray=new Raycaster();
  for(const [name,batch] of Object.entries(batches))batch.mesh(scene).name=name;
  // Level rays from the Quad; a positive offset runs north along the wall, with the cloth.
  function first(y,north){
    ray.set(new Vector3(-205,beebeThreshold+y,z-north),new Vector3(-1,0,0));
    const hit=ray.intersectObjects(scene.children,false)[0],tone=hit.object.geometry.attributes.color,i=hit.face.a;
    return {name:hit.object.name,x:hit.point.x,light:tone.getX(i)+tone.getY(i)+tone.getZ(i)};
  }
  const wall=-212.49,bone=1.9,black=.1;
  // The raked pole stands further off the wall the higher it is met.
  const pole=[4,4.3,4.9].map(y=>first(y,0));
  for(const hit of pole)assert.equal(hit.name,'trim');
  assert.ok(pole[0].x>wall+.4&&pole[1].x>pole[0].x+.25&&pole[2].x>pole[1].x+.5,'pole rakes up and out');
  // Black cloth with a white skull, dark eye sockets and crossed bones beneath.
  const skull=first(4.462,.69);
  assert.ok(skull.x>wall+1.2&&skull.light>bone,'white skull well out from the wall');
  const corner=first(4.83,.12);
  assert.ok(corner.x>wall+1&&corner.light<black,'black cloth');
  let socket=0,crossed=0;
  for(let n=.60;n<=.95;n+=.01){
    const hit=first(4.45,n);
    if(hit.x>wall+1&&hit.light<black)socket++;
  }
  for(let n=.35;n<=1.15;n+=.01){
    const hit=first(4.13,n);
    if(hit.x>wall+.9&&hit.light>bone)crossed++;
  }
  assert.ok(socket>6&&crossed>8,'eye sockets and bones');
  // Neither the name stone nor the sash beside the hoist is hidden behind it.
  for(const n of [-.5,0,.5])assert.ok(Math.abs(first(3.6,n).x-(wall+.31))<.03,'name stone');
  for(const y of [4.1,4.6,5.2])assert.ok(first(y,-.3).x<wall+.2,'sash');
  assert.ok(first(5.3,.3).x<wall+.2,'sash above the cloth');
});

test('the four residential fronts carry paired fourth-storey sash in a pitched roof',async()=>{
  const {pavilions,plan}=await import('../dist/quad-plan.js');
  const height=(x,z)=>sampleGrid(geo.dem,x,z);
  for(const b of geo.buildings.filter(b=>pavilions[b.name])){
    const parts=Object.fromEntries(['bricks','trim','roofs','plainWindows','doors'].map(k=>[k,new Batch()]));
    addHazardQuad(b,height,parts);
    const {facadeX}=plan(b),{front,gables,north}=pavilions[b.name];
    const scene=new Group(),roof=parts.roofs.mesh(scene),glass=parts.plainWindows.mesh(scene),ray=new Raycaster();
    const down=new Vector3(0,-1,0),eave=north?58.47:57.77;
    const gap=(gables[0]+gables[1])/2;
    for(const depth of [.3,2.3]){
      ray.set(new Vector3(facadeX-depth*front,90,gap),down);
      const hit=ray.intersectObject(roof)[0];
      assert.ok(hit&&Math.abs(hit.point.y-eave-depth*.98)<.18,b.name+' exposed pitch');
    }
    for(const z of gables)for(const offset of [-.91,.91]){
      ray.set(new Vector3(facadeX+front*2,eave+2,z+offset),new Vector3(-front,0,0));
      const hit=ray.intersectObject(glass)[0];
      assert.ok(hit&&Math.abs(hit.point.x-facadeX)<.19,b.name+' roof-storey window');
    }
  }
});
