import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {jewettPoint} from '../dist/campus-passages.js';
import {parkingAt} from '../dist/parking.js';
import {sillClearance} from '../dist/landscape-kit.js';
import {yardWallHeight,jewettDockStair,jewettDock,jewettDockTop,jewettUpperStair,jewettUpperLanding,shaferDock,shaferDockStair,yardWallGroundCut,yardWallTerrainCut,shaferBedTop,alumnaeTerraceTop,foundersSouthAt,foundersStrip,foundersBankLevel,foundersSteps,foundersCheekS,yardWallPaving,wangPatioLevel,wangCheek,pendletonWalls,pendletonWestTerraceLevel} from '../dist/yard-walls.js';

// The retaining walls at the Davis/Jewett yard and Shafer's east court (dist/yard-walls.js).
// The 2 m survey ramps up from each yard across its wall's line; the yard is graded to its
// plane, the ramp in front of the wall is not drawn, and the wall stops the walker.
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};
const scene=new T.Scene(),terrain=buildTerrain(scene,geo),ground=terrain.groundHeight;
const {hAt,canTraverse}=campusCollision(ground);
const at=(u,v)=>{const [x,,z]=jewettPoint(u,0,v);return [x,z];};
const walk=(x,z,feet=hAt(x,z))=>canTraverse(x,z,feet);

test('the walls are drawn with the terrain, in one mesh',()=>{
  const walls=scene.children.filter(o=>o.name==='Yard retaining walls');
  assert.equal(walls.length,1);
  const triangles=walls.reduce((n,o)=>n+o.geometry.attributes.position.count/3,0);
  // Pendleton West's two laid fieldstone walls and Wang's patio paving brought it past 6,600.
  assert.ok(triangles>300&&triangles<8000,triangles+' wall triangles');
  assert.match(yardWallTerrainCut,/discard/);
});

test('the Davis yard is level to the foot of its wall, and the wall stops a walker',()=>{
  // In front of the wall the yard is paved and the ramp above it is not drawn.
  // Stations on the wall's face line.
  for(const [x,z] of [[-122,-86.44],[-118,-84.87],[-115.5,-83.49]]){
    assert.ok(parkingAt(x,z+.4),`paved at ${x}, ${z+.4}`);
    assert.ok(yardWallGroundCut(x,z+.4),`ground removed at ${x}, ${z+.4}`);
    assert.ok(Math.abs(hAt(x,z+.4)-hAt(x,z+3))<.15,`level to the wall at ${x}`);
    assert.ok(walk(x,z+.6),`yard open at ${x}, ${z+.6}`);
    assert.equal(walk(x,z-.1),false,`wall at ${x}, ${z-.1}`);
  }
  // From the bank, the rail on top keeps a walker from dropping into the yard.
  assert.equal(walk(-118,-85.3,ground(-118,-86.5)),false,'rail from the bank');
  // Behind the wall the survey's bank is left alone.
  assert.equal(yardWallGroundCut(-118,-88),false);
});

test('six risers climb from the yard to Jewett’s loading dock, and the dock face stops a walker',()=>{
  const {west,east,run,rise}=jewettDockStair,v=(jewettDockStair.north+jewettDockStair.south)/2;
  const foot=hAt(...at(west-.4,v));
  let last=foot;
  for(let k=0;k<5;k++){
    const h=hAt(...at(west+(k+.5)*run,v));
    assert.ok(Math.abs(h-last-rise)<.03,`riser ${k+1}`);
    last=h;
  }
  assert.ok(Math.abs(hAt(...at(east+.3,v))-jewettDockTop)<1e-9,'dock top');
  assert.ok(Math.abs(jewettDockTop-foot-6*rise)<.03,'six risers');
  for(let k=0;k<6;k++)assert.ok(walk(...at(west-.2+k*run,v),hAt(...at(west-.2+k*run,v))),`tread ${k}`);
  // Along the dock: from the yard the face is a wall; on the dock the deck is open.
  const yard=at(jewettDock.west-.5,-74),deck=at(jewettDock.west+.5,-74);
  assert.ok(walk(...yard));
  assert.equal(canTraverse(...at(jewettDock.west-.1,-74),hAt(...yard)),false,'dock face from the yard');
  assert.ok(walk(...deck),'on the dock');
  assert.ok(Math.abs(hAt(...deck)-jewettDockTop)<1e-9);
  // The paving stops at the dock and the foot of its steps.
  assert.equal(parkingAt(...deck),false);
  assert.equal(parkingAt(...at(west+.5,v)),false);
});

