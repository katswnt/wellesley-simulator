import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../dist/vendor/three.module.min.js';
import {createGame} from '../dist/game.js';
import {jumpSpeed} from '../dist/jump-physics.js';
import {clockText} from '../dist/hoop-activity.js';
import {createHoopRolling} from '../dist/hoop-map.js';
import {geo} from '../dist/map-data.js';
import {createMapGame} from '../dist/walk-map.js';
import {createTouchInput} from '../dist/touch-input.js';

// A 390 by 844 phone. The pad's ring is 128 px wide at bottom left, so its centre
// is (80,758) and the knob travels 62% of the 64 px radius: about 39.7 px.
const padBox={left:16,top:694,width:128,height:128},centre=[80,758],reach=64*.62;
function phone({coarse=true}={}) {
  const box={left:0,top:0,width:390,height:844};
  const context=new Proxy({}, {get(_,k){return k==='measureText'?v=>({width:v.length*7}):()=>{};}});
  class Element extends EventTarget {
    dataset={};focus(){}
    querySelector(){return null;}
    style={};children=[];capture=new Set();attrs={};className='';hidden=false;clientWidth=box.width;clientHeight=box.height;
    setAttribute(name,value){this.attrs[name]=String(value);}
    getAttribute(name){return this.attrs[name]??null;}
    append(...children){for(const el of children){el.parentElement=this;this.children.push(el);}}
    replaceChildren(...els){this.children=[];this.append(...els);}
    remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(el=>el!==this);}
    getBoundingClientRect(){return this.className==='touch-pad'?padBox:box;}
    setPointerCapture(id){this.capture.add(id);}
    hasPointerCapture(id){return this.capture.has(id);}
    releasePointerCapture(id){this.capture.delete(id);}
    getContext(){return context;}
  }
  const rootClasses=new Set();
  globalThis.document=new Element();
  document.body=new Element();document.createElement=()=>new Element();
  document.documentElement={classList:{toggle:(name,on)=>on?rootClasses.add(name):rootClasses.delete(name),remove:name=>rootClasses.delete(name)}};
  globalThis.window=new EventTarget();
  window.matchMedia=()=>Object.assign(new EventTarget(),{matches:coarse});
  globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}};
  const host=new Element(),canvas=new Element();host.append(canvas);
  function point(target,type,id,x,y,pointerType='touch'){
    target.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{pointerType,pointerId:id,clientX:x,clientY:y,button:0,detail:1}));
  }
  const tap=(target,id)=>{point(target,'pointerdown',id,0,0);point(target,'pointerup',id,0,0);};
  function parts(from=host){
    const layer=from.children.find(el=>el.className==='touch-layer');
    const [pad,run,stack]=layer.children;
    return {layer,pad,knob:pad.children[0],run,keys:stack.children};
  }
  return {host,canvas,point,tap,parts,rootClasses,Element};
}
const tick=(game,count)=>{for(let i=0;i<count;i++)game.update(1/60,i/60);};
const emptyMap={bounds:[-800,-800,800,800],buildings:[],paths:[],campus:[],woods:[],greens:[],landmarks:[],water:[]};
function scene(canvas){
  return {scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(55,.54,.18,1500),
    renderer:{domElement:canvas},geo:emptyMap,groundHeight:()=>0,canWalk:()=>true,findSpawn:(x,z)=>({x,z}),titleView(){}};
}

