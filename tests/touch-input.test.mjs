import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../dist/vendor/three.module.min.js';
import {createGame} from '../dist/game.js';
import {createMapGame} from '../dist/walk-map.js';
import {createTouchInput} from '../dist/touch-input.js';

function phone() {
  const box={left:0,top:58,width:390,height:720};
  const context=new Proxy({}, {get(_,k){return k==='measureText'?v=>({width:v.length*7}):()=>{};}});
  class Element extends EventTarget {
    style={};children=[];capture=new Set();clientWidth=box.width;clientHeight=box.height;
    setAttribute(name,value){this[name]=value;}
    append(...children){for(const el of children){el.parentElement=this;this.children.push(el);}}
    replaceChildren(...els){this.children=[];this.append(...els);}
    remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(el=>el!==this);}
    getBoundingClientRect(){return this['aria-label']==='Movement joystick'?{left:18,top:674,width:86,height:86}:box;}
    setPointerCapture(id){this.capture.add(id);}
    hasPointerCapture(id){return this.capture.has(id);}
    releasePointerCapture(id){this.capture.delete(id);}
    getContext(){return context;}
  }
  globalThis.document=new Element();
  document.body=new Element();document.createElement=()=>new Element();
  globalThis.window=new EventTarget();
  window.matchMedia=()=>Object.assign(new EventTarget(),{matches:true});
  globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}};
  const host=new Element(),canvas=new Element();host.append(canvas);
  function point(target,type,id,x,y){
    const ev=Object.assign(new Event(type,{cancelable:true}),{
      pointerType:'touch',pointerId:id,clientX:x,clientY:y,button:0
    });
    target.dispatchEvent(ev);
  }
  return {host,canvas,point,Element};
}
const tick=(game,count)=>{for(let i=0;i<count;i++)game.update(1/60,i/60);};
const emptyMap={bounds:[-800,-800,800,800],buildings:[],paths:[],campus:[],woods:[],greens:[],landmarks:[],water:[]};
function scene(canvas){
  return {scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(55,.54,.18,1500),
    renderer:{domElement:canvas},geo:emptyMap,groundHeight:()=>0,canWalk:()=>true,findSpawn:(x,z)=>({x,z}),titleView(){}};
}

test('movement, look, pinch, cancellation and hybrid input keep distinct pointer ownership',()=>{
  const {host,canvas,point}=phone();
  let active=true,run=false,motion=[0,0],scale=1,pan=0;
  const controls=createTouchInput({canvas,active:()=>active,move:(x,y)=>motion=[x,y],
    look:dx=>pan+=dx,zoom:f=>scale*=f,sprint:on=>run=on});
  const pad=host.children.find(el=>el['aria-label']==='Movement joystick');assert.equal(pad.hidden,false);
  // Begin looking first, then put the other thumb on the left moving zone.
  point(canvas,'pointerdown',1,285,370);point(canvas,'pointerdown',2,145,565);
  point(canvas,'pointermove',2,145,552);assert.ok(motion[1]>.1 && motion[1]<.5);assert.equal(run,false);
  point(canvas,'pointermove',2,145,511);assert.ok(motion[1]>.99);assert.equal(run,true);
  point(canvas,'pointermove',1,315,370);assert.ok(pan>30);
  const beforePan=pan;
  point(canvas,'pointerdown',3,355,370);point(canvas,'pointermove',3,378,370);
  assert.ok(scale<1);assert.equal(pan,beforePan);assert.equal(run,true);
  point(canvas,'pointercancel',3,378,370);point(canvas,'pointermove',1,318,370);
  assert.ok(pan>beforePan && pan-beforePan<10);
  point(canvas,'lostpointercapture',2,145,511);assert.equal(run,false);assert.deepEqual(motion,[0,0]);
  point(canvas,'pointerup',1,318,370);
  // The dedicated joystick accepts a forward press at the rim even without dragging.
  point(pad,'pointerdown',4,61,677);assert.ok(motion[1]>.85);
  active=false;controls.sync();assert.deepEqual(motion,[0,0]);assert.equal(pad.hidden,true);
  active=true;controls.sync();point(pad,'pointermove',4,61,673);assert.deepEqual(motion,[0,0]);
  controls.dispose();assert.equal(host.children.includes(pad),false);
});

test('a centred pinch spanning both halves zooms without making the player walk or orbit',()=>{
  for(const leftFirst of [true,false]){
    const {canvas,point}=phone();
    let motion=[0,0],scale=1,pan=0;
    const controls=createTouchInput({canvas,active:()=>true,move:(x,y)=>motion=[x,y],
      look:dx=>pan+=dx,zoom:f=>scale*=f,sprint(){}});
    const first=leftFirst?171:211,second=leftFirst?211:171;
    point(canvas,'pointerdown',1,first,391);point(canvas,'pointerdown',2,second,391);
    point(canvas,'pointermove',1,first+(leftFirst?-15:15),391);
    point(canvas,'pointermove',2,second+(leftFirst?15:-15),391);
    assert.deepEqual(motion,[0,0]);assert.equal(pan,0);assert.ok(scale<.7);
    controls.dispose();
  }
});