test('a second flight climbs north from the dock to the bank, beside its concrete cheek',()=>{
  // Heading 72 of the drive panorama: the block at the dock's north end carries a rail
  // falling to the dock along Jewett's wall; the flight behind it reaches the bank.
  const {south,north,run,rise,risers,cheek}=jewettUpperStair,u=-1.4;
  let last=hAt(...at(u,south+.3));
  assert.ok(Math.abs(last-jewettDockTop)<1e-9,'on the dock');
  for(let k=1;k<=risers;k++){
    const h=hAt(...at(u,south-(k-1)*run-run/2));
    assert.ok(Math.abs(h-last-rise)<.03,`riser ${k}`);
    assert.ok(walk(...at(u,south-(k-1)*run-run/2)),`tread ${k}`);
    last=h;
  }
  assert.ok(Math.abs(jewettUpperLanding-last)<1e-9,'landing');
  // The landing meets the surveyed bank, and the bank beyond it is walkable from it.
  const bank=hAt(...at(u,north-.4));
  assert.ok(Math.abs(bank-jewettUpperLanding)<.3,`bank ${bank.toFixed(2)} at the landing`);
  assert.ok(canTraverse(...at(u,north-.4),jewettUpperLanding),'onto the bank');
  // The cheek stops a walker from the bank beside the flight.
  assert.equal(canTraverse(...at(cheek-.05,south-2*run),ground(...at(cheek-.5,south-2*run))),false,'cheek from the bank');
  assert.equal(parkingAt(...at(u,south-run)),false);
});

test('Shafer’s east court is level to its fieldstone wall, which stops a walker',()=>{
  for(const [x,z] of [[-130,-230.75],[-124,-230.6],[-119.5,-230.6]]){
    assert.ok(parkingAt(x,z+.4)&&yardWallGroundCut(x,z+.4),`paved, ground removed at ${x}`);
    assert.ok(Math.abs(hAt(x,z+.4)-hAt(x,z+3))<.1,`court level to the wall at ${x}`);
    assert.ok(walk(x,z+.6),`court open at ${x}`);
    assert.equal(walk(x,z-.15),false,`wall at ${x}`);
  }
  // Round the curve to the drive.
  assert.ok(parkingAt(-113.8,-235.5));
  assert.equal(walk(-115.1,-235.5,hAt(-113.8,-235.5)),false,'curved wall');
});

test('Shafer’s court runs flat to the wing’s east wall, and its loading platform is reached by four steps',()=>{
  // Heading 268 of the service-court panorama: asphalt to the wall on both sides of the platform.
  // The court's own plane falls 0.027 m a metre east; at the wall it carries straight on.
  for(const z of [-229.5,-217.6,-216.5,-214]){
    const on=2*hAt(-133.2,z)-hAt(-130.95,z);
    assert.ok(Math.abs(hAt(-135.45,z)-on)<.04,`flat to the wall at z ${z}: ${hAt(-135.45,z).toFixed(2)} against ${on.toFixed(2)}`);
  }
  const {top,east,north,south}=shaferDock,x=-134.4;
  assert.ok(Math.abs(hAt(x,-223)-top)<1e-9,'platform top');
  let last=top;
  for(let k=1;k<=shaferDockStair.risers;k++){
    const z=shaferDockStair.north+(k-.5)*shaferDockStair.run,h=k<shaferDockStair.risers?hAt(x,z):hAt(x,shaferDockStair.south+.3);
    assert.ok(last-h>.12&&last-h<.2,`riser ${k}: ${(last-h).toFixed(3)}`);
    assert.ok(walk(x,z<shaferDockStair.south?z:shaferDockStair.south+.3),`tread ${k}`);
    last=h;
  }
  // From the court the platform's face and north end are walls; on it the deck is open.
  assert.equal(canTraverse(east+.1,-223,hAt(east+.6,-223)),false,'face from the court');
  assert.equal(canTraverse(-134,north-.1,hAt(-134,north-.6)),false,'north end from the court');
  assert.ok(walk(-134.4,-223),'on the platform');
  assert.equal(parkingAt(-134.4,-223),false);
  assert.ok(parkingAt(east+.5,-223)&&parkingAt(-134.4,south+1.5),'paved to the platform');
});

