import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {createGame} from '../dist/game.js';
import {createRemoteStudent} from '../dist/player.js';
import {createMapGame} from '../dist/walk-map.js';

function browser() {
  const labels = [];
  const context = new Proxy({}, {
    get(_,key) {
      if (key === 'measureText') return text => ({width:text.length*7});
      if (key === 'fillText') return text => labels.push(text);
      return (...args) => {
        for (const number of args.filter(arg => typeof arg === 'number')) assert.ok(Number.isFinite(number));
      };
    }
  });
  class Element extends EventTarget {
    style = {};
    clientWidth = 1000;
    clientHeight = 660;
    append() {}
    replaceChildren() {}
    remove() {}
    setAttribute() {}
    getContext() {return context;}
    setPointerCapture() {}
  }
  globalThis.document = new Element();
  document.createElement = () => new Element();
  document.body = new Element();
  globalThis.window = new EventTarget();
  window.matchMedia = () => new EventTarget();
  const stored = new Map();
  globalThis.localStorage = {getItem:key=>stored.get(key),setItem:(key,value)=>stored.set(key,value)};
  globalThis.Path2D = class {moveTo() {} lineTo() {} closePath() {}};
  const key = (type,code) => window.dispatchEvent(Object.assign(new Event(type), {code}));
  return {Element,key,labels};
}

function advance(game,frames) {
  for (let i=0; i<frames; i++) game.update(1/60, i/60);
}
function worldStub(Element) {
  return {
    scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(55,1.5,.1,3200),
    renderer:{domElement:new Element()},groundHeight:()=>0,
    canWalk:(x,z)=>z<45 && z>-45, titleView(){}, findSpawn:(x,z)=>({x,z})
  };
}

test('walk, collide, mount, dismount and pause using the game controls', () => {
  const {Element,key}=browser();
  const world=worldStub(Element), game=createGame(world);
  game.start({x:125,z:30,yaw:Math.PI});
  key('keydown','KeyW'); advance(game,60); key('keyup','KeyW');
  assert.ok(game.state.z<27 && game.state.z>25);
  game.jump(); advance(game,8); assert.ok(game.state.y>0);
  advance(game,90); assert.equal(game.state.y,0);
  game.toggleBike(); advance(game,50); assert.ok(game.state.riding);
  key('keydown','KeyW'); const z=game.state.z; advance(game,160); assert.ok(game.state.z<z-3);
  advance(game,900); assert.ok(game.state.z>=-45); key('keyup','KeyW');
  game.toggleBike(); advance(game,250); assert.equal(game.state.riding,false);
  key('keydown','Escape'); assert.equal(game.state.active,false);
  const paused=game.state; advance(game,40); assert.deepEqual(game.state,paused);
  game.resume(); assert.ok(game.state.active);
  game.teleport(-60,20); assert.equal(game.state.x,-60);
  game.dispose(); assert.equal(world.scene.children.length,0);
});

test('web attaches to mapped Wellesley rooftops and releases into a glide', () => {
  const {Element,key}=browser();
  const world=worldStub(Element),game=createGame(world);
  const [x,z]=geo.landmarks.find(l=>l.id==='clapp-library').arrival;
  world.canWalk=()=>true;
  game.start({x,z,yaw:-.86,pitch:-.32});
  key('keydown','KeyR'); assert.equal(game.state.webMode,'swing');
  advance(game,12);
  const web=world.scene.getObjectByName('Swinging web');
  assert.ok(web.visible); assert.ok(game.state.y>0);
  assert.ok(Math.hypot(game.state.x-x, game.state.z-z)>.5);
  for(const value of web.geometry.attributes.position.array) assert.ok(Number.isFinite(value));
  key('keyup','KeyR'); assert.equal(game.state.swinging,false); assert.equal(web.visible,false);
  game.jump(); advance(game,6);
  key('keydown','KeyX'); assert.ok(game.state.gliding);
  advance(game,15); assert.ok(game.state.y>0);
  game.teleport(0,0); assert.equal(game.state.gliding,false);
  game.jump(); advance(game,8); const first=game.state.vy;
  game.jump(); assert.ok(game.state.vy>first); advance(game,3);
  const second=game.state.vy; game.jump(); assert.equal(game.state.vy,second);
  game.dispose();
});

