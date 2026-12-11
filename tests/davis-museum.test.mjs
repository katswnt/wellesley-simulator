import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch,contains} from '../dist/landscape-kit.js';
import {entrancePortals,walkInRoom} from '../dist/room-directory.js';
import {addDavisMuseum} from '../dist/davis-museum.js';
import {davisDoorStation,davisFacade,davisPublicEntrance} from '../dist/davis-entry-site.js';
import {davisIslandTrees,davisPavingLift,davisPlantingIsland,davisPlazaPaving,davisReturnGlass} from '../dist/davis-plaza-site.js';
import {crossesThreshold} from '../dist/walk-in.js';
import {addDavisAccessWalk,davisAccessPaving} from '../dist/davis-access-walk.js';
import {createPavementSurface,roadLift} from '../dist/path-surface.js';
import {campusCollision} from '../dist/world.js';

function makeMuseum(ground=()=>42){
  const scene=new T.Scene(),walls={bricks:new Batch(),trim:new Batch(),roofs:new Batch()};
  const building=geo.buildings.find(p=>p.name==='Davis Museum');
  const paint=new Proxy({},{get:()=>()=>paint}),doc=globalThis.document;
  try{
    globalThis.document={createElement:()=>({getContext:()=>paint})};
    assert.equal(addDavisMuseum(scene,building,ground,walls),true);
  }finally{globalThis.document=doc;}
  return {scene,walls,building};
}
test('Davis courtyard glazing sits ahead of the brick backing and five north lights follow the laser profile',()=>{
  const {scene,walls,building}=makeMuseum();
  const glazing=scene.children[0],bricks=walls.bricks.mesh(scene),roof=walls.roofs.mesh(scene);
  const [a,b]=building.volumes[0].poly,dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  const point=(u,y,v)=>new T.Vector3(a[0]+(dx*u-dz*v)/l,y,a[1]+(dz*u+dx*v)/l);
  const sight=new T.Raycaster(point(37,44,26),new T.Vector3(-dx/l,0,-dz/l));
  assert.equal(sight.intersectObjects([glazing,bricks])[0].object,glazing);
  const eye=new T.Vector3(-123.8,44.27,-42.13);
  const pos=glazing.geometry.attributes.position,uv=glazing.geometry.attributes.uv;
  const glyphBand=[];
  for(let i=0;i<uv.count;i++)if(uv.getX(i)>.5&&uv.getY(i)>.50)glyphBand.push(new T.Vector3().fromBufferAttribute(pos,i));
  assert.equal(glyphBand.length,6);
  const trim=walls.trim.mesh(scene),middle=glyphBand.reduce((v,p)=>v.add(p),new T.Vector3()).multiplyScalar(1/6);
  for(const end of glyphBand){
    // Use each actual atlas corner and move just inside the sign rectangle.
    const sample=end.clone().lerp(middle,.025),ray=new T.Raycaster(eye,sample.clone().sub(eye).normalize());
    const first=ray.intersectObjects([trim,bricks,glazing])[0];
    assert.ok(first?.object===glazing&&first.point.distanceTo(sample)<.003,'entire inscription exposed from the courtyard');
  }
  const roofHeight=v=>new T.Raycaster(point(11,88,v),new T.Vector3(0,-1,0)).intersectObject(roof)[0]?.point.y;
  for(let bay=0;bay<5;bay++){
    const v=3.9+bay*(25.53-3.9)/5;
    assert.ok(roofHeight(v+.32)>70.6);
    assert.ok(roofHeight(v+4.17)<68);
  }
});

test('Collins faces the courtyard with inset glass, a deep pier and a signed brick corner',()=>{
  const {scene,walls,building}=makeMuseum(),glass=scene.children[0],bricks=walls.bricks.mesh(scene),concrete=walls.trim.mesh(scene);
  const [a,b]=building.poly,length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
  const out=new T.Vector3(-uz,0,ux),face=t=>new T.Vector3(a[0]+t*ux,0,a[1]+t*uz);
  function hit(t,y){
    const p=face(t);p.y=y;
    return new T.Raycaster(p.addScaledVector(out,5),out.clone().negate()).intersectObjects([glass,concrete,bricks])[0];
  }
  for(const t of [4.1,7.1,10.7,14.7,length-.80]){
    const window=hit(t,43.68);
    assert.equal(window.object,glass);
    assert.ok(Math.abs(window.point.clone().sub(face(t)).dot(out)+.48)<.005,'behind the masonry face');
  }
  assert.equal(hit(1.30,43.6).object,concrete,'left pier');
  assert.equal(hit(10.7,45.1).object,concrete,'continuous canopy fascia');
  assert.equal(hit(8.3,50.7).object,bricks,'blind upper block');
  const portal=entrancePortals.find(p=>p.building.id==='collins-cinema'),[px,pz]=portal.door;
  const landing=(px-a[0])*ux+(pz-a[1])*uz;
  assert.ok(landing>length-1.49&&landing<length,'registered ramp lines up with the glazed entrance');
  assert.ok(Math.abs((px-a[0])*(-uz)+(pz-a[1])*ux)<.08,'threshold at the canopy face');
  assert.equal(walkInRoom('collins-cinema',portal),'collins-cinema-screening-room');
  const sign=hit(length-.36,52.73);
  assert.equal(sign.object,glass,'mounted sign uses the existing atlas');
  assert.ok(sign.uv.x>.5&&sign.uv.y<.49&&glass.material.alphaTest>0,'transparent sign cell leaves brick visible');
});