test('the fixed pad steers from its own centre, has a dead zone and never runs at the rim',()=>{
  const {host,canvas,point,parts}=phone();
  let motion=null,run=false;
  const controls=createTouchInput({canvas,active:()=>true,move:(x,y)=>motion=[x,y],sprint:on=>run=on});
  const {layer,pad,knob}=parts();
  assert.equal(layer.hidden,false);assert.equal(pad.getAttribute('aria-label'),'Movement pad');
  point(pad,'pointerdown',1,...centre);assert.deepEqual(motion,[0,0]);assert.ok(pad.hasPointerCapture(1));
  point(pad,'pointermove',1,centre[0],centre[1]-4);assert.deepEqual(motion,[0,0],'a small wobble stays inside the dead zone');
  point(pad,'pointermove',1,centre[0],centre[1]-reach/2);
  assert.equal(motion[0],0);assert.ok(motion[1]>.35&&motion[1]<.5);
  point(pad,'pointermove',1,centre[0]+200,centre[1]);
  assert.ok(Math.abs(motion[0]-1)<1e-9);assert.ok(Math.abs(motion[1])<1e-9);assert.equal(run,false);
  assert.equal(knob.style.transform,'translate('+reach.toFixed(1)+'px,0.0px)');
  // A second finger on the pad is ignored while the first one holds it.
  point(pad,'pointerdown',2,centre[0],centre[1]+30);assert.ok(motion[0]>.99);
  point(pad,'pointerup',1,centre[0]+200,centre[1]);assert.deepEqual(motion,[0,0]);assert.equal(knob.style.transform,'');
  // The pad is absolute: pressing below its centre walks backwards at once.
  point(pad,'pointerdown',3,centre[0],centre[1]+reach);assert.ok(Math.abs(motion[1]+1)<1e-9);
  point(pad,'lostpointercapture',3,centre[0],centre[1]+reach);assert.deepEqual(motion,[0,0]);
  controls.dispose();assert.equal(host.children.includes(layer),false);
});

test('Run is its own toggle beside the pad and stays on through a reset',()=>{
  const {canvas,point,tap,parts}=phone();
  const calls=[];
  const controls=createTouchInput({canvas,active:()=>true,move(){},sprint:on=>calls.push(on)});
  const {pad,run}=parts();
  assert.equal(run.textContent,'Run');assert.equal(run.getAttribute('aria-pressed'),'false');
  tap(run,1);assert.deepEqual(calls,[true]);assert.equal(run.getAttribute('aria-pressed'),'true');
  run.dispatchEvent(Object.assign(new Event('click'),{detail:0,pointerType:'touch'}));
  assert.deepEqual(calls,[true],'the native touch click does not flip Run twice');
  point(pad,'pointerdown',2,centre[0],centre[1]-60);point(pad,'pointerup',2,centre[0],centre[1]-60);
  assert.deepEqual(calls,[true],'the pad never changes the pace');
  controls.reset();assert.equal(calls.at(-1),true);assert.equal(run.getAttribute('aria-pressed'),'true');
  tap(run,3);assert.equal(calls.at(-1),false);assert.equal(run.getAttribute('aria-pressed'),'false');
  // A keyboard activation arrives as a click with no pointer detail.
  run.dispatchEvent(Object.assign(new Event('click'),{detail:0}));assert.equal(calls.at(-1),true);
  run.dispatchEvent(Object.assign(new Event('click'),{detail:1}));assert.equal(calls.at(-1),true);
  controls.dispose();
});

test('one finger looks, two fingers dragged together zoom, and a pinch does neither',()=>{
  const {canvas,point}=phone();
  let pan=[0,0],scale=1,motion=null;
  const controls=createTouchInput({canvas,active:()=>true,move:(x,y)=>motion=[x,y],
    look:(dx,dy)=>pan=[pan[0]+dx,pan[1]+dy],zoom:f=>scale*=f});
  point(canvas,'pointerdown',9,200,400,'mouse');point(canvas,'pointermove',9,260,400,'mouse');
  assert.deepEqual(pan,[0,0],'the mouse is left to the game');
  // Looking works on either half of the screen.
  point(canvas,'pointerdown',1,60,300);point(canvas,'pointermove',1,90,288);assert.deepEqual(pan,[30,-12]);
  point(canvas,'pointerdown',2,300,320);
  point(canvas,'pointermove',1,90,228);point(canvas,'pointermove',2,300,260);
  assert.deepEqual(pan,[30,-12]);assert.ok(Math.abs(scale-Math.exp(-.3))<1e-9,'dragging up moves the camera in');
  point(canvas,'pointermove',1,90,328);point(canvas,'pointermove',2,300,360);
  assert.ok(Math.abs(scale-Math.exp(.2))<1e-9,'dragging down pulls it back');
  const before=scale;
  point(canvas,'pointermove',1,40,328);point(canvas,'pointermove',2,350,360);
  assert.equal(scale,before,'spreading the fingers sideways is not a zoom');
  point(canvas,'pointermove',1,40,288);point(canvas,'pointermove',2,350,400);
  assert.ok(Math.abs(scale-before)<1e-9,'fingers moving apart vertically cancel');
  point(canvas,'pointerdown',3,200,600);point(canvas,'pointermove',3,200,500);
  assert.ok(Math.abs(scale-before)<1e-9,'a third finger is ignored');
  // Lifting one finger hands the gesture back to looking, without a jump.
  point(canvas,'pointercancel',2,350,400);point(canvas,'pointermove',1,45,288);
  assert.deepEqual(pan,[35,-12]);assert.equal(motion,null);
  point(canvas,'pointerup',1,45,288);point(canvas,'pointermove',1,145,288);assert.deepEqual(pan,[35,-12]);
  controls.dispose();
});

