import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {createGame} from '../dist/game.js';
import {jumpSpeed} from '../dist/jump-physics.js';
import {createMapGame} from '../dist/walk-map.js';
import {paces} from '../dist/pace.js';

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

test('each pace from Jog up is at least 1.4 times the one below, on foot', () => {
  assert.equal(paces[1].foot,3.8,'Walk is the pace the campus has always had');
  for (let i=2; i<paces.length; i++) assert.ok(paces[i].foot>=1.4*paces[i-1].foot,paces[i].name);
  for (let i=1; i<paces.length; i++) assert.ok(paces[i].bike>paces[i-1].bike,paces[i].name+' on the bicycle');
});

test('a sprint or a fast bicycle in long frames cannot pass through a thin wall', () => {
  const {Element,key}=browser();
  // A wall 0.4 m thick across the way at z = 20.
  const world={...worldStub(Element),canWalk:(x,z)=>z<45&&z>-45&&Math.abs(z-20)>.2};
  const game=createGame(world);
  game.setPace(paces.length-1);
  for (const bike of [false,true]) {
    // Several starting points, so that some long frame would otherwise end just beyond the wall.
    for (let k=0; k<12; k++) {
      game.start({x:125,z:30+k*.08,yaw:Math.PI});
      if (bike) {game.toggleBike(); advance(game,50);}
      key('keydown','KeyW');
      for (let i=0; i<300; i++) game.update(.06,i*.06);
      key('keyup','KeyW');
      assert.ok(game.state.z>20.2,(bike?'the bicycle':'the sprinter')+' stopped at z '+game.state.z.toFixed(2));
      if (bike) {game.toggleBike(); advance(game,250);}
    }
  }
  game.dispose();
});

test('the view widens with speed, and not at all under reduced motion', () => {
  for (const reduced of [false,true]) {
    const {Element,key}=browser();
    if (reduced) window.matchMedia = () => Object.assign(new EventTarget(),{matches:true});
    const world=worldStub(Element),game=createGame(world);
    for (const [mode,degrees,most] of [['walk',62,8],['first-person',76,6]]) {
      game.setCamera(mode);game.start({x:125,z:30,yaw:Math.PI});
      game.setPace(1);key('keydown','KeyW');advance(game,120);
      const walking=world.camera.fov;
      game.setPace(paces.length-1);advance(game,180);
      const sprinting=world.camera.fov;
      key('keyup','KeyW');advance(game,180);
      if (reduced) assert.deepEqual([walking,sprinting,world.camera.fov],[degrees,degrees,degrees],mode);
      else {
        assert.ok(Math.abs(walking-degrees)<.1,mode+' at a walk: '+walking);
        assert.ok(sprinting>degrees+most-.5&&sprinting<=degrees+most,mode+' at a sprint: '+sprinting);
        assert.ok(Math.abs(world.camera.fov-degrees)<.1,mode+' standing: '+world.camera.fov);
      }
    }
    game.dispose();
  }
});

test('appearance and camera lenses persist between games', () => {
  const {Element,key}=browser();
  const world=worldStub(Element),game=createGame(world);
  game.start({x:15,z:10,yaw:Math.PI});
  const desired={build:'masculine',season:'warm',hairStyle:'short',coat:'#993322',hat:'#f1e9d2',hair:'#403122',skin:'#70452c',legs:'#223344',shoes:'#f1ede4',bag:'#3a3f4a',pack:false};
  assert.deepEqual(game.setAppearance(desired),desired);
  assert.deepEqual(game.state.outfit,desired);
  assert.deepEqual(JSON.parse(localStorage.getItem('wellesley.explorer')),desired);
  assert.deepEqual(game.setAppearance({coat:'bad',skin:'pale',build:'tall',pack:'yes'}),desired,'malformed values change nothing');
  assert.equal(game.setAppearance({skin:'#123456'}).skin,'#123456','any skin colour is allowed');
  game.setAppearance({skin:desired.skin});
  assert.equal(game.setAppearance({hat:'#0F3D8C'}).hat,'#0f3d8c');
  for(const mode of ['first-person','walk','lawn','tower']) {
    assert.ok(game.setCamera(mode)); advance(game,2);
    assert.equal(game.state.cameraMode,mode);
    assert.ok(world.camera.fov>10 && world.camera.fov<120);
  }
  key('keydown','KeyC'); assert.equal(game.cameraMode,'first-person');
  assert.equal(world.scene.getObjectByName('Explorer').visible,false,'the walker is hidden from its own eyes');
  game.dispose();
  const resumed=createGame(world);
  assert.deepEqual(resumed.appearance,{...desired,hat:'#0f3d8c'});
  assert.equal(resumed.cameraMode,'first-person');
  resumed.dispose();
});