test('aiming at a low facade zips on a short tether, carries momentum and respects release',()=>{
  const {Element,key}=browser(),world=worldStub(Element);
  world.geo={bounds:[-90,-90,90,90],buildings:[
    {name:'Low roof',height:4,poly:[[-6,0],[6,0],[6,8],[-6,8]]}
  ]};
  world.canWalk=(x,z)=>x < -6.35 || x > 6.35 || z < -.35 || z > 8.35;
  const game=createGame(world);
  game.start({x:0,z:-18,yaw:Math.PI,pitch:0});
  key('keydown','KeyR');assert.equal(game.state.webMode,null);
  key('keyup','KeyR');
  game.teleport(0,-18,0,0);
  key('keydown','KeyR');assert.equal(game.state.webMode,'zip');
  advance(game,5);key('keyup','KeyR');
  assert.equal(game.state.swinging,false);
  advance(game,60);assert.ok(Math.abs(game.state.z+18)<.01);
  key('keydown','KeyR');advance(game,11);
  assert.equal(game.state.webMode,'launch');assert.ok(game.state.speed>25);
  key('keyup','KeyR');advance(game,12);
  assert.ok(game.state.z>-12);assert.ok(game.state.y>.25);
  advance(game,50);assert.ok(game.state.z<.35); // Stop on the near side of the facade.
  assert.equal(game.state.assistCount,2);
  game.dispose();
});

test('appearance, camera lenses and remote character animation', () => {
  const {Element,key}=browser();
  const world=worldStub(Element),game=createGame(world);
  game.start({x:15,z:10,yaw:Math.PI});
  const desired={style:'short',top:'tee',hair:'#403122',color:'#993322'};
  assert.deepEqual(game.setAppearance(desired),desired);
  assert.equal(game.state.look,'mt403122993322');
  assert.equal(game.setAppearance({color:'bad'}).color,desired.color);
  for(const mode of ['first-person','cinematic','poster','wide','explore']) {
    assert.ok(game.setCamera(mode)); advance(game,2);
    assert.equal(game.state.cameraMode,mode);
    assert.ok(world.camera.fov>10 && world.camera.fov<120);
  }
  key('keydown','KeyC'); assert.equal(game.cameraMode,'first-person');
  const remote=createRemoteStudent(world.scene,game.state.look);
  const state={x:2,y:0,z:-4,facing:0,speed:4};
  for(const action of [{},{airborne:true},{gliding:true},{swinging:true}])
    remote.update({...state,...action},1/60,1);
  assert.deepEqual(remote.mesh.position.toArray(),[2,0,-4]);
  for(let i=0;i<30;i++)remote.update({...state,swimming:true},1/30,1+i/30);
  assert.ok(Math.abs(remote.mesh.rotation.x)>.3, 'A remote swimmer leans into their stroke');
  remote.update({...state,wading:true},1/30,2);
  assert.equal(remote.mesh.rotation.x,0,'Wading restores the upright body');
  remote.resetPose();remote.update(state,1/30,2.1);
  assert.deepEqual(remote.mesh.position.toArray(),[2,0,-4]);
  assert.equal(remote.look,game.state.look);
  remote.dispose();game.dispose();
  const resumed=createGame(world);
  assert.deepEqual(resumed.appearance,desired);
  assert.equal(resumed.cameraMode,'first-person');
  resumed.dispose();
});

test('remapped keys, switched abilities and charged jumps run through the player controller', () => {
  const {Element,key}=browser();
  const world=worldStub(Element),game=createGame(world);
  game.start({x:125,z:30,yaw:Math.PI});
  assert.equal(game.setBinding('forward','KeyI'),true);
  assert.equal(game.setBinding('forward','Space'),false);
  key('keydown','KeyW');advance(game,15);key('keyup','KeyW');
  assert.equal(game.state.z,30);
  key('keydown','KeyI');advance(game,35);key('keyup','KeyI');
  assert.ok(game.state.z<29);
  key('keydown','KeyF');advance(game,70);assert.equal(game.state.charge,1);
  key('keyup','KeyF');assert.ok(game.state.airborne);assert.equal(game.state.vy,28);
  assert.ok(game.state.assistCount>0);
  advance(game,35);assert.ok(game.state.y>10);
  game.teleport(125,20);
  game.setAbility('charge',false);
  key('keydown','KeyF');advance(game,70);key('keyup','KeyF');
  assert.equal(game.state.airborne,false);assert.equal(game.state.charge,0);
  assert.equal(game.setBinding('jump','KeyJ'),true);
  key('keydown','Space');advance(game,2);assert.equal(game.state.airborne,false);
  key('keydown','KeyJ');advance(game,4);assert.ok(game.state.airborne);
  game.setAbility('doublejump',false);
  const vy=game.state.vy;game.jump();assert.equal(game.state.vy,vy);
  game.setAbility('glide',false);assert.equal(game.toggleGlider(),false);
  game.setAbility('web',false);assert.equal(game.setSwing(true),false);
  game.dispose();
  const reloaded=createGame(world);
  assert.equal(reloaded.getMovementSettings().abilities.charge,false);
  assert.equal(reloaded.getMovementSettings().bindings.jump,'KeyJ');
  reloaded.resetMovementSettings();
  assert.equal(reloaded.getMovementSettings().abilities.charge,true);
  assert.equal(reloaded.getMovementSettings().bindings.jump,'Space');
  reloaded.dispose();
});