test('action keys report a press, a timed release or a cancellation, and track their label and availability',()=>{
  const {canvas,point,parts,rootClasses}=phone();
  const log=[];let wet=false,active=true;
  const controls=createTouchInput({canvas,active:()=>active,actions:[
    {id:'jump',label:()=>wet?'Climb out':'Jump',down:()=>log.push('down'),up:ms=>log.push(['up',ms>=0]),cancel:()=>log.push('cancel')},
    {id:'bike',label:'Bicycle',disabled:()=>wet,up:()=>log.push('bike')}
  ]});
  const {layer,keys}=parts(),[jump,bike]=keys;
  assert.deepEqual(keys.map(k=>k.textContent),['Jump','Bicycle']);assert.ok(rootClasses.has('touch-controls'));
  assert.deepEqual(keys.map(k=>k.getAttribute('data-key')),['jump','bike']);
  point(jump,'pointerdown',1,350,400);assert.deepEqual(log,['down']);assert.equal(jump.className,'touch-key is-down');
  point(jump,'pointerdown',2,350,400);assert.deepEqual(log,['down'],'one finger owns a key at a time');
  point(jump,'pointerup',1,350,400);assert.deepEqual(log.at(-1),['up',true]);assert.equal(jump.className,'touch-key');
  point(jump,'lostpointercapture',1,350,400);assert.equal(log.length,2);
  point(jump,'pointerdown',3,350,400);point(jump,'pointercancel',3,350,400);assert.equal(log.at(-1),'cancel');
  // A reset (pause, blur) cancels a held key, so its later release does nothing.
  point(jump,'pointerdown',4,350,400);controls.reset();assert.equal(log.at(-1),'cancel');
  const count=log.length;point(jump,'pointerup',4,350,400);assert.equal(log.length,count);
  point(bike,'pointerdown',5,350,470);point(bike,'pointerup',5,350,470);assert.equal(log.at(-1),'bike');
  wet=true;controls.sync();
  assert.equal(jump.textContent,'Climb out');assert.equal(bike.disabled,true);
  point(bike,'pointerdown',6,350,470);point(bike,'pointerup',6,350,470);assert.equal(log.filter(v=>v==='bike').length,1);
  active=false;controls.sync();assert.equal(layer.hidden,true);assert.equal(rootClasses.has('touch-controls'),false);
  point(jump,'pointerdown',7,350,400);assert.equal(log.filter(v=>v==='down').length,3,'keys are inert off the play screen');
  controls.dispose();
});

test('a key that goes out of use under a finger is let go, and pressing it again does nothing',()=>{
  const {canvas,point,parts}=phone();
  const log=[];let spent=false;
  const controls=createTouchInput({canvas,actions:[
    {id:'jump',label:'Surface',disabled:()=>spent,down:()=>log.push('down'),up:()=>log.push('up'),cancel:()=>log.push('cancel')}
  ]});
  const [jump]=parts().keys;
  point(jump,'pointerdown',1,350,400);assert.equal(jump.hasPointerCapture(1),true);
  spent=true;controls.sync();
  assert.deepEqual(log,['down','cancel'],'the hold ends when the key is disabled');
  assert.equal(jump.disabled,true);assert.equal(jump.className,'touch-key');assert.equal(jump.hasPointerCapture(1),false);
  point(jump,'pointerup',1,350,400);point(jump,'pointerdown',2,350,400);
  assert.equal(log.length,2,'neither the late release nor a new press reaches a disabled key');
  spent=false;controls.sync();point(jump,'pointerdown',3,350,400);point(jump,'pointerup',3,350,400);
  assert.deepEqual(log.slice(2),['down','up']);
  controls.dispose();
});

