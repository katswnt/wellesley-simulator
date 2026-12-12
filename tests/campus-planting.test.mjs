import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {makeGrounds,plantingDoorways} from '../dist/campus-grounds.js';
import {campusCollision} from '../dist/world.js';
import {onSportGround} from '../dist/sport-ground-site.js';
import {roomBuildings} from '../dist/room-buildings.js';
import {exteriorViews} from '../dist/exterior-views.js';
import {modeledEntrances} from '../dist/modeled-entrances.js';
import {middleEntrance,upperEntrance} from '../dist/pendleton-front-site.js';
import {pendletonQuadDoor} from '../dist/pendleton-site.js';
import {Batch,contains,foot} from '../dist/landscape-kit.js';
import {createFacultyEastExteriors} from '../dist/faculty-east-exteriors.js';
import {shepardHedge} from '../dist/shepard-house-site.js';
import {bedSeason,bedKinds,dayOf} from '../dist/season.js';
import {bedSources,entranceStyles,ivyWalls,placeBeds,woodlandBeds} from '../dist/campus-beds.js';
import {doorClearance,plantSlope,tileKind,walkClearance} from '../dist/campus-planting.js';
import {drawPlantAtlas,plantTiles} from '../dist/campus-planting-atlas.js';
import {academicExteriorReview} from '../tools/academic-exterior-review.mjs';
import {campusExteriorReviewA} from '../tools/campus-exterior-review-a.mjs';
import * as reviewB from '../tools/campus-exterior-review-b.mjs';
import {residenceExteriorReview} from '../tools/residence-exterior-review.mjs';
import {facultyExteriorReview} from '../tools/faculty-exterior-review.mjs';

// The campus as the game builds it: the walking heights, the solid walls and the paved floors.
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};
const terrain=buildTerrain(new T.Scene(),geo),land=terrain.groundHeight;
const {hAt,rooted,paving}=campusCollision(land);
const planted=(x,z,margin)=>rooted(x,z,margin)||onSportGround(x,z);
const scene=new T.Scene();
const grounds=makeGrounds(scene,geo,hAt,planted,terrain.waterAt,terrain.bridgeHeight,paving,land);
const beds=grounds.campusBeds;
const at=progress=>(progress-.5)/365;

test('the campus beds follow the year',()=>{
  const april=bedSeason(at(dayOf(4,20))),july=bedSeason(at(dayOf(7,15))),october=bedSeason(at(dayOf(10,10))),january=bedSeason(at(dayOf(1,20)));
  assert.equal(april.bulbs.grow,1);assert.ok(april.bulbs.bloom>.9,'daffodils and tulips flower in April');
  assert.equal(july.bulbs.grow,0,'bulb leaves have died back by July');
  assert.equal(april.annuals.grow,0);assert.equal(july.annuals.bloom,1,'summer annuals in flower in July');
  assert.equal(january.annuals.grow,0);assert.equal(july.mums.grow,0);assert.equal(october.mums.bloom,1,'chrysanthemums in October');
  assert.ok(july.perennials.bloom>.9&&january.perennials.straw===1&&january.perennials.grow<.5,'perennials flower in summer, stand cut and dry in winter');
  assert.ok(october.ivy.turn>.6&&july.ivy.turn===0,'Boston ivy turns in October');
  assert.equal(january.ivy.bare,1);assert.equal(july.ivy.bare,0);
  for(const day of [april,july,october,january]){
    assert.deepEqual(day.evergreen,{grow:1,bloom:1,straw:0,bare:0,turn:0},'boxwood and groundcover keep their look');
    assert.equal(day.azalea.bare,0,'rhododendron is evergreen');
  }
  assert.ok(bedSeason(at(dayOf(5,22))).azalea.bloom===1&&january.azalea.bloom===0,'rhododendron flowers in late May');
  assert.deepEqual(Object.keys(april),bedKinds);
  assert.equal(tileKind.length,16);
});

