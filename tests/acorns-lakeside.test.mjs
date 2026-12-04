import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildWaterQuery,sampleGrid} from '../dist/swimming.js';
import {buildTerrain,carveGround} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {createGame} from '../dist/game.js';
import {createMapGame} from '../dist/walk-map.js';
import {acornsPoint,acornsFloor,acornsTerrace,acornsTerraceHeight,acornsTerraceMap,acornsTerraceRails} from '../dist/acorns-lakeside-site.js';

const scene=new T.Scene(),terrain=buildTerrain(scene,geo),ground=terrain.groundHeight;
const walk=campusCollision(ground),floor=acornsFloor(ground);
const at=(s,d)=>acornsPoint(s,d);

test('Acorns stair climbs from the lake lawn onto the terrace',()=>{
  const points=[4.18,3.9,3.5,3.1,2.7,2.4].map(d=>at(5.7,d));
  const heights=points.map(([x,z])=>walk.hAt(x,z));
  assert.equal(heights.at(-1),floor);
  for(let i=1;i<heights.length;i++){
    assert.ok(heights[i]>=heights[i-1]);
    assert.ok(heights[i]-heights[i-1]<.16);
  }
  for(const [x,z] of points)assert.ok(walk.canTraverse(x,z,walk.hAt(x,z)));
  assert.equal(acornsTerraceHeight(...at(8,1),ground),floor);
});

test('the Acorns lawn meets the stair toe on the drawn terrain without changing the terrace datum or shoreline',()=>{
  const original=carveGround(geo.dem,buildWaterQuery(geo)).grid;
  const natural=(x,z)=>sampleGrid(original,x,z);
  assert.equal(acornsFloor(natural),floor);
  for(const d of [15,18,22])assert.equal(ground(...at(5.7,d)),natural(...at(5.7,d)));
  assert.equal(terrain.waterAt(...at(5.7,19))?.name,'Lake Waban');
  const camera=new T.PerspectiveCamera(),[x,z]=at(5.7,4.5);
  camera.position.set(x,ground(x,z)+1.5,z);
  terrain.update(0,camera);
  const meshes=scene.children.filter(mesh=>mesh.name==='Wellesley campus terrain');
  for(const s of [5,5.7,6.5])for(const d of [4.26,4.5,5]){
    const [px,pz]=at(s,d), y=ground(px,pz);
    assert.ok(Math.abs(y-(floor-acornsTerrace.rise))<.04);
    const ray=new T.Raycaster(new T.Vector3(px,y+1,pz),new T.Vector3(0,-1,0));
    assert.ok(Math.abs(ray.intersectObjects(meshes)[0].point.y-y)<.001);
  }
});

test('Acorns guard blocks the lake edge except at the stair opening',()=>{
  assert.ok(walk.solid(...at(8,2.55),.05,floor));
  assert.ok(walk.solid(...at(2,2.55),.05,floor));
  assert.ok(!walk.solid(...at(5.7,2.55),.05,floor));
  assert.ok(walk.canTraverse(...at(8,1),floor));
  for(const s of [acornsTerrace.stairLeft,acornsTerrace.stairRight]){
    const rail=at(s,3.4);
    assert.ok(walk.solid(...rail,.05,floor));
  }
});

function browser(t){
  const ctx=new Proxy({},{get:(_,key)=>key==='measureText'?()=>({width:40}):()=>{}});
  class Element extends EventTarget{
    style={};dataset={};clientWidth=390;clientHeight=844;
    setAttribute(){}append(){}replaceChildren(){}remove(){}getContext(){return ctx;}
  }
  const doc=new Element();doc.body=new Element();doc.createElement=()=>new Element();
  const win=new EventTarget();win.matchMedia=()=>new EventTarget();
  for(const [key,value] of Object.entries({document:doc,window:win,Path2D:class{moveTo(){}lineTo(){}closePath(){}}})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  return new Element();
}

test('3D walker stays grounded on the Acorns stair in both directions',t=>{
  const game=createGame({
    scene,camera:new T.PerspectiveCamera(),renderer:{domElement:browser(t)},
    geo:walk.walkingGeo,groundHeight:walk.hAt,passageAt:walk.passageAt,canTraverse:walk.canTraverse
  });
  t.after(()=>game.dispose());
  for(const [from,to] of [[4.5,1.5],[1.5,4.5]]){
    const [x,z]=at(5.7,from),[tx,tz]=at(5.7,to);
    game.start({x,z,yaw:Math.atan2(tx-x,tz-z)});
    game.setTouchMove(0,1);
    let reached=false;
    for(let i=1;i<=90;i++){
      const before=game.state;
      game.update(1/45,i/45);
      const after=game.state;
      assert.equal(after.airborne,false);
      assert.ok(Math.abs(after.y-before.y)<.15,`vertical step of ${after.y-before.y} from d=${from}`);
      if(Math.hypot(after.x-tx,after.z-tz)<.12){reached=true;break;}
    }
    assert.ok(reached);
    assert.ok(Math.abs(game.state.y-walk.hAt(...at(5.7,to)))<.01);
  }
});

test('phone Canvas draws the Acorns terrace and follows its rail opening',t=>{
  const {game,world}=createMapGame(browser(t),geo);t.after(()=>game.dispose());
  assert.equal(acornsTerraceMap.length,2);
  assert.equal(acornsTerraceRails.length,4);
  for(const d of [4.18,3.5,2.7,2.4])assert.ok(world.canWalk(...at(5.7,d)));
  assert.ok(world.canWalk(...at(8,1)));
  assert.ok(!world.canWalk(...at(8,2.55)));
  assert.ok(!world.canWalk(...at(2,2.55)));
  for(const s of [acornsTerrace.stairLeft,acornsTerrace.stairRight])assert.ok(!world.canWalk(...at(s,3.4)));
});