test('the action keys can sit first in a container of the page’s own, and show, hide and leave with the rest',()=>{
  const {host,canvas,point,Element}=phone({coarse:false});
  const corner=new Element(),card=new Element();corner.append(card);
  corner.prepend=el=>{el.parentElement=corner;corner.children.unshift(el);};
  let active=true,pressed=0;
  const controls=createTouchInput({canvas,active:()=>active,keysHost:corner,actions:[{id:'jump',label:'Jump',down:()=>pressed++}]});
  const layer=host.children.find(el=>el.className==='touch-layer'),[stack]=corner.children;
  assert.equal(stack.className,'touch-actions');assert.equal(corner.children[1],card,'the keys come before the card');
  assert.deepEqual(layer.children.map(el=>el.className),['touch-pad','touch-run'],'only the pad and Run stay in the layer over the view');
  assert.equal(stack.hidden,true,'hidden with the pad until a finger is seen');
  point(canvas,'pointerdown',1,250,300);point(canvas,'pointerup',1,250,300);
  assert.equal(layer.hidden,false);assert.equal(stack.hidden,false);
  const [jump]=stack.children;point(jump,'pointerdown',2,350,400);assert.equal(pressed,1);point(jump,'pointerup',2,350,400);
  active=false;controls.sync();assert.equal(stack.hidden,true);
  controls.dispose();assert.deepEqual(corner.children,[card],'the keys leave the page’s container');
});

test('controls stay hidden for a mouse and appear at the first touch; leaving play releases everything',()=>{
  const {canvas,point,parts,rootClasses}=phone({coarse:false});
  let active=true,motion=null,pan=0;
  const controls=createTouchInput({canvas,active:()=>active,move:(x,y)=>motion=[x,y],look:dx=>pan+=dx});
  const {layer,pad,keys}=parts();
  assert.equal(layer.hidden,true);assert.equal(controls.detected,false);assert.equal(keys.length,0);
  point(canvas,'pointerdown',1,200,300,'mouse');assert.equal(layer.hidden,true);
  point(canvas,'pointerdown',2,200,300);assert.equal(layer.hidden,false);assert.equal(controls.detected,true);
  assert.equal(rootClasses.has('touch-controls'),false,'with no action keys the page keeps its own buttons');
  point(pad,'pointerdown',3,centre[0],centre[1]-reach);assert.ok(motion[1]>.99);
  active=false;controls.sync();
  assert.equal(layer.hidden,true);assert.deepEqual(motion,[0,0]);assert.equal(pad.hasPointerCapture(3),false);
  point(canvas,'pointermove',2,260,300);assert.equal(pan,0);
  point(pad,'pointerdown',4,centre[0],centre[1]-reach);assert.deepEqual(motion,[0,0]);
  active=true;controls.sync();assert.equal(layer.hidden,false);
  point(pad,'pointermove',3,centre[0],centre[1]-reach);assert.deepEqual(motion,[0,0],'a released pointer cannot steer again');
  controls.dispose();
});

