import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {createWaterState,createWaterPose} from '../dist/swimming.js';
import {createGame} from '../dist/game.js';

function mockBrowser(){
  const ctx=new Proxy({},{get:()=>()=>({width:12})});
  class Element extends EventTarget{
    style={};clientWidth=540;clientHeight=380;
    setAttribute(){} append(){} remove(){} getContext(){return ctx;}
  }
  globalThis.document=new Element();document.createElement=()=>new Element();document.body=new Element();
  globalThis.window=new EventTarget();window.matchMedia=()=>new EventTarget();
  globalThis.localStorage={getItem:()=>null,setItem(){}};
  return {canvas:new Element(),key:(type,code)=>window.dispatchEvent(Object.assign(new Event(type),{code}))};
}

test('actual Lake Waban bed supports a plunge, stable tread and dry exit',()=>{
  const {key,canvas}=mockBrowser(),scene=new T.Scene(),terrain=buildTerrain(scene,geo);
  const playerWorld={scene,geo,camera:new T.PerspectiveCamera(55,1.5,.1,3200),
    renderer:{domElement:canvas},groundHeight:terrain.groundHeight,bridgeHeight:terrain.bridgeHeight,
    waterSample:terrain.waterSample,canTraverse:()=>true,canWalk:(x,z)=>!terrain.waterSample(x,z),findSpawn:(x,z)=>({x,z})};
  const game=createGame(playerWorld),place=geo.landmarks.find(p=>p.id==='lake-waban');
  const [x,z]=place.arrival,yaw=Math.atan2(place.x-x,place.z-z);
  const states=new Set();
  function frames(n){for(let i=0;i<n;i++){game.update(1/60,i/60);states.add(game.state.move);}}
  try{
    game.start({x,z,yaw});key('keydown','KeyW');key('keydown','ShiftLeft');
    frames(990);key('keyup','KeyW');key('keyup','ShiftLeft');frames(185);
    assert.deepEqual([...states],['ground','wade','swim']);
    let st=game.state;
    assert.equal(st.waterName,'Lake Waban');
    assert.ok(Math.abs(st.y-(32.9-1.17))<.1);
    assert.equal(st.airborne,false);assert.ok(st.speed<.03);
    assert.equal(game.setSwing(true),false);game.toggleBike();game.jump();frames(15);
    assert.equal(game.state.swimming,true);assert.equal(game.state.riding,false);
    game.setCamera('first-person');frames(2);
    assert.ok(playerWorld.camera.position.y>32.9);
    assert.ok(scene.getObjectByName('Swimmer wake').visible);
    game.setTouchMove(0,-1);game.setRun(true);frames(1300);
    assert.equal(game.state.move,'ground');
    game.teleport(x,z,yaw);assert.equal(game.state.wading,false);
    game.toggleBike();frames(40);key('keydown','KeyW');frames(1300);
    assert.ok(game.state.riding);assert.equal(terrain.waterSample(game.state.x,game.state.z,game.state.y),null);
  }finally{game.dispose();}
});

test('floating uses hysteresis and clips a hard landing above the modeled bed',()=>{
  const water={surface:30,bed:27.6,depth:2.4},s=createWaterState(),p={y:29.1};
  s.step(water,p,-29,.06);assert.equal(s.swimming,true);
  for(let i=0;i<120;i++)s.step(water,p,0,.025);
  assert.ok(Math.abs(p.y-28.83)<.01);
  s.step({...water,depth:1.07,bed:28.93},p,0,.025);assert.equal(s.swimming,true);
  s.step({...water,depth:.86,bed:29.14},p,0,.025);assert.equal(s.wading,true);
  s.step(null,p,0,.025);assert.equal(s.swimming||s.wading,false);
});

test('stroke phases advance under movement and the idle pose treads upright',()=>{
  const body=new T.Object3D(),bones={};
  for(const key of ['neck','head','uArm','fArm','thigh','shin','foot']){
    for(const suffix of ['neck','head'].includes(key)?['']:['L','R'])bones[key+suffix]=new T.Bone();
  }
  const s={swimming:true,speed:1.8,pos:{x:2,y:3,z:4},facing:.42},pose=createWaterPose();
  for(let i=0;i<90;i++)pose({body,bones},s,1/60);
  const q=bones.uArmL.quaternion.clone();assert.ok(body.rotation.x>.99);
  for(let i=0;i<15;i++)pose({body,bones},s,1/60);
  assert.ok(q.angleTo(bones.uArmL.quaternion)>.25);
  s.speed=0;for(let i=0;i<120;i++)pose({body,bones},s,1/60);
  assert.ok(body.rotation.x<.16);
});

test('the mapped eastern footbridge carries the rider over the Lake Waban surface',()=>{
  const {key,canvas}=mockBrowser(),scene=new T.Scene(),terrain=buildTerrain(scene,geo);
  const path=geo.paths.find(p=>p.osmWay===501767546);
  const [a,b]=path.points,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const x=a[0]-dx/length*2,z=a[1]-dz/length*2,yaw=Math.atan2(dx,dz);
  const game=createGame({scene,geo,camera:new T.PerspectiveCamera(),renderer:{domElement:canvas},
    groundHeight:terrain.groundHeight,bridgeHeight:terrain.bridgeHeight,waterSample:terrain.waterSample,
    canTraverse:()=>true,canWalk:(x,z)=>!terrain.waterSample(x,z),findSpawn:(x,z)=>({x,z})});
  try{
    game.start({x,z,yaw});game.toggleBike();
    for(let i=0;i<40;i++)game.update(1/60,i/60);
    key('keydown','KeyW');let onDeck=false;
    for(let i=0;i<1100;i++){
      game.update(1/60,i/60);const s=game.state;
      const along=((s.x-a[0])*dx+(s.z-a[1])*dz)/length;
      if(along>length*.40 && along<length*.62){
        const deck=terrain.bridgeHeight(s.x,s.z);
        assert.ok(deck>32.9);assert.ok(s.y>=deck-.20);onDeck=true;
      }
      if(along>length+1)break;
    }
    const end=game.state;
    assert.ok(onDeck&&end.riding&&!end.wading&&((end.x-a[0])*dx+(end.z-a[1])*dz)/length>length);
  }finally{game.dispose();}
});
