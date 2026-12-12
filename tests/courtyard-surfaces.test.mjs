import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {Batch,contains} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {createPresidentGarden} from '../dist/presidents-portico-site.js';
import {addServicesAndHousing} from '../dist/services-and-housing-exteriors.js';
import {addPendletonWest} from '../dist/pendleton-west.js';
import {pendletonFlight,pendletonDeckBounds,pendletonTerraceLevel} from '../dist/pendleton-site.js';
import {addClappLibrary} from '../dist/library-and-sculpture.js';
import {addCollinsTerrace} from '../dist/collins-terrace.js';
import {addDavisMuseum} from '../dist/davis-museum.js';
import {collinsBed,collinsFurniturePlan,davisPlantingIsland,davisPlazaPaving} from '../dist/davis-plaza-site.js';
import {createKaoCourt,kaoPoint,kaoLift,kaoSeats,kaoTables} from '../dist/kao-site.js';
import {createCampusHouseExteriors} from '../dist/campus-house-exteriors.js';
import {createFloraCourt,floraTables,floraChairs} from '../dist/global-flora-site.js';
import {buildScienceHill} from '../dist/science-exteriors.js';

const ground=buildTerrain(new T.Scene(),geo).groundHeight,walk=campusCollision(ground);
const parts=()=>({trim:new Batch(),bricks:new Batch(),roofs:new Batch()});
const down=(mesh,x,y,z)=>new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(0,-1,0)).intersectObject(mesh);
function withCanvas(fn){
  const old=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  try{return fn();}finally{globalThis.document=old;}
}
const open=(x,z)=>walk.canTraverse(x,z,walk.hAt(x,z));

test('Pendleton’s full flight follows its footing and the terrace sill closes the high side',()=>{
  const scene=new T.Scene(),b=parts();
  addPendletonWest(scene,ground,b);
  const mesh=b.trim.mesh(scene),{head,toe,count,north}=pendletonFlight;
  const [,south]=pendletonDeckBounds;
  for(const z of [north+.43,(north+south)/2,south-.43]){
    let last=pendletonTerraceLevel;
    for(let i=0;i<count;i++){
      const x=head+(toe-head)*(i+.5)/count;
      const y=walk.hAt(x,z);
      assert.ok(open(x,z)&&last-y>.1&&last-y<.17,'equal, traversable riser at '+[x,z]);
      assert.ok(down(mesh,x,y+.3,z).some(hit=>Math.abs(hit.point.y-y-.01)<.001));
      assert.ok(y+.01>=ground(x,z),'bank breaking through '+[x,z]);
      last=y;
    }
  }
  // Both bedding reports have an actual paver at walking height.
  for(const [x,z] of [[-62.1,-96.1],[-72.6,-96.7]]){
    const y=walk.hAt(x,z),hits=down(mesh,x,y+.04,z);
    assert.ok(hits.some(hit=>Math.abs(hit.point.y-y-.01)<.001));
    assert.ok(hits.some(hit=>Math.abs(hit.point.y-y+.018)<.001));
  }
  assert.equal(open(-75.9,-92.8),false,'the interior stair is behind glass');
  const side=new T.Raycaster(new T.Vector3(-58,42.8,-102),new T.Vector3(0,0,1));
  assert.ok(side.intersectObject(mesh).some(hit=>Math.abs(hit.point.z-south)<.001),'retaining wall closes the side');
});

test('Clapp’s entrance foundation reaches below grade and the return sill has a wall behind it',()=>{
  const scene=new T.Scene(),b=parts();
  const library=geo.buildings.find(b=>b.name==='Clapp Library');
  addClappLibrary(scene,library,ground,b);
  const mesh=b.trim.mesh(scene);
  for(const [x,z] of [[-57,159.25],[-55.5,160],[-54,160.25]]){
    const y=walk.hAt(x,z),hits=down(mesh,x,y+.03,z);
    assert.ok(hits.some(hit=>Math.abs(hit.point.y-y)<.001));
    assert.ok(hits.some(hit=>hit.point.y<ground(x,z)-.03),'tread has no buried base at '+[x,z]);
  }
  const [a,bay]=library.poly.slice(6,8),dx=bay[0]-a[0],dz=bay[1]-a[1],len=Math.hypot(dx,dz);
  const x=-34.25,z=190.5;
  const ray=new T.Raycaster(new T.Vector3(x,36.65,z),new T.Vector3(dz/len,0,-dx/len),0,.4);
  assert.ok(ray.intersectObject(mesh).length,'plinth seated below the projecting sill');
});