test('Davis fixed panes sit above a grade-following pale plinth and a paved approach',()=>{
  const ground=(x,z)=>42.46+.012*(x+145)-.018*(z+46);
  const {scene,walls}=makeMuseum(ground);
  const plinth=scene.getObjectByName('Davis Museum · fixed glass plinth');
  const paving=scene.getObjectByName('Davis Museum · aggregate plaza');
  const glass=scene.getObjectByName('Davis Museum · courtyard glass and incised inscription');
  const trim=walls.trim.mesh(scene),brick=walls.bricks.mesh(scene);
  const hits=(wall,x,y)=>{
    const [a,b]=wall.point(x,.6),[u,v]=wall.point(x);
    return new T.Raycaster(new T.Vector3(a,y,b),new T.Vector3(u-a,0,v-b).normalize())
      .intersectObjects([glass,plinth,trim,brick]);
  };
  for(const [index,stations] of [[4,[7.22,8.63,10.40,11.78]],[5,[.38,2.87,5.11,8.74,10.38]]]){
    const wall=davisFacade(index);
    for(const station of stations){
      const [x,z]=wall.point(station,.22),grade=ground(x,z)+davisPavingLift;
      assert.ok(davisPlazaPaving(x,z),'paving mask reaches the lower wall');
      const deck=new T.Raycaster(new T.Vector3(x,grade+.9,z),new T.Vector3(0,-1,0)).intersectObject(paving)[0];
      assert.ok(deck&&Math.abs(deck.point.y-grade)<.006,'paving reaches the base at plaza grade');
      assert.ok(hits(wall,station,grade+.085)[0]?.object===plinth,'visible concrete in front of the pane');
      assert.ok(hits(wall,station,grade+.77)[0]?.object===glass,'window above concrete at '+index+':'+station);
    }
  }
  const face=davisFacade(4);
  const [x,z]=face.point(davisDoorStation,.24),grade=ground(x,z)+davisPavingLift;
  assert.ok(davisPlazaPaving(x,z),'paved right to the door');
  assert.ok(!hits(face,davisDoorStation-.54,grade+.085).some(hit=>hit.object===plinth),
    'raised edge stops beside the flush vestibule');
  const leaf=hits(face,davisDoorStation-.54,grade+.65)[0];
  const [leafX,leafZ]=face.point(davisDoorStation-.54);
  assert.ok(leaf?.object===glass&&Math.hypot(leaf.point.x-leafX,leaf.point.z-leafZ)<.006,
    'public door plane matches its registered threshold');
  const far=davisFacade(5);
  const [u,v]=far.point(davisReturnGlass+1,.20);
  assert.ok(hits(far,davisReturnGlass+1,ground(u,v)+1.16)[0]?.object===trim,'solid pale planting backdrop');
  for(const [tx,tz] of davisIslandTrees){
    assert.ok(contains(davisPlantingIsland,tx,tz));
    assert.ok(!davisPlazaPaving(tx,tz));
    assert.equal(new T.Raycaster(new T.Vector3(tx,45,tz),new T.Vector3(0,-1,0)).intersectObject(paving).length,0,
      'aggregate stops at the planted island');
  }
});

test('one public Davis threshold uses the proven Walk-in position beside Collins',()=>{
  const portals=entrancePortals.filter(portal=>portal.building.id==='davis-museum');
  assert.equal(portals.length,1);
  const [portal]=portals,face=davisFacade(4);
  assert.deepEqual(portal.door,davisPublicEntrance.door);
  assert.deepEqual(portal.arrival,davisPublicEntrance.arrival);
  assert.equal(portal.building.mapRamp,'Wheelchair access 7');
  const state=(station,depth)=>{
    const [x,z]=face.point(station,depth);
    return {x,z,move:'ground'};
  };
  assert.ok(crossesThreshold(portal,state(davisDoorStation,1.55),state(davisDoorStation,1.25)));
  assert.ok(!crossesThreshold(portal,state(7.6,1.55),state(7.6,1.25)));
  assert.ok(!crossesThreshold(portal,state(9.83,1.55),state(9.83,1.25)));
});