test('3D game: the pad walks, the pace key steps through the paces, a drag looks, and Jump and Bicycle act',()=>{
  let hoopOffer=null,hoopsTaken=0;
  const {host,canvas,point,tap,parts}=phone(),game=createGame(scene(canvas),{hoopKey:{label:()=>hoopOffer,press:()=>hoopsTaken++}});
  game.start({x:600,z:-70,yaw:0});
  const {layer,pad,run,keys}=parts(),[jump,bike,hoop,dive]=keys;
  assert.equal(layer.hidden,false);assert.deepEqual(keys.map(k=>k.textContent),['Jump','Bicycle','Hoop','Dive']);
  assert.equal(hoop.disabled,true,'no hoop is on offer away from the start ribbon');
  assert.equal(dive.disabled,true,'the Dive key is offered only to a swimmer');
  point(pad,'pointerdown',1,centre[0],centre[1]-reach);tick(game,60);
  const walked=game.state.z+70;assert.ok(walked>3&&walked<4,'a full push walks at 3.8 m/s');
  assert.equal(run.textContent,'Walk');assert.equal(run.getAttribute('aria-label'),'Pace: Walk. Tap for the next pace');
  assert.equal(run.getAttribute('aria-pressed')??null,null,'the pace key names a pace rather than switching one on');
  tap(run,2);tick(game,60);assert.equal(run.textContent,'Jog');assert.ok(game.state.speed>5.3&&game.state.speed<5.6,'Jog goes at 5.5 m/s');
  // The hoop key takes its label from the hoop-rolling prompt and presses it.
  tap(hoop,20);assert.equal(hoopsTaken,0);hoopOffer='Take hoop';
  game.pause();assert.equal(layer.hidden,true);game.resume();assert.equal(layer.hidden,false);
  assert.equal(hoop.textContent,'Take hoop');assert.equal(hoop.disabled,false);
  tap(hoop,21);assert.equal(hoopsTaken,1);
  point(pad,'pointerdown',3,centre[0],centre[1]-reach);tick(game,60);
  assert.ok(game.state.speed>5.3&&game.state.speed<5.6,'the pace is kept through a pause');
  tap(run,4);tap(run,7);tick(game,60);assert.equal(run.textContent,'Sprint');assert.ok(game.state.speed>9.3);
  tap(run,8);tick(game,60);assert.equal(run.textContent,'Stroll');assert.ok(game.state.speed>1.4&&game.state.speed<1.6,'after Sprint comes Stroll');
  game.setPace(1);tick(game,60);assert.equal(run.textContent,'Walk');assert.ok(game.state.speed>3.5&&game.state.speed<4);
  point(canvas,'pointerdown',5,250,300);point(canvas,'pointermove',5,290,300);point(canvas,'pointerup',5,290,300);
  assert.ok(Math.abs(game.state.yaw+.2)<1e-9);
  point(pad,'pointerup',3,centre[0],centre[1]-reach);tick(game,40);assert.ok(game.state.speed<.1);
  // Jump is a plain tap: it leaves the ground on the press, once, however long the key is held.
  tap(jump,6);assert.ok(game.state.airborne);assert.equal(game.state.vy,jumpSpeed);
  tap(jump,14);assert.equal(game.state.vy,jumpSpeed,'a second tap in the air adds nothing');
  tick(game,80);assert.equal(game.state.airborne,false);
  let peak=0;
  point(jump,'pointerdown',7,350,400);assert.equal(game.state.vy,jumpSpeed,'the press itself jumps');
  for(let i=0;i<120;i++){tick(game,1);peak=Math.max(peak,game.state.y);}
  assert.equal(game.state.airborne,false,'a key held for two seconds has landed again');
  point(jump,'pointerup',7,350,400);assert.equal(game.state.airborne,false,'the release does nothing');
  for(let i=0;i<60;i++){tick(game,1);peak=Math.max(peak,game.state.y);}
  assert.ok(peak>1.2&&peak<1.3,'a held key is one ordinary jump, got '+peak);
  point(jump,'pointerdown',9,350,400);tick(game,80);point(jump,'pointercancel',9,350,400);
  tick(game,2);assert.equal(game.state.airborne,false);
  game.pause();tap(jump,10);assert.equal(game.state.airborne,false,'no jump while paused');game.resume();
  tap(bike,11);
  bike.dispatchEvent(Object.assign(new Event('click'),{detail:0,pointerType:'touch'}));
  tick(game,40);assert.equal(game.state.riding,true);
  tap(bike,12);tick(game,40);assert.equal(game.state.riding,false);
  game.dispose();assert.equal(host.children.includes(layer),false);
});