test('one ordinary jump: a second press in the air and a held key add nothing', () => {
  const {Element,key}=browser();
  const world=worldStub(Element),game=createGame(world);
  game.start({x:125,z:30,yaw:Math.PI});
  let peak=0;
  const air=frames=>{for(let i=0;i<frames;i++){advance(game,1);peak=Math.max(peak,game.state.y);}};
  key('keydown','Space');assert.ok(game.state.airborne);assert.equal(game.state.vy,jumpSpeed);
  air(8);const rising=game.state.vy;
  key('keyup','Space');key('keydown','Space');assert.equal(game.state.vy,rising,'no second jump');
  game.jump();assert.equal(game.state.vy,rising);
  air(120);assert.equal(game.state.airborne,false);assert.equal(game.state.y,0);
  assert.ok(peak>1.1&&peak<1.3,'a jump clears about 1.2 m, got '+peak);
  // Holding the key through a second and a half on the ground stores nothing.
  key('keyup','Space');peak=0;
  window.dispatchEvent(Object.assign(new Event('keydown'),{code:'Space'}));
  for(let i=0;i<90;i++){
    window.dispatchEvent(Object.assign(new Event('keydown'),{code:'Space',repeat:true}));air(1);
  }
  key('keyup','Space');air(60);
  assert.ok(peak>1.1&&peak<1.3,'a held key is still one ordinary jump, got '+peak);
  assert.equal(game.state.airborne,false);
  // Keys that once swung, glided and charged are not bound to anything.
  for(const code of ['KeyR','KeyX','KeyF','KeyH']){
    key('keydown',code);advance(game,70);key('keyup',code);advance(game,2);
    assert.equal(game.state.airborne,false,code);assert.equal(game.state.y,0,code);
  }
  for(const name of ['setSwing','toggleGlider','setCharging','bindTouchJump'])assert.equal(name in game,false,name);
  for(const name of ['gliding','swinging','charging','charge','webMode','webEnabled','glideEnabled','assistCount'])
    assert.equal(name in game.state,false,name);
  game.dispose();
});

test('remapped keys and the ledge switch run through the player controller', () => {
  const {Element,key}=browser();
  const world=worldStub(Element),game=createGame(world);
  game.start({x:125,z:30,yaw:Math.PI});
  assert.equal(game.setBinding('forward','KeyI'),true);
  assert.equal(game.setBinding('forward','Space'),false);
  key('keydown','KeyW');advance(game,15);key('keyup','KeyW');
  assert.equal(game.state.z,30);
  key('keydown','KeyI');advance(game,35);key('keyup','KeyI');
  assert.ok(game.state.z<29);
  game.teleport(125,20);
  assert.equal(game.setBinding('jump','KeyJ'),true);
  key('keydown','Space');advance(game,2);assert.equal(game.state.airborne,false);
  key('keydown','KeyJ');advance(game,4);assert.ok(game.state.airborne);
  for(const gone of ['web','glide','doublejump','wallrun','charge'])assert.equal(game.setAbility(gone,false),false,gone);
  assert.deepEqual(game.getMovementSettings().abilities,{ledge:true});
  assert.equal(game.setAbility('ledge',false),true);
  game.dispose();
  const reloaded=createGame(world);
  assert.equal(reloaded.getMovementSettings().abilities.ledge,false);
  assert.equal(reloaded.getMovementSettings().bindings.jump,'KeyJ');
  reloaded.resetMovementSettings();
  assert.equal(reloaded.getMovementSettings().abilities.ledge,true);
  assert.equal(reloaded.getMovementSettings().bindings.jump,'Space');
  reloaded.dispose();
});

