import {createCharacterPreview} from './character-preview.js';
import {createGreenDrive} from './green-drive.js';
import {followCameraHeight} from './camera-height.js';
import * as THREE from './vendor/three.module.min.js';
import {nearbySeat,seatCameraFits} from './bench-action.js';
import {createExplorer} from './explorer.js';
import {saveOutfit} from './explorer-outfit.js';
import {createTouchInput} from './touch-input.js';
import {bikeControls} from './bike-input.js';
import {bikeTop,defaultPace,fastStroke,footSpeed,loadPace,nextPace,paceForKey,paces,savePace} from './pace.js';
import {createParkour} from './parkour.js';
import {jumpSpeed,jumpGravity} from './jump-physics.js';
import {createWaterState,waterSpeed,headUnder} from './swimming.js';
import {createWaterTrail} from './water-trail.js';
import {createUnderwater} from './underwater.js';
import {loadMovementSettings, saveMovementSettings, movementDefaults, assignBinding} from './movement-settings.js';

const clamp = THREE.MathUtils.clamp;
const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const arrowKeys = {forward:'ArrowUp', back:'ArrowDown', left:'ArrowLeft', right:'ArrowRight'};
const normalKey = code => code === 'ShiftRight' ? 'ShiftLeft' : code;

// Camera views: vertical field of view in degrees, and metres the camera trails the walker.
// In the close views the field of view widens by up to `widen` degrees with speed, so a sprint
// reads as faster than a jog; the walk view also draws back up to `drawBack` metres.
const views = {
  walk: {degrees:62, trail:3.4, widen:8, drawBack:.4},
  lawn: {degrees:45, trail:7.5},
  tower: {degrees:24, trail:16},
  'first-person': {degrees:76, trail:0, widen:6}
};
// The view starts to widen above a walk and is widest at a sprint on foot.
const calmSpeed = paces[defaultPace].foot, fullSpeed = paces.at(-1).foot;
// The most a walker or rider moves between two collision checks. A long frame at a sprint or on
// the bicycle is split into steps this short, so no wall or railing is passed through between checks.
const longestStep = .35;
const cameraModes = Object.keys(views);
function readCameraMode() {
  try {
    const mode = localStorage.getItem('wellesley.camera');
    if (cameraModes.includes(mode)) return mode;
  } catch {}
  return cameraModes[0];
}
function remember(key, value) {
  try { localStorage.setItem(key,value); } catch {}
}