test('every planted spot has a recorded source',()=>{
  const reviews=[academicExteriorReview,campusExteriorReviewA,residenceExteriorReview,facultyExteriorReview,...Object.values(reviewB).filter(Array.isArray)].flat();
  for(const id of Object.keys(entranceStyles)){
    const review=reviews.find(r=>r.id===id);
    assert.ok(review,`${id} has an exterior review`);
    assert.match(review.flora,/shrub|planting|plantings|hedg|bed|groundcover|flower/i,`${id}: its photograph shows planting at the front`);
    assert.ok(roomBuildings.some(b=>b.id===id),`${id} has a door`);
  }
  for(const bed of placeBeds)assert.ok(bedSources[bed.source],bed.place);
  const woods=woodlandBeds(geo.trees,geo.paths,geo.buildings);
  assert.ok(woods.length>30,`${woods.length} woodland beds`);
  for(const bed of woods)assert.ok(bedSources[bed.source]&&bed.mix==='woodland',bed.place);
  for(const wall of ivyWalls)assert.ok(bedSources[wall.source],wall.place);
});

test('planting reaches the doors, courtyards, quads, and a wall, in few draw calls',()=>{
  const places=new Set(beds.plants.map(p=>p.place));
  // Shepard's photographed hedge is solid and built into the exterior mesh.
  // Check its actual crowns and roots before crediting the planting at this door.
  const house=roomBuildings.find(b=>b.id==='shepard-house'),trim=new Batch();
  assert.ok(createFacultyEastExteriors(geo,land,{trim,roofs:new Batch()})(geo.buildings[house.footprint]));
  const key=(...p)=>p.map(n=>n.toFixed(3)).join(',');
  const drawn=new Set();
  for(let i=0;i<trim.pos.length;i+=3)drawn.add(key(trim.pos[i],trim.pos[i+1],trim.pos[i+2]));
  const {door,arrival}=house,dx=arrival[0]-door[0],dz=arrival[1]-door[1],l=Math.hypot(dx,dz);
  const end=[door[0]+dx*doorClearance.depth/l,door[1]+dz*doorClearance.depth/l];
  assert.ok(shepardHedge.length>=30);
  for(const {x,z,height,poly} of shepardHedge){
    assert.ok(drawn.has(key(x,land(x,z)+height,z)),'the crown is drawn');
    for(const [u,v] of poly){
      const a=x+.66*(u-x),b=z+.66*(v-z);
      assert.ok(drawn.has(key(a,land(a,b)-.03,b)),'the base meets the bank');
      const [px,pz]=foot(u,v,door,end);
      assert.ok(Math.hypot(px-u,pz-v)>=doorClearance.half,'the foliage leaves the approach clear');
      assert.equal(grounds.surface.groundAt(u,v),null,'the hedge stays off the drive');
    }
  }
  places.add(house.id);
  assert.deepEqual(Object.keys(entranceStyles).filter(id=>!places.has(id)),[],'every listed door has planting');
  for(const place of ['Academic Quad','Tower Court courtyard','Harris Courtyard','Woodland edge'])assert.ok(places.has(place),place);
  assert.ok(beds.ivy.length>80,'ivy covers the Founders base');
  assert.ok(beds.plants.length>1800);
  // One mesh, one draw call, for each 160 m square that has planting, culled with distance.
  // The shade planting along wooded walks (11 December 2026) took the squares from 23 to 42.
  assert.ok(beds.meshes.length<=44,`${beds.meshes.length} meshes`);
  const triangles=beds.meshes.reduce((sum,m)=>sum+m.geometry.attributes.position.count/3,0);
  assert.ok(triangles<17000,`${triangles} triangles`);
  for(const mesh of beds.meshes)assert.equal(mesh.material,beds.meshes[0].material,'one material for every bed');
  beds(52,10,130);
  assert.ok(beds.meshes.filter(m=>m.visible).length<=4,'only nearby squares are drawn');
  beds(-900,-900,130);
  assert.equal(beds.meshes.filter(m=>m.visible).length,0);
  for(const mesh of beds.meshes)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
});