test('walkers stop at a facade, cannot scale a tall wall, and catch, climb, cross and leave a low roof', () => {
  const {Element,key}=browser();
  const world=worldStub(Element);
  // A 5 m hall and, 30 m east of it, a terrace whose coping is 2.6 m up.
  world.geo={bounds:[-80,-80,80,80],buildings:[
    {name:'Science Center',height:5,poly:[[0,0],[12,0],[12,12],[0,12]]},
    {name:'Science Center terrace',roofY:2.6,poly:[[30,0],[42,0],[42,12],[30,12]]}
  ]};
  const inside=(x,z,w)=>x>w-.35&&x<w+12.35&&z>-.35&&z<12.35;
  world.canWalk=(x,z)=>!inside(x,z,0)&&!inside(x,z,30);
  const game=createGame(world);
  game.start({x:6,z:-.6,yaw:0});
  key('keydown','KeyW');advance(game,60);
  assert.ok(game.state.z<0);assert.equal(game.state.y,0);
  // Running and jumping at the tall wall finds no hold: the walker comes back down outside.
  key('keydown','ShiftLeft');game.jump();
  let top=0;
  for(let i=0;i<150;i++) {
    advance(game,1);top=Math.max(top,game.state.y);
    assert.equal(game.state.traversal,'air');assert.ok(game.state.z<0);
  }
  assert.ok(top<1.3);assert.equal(game.state.y,0);assert.equal(game.state.airborne,false);
  key('keyup','ShiftLeft');key('keyup','KeyW');
  game.teleport(36,-.6,0);
  key('keydown','KeyW');advance(game,30);
  assert.ok(game.state.z<0);assert.equal(game.state.y,0);
  game.jump();
  for(let i=0;i<60 && game.state.traversal!=='ledge';i++)advance(game,1);
  assert.equal(game.state.traversal,'ledge');assert.ok(Math.abs(game.state.y-(2.6-1.56))<1e-9);
  advance(game,40);assert.equal(game.state.traversal,'ledge','the walker hangs until told otherwise');
  // Z lets go: the walker lands outside the wall and can catch the coping again.
  key('keydown','KeyZ');key('keyup','KeyZ');assert.equal(game.state.traversal,'air');
  key('keyup','KeyW');advance(game,60);
  assert.equal(game.state.y,0);assert.ok(game.state.z<0);assert.equal(game.state.airborne,false);
  key('keydown','KeyW');advance(game,30);game.jump();
  for(let i=0;i<60 && game.state.traversal!=='ledge';i++)advance(game,1);
  assert.equal(game.state.traversal,'ledge');
  game.jump();assert.equal(game.state.traversal,'climb');
  advance(game,36);assert.ok(Math.abs(game.state.y-2.6)<1e-9 && game.state.z>0);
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
  // The run key, rebound to U, goes one pace faster: a walk becomes a jog.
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

test('the stone footbridge carries bicycles and pedestrians both ways and its parapets contain the walker', () => {
  const {Element}=browser(),{game,world}=createMapGame(new Element(),geo);
  const path=geo.paths.find(p=>p.osmWay===501767546);
  const north=path.points[1],south=path.points[2];
  for(const [a,b] of [[north,south],[south,north]]){
    const dist=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);
    const p={x:a[0],z:a[1],yaw};
    for(const bike of [false,true]){
      game.start(p);if(bike)game.toggleBike();game.setTouchMove(0,1);
      for(let i=0;i<740&&Math.hypot(game.state.x-p.x,game.state.z-p.z)<dist;i++){
        advance(game,1);assert.equal(game.state.waterName,'');assert.equal(game.state.riding,bike);
      }
      assert.ok(Math.hypot(game.state.x-p.x,game.state.z-p.z)>=dist);
    }
  }
  const mid={x:(north[0]+south[0])/2,z:(north[1]+south[1])/2,yaw:Math.atan2(south[0]-north[0],south[1]-north[1])};
  assert.equal(world.waterAt.waterBody(mid.x,mid.z).body.name,'Lake Waban');
  assert.equal(world.waterAt(mid.x,mid.z),null);
  for(const side of [-1,1]){
    game.start(mid);game.setTouchMove(side,0);advance(game,100);
    assert.equal(game.state.waterName,'');
    assert.ok(Math.hypot(game.state.x-mid.x,game.state.z-mid.z)<.75);
  }
  game.dispose();
});

test('a swimmer can climb back onto the low Paintshop boardwalk',()=>{
  const {Element}=browser(),{game,world}=createMapGame(new Element(),geo);
  const path=geo.paths.find(p=>p.osmWay===43840572),[a,b]=path.points;
  const yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);
  const mid={x:a[0]+4*Math.sin(yaw),z:a[1]+4*Math.cos(yaw),yaw};
  game.start(mid);game.setTouchMove(1,0);
  for(let i=0;i<120&&Math.hypot(game.state.x-mid.x,game.state.z-mid.z)<1.9;i++)advance(game,1);
  assert.ok(world.waterAt(game.state.x,game.state.z));
  game.setTouchMove(-1,0);advance(game,1);game.setTouchMove(0,0);game.jump();
  assert.ok(game.state.y>0);
  assert.ok(world.waterAt.deckAt(game.state.x,game.state.z)!==null);
  game.dispose();
});