test('3D bike pedals straight, steers progressively and brakes while a second thumb orbits',()=>{
  const {canvas,point}=phone(),world=scene(canvas),game=createGame(world);
  game.start({x:600,z:-70,yaw:0});
  // Look away from the current character heading before calling the bike.
  point(canvas,'pointerdown',9,290,380);point(canvas,'pointermove',9,280,380);point(canvas,'pointerup',9,280,380);
  const bearing=game.state.yaw;
  game.toggleBike();tick(game,40);assert.equal(game.state.riding,true);
  assert.ok(Math.abs(game.state.facing-bearing)<.01);
  const start=game.state;
  point(canvas,'pointerdown',2,135,590);point(canvas,'pointermove',2,138,536);
  tick(game,125);const straight=game.state;
  assert.ok(Math.hypot(straight.x-start.x,straight.z-start.z)>4);
  assert.ok(Math.abs(straight.facing-bearing)<.01,'tiny thumb drift must keep straight handlebars');
  point(canvas,'pointerdown',7,310,400);point(canvas,'pointermove',7,320,388);
  assert.ok(Math.abs(game.state.yaw-bearing)>.05);
  point(canvas,'pointermove',2,159,541);tick(game,30);const curve=game.state;
  assert.ok(curve.facing<straight.facing-.025 && curve.facing>straight.facing-.45,'partial deflection steers smoothly');
  assert.ok(curve.speed>=straight.speed);point(canvas,'pointercancel',7,320,388);
  point(canvas,'pointermove',2,135,642);tick(game,22);
  assert.ok(game.state.speed<curve.speed-1);
  point(canvas,'pointerup',2,135,642);
  game.dispose();
});

test('touch jump can tap, charge and cancel without firing again after pause or lost capture',()=>{
  const {canvas,point,Element}=phone(),game=createGame(scene(canvas)),button=new Element();
  game.bindTouchJump(button);game.start({x:600,z:-70,yaw:0});
  point(button,'pointerdown',3,280,645);point(button,'pointerup',3,280,645);
  assert.ok(game.state.airborne);assert.ok(game.state.vy<8);
  tick(game,80);assert.equal(game.state.airborne,false);
  point(button,'pointerdown',4,280,645);tick(game,72);assert.equal(game.state.charge,1);
  point(button,'pointerup',4,280,645);assert.equal(game.state.vy,28);
  game.teleport(600,-70);
  point(button,'pointerdown',5,280,645);tick(game,25);point(button,'pointercancel',5,280,645);
  assert.equal(game.state.charging,false);assert.equal(game.state.airborne,false);
  point(button,'pointerdown',6,280,645);tick(game,25);game.pause();game.resume();
  point(button,'pointerup',6,280,645);assert.equal(game.state.airborne,false);
  game.dispose();
});

test('mobile flight availability follows persisted ability settings, riding and airborne state',()=>{
  const {canvas}=phone(),game=createGame(scene(canvas));
  game.start({x:600,z:-70,yaw:0});
  assert.ok(game.state.touchInput);
  assert.ok(game.state.webEnabled && game.state.glideEnabled);
  game.setAbility('web',false);game.setAbility('glide',false);
  assert.equal(game.state.webEnabled,false);assert.equal(game.state.glideEnabled,false);
  game.setAbility('glide',true);assert.equal(game.state.glideEnabled,true);
  assert.equal(game.state.airborne,false);game.jump();assert.ok(game.state.airborne);
  assert.ok(game.toggleGlider());assert.ok(game.state.gliding);
  game.setAbility('glide',false);assert.equal(game.state.gliding,false);
  game.dispose();
});

test('2D touch bike follows its heading and supports a simultaneous pan and pinch',()=>{
  const {host,point}=phone(),{game,world}=createMapGame(host,emptyMap);
  game.start({x:0,z:0,yaw:0});game.toggleBike();
  const canvas=host.children[0];
  point(canvas,'pointerdown',1,90,570);point(canvas,'pointermove',1,91,525);
  tick(game,100);assert.ok(game.state.z>2);assert.ok(Math.abs(game.state.x)<.01);
  point(canvas,'pointerdown',2,290,390);point(canvas,'pointermove',2,320,390);
  assert.ok(Math.abs(game.state.yaw)>.1);
  point(canvas,'pointerdown',3,349,390);point(canvas,'pointermove',3,375,390);
  point(canvas,'pointerup',3,375,390);point(canvas,'pointerup',2,320,390);
  const old=game.state;point(canvas,'pointermove',1,113,527);tick(game,45);
  assert.ok(game.state.x<old.x && game.state.z>old.z);
  window.dispatchEvent(new Event('blur'));
  const facing=game.state.facing;tick(game,12);assert.equal(game.state.facing,facing);
  world.render();game.dispose();
});