test('every plant stands on the ground and clear of walls, water, walks, paving, steps and doorways',()=>{
  const doors=plantingDoorways;
  // The walks as the game draws them, some narrower than mapped.
  const walkEdge=(x,z)=>Math.min(...grounds.paths.map(s=>{const q=foot(x,z,s.a,s.b);return Math.hypot(x-q[0],z-q[1])-s.width/2;}));
  const problems=[];
  for(const p of beds.plants){
    const {x,z,y,r}=p,where=`${p.place} plant at ${x.toFixed(2)}, ${z.toFixed(2)}`;
    // Ground under the middle and round the edge of its spread, at the survey's own heights.
    const under=[[0,0],...Array.from({length:8},(_,k)=>[Math.cos(k*Math.PI/4)*r,Math.sin(k*Math.PI/4)*r])].map(([dx,dz])=>land(x+dx,z+dz));
    if(y>Math.min(...under)+.005)problems.push(`${where} floats ${(y-Math.min(...under)).toFixed(2)} m`);
    if(y<Math.max(...under)-plantSlope-.05)problems.push(`${where} is sunk ${(Math.max(...under)-y).toFixed(2)} m`);
    if(Math.abs(hAt(x,z)-land(x,z))>.04)problems.push(`${where} is on a step or landing`);
    if(geo.buildings.some(b=>contains(b.poly,x,z)&&!(b.holes||[]).some(h=>contains(h,x,z))))problems.push(`${where} is inside a building`);
    if(terrain.waterAt(x,z))problems.push(`${where} is in water`);
    if(paving(x,z)||grounds.surface.groundAt(x,z)!==null)problems.push(`${where} is on paving`);
    if(walkEdge(x,z)<r+walkClearance-.01)problems.push(`${where} is ${walkEdge(x,z).toFixed(2)} m from a walk`);
    for(const [door,arrival] of doors){
      if(Math.abs(x-door[0])>8||Math.abs(z-door[1])>8)continue;
      const dx=arrival[0]-door[0],dz=arrival[1]-door[1],l=Math.hypot(dx,dz)||1;
      const q=foot(x,z,door,[door[0]+dx/l*doorClearance.depth,door[1]+dz/l*doorClearance.depth]);
      if(Math.hypot(x-q[0],z-q[1])<doorClearance.half)problems.push(`${where} is in a doorway`);
    }
  }
  // Each column of ivy starts at the foot of the wall: its lowest leaves neither float nor sink.
  const firstRow=beds.ivy.filter(leaf=>leaf.lift===0);
  for(const leaf of firstRow)if(Math.abs(leaf.bottom-leaf.ground)>.12)problems.push(`${leaf.place} ivy starts ${(leaf.bottom-leaf.ground).toFixed(2)} m from the ground`);
  assert.ok(firstRow.length>10,'the ivy rises from the ground');
  assert.deepEqual(problems.slice(0,40),[],`${problems.length} problems`);
});

test('the season reaches the shader and the atlas draws every tile',()=>{
  beds.setSeason(at(dayOf(4,20)));
  const bulbs=bedKinds.indexOf('bulbs'),ivy=bedKinds.indexOf('ivy');
  assert.equal(beds.season.grow.value[bulbs],1);
  beds.setSeason(at(dayOf(10,12)));
  assert.equal(beds.season.grow.value[bulbs],0);assert.ok(beds.season.turn.value[ivy]>.6);
  let clips=0;
  const context=new Proxy({},{get:(_,key)=>key==='clip'?()=>{clips++;}:()=>{},set:()=>true});
  drawPlantAtlas(context,256);
  assert.equal(clips,16);
});

test('the planting knows every door the game draws, and leaves each doorway and its approach open',()=>{
  // Pendleton's three Quad doors were modelled on the wall, not listed with the buildings, and the
  // Academic Quad's rhododendron band was laid across the middle portal's and the raised green door's
  // approaches. Every modelled door, every building door and every exterior view's door is known.
  const known=new Set(plantingDoorways.map(([door])=>door.join(',')));
  for(const {door} of [...roomBuildings,...modeledEntrances])assert.ok(known.has(door.join(',')),'the planting misses the door at '+door);
  for(const view of Object.values(exteriorViews).filter(v=>v.buildingId))assert.ok(known.has(view.target.join(',')),'the planting misses '+view.buildingId);
  for(const {door} of [pendletonQuadDoor,middleEntrance,upperEntrance])assert.ok(known.has(door.join(',')));
  // Nothing stands within the doorway's width out along its approach, measured from the door itself.
  const blocked=[];
  for(const [door,arrival] of plantingDoorways){
    const dx=arrival[0]-door[0],dz=arrival[1]-door[1],l=Math.hypot(dx,dz)||1,end=[door[0]+dx/l*doorClearance.depth,door[1]+dz/l*doorClearance.depth];
    for(const p of beds.plants){
      if(Math.abs(p.x-door[0])>8||Math.abs(p.z-door[1])>8)continue;
      const q=foot(p.x,p.z,door,end);
      if(Math.hypot(p.x-q[0],p.z-q[1])<doorClearance.half)blocked.push(`${p.place} plant at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} before the door at ${door.map(v=>v.toFixed(2))}`);
    }
  }
  assert.deepEqual(blocked,[]);
});