test('resting is stationary while looking around, waving, changing clothes or pausing',t=>{
  const {Element,key}=browser(),world=worldStub(Element);
  const bench={x:125,y:0,z:30,angle:0,height:.55,kind:'path'};
  world.benches=[bench];
  const game=createGame(world);
  t.after(()=>game.dispose());
  game.start({x:125,z:31.6,yaw:Math.PI});
  assert.equal(game.nearbyBench(),bench);
  assert.ok(game.setBinding('sit','KeyJ'));
  key('keydown','KeyV');assert.ok(!game.state.seated);
  key('keydown','KeyW');key('keydown','KeyJ');
  window.dispatchEvent(Object.assign(new Event('keydown'),{code:'KeyW',repeat:true}));
  key('keydown','KeyQ');advance(game,18);
  assert.equal(game.state.bench,bench);
  assert.equal(game.state.move,'sit');
  const {x,y,z,facing,yaw}=game.state;
  assert.ok(game.wave());game.setAppearance({season:'warm'});
  advance(game,45);assert.notEqual(game.state.yaw,yaw);
  assert.deepEqual([game.state.x,game.state.y,game.state.z,game.state.facing,game.state.speed],[x,y,z,facing,0]);
  game.setCamera('first-person');
  assert.equal(game.state.yaw,facing);
  assert.ok(Math.abs(world.camera.position.y-(bench.y+bench.height+.8))<.01);
  game.pause();assert.equal(game.toggleSeat(),false);
  game.resume();assert.equal(game.state.seated,true);
  game.setTouchMove(0,1);advance(game,3);
  assert.equal(game.state.move,'ground');assert.ok(game.state.z>30.86);
  assert.ok(game.toggleSeat());game.jump();
  assert.ok(game.state.airborne&&!game.state.seated);
  assert.equal(game.toggleSeat(),false);
  advance(game,90);assert.ok(game.toggleSeat());
  game.toggleBike();assert.ok(game.state.riding&&!game.state.seated);
  assert.equal(game.toggleSeat(),false);
  game.toggleBike();assert.ok(game.toggleSeat());
  game.teleport(125,34);assert.ok(!game.state.seated&&!game.nearbyBench());
});

test('a seat cannot take a walker through a barrier, across water, off another level or out of a race',t=>{
  const {Element}=browser(),world=worldStub(Element);
  const bench={x:125,y:0,z:30,angle:0,height:.55,kind:'path'};
  let wall=true,water=false,racing=false;
  world.benches=[bench];
  world.canWalk=(x,z)=>!(wall&&Math.abs(z-30.5)<.18);
  world.waterSample=(x,z)=>water&&Math.abs(z-31.5)<.2?{depth:1}:null;
  const game=createGame(world,{canSit:()=>!racing});
  t.after(()=>game.dispose());
  game.start({x:125,z:32});
  assert.equal(game.toggleSeat(),false);
  wall=false;water=true;assert.equal(game.toggleSeat(),false);
  water=false;bench.y=-2;assert.equal(game.toggleSeat(),false);
  bench.y=0;racing=true;assert.equal(game.toggleSeat(),false);
  racing=false;game.setCelebrating(true);assert.equal(game.toggleSeat(),false);
  game.setCelebrating(false);assert.ok(game.toggleSeat());
  game.title();assert.equal(game.state.seated,false);
});

test('the walking map keeps visitors on the deck when they stand, and the historic Whitin view hides the garden seat',t=>{
  const {Element}=browser(),{game,world}=createMapGame(new Element(),geo);
  t.after(()=>game.dispose());
  for(const b of world.benches.filter(b=>b.kind==='spoonholder')){
    const [x,z]=b.access;
    game.start({x,z});assert.ok(game.toggleSeat());
    advance(game,6);world.render();
    assert.equal(game.state.bench,b);
    game.toggleBike();assert.ok(game.state.riding&&!game.state.seated);
    assert.deepEqual([game.state.x,game.state.z],[x,z]);
    assert.equal(world.waterAt(x,z),null);
  }
  const b=world.benches.find(b=>b.kind==='whitin');
  game.start(b);assert.equal(game.nearbyBench(),b);
  world.setHistoricalWhitinHouse(true);
  assert.equal(game.toggleSeat(),false);
});