test('the bed under Shafer’s two wide basement lights lies below their sills',()=>{
  // quad-exteriors.js shaferEast: lights 1.4 m wide at z -232.8 and -235.9 on the wing's east face; their sill is now 47.6 m (shaferBasementSill), so 46.25 m is the old, stricter bound.
  const sill=46.25;
  for(const z of [-232.8,-235.9])for(const jamb of [z-.7,z+.7])
    assert.ok(ground(-135.7,jamb)+sillClearance<=sill,`ground ${ground(-135.7,jamb).toFixed(2)} at the jamb z ${jamb}`);
  assert.ok(shaferBedTop<sill-sillClearance);
});

test("Alumnae's west terrace is held by its brick wall over the bed, as photographed",()=>{
  // Stations along the stage-house gable (footprint 44, edge 9): s south from its north end, o out.
  const [ax,az]=[-400.8,-180.0],[bx,bz]=[-406.4,-158.1],l=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/l,dz=(bz-az)/l;
  const P=(s,o)=>[ax+dx*s-dz*o,az+dz*s+dx*o];
  for(const s of [2,8,14,17]){
    const terrace=hAt(...P(s,1.5)),bed=hAt(...P(s,3.9)),below=hAt(...P(s,6));
    assert.ok(Math.abs(terrace-alumnaeTerraceTop)<.1,`terrace ${terrace.toFixed(2)} at s ${s}`);
    // Right at the wall's foot the bed is already down at its level, not on a slope off the terrace.
    assert.ok(alumnaeTerraceTop-bed>.5,`bed ${bed.toFixed(2)} at the wall's foot, s ${s}`);
    assert.ok(Math.abs(bed-below)<.15,`bed level from the foot outward at s ${s}`);
    assert.ok(yardWallGroundCut(...P(s,3.9)),`ramp not drawn at s ${s}`);
    // The wall stops a walker in the bed, and one on the terrace from stepping off its edge.
    assert.ok(walk(...P(s,4.2)),`bed open at s ${s}`);
    assert.equal(walk(...P(s,3.2),bed),false,`wall from the bed at s ${s}`);
  }
});

test("Founders' south face stands in its sunken strip, held by a stone wall under the bank",()=>{
  // Stations along the face (Green Hall footprint 49, edge 50): s east from its west corner, o out.
  // 2021 class-2 returns: 39.1 m from the wall out about 2 m, grass from 2.5 m out at 42.0 m by the
  // flight falling east, nothing between; the lower lawn path at 38.3 m past the oriel bays.
  const P=(s,o)=>foundersSouthAt(s,o),{wallOut,east,cheekTop}=foundersStrip;
  for(const s of [5,7,9,11]){
    for(const o of [.3,1,1.8])assert.ok(Math.abs(hAt(...P(s,o))-39.1)<.05,`strip ${hAt(...P(s,o)).toFixed(2)} at s ${s}, o ${o}`);
    assert.ok(yardWallGroundCut(...P(s,1.8)),`ramp not drawn at s ${s}`);
    const bank=hAt(...P(s,3.5));
    assert.ok(Math.abs(bank-foundersBankLevel(s))<.05&&Math.abs(bank-(42.0-.385*(s-5)))<.2,`bank ${bank.toFixed(2)} at s ${s}`);
    assert.ok(ground(...P(s,3.5))<=bank+.02,`the grid stays under the drawn bank at s ${s}`);
    // The wall stops a walker in the strip, and one on the bank from stepping off its edge.
    assert.ok(walk(...P(s,1.2)),`strip open at s ${s}`);
    assert.equal(walk(...P(s,wallOut+.2),39.1),false,`wall from the strip at s ${s}`);
  }
  assert.ok(Math.abs(hAt(...P(east-.1,1))-38.33)<.05,'the strip comes down to the lawn path at its east end');
  // It comes down in five steps of 0.16 m, as the lower-lawn panorama shows, not as a slope.
  const {from,run,rise,risers}=foundersSteps;
  for(let k=0;k<=risers;k++){
    const s=from+run*(k-.5);
    assert.ok(Math.abs(hAt(...P(s,1))-(39.1-rise*k))<.01,`tread ${k} at s ${s.toFixed(2)}: ${hAt(...P(s,1)).toFixed(2)}`);
    assert.ok(walk(...P(s,1)),`tread ${k} walked`);
  }
  assert.ok(Math.abs(39.1-rise*risers-38.3)<.01&&Math.abs(from+run*risers-east)<.01);
  // The oriel bays' lowest lights (sill 40.8 m, dist/green-hall.js) stand clear over the strip.
  for(const t of [10.15,11.85,13.55,15.25])assert.ok(ground(...P(t,.1))+sillClearance<=40.8,`oriel jamb at ${t}`);
  // The strip's west end is the green-door flight's stone cheek, whose coping stands 0.3 m over the
  // landing; the landing beside it is still walked, to the door.
  assert.ok(cheekTop>43.95+.25&&cheekTop<43.95+.35);
  assert.ok(Math.abs(hAt(3.5,74.95)-43.95)<.03,'the landing reaches the green door');
  const west=foundersCheekS(1);
  assert.ok(walk(...P(west+.4,1)),'the strip is open to the cheek');
  assert.equal(walk(...P(west-.2,1),39.1),false,'the cheek stops a walker in the strip');
  assert.equal(walk(...P(west-.2,1),43.95),false,'and one on the landing from stepping off its edge');
  // The bank meets the cheek with no gap: it reaches the cheek's outer face along its whole width.
  for(const o of [2.6,3.5,4.9])assert.ok(Math.abs(hAt(...P(foundersCheekS(o)+.05,o))-foundersBankLevel(foundersCheekS(o)))<.05,`bank at the cheek, o ${o}`);
});

