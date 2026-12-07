import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {jewettPoint} from '../dist/campus-passages.js';
import {parkingAt} from '../dist/parking.js';
import {sillClearance} from '../dist/landscape-kit.js';
import {jewettDockStair,jewettDock,jewettDockTop,jewettUpperStair,jewettUpperLanding,yardWallGroundCut,yardWallTerrainCut,shaferBedTop} from '../dist/yard-walls.js';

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
  assert.ok(triangles>300&&triangles<2000,triangles+' wall triangles');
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

test('the bed under Shafer’s two wide basement lights lies below their sills',()=>{
  // quad-exteriors.js shaferEast: lights 1.4 m wide at z -232.8 and -235.9, sill 46.25 m on the wing's east face.
  const sill=46.25;
  for(const z of [-232.8,-235.9])for(const jamb of [z-.7,z+.7])
    assert.ok(ground(-135.7,jamb)+sillClearance<=sill,`ground ${ground(-135.7,jamb).toFixed(2)} at the jamb z ${jamb}`);
  assert.ok(shaferBedTop<sill-sillClearance);
});