test('each level bench and its four feet stay off finished paving, with two connected back supports',()=>{
  const {benches,surface}=grounds;
  assert.ok(benches.length>100);
  const cube=scene.children.find(m=>m.isInstancedMesh&&m.geometry.type==='BoxGeometry'&&m.count>100);
  const pos=new T.Vector3(),scale=new T.Vector3(),matrix=new T.Matrix4(),q=new T.Quaternion();
  const feet=[],posts=[];
  for(let i=0;i<cube.count;i++){
    cube.getMatrixAt(i,matrix);matrix.decompose(pos,q,scale);
    if(Math.abs(scale.x-.11)<.001&&Math.abs(scale.z-.11)<.001)feet.push([pos.x,pos.y,pos.z,scale.y]);
    if(Math.abs(scale.x-.092)<.001)posts.push([pos.x,pos.y,pos.z,scale.y]);
  }
  assert.equal(feet.length,benches.length*4);
  assert.equal(posts.length,benches.length*2);
  for(const seat of benches){
    const {x,z,y,angle}=seat;
    assert.ok(!surface.overlapsFootprint(x,z,angle,1.15,.50),'paving under seat at '+[x,z]);
    for(const dx of [-.68,.68])for(const dz of [-.18,.18]){
      const u=x+Math.cos(angle)*dx+Math.sin(angle)*dz,v=z-Math.sin(angle)*dx+Math.cos(angle)*dz;
      const leg=feet.find(([a,,b])=>Math.hypot(a-u,b-v)<.001);
      assert.ok(leg,'missing bench leg at '+[u,v]);
      const [,centre,,length]=leg;
      assert.ok(length>.33&&length<.59,'unlevel site at '+[x,z]);
      assert.ok(Math.abs(centre-length/2-land(u,v))<.012,'unsupported foot at '+[u,v]);
      assert.ok(Math.abs(centre+length/2-(y+.45))<.001);
      if(dz<0){
        const upright=posts.find(([a,,b])=>Math.hypot(a-u,b-v)<.001);
        assert.ok(upright&&upright[1]+upright[3]/2>y+.9&&upright[1]-upright[3]/2<y+.45);
      }
    }
  }
});

test('every inferred and photographed lamp plinth clears the finished roads, lots, stair landings and greenhouse terrace',async()=>{
  const {lanternSites}=await import('../dist/lantern-sites.js');
  const {lampFootDepth}=await import('../dist/campus-lamps.js');
  const {onFloraPaving}=await import('../dist/global-flora-site.js');
  const {campusStairPaving}=await import('../dist/campus-stairs.js');
  const {parkingAt}=await import('../dist/parking.js');
  for(const [x,z,yaw,source] of lanternSites){
    if(source===-6)continue; // Leave survey positions fixed.
    const where='way '+source+' at '+[x,z];
    assert.ok(!grounds.surface.overlapsFootprint(x,z,yaw,.263,.263),where);
    assert.ok(!onFloraPaving(x,z,.38),where);
    for(const a of [-.263,0,.263])for(const b of [-.263,0,.263]){
      const u=x+a*Math.cos(yaw)+b*Math.sin(yaw),v=z-a*Math.sin(yaw)+b*Math.cos(yaw);
      assert.ok(!paving(u,v)&&!parkingAt(u,v)&&!campusStairPaving(u,v),where);
      assert.ok(land(u,v)>=hAt(x,z)-lampFootDepth,'suspended plinth on '+where);
    }
  }
  assert.ok(geo.paths.some(p=>p.aerialWalk==='flora-west'));
  assert.ok(geo.paths.some(p=>p.aerialWalk==='flora-entrance'));
});

test('the full spread of Quad shrubs clears Green Hall’s small portal and both stair cheeks',async()=>{
  const {atGreenSideSteps}=await import('../dist/green-side-steps.js');
  assert.ok(atGreenSideSteps(17.4,-9.4));
  const nearby=beds.plants.filter(({x,z})=>Math.hypot(x-17.4,z+9.4)<6);
  assert.ok(nearby.length);
  for(const {x,z,r} of nearby)assert.ok(!atGreenSideSteps(x,z,1.6*r),'foliage at '+[x,z]);
});