// A point t of the way along segment i of a wall's line, d out in front of its face (negative: behind it).
const off=(line,i,t,d)=>{const [ax,az]=line[i],[bx,bz]=line[i+1],l=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/l,nz=(bx-ax)/l;
  return [ax+(bx-ax)*t+nx*d,az+(bz-az)*t+nz*d];};

test('Wang’s south-east patio walk falls west under the cantilever to the notch, behind its concrete cheek',()=>{
  // 2021 class-2 returns: about 39.3 m at x -250, 39.12 m at x -255 (z -131.5 to -132), 38.9 m in the notch.
  for(const [x,z,y] of [[-250,-131.0,39.33],[-255,-131.6,39.12],[-258,-133,39.05],[-264,-133.5,38.9],[-266,-134.5,38.87]]){
    const h=hAt(x,z);
    assert.ok(Math.abs(h-y)<.06,`walk ${h.toFixed(2)} at ${x}, ${z}`);
    assert.ok(Math.abs(h-wangPatioLevel(x))<1e-9&&yardWallGroundCut(x,z)&&yardWallPaving(x,z),`paved at ${x}, ${z}`);
    // Away from the cheek, where no grid triangle reaches the lawn behind it, the grid lies under the paving.
    if(z< -132.9)assert.ok(ground(x,z)<=h+.03,`the grid stays under the paving at ${x}, ${z}`);
  }
  // It is walked from its mouth by the building's south-east corner, past the piers and round the
  // fin at x -255, into the notch, each step down a small one.
  let last=hAt(-248,-128.8);
  for(const [x,z] of [[-248,-128.8],[-248.4,-129.6],[-248.6,-130.3],[-249.5,-130.7],[-251,-130.8],[-253,-131.1],[-254,-131.0],[-255,-130.8],[-256,-131.2],[-258,-132],[-260,-132.8],[-262,-133.4],[-264,-133.6]]){
    const h=hAt(x,z);
    assert.ok(walk(x,z),`open at ${x}, ${z}`);
    assert.ok(Math.abs(h-last)<.2,`step ${(h-last).toFixed(2)} at ${x}, ${z}`);
    last=h;
  }
  // The cheek begins over the lawn and stands higher over the walk as it falls, to the parapet over
  // the drop; it stops a walker from either side.
  const height=i=>[39.5,39.55,39.7,39.95,39.95][i-1]-wangPatioLevel(wangCheek[i][0]);
  assert.ok(height(1)<.3&&height(2)>.4&&height(4)>.9&&height(5)>1);
  for(const [i,t] of [[1,.5],[2,.5],[3,.5],[4,.5]]){
    const front=off(wangCheek,i,t,.6),back=off(wangCheek,i,t,-.9),on=off(wangCheek,i,t,-.15);
    assert.equal(walk(...on,hAt(...back)),false,`cheek from the lawn, segment ${i}`);
    assert.equal(walk(...on,hAt(...front)),false,`cheek from the walk, segment ${i}`);
  }
  // Outside the parapet the ground drops to under 38.5 m.
  assert.ok(hAt(-263,-128.5)<38.5&&hAt(-260,-128.8)<39.0);
});

