import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {createWaterState} from '../dist/swimming.js';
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
    game.toggleBike();game.jump();frames(15);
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

test('the mapped eastern footbridge carries the rider over the Lake Waban surface',()=>{
  const {key,canvas}=mockBrowser(),scene=new T.Scene(),terrain=buildTerrain(scene,geo);
  const path=geo.paths.find(p=>p.osmWay===501767546);
  const [a,b]=path.points.slice(1),dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const x=a[0],z=a[1],yaw=Math.atan2(dx,dz);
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

test('a long way tagged as a bridge is a deck only where it crosses water',()=>{
  const terrain=buildTerrain(new T.Scene(),geo),deck=terrain.bridgeHeight,ground=terrain.groundHeight;
  // The lakeside walk west of Lake Waban: 149 m long, with one short crossing near its east end.
  const walk=geo.paths.find(p=>p.osmWay===43840572);
  assert.ok(walk?.bridge&&walk.deckElevation==null);
  assert.equal(deck(...walk.points.at(-2)),null,'the far end of the walk lies on the ground');
  for(const path of geo.paths.filter(p=>p.bridge&&p.deckElevation==null)){
    // A way of a few metres is a bridge from end to end. The 2 m survey shows the unmapped channel
    // such a bridge spans (1.4 m deep under way 9335497), which is ground, not mapped water.
    const length=path.points.slice(1).reduce((sum,b,i)=>sum+Math.hypot(b[0]-path.points[i][0],b[1]-path.points[i][1]),0);
    const clearance=length<25?2:1.3;
    for(let i=1;i<path.points.length;i++){
      const a=path.points[i-1],b=path.points[i],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));
      for(let s=0;s<=steps;s++){
        const x=a[0]+(b[0]-a[0])*s/steps,z=a[1]+(b[1]-a[1])*s/steps,top=deck(x,z);
        if(top!==null&&!terrain.waterSample.waterBody(x,z))assert.ok(top-ground(x,z)<clearance,`way ${path.osmWay} stands ${(top-ground(x,z)).toFixed(2)} m above dry ground at ${x.toFixed(0)}, ${z.toFixed(0)}`);
      }
    }
  }
});