test('Harris bank sprays root in the slope, with their long axes following the fall of the ground',async()=>{
  const {harrisShrubs,harrisPlanting}=await import('../dist/harris-courtyard.js');
  const bank=harrisPlanting.flatMap(row=>harrisShrubs(row,land)??[]);
  assert.ok(bank.length>20);
  for(const [x,y,z,,depth,,yaw,tilt] of bank){
    assert.ok(y>land(x,z)&&y-depth<land(x,z));
    const dx=.2*Math.cos(yaw),dz=-.2*Math.sin(yaw);
    assert.ok(tilt>=0&&land(x+dx,z+dz)>=land(x-dx,z-dz)-.05);
    assert.ok(grounds.surface.groundAt(x,z)===null,'root in paving at '+[x,z]);
  }
});

test('the west path meets the lawn and the north Quad apron clears the slope',async()=>{
  const {foundersPortal}=await import('../dist/green-side-steps.js');
  const lift=(x,z)=>grounds.surface.groundAt(x,z)-land(x,z);
  assert.ok(Math.abs(lift(-341.59,-191.195))<.04);
  for(let u=-1.5;u<=1.5;u+=.25)for(let d=1.6;d<5.6;d+=.2){
    const p=foundersPortal.point(u,d);
    assert.ok(lift(...p)>0,'turf above the approach at '+p);
  }
});

test('the explorer stands on the drawn gravel triangles and cannot walk through either café',async()=>{
  const {createFloraCourt,floraFurniturePlan}=await import('../dist/global-flora-site.js');
  const {kaoFurniturePlan}=await import('../dist/kao-site.js');
  const {canTraverse}=campusCollision(land),court=createFloraCourt(land);
  for(const tri of court.faces){
    const [x,y,z]=tri[0].map((_,i)=>tri.reduce((sum,p)=>sum+p[i]/3,0));
    assert.ok(Math.abs(y-hAt(x,z))<1e-5);
    assert.ok((grounds.surface.groundAt(x,z)??-Infinity)<y+.01);
  }
  // The gravel also needs to clear the lawn between the old panel corners.
  let checked=0;
  for(let z=-67.4;z< -38.3;z+=.15)for(let x=284;x<=310;x+=.15){
    const y=court.height(x,z);
    if(y===null)continue;
    checked++;
    assert.ok(y-land(x,z)>.02,'grass breaking through the court at '+[x,z]);
  }
  assert.ok(checked>17000);
  // No roof-height lawn poking through the Camellia Pavilion link.
  for(const x of [294,296,298]){
    const z=x===294?-38:-36;
    assert.ok(Math.abs(land(x,z)-land(x+4,z))<.2,'bank above the court by the link');
  }
  for(const [x,z] of [...floraFurniturePlan,...kaoFurniturePlan])
    assert.equal(canTraverse(x,z,hAt(x,z)),false,'furniture at '+[x,z]);
  assert.ok(canTraverse(302.1,-50.6,hAt(302.1,-50.6)));
});

test('the two Quad stairs support each tread and the Casa porch has a solid downhill edge',async()=>{
  const {foundersPortal,sidePortal}=await import('../dist/green-side-steps.js');
  const {casaPorch}=await import('../dist/residence-projections-site.js');
  const {canTraverse}=campusCollision(land);
  for(const p of [foundersPortal,sidePortal]){
    const y=land(p.x0,p.z0);
    for(const {back,front,top} of p.treads){
      const [x,z]=p.point(0,(back+front)/2);
      assert.ok(Math.abs(hAt(x,z)-y-top)<1e-5);
      assert.ok(canTraverse(x,z,y+top));
    }
  }
  const [x,z]=casaPorch.point(0,1.25);
  assert.ok(hAt(x,z)>land(x,z)+.6);
  assert.ok(!canTraverse(x,z,land(x,z)));
  assert.ok(canTraverse(x,z,hAt(x,z)));
});

test('the full width of the Casa side approach clears the crown of the bank',async()=>{
  const {casaPorch,casaReturn,casaReturnHeight}=await import('../dist/residence-projections-site.js');
  const {start,end,width}=casaReturn;
  for(let i=0;i<=24;i++)for(let j=0;j<=24;j++){
    const u=start+(end-start)*i/24,d=width*j/24;
    const [x,z]=casaPorch.point(u,d),stone=casaReturnHeight(u,d,land);
    assert.ok(stone>land(x,z)+.01,'lawn through stone at '+[u,d]);
    if(i>0&&i<24&&j>0&&j<24)assert.ok(Math.abs(hAt(x,z)-stone)<1e-5);
    if(i===24)assert.ok(stone-land(x,z)<.1,'high lip at '+d);
  }
});