test('walkers stop at a facade, then wall-run, climb, cross the roof and fall from its edge', () => {
  const {Element,key}=browser();
  const world=worldStub(Element);
  world.geo={bounds:[-80,-80,80,80],buildings:[
    {name:'Science Center',height:5,poly:[[0,0],[12,0],[12,12],[0,12]]}
  ]};
  world.canWalk=(x,z)=>x < -.35 || z < -.35 || x > 12.35 || z > 12.35;
  const game=createGame(world);
  game.start({x:6,z:-.6,yaw:0});
  key('keydown','KeyW');advance(game,60);
  assert.ok(game.state.z<0);assert.equal(game.state.y,0);
  key('keydown','ShiftLeft');game.jump();
  let ran=false;
  for(let i=0;i<150 && game.state.traversal!=='ledge';i++) {
    advance(game,1);
    ran ||= game.state.traversal==='wall-run';
  }
  assert.ok(ran);assert.equal(game.state.traversal,'ledge');
  key('keyup','ShiftLeft');game.jump();assert.equal(game.state.traversal,'climb');
  advance(game,36);assert.ok(game.state.y>=5 && game.state.z>0);
  assert.equal(game.state.airborne,false);
  let leftRoof=false;
  for(let i=0;i<300 && game.state.z<17;i++) {
    advance(game,1);
    if(game.state.z>12 && game.state.airborne)leftRoof=true;
  }
  assert.ok(leftRoof);assert.ok(game.state.z>13);assert.equal(game.state.y,0);
  game.dispose();
});

test('canvas fallback renders all landmark arrivals and accepts movement', () => {
  const {Element,key,labels}=browser();
  const {game,world}=createMapGame(new Element(),geo);
  for(const place of geo.landmarks) {
    game.start(place);
    assert.ok(world.canWalk(game.state.x,game.state.z),place.name);
    for(const light of ['day','dusk','night']) {world.setTime(light);world.render();}
  }
  game.start(geo.landmarks[0]);
  const start=game.state;
  key('keydown','KeyA'); advance(game,45); key('keyup','KeyA');
  assert.ok(Math.hypot(game.state.x-start.x,game.state.z-start.z)>.1);
  game.toggleBike(); assert.ok(game.state.riding); game.jump();
  advance(game,5); assert.ok(game.state.y>0); advance(game,60); assert.equal(game.state.y,0);
  game.pause(); const paused=game.state; advance(game,12); assert.deepEqual(game.state,paused);
  assert.ok(labels.includes('Galen Stone Tower'));
  game.dispose();
});

test('the walking map preserves movement and bicycle controls configured in 3D',()=>{
  const {Element,key}=browser(),player=createGame(worldStub(Element));
  for(const [action,code] of Object.entries({forward:'KeyI',back:'KeyK',right:'KeyL',left:'KeyJ',
    run:'KeyU',jump:'KeyP',bike:'Digit2',lookLeft:'Digit3',lookRight:'Digit4'})){
    assert.equal(player.setBinding(action,code),true);
  }
  player.dispose();
  const {game}=createMapGame(new Element(),geo);
  const start={x:-26.9,z:21.2,yaw:0};
  const hold=(code,n)=>{key('keydown',code);advance(game,n);key('keyup',code);};
  game.start(start);
  hold('KeyW',5);hold('KeyB',1);hold('Space',1);
  assert.equal(game.state.z,start.z);assert.equal(game.state.riding,false);assert.equal(game.state.y,0);
  hold('KeyI',5);const walk=game.state.z-start.z;assert.ok(walk>.12);
  hold('KeyK',5);assert.ok(Math.abs(game.state.z-start.z)<.01);
  hold('KeyL',5);assert.ok(game.state.x<start.x-.1);
  hold('KeyJ',5);assert.ok(Math.abs(game.state.x-start.x)<.01);
  key('keydown','KeyU');hold('ArrowUp',5);key('keyup','KeyU');assert.ok(game.state.z-start.z>walk*1.6);
  hold('Digit3',5);const yaw=game.state.yaw;assert.ok(yaw>0);
  hold('Digit4',5);assert.ok(Math.abs(game.state.yaw)<.01);
  hold('Digit2',1);assert.equal(game.state.riding,true);
  hold('KeyP',2);assert.ok(game.state.y>0);
  game.dispose();
});