test('Davis east sidewalk renders the same connected, grade-following strip used for footing',()=>{
  const land=(x,z)=>42.55+(z+46)*.029+(x+124)*.007;
  const batch=new Batch(),surface=createPavementSurface();
  addDavisAccessWalk(batch,surface,land);
  const mesh=batch.mesh(new T.Scene());
  const {solid}=campusCollision(land);
  const stations=[[-124.7,-44.56],[-125.2,-47.25],[-124.14,-50.85],[-122.6,-55.81],
    [-121.05,-60.8],[-120.03,-64.3],[-120.22,-68.38],[-120.43,-71.15]];
  assert.ok(davisPlazaPaving(...stations[0]),'the south tip overlaps the established plaza');
  for(const [x,z] of stations){
    assert.ok(davisAccessPaving(x,z),'within the map outline');
    const footprint=surface.groundAt(x,z);
    assert.ok(footprint>land(x,z),'no turf cutting through the sidewalk');
    assert.ok(!solid(x,z,.38,footprint),'centerline clears the walls');
    const sight=new T.Raycaster(new T.Vector3(x,footprint+2,z),new T.Vector3(0,-1,0));
    assert.ok(Math.abs(sight.intersectObject(mesh)[0].point.y-footprint)<.0001,'render and footing agree');
  }
  const apronRun=[[-127.65,-41.12],[-127.14,-42.25],[-126.57,-43.45],[-126.04,-44.55],[-125.4,-45.8]];
  let previousLift=roadLift;
  for(const station of apronRun){
    assert.ok(davisAccessPaving(...station)&&davisPlazaPaving(...station),'the two paved approaches overlap');
    const lift=surface.groundAt(...station)-land(...station);
    assert.ok(lift>=previousLift-.002&&lift-previousLift<.030,'support rises gradually within the plaza');
    previousLift=lift;
  }
  assert.ok(Math.abs(surface.groundAt(...stations[0])-land(...stations[0])-davisPavingLift)<.003);
  assert.ok(Math.abs(surface.groundAt(...stations.at(-1))-land(...stations.at(-1))-roadLift)<.006);
  assert.equal(surface.groundAt(-119.7,-58),null,'does not cover the drive');
});

// The loading-dock panorama shows the service door on a concrete landing with a
// pipe rail, reached by steps along the wall. The walker climbs them to the door,
// and the rail keeps it from stepping off the landing's front or west end.
test('Davis service landing and steps are drawn where the walker has footing',async()=>{
  const {davisServiceLanding:L,davisServicePoint:at,davisServiceBase}=await import('../dist/davis-service-landing-site.js');
  const {sampleGrid}=await import('../dist/swimming.js');
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),walk=campusCollision(ground),base=davisServiceBase(ground);
  const middle=L.depth/2,stations=[L.foot-.2,...Array.from({length:L.risers-1},(_,k)=>L.foot+(k+.5)*L.run),(L.door[0]+L.door[1])/2];
  let last=null;
  for(const t of stations){
    const [x,z]=at(t,middle),y=walk.hAt(x,z);
    assert.equal(walk.canTraverse(x,z,y),true,`stands at ${t}`);
    if(last!==null)assert.ok(y-last>.1&&y-last<.35,'each step is a rise the walker can take');
    last=y;
  }
  assert.ok(Math.abs(last-(base+L.rise*L.risers))<1e-9);
  for(const [t,d] of [[7.6,L.depth-.06],[L.to-.06,.7]]){
    const [x,z]=at(t,d);assert.equal(walk.canTraverse(x,z,last),false,'the rail holds');
    assert.equal(walk.canTraverse(x,z,ground(x,z)),false,'the landing is solid from the drive');
  }
  // The door stands on the landing, and the landing top is drawn at its footing.
  const {walls}=makeMuseum(walk.hAt),pos=walls.trim.pos,[x,z]=at(7.6,middle);let top=0;
  for(let i=0;i<pos.length;i+=3)if(Math.hypot(pos[i]-x,pos[i+2]-z)<1.2&&Math.abs(pos[i+1]-last)<1e-6)top++;
  assert.ok(top>=4,'landing top drawn at the walker’s footing');
});