test('3D game in water: the top key offers Climb out only where a bank is in reach, Surface when under, and is out of use in open water',()=>{
  // Firm ground west of x = 0 and a pool three metres deep east of it, its surface 10 cm below the bank.
  const {canvas,tap,point,parts}=phone();
  const pond={name:'Test pond'},level=-.1,bed=-3;
  const world={...scene(canvas),groundHeight:x=>x<0?0:bed,
    waterSample:(x,z,feet=Infinity)=>x<0?null:{body:pond,surface:level,bed,depth:level-bed,deep:true}};
  const game=createGame(world);
  // Labels are refreshed on a timer in a browser. Here a pause and resume refreshes them.
  const refresh=()=>{game.pause();game.resume();};
  const west=-Math.PI/2,east=Math.PI/2;
  try{
    game.start({x:8,z:0,yaw:west});tick(game,90);
    const [jump,bike,,dive]=parts().keys;
    assert.equal(game.state.swimming,true);assert.equal(game.state.climbOut,false,'eight metres out, no bank is in reach');
    refresh();
    assert.equal(jump.textContent,'Jump');assert.equal(jump.disabled,true,'nothing to jump from and nothing to climb');
    assert.equal(bike.disabled,true);assert.equal(dive.disabled,false);
    game.jump();tick(game,30);assert.equal(game.state.swimming,true,'the jump key does nothing in open water');
    assert.ok(Math.abs(game.state.x-8)<.01);
    // Under water the same key swims up, and holding it brings the swimmer to the surface.
    point(dive,'pointerdown',1,350,500);tick(game,60);point(dive,'pointerup',1,350,500);
    assert.ok(game.state.diveDepth>1.2&&game.state.underwater);
    refresh();assert.equal(jump.textContent,'Surface');assert.equal(jump.disabled,false);
    point(jump,'pointerdown',2,350,400);tick(game,120);
    assert.equal(game.state.diveDepth,0);
    refresh();assert.equal(jump.disabled,true,'at the surface again the key is out of use');
    point(jump,'pointerup',2,350,400);tick(game,30);assert.equal(game.state.diveDepth,0);
    point(dive,'pointerdown',3,350,500);tick(game,50);point(dive,'pointerup',3,350,500);tick(game,10);
    assert.ok(game.state.diveDepth>1.1,'the dive key still dives after the top key was let go for the swimmer');
    // A press of the key is one stroke upward, about a metre. A second finishes the rise from just under the surface.
    const deep=game.state.diveDepth;
    game.jump();tick(game,60);assert.ok(Math.abs(deep-game.state.diveDepth-.95)<.05&&game.state.diveDepth>0);
    game.jump();tick(game,60);assert.equal(game.state.diveDepth,0,'a swimmer just under the surface can still come up');
    // A metre off the bank and facing it, the key offers the climb and makes it.
    game.teleport(1,0,west);tick(game,30);
    assert.equal(game.state.swimming,true);assert.equal(game.state.climbOut,true);
    refresh();assert.equal(jump.textContent,'Climb out');assert.equal(jump.disabled,false);
    tap(jump,4);tick(game,5);
    assert.equal(game.state.move,'ground');assert.ok(game.state.x<0&&Math.abs(game.state.y)<.01,'the swimmer stands on the bank');
    refresh();assert.equal(jump.textContent,'Jump');assert.equal(jump.disabled,false);
    // Facing away from the same bank there is nothing ahead to climb.
    game.teleport(1,0,east);tick(game,30);
    assert.equal(game.state.swimming,true);assert.equal(game.state.climbOut,false);
    refresh();assert.equal(jump.textContent,'Jump');assert.equal(jump.disabled,true);
  }finally{game.dispose();}
});

test('3D bike pedals straight, steers progressively and brakes on the pad while a second finger orbits',()=>{
  const {host,canvas,point,tap,parts}=phone(),world=scene(canvas),game=createGame(world);
  game.start({x:600,z:-70,yaw:0});
  const {pad,keys}=parts(host);
  // Look away from the current character heading before calling the bike.
  point(canvas,'pointerdown',9,290,380);point(canvas,'pointermove',9,280,380);point(canvas,'pointerup',9,280,380);
  const bearing=game.state.yaw;
  tap(keys[1],8);tick(game,40);assert.equal(game.state.riding,true);
  assert.ok(Math.abs(game.state.facing-bearing)<.01);
  const start=game.state;
  point(pad,'pointerdown',2,centre[0],centre[1]);point(pad,'pointermove',2,centre[0]+3,centre[1]-54);
  tick(game,125);const straight=game.state;
  assert.ok(Math.hypot(straight.x-start.x,straight.z-start.z)>4);
  assert.ok(Math.abs(straight.facing-bearing)<.01,'tiny thumb drift must keep straight handlebars');
  point(canvas,'pointerdown',7,310,400);point(canvas,'pointermove',7,340,388);
  assert.ok(Math.abs(game.state.yaw-bearing)>.05);
  point(pad,'pointermove',2,centre[0]+24,centre[1]-49);tick(game,30);const curve=game.state;
  assert.ok(curve.facing<straight.facing-.025 && curve.facing>straight.facing-.45,'partial deflection steers smoothly');
  assert.ok(curve.speed>=straight.speed);point(canvas,'pointercancel',7,340,388);
  point(pad,'pointermove',2,centre[0],centre[1]+52);tick(game,22);
  assert.ok(game.state.speed<curve.speed-1);
  point(pad,'pointerup',2,centre[0],centre[1]+52);
  game.dispose();
});