test('the topographic walker crosses Lake Waban in both directions while bicycles and arrivals stay dry', () => {
  const {Element,key}=browser();
  const modes=[];
  const {game,world}=createMapGame(new Element(),geo,{onState:s=>modes.push(s.move)});
  const west={x:-609,z:260,yaw:Math.PI/2},east=-143;
  game.start(west);game.toggleBike();
  key('keydown','KeyW');advance(game,240);key('keyup','KeyW');
  assert.ok(game.state.riding&&game.state.x<=-605.4&&world.canWalk(game.state.x,west.z));
  game.start(west);key('keydown','KeyW');key('keydown','ShiftLeft');
  for(let i=0;i<600&&!game.state.swimming;i++)advance(game,1);
  assert.ok(game.state.swimming);assert.equal(game.state.waterName,'Lake Waban');
  assert.ok(modes.includes('wade'));world.render();
  game.toggleBike();game.jump();advance(game,2);
  assert.equal(game.state.riding,false);assert.equal(game.state.y,0);
  assert.ok(Math.abs(game.state.speed-2.3)<.01);
  for(let i=0;i<5000&&game.state.x<east;i++)game.update(.07);
  key('keyup','KeyW');key('keyup','ShiftLeft');
  assert.ok(game.state.x>=east&&!game.state.swimming&&!game.state.wading);
  game.setTouchMove(0,-1);
  for(let i=0;i<6400&&game.state.x>west.x;i++)game.update(.07);
  assert.ok(game.state.x<=west.x);assert.equal(game.state.move,'ground');
  assert.ok(game.teleport(-400,west.z));assert.ok(world.canWalk(game.state.x,game.state.z));
  assert.equal(game.state.wading,false);assert.equal(game.state.swimming,false);
  game.dispose();
});

test('the lake footbridge supports bicycles, pedestrians and a swimmer climbing back onto the deck', () => {
  const {Element}=browser(),{game,world}=createMapGame(new Element(),geo);
  const path=geo.paths.find(p=>p.osmWay===501767546);
  const [a,b]=path.points,dist=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const yaw=Math.atan2(b[0]-a[0],b[1]-a[1]),dx=Math.sin(yaw),dz=Math.cos(yaw);
  const p={x:a[0]-dx*.5,z:a[1]-dz*.5,yaw};
  const mid={x:(a[0]+b[0])*.5,z:(a[1]+b[1])*.5,yaw};
  assert.equal(world.waterAt.waterBody(mid.x,mid.z).body.name,'Lake Waban');
  assert.equal(world.waterAt(mid.x,mid.z),null);
  for(const bike of [false,true]){
    game.start(p);if(bike)game.toggleBike();game.setTouchMove(0,1);
    for(let i=0;i<740&&Math.hypot(game.state.x-p.x,game.state.z-p.z)<dist+1;i++){
      advance(game,1);assert.equal(game.state.waterName,'');assert.equal(game.state.riding,bike);
    }
    assert.ok(Math.hypot(game.state.x-p.x,game.state.z-p.z)>dist+.9);
  }
  game.start(mid);game.setTouchMove(1,0);
  for(let i=0;i<120&&Math.hypot(game.state.x-mid.x,game.state.z-mid.z)<1.9;i++)advance(game,1);
  assert.equal(game.state.waterName,'Lake Waban');
  game.setTouchMove(-1,0);advance(game,1);game.setTouchMove(0,0);game.jump();
  assert.equal(game.state.waterName,'');assert.ok(game.state.y>0);
  assert.ok(world.waterAt.deckAt(game.state.x,game.state.z)!==null);
  game.dispose();
});