export function createGame(world, {onState, onBikeChange, onPause, onWave, canSit, hoopKey, keysHost} = {}) {
  const {camera, renderer, groundHeight} = world;
  const canvas = renderer.domElement;
  const parkour = createParkour(world);
  const greenDrive = createGreenDrive(world.geo?.paths??[],world.landHeight??groundHeight,groundHeight);
  const settings = loadMovementSettings();
  const waterState=createWaterState(),waterTrail=createWaterTrail(world.scene);
  const waterAt=world.waterSample??(()=>null);
  const calm=globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)');
  const underwater=createUnderwater(world,{reducedMotion:()=>Boolean(calm?.matches)});
  const pos = new THREE.Vector3(), velocity = new THREE.Vector3();
  let roofContact = false;
  // On open ground the wheels sample many tyre contacts per frame. Roof queries
  // are only necessary once the rider is actually above the terrain surface.
  const rideHeight = (x,z,ref=pos.y) => roofContact||world.bridgeHeight?.(x,z)!=null ? parkour.support(x,z,ref) : groundHeight(x,z);
  const shoeHeight = (x,z,ref)=>{
    const deck=world.bridgeHeight?.(x,z);
    if(deck==null)return roofContact?parkour.support(x,z,ref):groundHeight(x,z);
    const underExplorer=world.bridgeHeight(pos.x,pos.z);
    // Body collision still limits stepping up onto a deck from below. When
    // already on its grade, the trailing boot can reach back uphill beyond
    // one step of the body without crossing under the deck.
    if(underExplorer!=null&&Math.abs(underExplorer-ref)<.09)return Math.max(deck,groundHeight(x,z));
    return parkour.support(x,z,ref);
  };
  const avatar = createExplorer({scene:world.scene,ground:rideHeight,footing:shoeHeight,spotFree:(x,z)=>!waterAt(x,z,pos.y)&&parkour.canOccupy(x,z,pos.y)});
  const proposed = new THREE.Vector3(), previous = new THREE.Vector3(), frameStart = new THREE.Vector3();
  const eye = new THREE.Vector3(), target = new THREE.Vector3();
  const cameraFloor={y:0,velocity:0};
  const held = new Set();
  const abort = new AbortController();
  const signal = abort.signal;
  let celebrating=false;
  let screen = 'title', facing = Math.PI, yaw = Math.PI;
  let cameraMode = readCameraMode(), zoom = 1;
  let pitch = 0.18, touchRight = 0, touchForward = 0;
  let touchRun = false, airborne = false, jumpVelocity = 0, frameElapsed = 0, pace = loadPace();
  let lastReport = -1, dragId = null, lastX = 0, lastY = 0, manualOrbit = 0;
  let lastRiding = false, launched = false;
  // How far the view has widened with speed, from 0 to 1. It stays 0 under reduced motion.
  let hurry = 0;
  // Diving: the drop key or the Dive touch key swims down, the jump key swims back up.
  // A tap or a keyboard press of a touch key counts as one short stroke.
  let touchDive = false, touchRise = false, diveStroke = 0, riseStroke = 0, cameraUnder = false;
  const headIsUnder = () => waterState.swimming && waterState.under > headUnder;
  // The low deck or firm shore within reach ahead of a swimmer at the surface, or null. The jump key climbs
  // out onto it. Open water has none: the way out there is to swim to the shallows and wade.
  const shore = new THREE.Vector3();
  function landing() {
    if(!waterState.swimming||waterState.under>.25)return null;
    const surface=waterState.water.surface;
    for(let d=.35;d<=1.75;d+=.2){
      const x=pos.x+Math.sin(facing)*d,z=pos.z+Math.cos(facing)*d;
      const y=parkour.support(x,z,surface+.8);
      if(y<surface-.3||y>surface+.82||!parkour.canOccupy(x,z,y)||waterAt(x,z,y)?.depth>.32)continue;
      return shore.set(x,y,z);
    }
    return null;
  }
  const pressed = action => held.has(settings.bindings[action]) || held.has(arrowKeys[action]);
  function look(dx,dy) {
    yaw -= dx*.005;
    pitch = clamp(pitch+dy*.004,-.95,1.12);
    manualOrbit=1.8;
  }
  const touch=createTouchInput({
    canvas,signal,keysHost,active:()=>screen==='play',
    move(right,forward){touchRight=right;touchForward=forward;},
    sprint(on){touchRun=on;},look,
    pace:{label:()=>paces[pace].name,next(){setPace(nextPace(pace));}},
    zoom(factor){zoom=clamp(zoom*factor,.48,2.1);},
    actions:[
      // In the water the key names what it will do, and is out of use where it can do nothing.
      {id:'jump',label:()=>landing()?'Climb out':waterState.swimming&&waterState.under>0?'Surface':'Jump',
        disabled:()=>waterState.swimming&&!(waterState.under>0)&&!landing(),
        down(){touchRise=waterState.under>0&&!landing();jump();},up(){touchRise=false;},cancel(){touchRise=false;}},
      {id:'bike',label:()=>avatar.riding?'Dismount':'Bicycle',disabled:()=>waterState.swimming||waterState.wading,up(){toggleBike();}}
      ,{id:'hoop',label:()=>hoopKey?.label()??'Hoop',disabled:()=>!hoopKey?.label(),up(){hoopKey?.press();}}
      ,{id:'dive',label:'Dive',disabled:()=>!waterState.swimming,
        down(){touchDive=true;diveStroke=.5;},up(){touchDive=false;},cancel(){touchDive=false;}}
    ]
  });
  // Choose one of the five paces; the choice is kept for the next visit.
  function setPace(next) {
    if (!paces[next] || next === pace) return Boolean(paces[next]);
    pace = next; savePace(pace); touch.sync(); notify();
    return true;
  }
  function refreshVisibility() {
    const hide = screen === 'title';
    avatar.show(!hide && cameraMode !== 'first-person', !hide);
    touch.sync();
  }
  // Whether the run key (Shift) or the touch pad's sprint was held on the last frame.
  let holdingRun = false,seat=null;
  function freeApproach(x,z,level) {
    const y=parkour.support(x,z,level);
    return Math.abs(y-level)<.58&&!waterAt(x,z,y)&&parkour.canOccupy(x,z,y);
  }
  function seatOption() {
    if(screen!=='play'||seat||celebrating||avatar.riding||airborne||parkour.mode!=='air'||
      waterState.swimming||waterState.wading||canSit?.()===false)return null;
    return nearbySeat(world.benches??[],pos,freeApproach,world.historicalWhitinHouse);
  }
  function stand(){
    if(!seat)return;
    const {exit:[x,z],bench}=seat;
    seat=null;
    pos.set(x,parkour.support(x,z,bench.y),z);
    previous.copy(pos);
  }
  function frameSeat(mode){
    // First person looks out from the seat. In follow view leave room
    // to see the sitter in profile. The porch opens only to the front.
    const porch=seat.bench.kind==='porch';
    yaw=facing+(mode==='first-person'?0:porch?Math.PI+.26:2.12);
    pitch=mode==='first-person'?.06:porch?-.04:.25;
  }
  function toggleSeat(){
    if(screen!=='play'||celebrating)return false;
    if(seat)stand();
    else{
      const option=seatOption();
      if(!option)return false;
      seat=option;
      const {x,z,bench}=seat;
      pos.set(x,bench.y,z);previous.copy(pos);
      facing=bench.angle;
      frameSeat(cameraMode);
      velocity.set(0,0,0);jumpVelocity=hurry=0;
    }
    resetInput();moveCamera(true,0);notify();
    return true;
  }
  function currentState() {
    return {x:pos.x, y:pos.y, z:pos.z, yaw, facing, pitch, seated:!!seat,bench:seat?.bench,sitKey:settings.bindings.sit, riding:avatar.riding, active:screen === 'play',celebrating,
      swimming:waterState.swimming,wading:waterState.wading,waterName:waterState.water?.body.name||undefined,
      climbOut:Boolean(landing()),
      underwater:headIsUnder(),diveDepth:waterState.under,waterDepth:waterState.water?.depth,
      move:seat?'sit':waterState.swimming?'swim':waterState.wading?'wade':avatar.riding?'ride':airborne?'air':'ground',
      touchInput:touch.detected, airborne, traversal:parkour.mode, speed:avatar.riding ? avatar.speed : Math.hypot(velocity.x,velocity.z),
      vy:jumpVelocity, outfit:avatar.outfit, cameraMode, pace:paces[pace].id, holdingRun};
  }
  function notify() {
    if (lastRiding !== avatar.riding) {
      lastRiding = avatar.riding;
      onBikeChange?.(lastRiding);
    }
    onState?.(currentState());
    lastReport = frameElapsed;
  }
  function resetInput() {
    held.clear();
    dragId = null;
    touchRun = touchDive = touchRise = false; diveStroke = riseStroke = 0;
    touch.reset();touchRight=touchForward=0;
  }
  function setScreen(next) {
    if(next==='title')stand();
    screen = next;
    resetInput();
    refreshVisibility();
    notify();
  }
  function moveCamera(snap, dt) {
    // The view follows the head through the surface in one cut, so the water's
    // skin never slices the picture. A small margin keeps it from flickering.
    const surface=waterState.water?.surface??-Infinity, wasUnder=cameraUnder;
    cameraUnder=waterState.swimming&&waterState.under>headUnder-(cameraUnder?.2:0);
    if(cameraUnder!==wasUnder)snap=true;
    const freeVertical=airborne||waterState.swimming||parkour.mode==='ledge'||parkour.mode==='climb';
    const floorShift=followCameraHeight(cameraFloor,pos.y,freeVertical?pos.y-previous.y:0,dt,snap);
    const view = views[cameraMode], degrees = view.degrees + (view.widen ?? 0)*hurry;
    if (Math.abs(camera.fov-degrees)>0.02) {
      camera.fov = degrees;
      camera.updateProjectionMatrix();
    }
    if (cameraMode === 'first-person') {
      const headHeight = seat ? seat.bench.height+.80 : avatar.riding ? 1.65 : 1.58;
      const head=cameraFloor.y+headHeight;
      camera.position.set(pos.x, cameraUnder?Math.min(head,surface-.3):Math.max(head,surface+.17),pos.z);
      camera.lookAt(target.set(pos.x + Math.sin(yaw)*Math.cos(pitch), camera.position.y-Math.sin(pitch), pos.z+Math.cos(yaw)*Math.cos(pitch)));
      return;
    }
    const back = ((seat&&cameraMode==='walk'?2.85:view.trail) + (view.drawBack ?? 0)*hurry) * zoom + (avatar.riding ? 0.9 : 0);
    // A camera outside the porch can only look in through its open side.
    const porchView=seat?.bench.kind==='porch';
    const bearing=porchView?facing+Math.PI+clamp(angleDelta(facing+Math.PI,yaw),-.52,.74):yaw;
    const tilt=porchView?clamp(pitch,-.20,.08):seat?.bench.access?Math.max(.16,pitch):pitch;
    const dx = -Math.sin(bearing) * Math.cos(tilt);
    const dz = -Math.cos(bearing) * Math.cos(tilt);
    target.set(pos.x, cameraFloor.y + (seat ? seat.bench.height+.57 : 1.3), pos.z);
    // Keep the view on the player's side of a wall when backing up against it.
    let arm = back;
    for (let i = 0.5; i < back; i += 0.55) {
      const x=pos.x + dx*i, z=pos.z + dz*i, y=target.y+Math.sin(tilt)*i;
      // Under water the view also stops short of a bank too shallow to hold it.
      if ((!parkour.canOccupy(x,z,y) && !greenDrive.cameraFits(x,z,y) && !(seat&&seatCameraFits(seat.bench,x,z,y))) || (cameraUnder && parkour.support(x,z,Math.max(y,target.y))+.45>surface-.3)) {
        arm = Math.max(0.35, i-0.45);
        break;
      }
    }
    eye.set(pos.x + dx*arm, target.y + Math.sin(tilt)*arm, pos.z + dz*arm);
    eye.y = Math.max(eye.y, parkour.support(eye.x,eye.z,Math.max(eye.y,target.y)) + 0.45);
    if (cameraUnder) eye.y = Math.min(eye.y, Math.max(surface-.3, parkour.support(eye.x,eye.z,eye.y)+.1));
    if (snap) camera.position.copy(eye);
    else {
      // Translate the eye and its aim together. Lagging only the eye makes
      // the horizon nod at every tread, even on a perfectly straight flight.
      camera.position.y+=floorShift;
      camera.position.lerp(eye,blend(19,dt));
    }
    if(cameraUnder&&eye.y<=surface-.3)camera.position.y=Math.min(camera.position.y,surface-.3);
    else if(waterState.water){
      const under=waterAt(camera.position.x,camera.position.z,camera.position.y);
      if(under)camera.position.y=Math.max(camera.position.y,under.surface+.17);
    }
    camera.lookAt(target);
  }
  function teleport(x, z, bearing, angle = 0.18, avatarFacing) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    seat=null;
    const spawn = world.findSpawn ? world.findSpawn(x,z) : {x,z};
    pos.set(spawn.x, Math.max(groundHeight(spawn.x,spawn.z),world.bridgeHeight?.(spawn.x,spawn.z)??-Infinity),spawn.z);
    waterState.reset();waterTrail.reset();
    const offset = Math.hypot(x-pos.x,z-pos.z);
    yaw = bearing ?? (offset > 2 ? Math.atan2(x-pos.x,z-pos.z) : Math.PI);
    facing = avatarFacing ?? yaw;
    pitch = clamp(angle,-.95,1.12);
    resetInput();
    velocity.set(0,0,0);
    jumpVelocity = 0; hurry = 0;
    airborne = launched = false;
    roofContact = false; parkour.reset();
    avatar.place(pos, facing);
    moveCamera(true,0);
    notify();
    return true;
  }
  function setCamera(mode,{persist=true}={}) {
    if (!cameraModes.includes(mode)) return false;
    if(seat&&(mode==='first-person'||cameraMode==='first-person'))frameSeat(mode);
    cameraMode = mode;
    zoom = 1;
    if(persist)remember('wellesley.camera', mode);
    refreshVisibility();
    if (screen !== 'title') moveCamera(true,0);
    notify();
    return true;
  }
  function setAppearance(changes = {}) {
    const outfit = avatar.wear(saveOutfit(changes,avatar.outfit));
    notify();
    return outfit;
  }
  function toggleBike() {
    if (screen !== 'play' || airborne || waterState.swimming || waterState.wading) return;
    stand();
    if (!avatar.riding) {
      // The bicycle is wheeled out facing the current view. Looking around on foot
      // before mounting never reverses the meaning of the first forward pedal stroke.
      facing=yaw;
      avatar.mount(pos,facing);
    } else {
      avatar.dismount(pos);
    }
    notify();
  }
  function dropLedge() {
    if (screen !== 'play' || !parkour.drop(velocity)) return false;
    airborne = launched = true;
    jumpVelocity = velocity.y;
    notify(); return true;
  }
  // A wave lasts two seconds. onWave decides whether it may start (the room takes one every two
  // seconds) and passes it on to the others; with no room the explorer simply waves.
  let waveLeft=0;
  function wave() {
    if (screen!=='play' || waveLeft>0 || onWave?.()===false) return false;
    waveLeft=2;return true;
  }
  function jump() {
    if (screen !== 'play') return;
    stand();
    if(waterState.swimming){
      // Space/tap can pull the swimmer onto a low deck or a firm shore ahead.
      const out=landing();
      if(out){
        pos.copy(out);velocity.set(0,0,0);jumpVelocity=0;airborne=launched=false;
        waterState.reset();notify();
      }
      // Below the surface the same key swims up instead.
      else if(waterState.under>0)riseStroke=.5;
      return;
    }
    if (parkour.jump(pos,velocity)) {
      jumpVelocity = velocity.y;
      airborne = launched = true;
      notify(); return;
    }
    if (parkour.mode!=='air') return;
    if (avatar.riding) avatar.hop();
    else if (!airborne) {
      jumpVelocity = jumpSpeed;
      airborne = true;
      notify();
    }
  }
  function getMovementSettings() {
    return {bindings:{...settings.bindings},abilities:{...settings.abilities}};
  }
  function setBinding(action,code) {
    if (!assignBinding(settings,action,normalKey(code))) return false;
    resetInput();saveMovementSettings(settings);return true;
  }
  function setAbility(action,enabled) {
    if (!Object.hasOwn(settings.abilities,action) || typeof enabled!=='boolean') return false;
    settings.abilities[action]=enabled;
    if (!enabled && action==='ledge' && parkour.mode!=='air') {
      parkour.drop(velocity);jumpVelocity=velocity.y;airborne=true;launched=true;
    }
    saveMovementSettings(settings); notify();return true;
  }
  function resetMovementSettings() {
    Object.assign(settings.bindings,movementDefaults.bindings);
    Object.assign(settings.abilities,movementDefaults.abilities);
    resetInput();saveMovementSettings(settings);notify();
  }
  window.addEventListener('keydown', e => {
    if (screen !== 'play' || celebrating || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target?.matches?.('input, textarea, select, [contenteditable=true]')) return;
    // A window left open over a running walk (Sound) keeps its own keys: Escape closes it.
    if (e.defaultPrevented || e.target?.closest?.('dialog') || document.querySelector?.('dialog[open], #hudOptions[open]')) return;
    if (e.code === 'Space' && e.target?.closest?.('button,a,summary') && e.target.matches(':focus-visible')) return;
    const code=normalKey(e.code), b=settings.bindings;
    const chosen=paceForKey(code,b);
    if (chosen!==null) {e.preventDefault();if(!e.repeat)setPace(chosen);return;}
    if (code!=='Escape' && !Object.values(b).includes(code) && !Object.values(arrowKeys).includes(code)) return;
    e.preventDefault();
    if(seat&&e.repeat&&!held.has(code))return;
    held.add(code);
    if (e.repeat) return;
    if (code === 'Escape') {setScreen('pause'); onPause?.(); return;}
    if (code===b.jump) jump();
    if (code===b.bike) toggleBike();
    if (code===b.drop) dropLedge();
    if (code===b.wave) wave();
    if (code===b.sit) toggleSeat();
    if (code===b.view) setCamera(cameraModes[(cameraModes.indexOf(cameraMode)+1)%cameraModes.length]);
  },{signal});
  window.addEventListener('keyup', e => {held.delete(normalKey(e.code));},{signal});
  window.addEventListener('blur', resetInput, {signal});
  document.addEventListener('visibilitychange', () => {if (document.hidden) resetInput();}, {signal});
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', e => {
    if (['touch','pen'].includes(e.pointerType) || screen !== 'play' || dragId !== null || (e.button !== 0 && e.button !== 2)) return;
    e.preventDefault();
    dragId = e.pointerId;
    lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(dragId);
  },{signal});
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== dragId || screen !== 'play') return;
    look(e.clientX-lastX,e.clientY-lastY);
    lastX=e.clientX;lastY=e.clientY;
  },{signal});
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    canvas.addEventListener(type, e => {if (e.pointerId === dragId) dragId = null;}, {signal});
  }
  canvas.addEventListener('contextmenu', e => e.preventDefault(),{signal});
  canvas.addEventListener('wheel', e => {
    if (screen !== 'play') return;
    e.preventDefault();
    zoom = clamp(zoom * Math.exp(e.deltaY*(e.deltaMode === 1 ? 0.04 : 0.0012)), 0.48, 2.1);
  },{passive:false,signal});

  function update(delta, elapsed) {
    if (screen === 'title') {underwater.surface(); world.titleView(elapsed); return;}
    if (screen !== 'play') return;
    if(celebrating)return;
    const dt = Math.min(Math.max(0,delta),0.06);
    frameElapsed += dt;
    const forward = touchForward + Number(pressed('forward')) - Number(pressed('back'));
    const right = touchRight + Number(pressed('right')) - Number(pressed('left'));
    if (parkour.mode==='ledge' && touchForward<-.65) dropLedge();
    const padSprint = touchRun;
    const sprint = padSprint || pressed('run');
    holdingRun = sprint;
    const turn = Number(pressed('lookLeft')) - Number(pressed('lookRight'));
    if (turn) {yaw += turn * dt * 1.65; manualOrbit = 1.8;}
    manualOrbit = Math.max(0,manualOrbit-dt);
    // The fastest the walker or rider could go this frame: as fast as now, or the pace's top if steering.
    const top = forward||right ? (avatar.riding ? bikeTop : footSpeed)(pace,sprint) : 0;
    const most = Math.max(top, avatar.riding ? Math.abs(avatar.speed) : Math.hypot(velocity.x,velocity.z));
    const steps = Math.max(1,Math.ceil(most*dt/longestStep));
    if(seat&&(forward||right)){stand();notify();}
    frameStart.copy(pos);
    if(!seat)for (let i=0; i<steps; i++) move(dt/steps,forward,right,sprint);
    // The camera follows the whole frame's climb or fall, not only the last step's.
    previous.copy(frameStart);
    const speed=Math.hypot(velocity.x,velocity.z);
    // The view widens smoothly with speed, and under reduced motion not at all.
    const moving=avatar.riding?Math.abs(avatar.speed):speed;
    hurry=calm?.matches?0:hurry+(clamp((moving-calmSpeed)/(fullSpeed-calmSpeed),0,1)-hurry)*blend(4,dt);
    waveLeft=Math.max(0,waveLeft-dt);
    avatar.animate(dt,{pos,facing,seated:!!seat,seatHeight:seat?.bench.height,table:seat?.bench.kind==='picnic',speed,vy:jumpVelocity,airborne,hold:parkour.mode,amount:parkour.progress||0,
      swimming:waterState.swimming,wading:waterState.wading,depth:waterState.water?.depth,calm:Boolean(calm?.matches),
      wave:waveLeft>0?1-waveLeft/2:undefined});
    waterTrail.update(pos,facing,speed,waterState,dt);
    moveCamera(false,dt);
    underwater.update(elapsed);
    if (frameElapsed-lastReport > 0.12 || lastRiding !== avatar.riding) notify();
  }
  // One step of walking, riding, swimming or climbing, with its collisions.
  function move(dt,forward,right,sprint) {
    previous.copy(pos);
    if (avatar.riding) {
      avatar.pedal(dt,pos,{...bikeControls(right,forward,sprint),top:bikeTop(pace,sprint)});
      facing = avatar.heading;
      if (!manualOrbit && avatar.speed > 0.3) yaw += angleDelta(yaw,facing)*blend(3.2,dt);
    } else if (launched) {
      // Off a ledge the push away from the wall carries, with a little steering.
      velocity.x += ((forward*Math.sin(yaw)-right*Math.cos(yaw))*5 - 0.18*velocity.x)*dt;
      velocity.z += ((forward*Math.cos(yaw)+right*Math.sin(yaw))*5 - 0.18*velocity.z)*dt;
      pos.x += velocity.x*dt;
      pos.z += velocity.z*dt;
    } else {
      const magnitude = Math.max(1,Math.hypot(right,forward));
      const wet=waterState.swimming||waterState.wading;
      const speed = (wet ? waterSpeed(waterState,fastStroke(pace,sprint)) : footSpeed(pace,sprint)) / magnitude;
      const vx = (forward*Math.sin(yaw) - right*Math.cos(yaw))*speed;
      const vz = (forward*Math.cos(yaw) + right*Math.sin(yaw))*speed;
      const acceleration=blend(waterState.swimming?2.6:13,dt);
      velocity.x = THREE.MathUtils.lerp(velocity.x,vx,acceleration);
      velocity.z = THREE.MathUtils.lerp(velocity.z,vz,acceleration);
      pos.x += velocity.x*dt;
      pos.z += velocity.z*dt;
    }
    proposed.copy(pos);
    const oldMode=parkour.mode;
    velocity.y=jumpVelocity;
    const attached=!avatar.riding && !waterState.swimming && parkour.update(pos,previous,velocity,dt,{
      airborne,ledge:settings.abilities.ledge,
      forwardX:Math.sin(yaw),forwardZ:Math.cos(yaw),
      approachX:forward*Math.sin(yaw)-right*Math.cos(yaw),approachZ:forward*Math.cos(yaw)+right*Math.sin(yaw)
    });
    if (!attached && oldMode!=='air' && parkour.mode==='air') {
      jumpVelocity=velocity.y; airborne=launched=true;
    }
    if (attached) {
      jumpVelocity=velocity.y;
      airborne=parkour.mode!=='air' || pos.y>parkour.support(pos.x,pos.z,pos.y)+.08;
      if(!airborne)launched=false;
    } else {
      // Reject a facade until the feet are above its roof. Resolve axes separately so
      // walking parallel to an irregular building still slides along the wall.
      // A rail can be clear at the old elevation but solid after stepping up.
      // Validate both heights before committing either axis, including a landing.
      let floor;
      const permitted=(x,z)=>{
        if(!parkour.canOccupy(x,z,pos.y))return false;
        if(avatar.riding)return !waterAt(x,z,pos.y);
        floor=parkour.support(x,z,Math.max(pos.y,previous.y));
        const falling=airborne||previous.y-floor>.45;
        const finalY=falling?Math.max(floor,pos.y+(jumpVelocity-.5*jumpGravity*dt)*dt):floor;
        return waterState.swimming||finalY===pos.y||parkour.canOccupy(x,z,finalY);
      };
      if (!permitted(pos.x,pos.z)) {
        if (permitted(pos.x,previous.z)) pos.z = previous.z;
        else if (permitted(previous.x,pos.z)) pos.x = previous.x;
        else {pos.x = previous.x; pos.z = previous.z; floor=undefined;}
      }
      if (!avatar.riding) {
        floor??=parkour.support(pos.x,pos.z,Math.max(pos.y,previous.y));
        if (!airborne && !waterState.swimming && previous.y-floor>.45) airborne=true;
        if (airborne) {
          pos.y+=(jumpVelocity-.5*jumpGravity*dt)*dt;
          jumpVelocity-=jumpGravity*dt;
          if(pos.y<=floor){pos.y=floor;jumpVelocity=0;airborne=launched=false;}
        } else if(!waterState.swimming)pos.y=floor;
        const water=waterAt(pos.x,pos.z,pos.y);
        const wasSwimming=waterState.swimming;
        diveStroke=Math.max(0,diveStroke-dt);riseStroke=Math.max(0,riseStroke-dt);
        const sink=Number(pressed('drop')||touchDive||diveStroke>0)-Number(pressed('jump')||touchRise||riseStroke>0);
        waterState.step(water,pos,jumpVelocity,dt,sink);
        if(waterState.swimming){
          if(!wasSwimming){velocity.x*=.65;velocity.z*=.65;parkour.reset();}
          airborne=launched=false;jumpVelocity=waterState.vy;
        }else if(wasSwimming){
          pos.y=floor;jumpVelocity=0;airborne=launched=false;
        }
      }
    }
    roofContact = !waterState.swimming && pos.y > groundHeight(pos.x,pos.z)+.5 && (avatar.riding || !airborne);
    if(!avatar.riding) {
      if(dt>0 && !attached){velocity.x=(pos.x-previous.x)/dt;velocity.z=(pos.z-previous.z)/dt;}
      const normal=parkour.normal;
      if(normal && (parkour.mode==='ledge'||parkour.mode==='climb'))
        facing=Math.atan2(-normal.x,-normal.z);
      else if(Math.hypot(velocity.x,velocity.z)>.15)
        facing+=angleDelta(facing,Math.atan2(velocity.x,velocity.z))*blend(15,dt);
    }
  }
  refreshVisibility();
  return {
    setVisiting(on){if(on)avatar.show(false,false);else refreshVisibility();},
    setCelebrating(active){
      celebrating=active;
      resetInput();
      velocity.set(0,0,0);
      if(!active)moveCamera(true,0);
    },
    nearbyBench:()=>seatOption()?.bench,toggleSeat,stand,
    update, resetInput, teleport, toggleBike, jump, wave, setCamera, setAppearance, dropLedge,
    // Whether the explorer could stand at x, z: on walkable ground, out of the water and clear of walls.
    spotFree(x,z) {return !waterAt(x,z,pos.y)&&parkour.canOccupy(x,z,pos.y)&&Math.abs(parkour.support(x,z,pos.y+.6)-pos.y)<.6;},
    get waving() {return waveLeft>0;},
    getMovementSettings, setBinding, setAbility, resetMovementSettings,
    get cameraMode() {return cameraMode;},
    get appearance() {return avatar.outfit;},
    // Opening Settings must work even if the host has replaced the build
    // since this walk began. Keep the renderer with the active 3D session.
    previewAppearance(stage) {return createCharacterPreview(stage,avatar.outfit);},
    start(spawn) {if (spawn) teleport(spawn.x,spawn.z,spawn.yaw,spawn.pitch,spawn.facing); else if (screen==='title') teleport(0,0); setScreen('play');},
    pause() {setScreen('pause');}, resume() {setScreen('play');}, title() {setScreen('title');},
    setTouchMove(right,forward) {touchRight=clamp(right,-1,1); touchForward=clamp(forward,-1,1);},
    setRun(run) {touchRun = Boolean(run);},
    get pace() {return pace;}, setPace,
    get state() {return currentState();},
    // The surface under a point as this walker would stand on it, roofs and bridge decks included.
    groundAt(x,z,ref) {return parkour.support(x,z,ref);},
    dispose() {
      abort.abort(); touch.dispose(); waterTrail.dispose(); underwater.dispose();
      avatar.dispose();
    }
  };
}