test('2D map: a touch jump lands, and the movement pad can steer a bike',()=>{
  const {host,point,tap,parts,rootClasses}=phone(),{game,world}=createMapGame(host,emptyMap);
  game.start({x:0,z:0,yaw:0});
  const canvas=host.children[0],{layer,pad,keys}=parts(host);
  assert.equal(layer.hidden,false);
  assert.deepEqual(keys.map(key=>key.textContent),['Jump','Bicycle']);
  assert.ok(rootClasses.has('touch-controls'));
  tap(keys[0],1);tick(game,20);
  assert.ok(game.state.airborne&&game.state.y>1.2);
  tap(keys[0],2);tick(game,40);
  assert.equal(game.state.airborne,false,'tapping again in air still lands');
  // The Bicycle key mounts and dismounts, as the page's own button does for a mouse.
  tap(keys[1],5);assert.equal(game.state.riding,true);
  game.pause();game.resume();assert.equal(keys[1].textContent,'Dismount');
  tap(keys[1],6);assert.equal(game.state.riding,false);
  game.toggleBike();
  point(pad,'pointerdown',1,centre[0]+1,centre[1]-45);
  tick(game,100);assert.ok(game.state.z>2);assert.ok(Math.abs(game.state.x)<.01);
  point(canvas,'pointerdown',2,290,390);point(canvas,'pointermove',2,320,390);
  assert.ok(Math.abs(game.state.yaw)>.1);
  point(canvas,'pointerdown',3,349,390);point(canvas,'pointermove',3,349,430);point(canvas,'pointermove',2,320,430);
  point(canvas,'pointerup',3,349,430);point(canvas,'pointerup',2,320,430);
  const old=game.state;point(pad,'pointermove',1,centre[0]+23,centre[1]-43);tick(game,45);
  assert.ok(game.state.x<old.x && game.state.z>old.z);
  window.dispatchEvent(new Event('blur'));
  const facing=game.state.facing;tick(game,12);assert.equal(game.state.facing,facing);
  world.render();game.dispose();
});

for(const input of ['keyboard','touch']){
  test('Canvas hoop race finishes and replays with '+input,()=>{
    const {host,parts,point}=phone({coarse:input==='touch'});
    const {game,world}=createMapGame(host,geo);
    const race=createHoopRolling({container:host,geo,game,world});
    const prompt=host.children.find(el=>el.className==='hoop-prompt');
    const result=host.children.find(el=>el.className==='hoop-result');
    const key=(type,code)=>window.dispatchEvent(Object.assign(new Event(type),{code}));
    const take=()=>input==='touch'?prompt.onclick():key('keydown','Enter');
    const {course,run}=race;
    game.start(course.approach);race.goToStart();take();
    assert.equal(run.phase,'ready');
    const pad=parts().pad;
    const frame=1/30;
    let previousTurn=null;
    if(input==='touch')point(pad,'pointerdown',7,...centre);
    else key('keydown','ArrowUp');
    for(let i=0;i<120/frame&&run.phase!=='done';i++){
      const {x,z,yaw}=game.state;
      const aim=course.at(course.locate(x,z).s+3);
      const direction=Math.atan2(aim.x-x,aim.z-z)-yaw;
      if(input==='touch'){
        point(pad,'pointermove',7,centre[0]-50*Math.sin(direction),centre[1]-50*Math.cos(direction));
      }else{
        const error=Math.atan2(Math.sin(direction),Math.cos(direction));
        const turn=Math.abs(error)<.03?null:error>0?'KeyQ':'KeyE';
        if(turn!==previousTurn){
          if(previousTurn)key('keyup',previousTurn);
          if(turn)key('keydown',turn);
          previousTurn=turn;
        }
      }
      game.update(frame);race.update(frame);
    }
    assert.equal(run.phase,'done');
    assert.equal(result.hidden,false);
    assert.ok(run.time>0);assert.equal(result.children[1].textContent,clockText(run.time));
    result.children.find(el=>el.textContent==='Roll again').onclick();
    assert.equal(result.hidden,true);assert.equal(run.phase,'idle');
    take();assert.equal(run.phase,'ready');assert.equal(run.time,0);
    race.dispose();game.dispose();
  });
}