test('President’s House keeps both garden approaches open, with solid hedge and supported steps',()=>{
  const scene=new T.Scene(),b=parts(),house=geo.buildings[282];
  addServicesAndHousing(house,ground,b);
  const mesh=b.trim.mesh(scene),garden=createPresidentGarden(ground,house.poly);
  for(const [x,z] of [[219.5,528.9],[226.2,519.3]]){
    assert.equal(open(x,z),false,'no walking through a hedge crown');
    const top=walk.guardTop(x,z);
    assert.ok(top-ground(x,z)>.8&&walk.canTraverse(x,z,top),'can land on the crown');
  }
  assert.ok(open(218.3,536.3),'the hedge now breaks for the sunroom');
  for(const t of garden.steps){
    const [x,z]=t.wall.point((t.l+t.r)/2,Math.max(.39,(t.n+t.f)/2));
    if(t.wall===garden.lake&&t.f<.35)continue; // behind the player's wall clearance
    assert.ok(open(x,z),'blocked step at '+[x,z]);
    assert.ok(Math.abs(walk.hAt(x,z)-t.y)<.0001);
    assert.ok(down(mesh,x,t.y+.06,z).some(h=>Math.abs(h.point.y-t.y)<.0001));
  }
  for(let d=.4;d<3.6;d+=.1)for(const shift of [-.57,0,.57])
    assert.ok(open(...garden.lake.point(11.325+shift,d)));
  for(let d=.4;d<3;d+=.1)assert.ok(open(...garden.end.point(3.36,d)));
});

test('the circular Collins bed is a real cutout in the Davis plaza and the café stands on paving',()=>{
  const scene=new T.Scene(),b=parts();
  withCanvas(()=>addDavisMuseum(scene,geo.buildings[46],ground,b));
  const paving=scene.getObjectByName('Davis Museum · aggregate plaza');
  const soil=new Batch();
  addCollinsTerrace(soil,ground);
  const bed=soil.mesh(scene);
  for(const [x,z] of davisPlantingIsland){
    for(const scale of [.97,1.03]){
      const u=collinsBed.x+(x-collinsBed.x)*scale,v=collinsBed.z+(z-collinsBed.z)*scale;
      const hits=down(paving,u,ground(u,v)+.5,v);
      assert.equal(hits.length>0,scale>1,'wrong side of the cutout '+[u,v]);
      const surface=scale>1?hits[0]:down(bed,u,ground(u,v)+.5,v).at(-1);
      assert.ok(Math.abs(surface.point.y-walk.hAt(u,v))<.001);
    }
  }
  for(const [x,z] of collinsFurniturePlan){
    assert.ok(davisPlazaPaving(x,z)&&!contains(davisPlantingIsland,x,z));
    assert.ok(!open(x,z)&&Math.abs(down(paving,x,44,z)[0].point.y-walk.hAt(x,z))<.001);
  }
  for(let z=-34.3;z< -21.5;z+=.15)assert.ok(open(-146.19,z),'clear route to Collins');
});

test('Kao’s terrace follows the surveyed triangles, supports all 24 chair feet and leaves the lobby accessible',()=>{
  const b=parts(),court=createKaoCourt(ground);
  createCampusHouseExteriors(geo,ground,b)(geo.buildings[77]);
  for(const face of court.faces){
    const [x,y,z]=face[0].map((_,i)=>face.reduce((sum,p)=>sum+p[i]/3,0));
    assert.ok(Math.abs(y-ground(x,z)-kaoLift)<.0001,'survey crease missed at '+[x,z]);
    assert.ok(Math.abs(walk.hAt(x,z)-y)<.0001);
  }
  for(const [u,v] of kaoTables)for(const d of kaoSeats){
    const centre=kaoPoint(u,v+d);
    assert.ok(!open(...centre));
    assert.ok(Math.abs(court.height(...centre)-court.height(...kaoPoint(u,v)))<.10);
    for(const du of [-.215,.21])for(const dv of [-.17,.17]){
      const [x,z]=kaoPoint(u+du,v+d+dv);
      assertFoot(b.trim.pos,x,z,court.height(x,z));
    }
  }
  for(let u=-14;u<.22;u+=.15)assert.ok(open(...kaoPoint(u,10.35)));
});

function assertFoot(pos,x,z,y,radius=.035){
  for(let i=0;i<pos.length;i+=3)
    if(Math.hypot(pos[i]-x,pos[i+2]-z)<radius&&pos[i+1]<=y&&pos[i+1]>y-.022)return;
  assert.fail('no leg seated in the surface at '+[x,z]);
}

test('both Global Flora café sets stand on gravel, with four planted feet per chair',()=>{
  const scene=new T.Scene(),court=createFloraCourt(ground);
  const ids=['216324_893677','global-flora-camellia-pavilion','global-flora-visitor-center'];
  withCanvas(()=>buildScienceHill(scene,{buildings:geo.buildings.filter(b=>ids.includes(b.structureId))},ground));
  const pos=scene.children.find(m=>m.name.includes('cedar envelopes')).geometry.attributes.position.array;
  for(const [x,z] of floraTables){
    assert.ok(!open(x,z));
    assertFoot(pos,x,z,court.height(x,z),.044);
    for(const a of floraChairs)for(const side of [-.18,.18])for(const reach of [.78,1.12]){
      const u=x+side*Math.sin(a)+reach*Math.cos(a),v=z-side*Math.cos(a)+reach*Math.sin(a);
      assertFoot(pos,u,v,court.height(u,v));
    }
  }
});