test('Pendleton West’s two fieldstone walls hold a grass terrace between College Road’s lawn and the bank',()=>{
  const {lower,upper}=pendletonWalls;
  for(let i=0;i<lower.length-1;i++){
    const [x]=off(lower,i,.5,0),lawn=hAt(...off(lower,i,.5,1.2)),terrace=hAt(...off(lower,i,.5,-1));
    // The lawn in front reads the plane fitted to the survey there; the terrace its level, 0.6-1.3 m over it.
    assert.ok(Math.abs(lawn-(38.3698-.0163*(off(lower,i,.5,1.2)[0]+120)+.028*(off(lower,i,.5,1.2)[1]+112)))<.01,`lawn ${lawn.toFixed(2)} by segment ${i}`);
    assert.ok(Math.abs(terrace-pendletonWestTerraceLevel(x))<.06,`terrace ${terrace.toFixed(2)} at x ${x.toFixed(1)}`);
    assert.ok(terrace-lawn>.5&&terrace-lawn<1.4,`step ${(terrace-lawn).toFixed(2)} at x ${x.toFixed(1)}`);
    assert.ok(yardWallGroundCut(...off(lower,i,.5,1)),`ramp not drawn in front of the lower wall, segment ${i}`);
    assert.ok(ground(...off(lower,i,.5,-1.5))<=terrace+.02,`the grid stays under the terrace, segment ${i}`);
    // The wall stops a walker on the lawn, and one on the terrace from stepping off its edge.
    assert.equal(walk(...off(lower,i,.5,-.2),lawn),false,`lower wall from the lawn, segment ${i}`);
    assert.equal(walk(...off(lower,i,.5,-.2),terrace),false,`lower wall from the terrace, segment ${i}`);
  }
  for(let i=0;i<upper.length-1;i++){
    const [x]=off(upper,i,.5,1),terrace=hAt(...off(upper,i,.5,1)),bank=hAt(...off(upper,i,.5,-1.2));
    assert.ok(Math.abs(terrace-pendletonWestTerraceLevel(x))<.01,`terrace ${terrace.toFixed(2)} under the upper wall at x ${x.toFixed(1)}`);
    assert.ok(bank-terrace>.6&&bank-terrace<1.8,`bank ${(bank-terrace).toFixed(2)} over the terrace at x ${x.toFixed(1)}`);
    assert.ok(yardWallGroundCut(...off(upper,i,.5,1)),`ramp not drawn in front of the upper wall, segment ${i}`);
    assert.equal(walk(...off(upper,i,.5,-.2),terrace),false,`upper wall from the terrace, segment ${i}`);
  }
  // The walk between them (footway 196) runs on the terrace, level with it and open.
  for(const [x,z] of [[-116.2,-109.5],[-125.3,-107.1],[-133.7,-104.7],[-110,-111]]){
    assert.ok(Math.abs(hAt(x,z)-pendletonWestTerraceLevel(x))<.08,`walk ${hAt(x,z).toFixed(2)} at ${x}, ${z}`);
    assert.ok(walk(x,z),`walk open at ${x}, ${z}`);
  }
});

test('a sample exactly on the upper landing’s north line reads the landing, not the yard',()=>{
  const {north,west,east}=jewettUpperStair;
  for(const u of [west+.05,(west+east)/2,east-.05])for(const v of [north,north+1e-9,north-1e-9]){
    const [x,,z]=jewettPoint(u,0,v);
    assert.ok(Math.abs(yardWallHeight(x,z)-jewettUpperLanding)<1e-9,`u ${u}, v ${v}: ${yardWallHeight(x,z)}`);
  }
});

test('the passage south of the Davis yard is paved wall to wall, with Jewett’s planter standing on it',async()=>{
  const {parkingAt}=await import('../dist/parking.js');
  const {jewettPassagePlanter}=await import('../dist/jewett-planter-site.js');
  const {davisAccessPaving}=await import('../dist/davis-access-walk.js');
  // Across the passage at three stations: the museum's raised walk, then paving to the planter.
  for(const z of [-58,-53,-48]){
    const davis=-126.4+5.5*(z+47.1)/-17.7,jewett=-122.2+12.7*(z+42.4)/-37.8;
    for(let x=davis+.3;x<jewett-1.4;x+=.25)assert.ok(davisAccessPaving(x,z)||parkingAt(x,z),`unpaved at ${x.toFixed(2)}, ${z}`);
    assert.ok(walk(jewett-1.8,z),`the drive at z ${z} is walkable`);
    assert.equal(walk(jewett-1.0,z,hAt(jewett-1.8,z)),false,`the planter at z ${z} stops a walker`);
  }
  assert.equal(jewettPassagePlanter.height,.45);
});