test('number keys choose a pace in 3D and on the map; Shift goes one pace faster; the bicycle follows the pace',()=>{
  const key=(type,code)=>window.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}));
  const {host,canvas,point,parts}=phone({coarse:false}),game=createGame(scene(canvas),{});
  game.start({x:600,z:-70,yaw:0});
  const pace=()=>game.state.pace;
  const walkFor=frames=>{key('keydown','KeyW');tick(game,frames);const speed=game.state.speed;key('keyup','KeyW');tick(game,30);return speed;};
  assert.equal(pace(),'walk');assert.ok(Math.abs(walkFor(60)-3.8)<.1,'Walk is the pace the campus has always had');
  key('keydown','Digit1');key('keyup','Digit1');assert.equal(pace(),'stroll');assert.ok(Math.abs(walkFor(60)-1.5)<.1);
  key('keydown','ShiftLeft');assert.ok(Math.abs(walkFor(60)-3.8)<.1,'Shift takes a stroll up one pace, to a walk');key('keyup','ShiftLeft');
  key('keydown','Digit4');key('keyup','Digit4');assert.equal(pace(),'run');
  key('keydown','ShiftLeft');assert.ok(Math.abs(walkFor(60)-9.5)<.1,'and a run to a sprint');key('keyup','ShiftLeft');
  key('keydown','Digit5');key('keyup','Digit5');assert.equal(pace(),'sprint');assert.ok(Math.abs(walkFor(60)-9.5)<.1);
  key('keydown','ShiftLeft');assert.ok(Math.abs(walkFor(60)-9.5)<.1,'Sprint is the top');key('keyup','ShiftLeft');
  key('keydown','Digit3');key('keyup','Digit3');assert.equal(pace(),'jog');assert.ok(Math.abs(walkFor(60)-5.5)<.1);
  key('keydown','Digit9');key('keyup','Digit9');assert.equal(pace(),'jog','only 1 to 5 are paces');
  // A number key the visitor has given to an action does that action instead.
  assert.ok(game.setBinding('wave','Digit2'));
  key('keydown','Digit2');key('keyup','Digit2');assert.equal(pace(),'jog');assert.ok(game.waving);
  game.resetMovementSettings();
  // On the bicycle the pace sets the top speed.
  game.toggleBike();
  const ride=frames=>{key('keydown','KeyW');tick(game,frames);const speed=game.state.speed;key('keyup','KeyW');key('keydown','KeyS');tick(game,120);key('keyup','KeyS');return speed;};
  key('keydown','Digit1');key('keyup','Digit1');const easy=ride(300);
  key('keydown','Digit5');key('keyup','Digit5');const fast=ride(300);
  assert.ok(Math.abs(easy-4.2)<.15&&Math.abs(fast-12)<.15,'a stroll rolls at 4.2 m/s and a sprint at 12: '+easy.toFixed(2)+', '+fast.toFixed(2));
  game.toggleBike();game.setPace(1);game.dispose();
  // The map's explorer takes the same keys.
  const mapHost=phone({coarse:false}).host,{game:map}=createMapGame(mapHost,emptyMap);
  map.start({x:0,z:0,yaw:0});
  key('keydown','Digit4');key('keyup','Digit4');assert.equal(map.state.pace,'run');
  key('keydown','KeyW');tick(map,60);assert.ok(Math.abs(map.state.speed-7.2)<.2);key('keyup','KeyW');
  map.setPace(1);map.dispose();
});
