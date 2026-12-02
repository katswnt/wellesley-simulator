import * as THREE from './vendor/three.module.min.js';
import {createAvatar, parseLook} from './player.js';
import {createTouchInput} from './touch-input.js';
import {bikeControls} from './bike-input.js';
import {createWebSwing,createWebAimHUD} from './web-swing.js';
import {createParkour} from './parkour.js';
import {poseTraversal} from './traversal-pose.js';
import {createWaterState,createWaterPose,waterSpeed} from './swimming.js';
import {createWaterTrail} from './water-trail.js';
import {loadMovementSettings, saveMovementSettings, movementDefaults, assignBinding} from './movement-settings.js';

const clamp = THREE.MathUtils.clamp;
const blend = (rate, dt) => 1 - Math.exp(-rate * dt);
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const arrowKeys = {forward:'ArrowUp', back:'ArrowDown', left:'ArrowLeft', right:'ArrowRight'};
const normalKey = code => code === 'ShiftRight' ? 'ShiftLeft' : code;

// Camera views: vertical field of view in degrees, and metres the camera trails the walker.
const views = {
  walk: {degrees:62, trail:3.4},
  lawn: {degrees:45, trail:7.5},
  tower: {degrees:24, trail:16},
  'first-person': {degrees:76, trail:0}
};
const cameraModes = Object.keys(views);
// Charged jump: seconds of crouch for a full charge, the least charge that counts
// (a shorter press is an ordinary jump), and the launch speed in m/s at that
// least charge and at full charge.
const crouch = {seconds:.85, least:.25, launch:[8,20]};
function readCameraMode() {
  try {
    const mode = localStorage.getItem('wellesley.camera');
    if (cameraModes.includes(mode)) return mode;
  } catch {}
  return cameraModes[0];
}
function appearanceOf(look) {
  const {sex,top,hair,color} = parseLook(look);
  return {style:sex === 'f' ? 'ponytail' : 'short', top:top === 'h' ? 'hoodie' : 'tee', hair, color};
}
function remember(key, value) {
  try { localStorage.setItem(key,value); } catch {}
}

export function createGame(world, {onState, onBikeChange, onPause} = {}) {
  const {camera, renderer, groundHeight} = world;
  const canvas = renderer.domElement;
  const parkour = createParkour(world);
  const settings = loadMovementSettings();
  const waterState=createWaterState(),waterPose=createWaterPose(),waterTrail=createWaterTrail(world.scene);
  const waterAt=world.waterSample??(()=>null);
  const hand = new THREE.Vector3();
  const pos = new THREE.Vector3(), velocity = new THREE.Vector3();
  let roofContact = false;
  // On open ground the wheels sample many tyre contacts per frame. Roof queries
  // are only necessary once the rider is actually above the terrain surface.
  const rideHeight = (x,z,ref=pos.y) => roofContact||world.bridgeHeight?.(x,z)!=null ? parkour.support(x,z,ref) : groundHeight(x,z);
  const avatar = createAvatar({scene:world.scene,ground:rideHeight,spotFree:(x,z)=>!waterAt(x,z,pos.y)&&parkour.canOccupy(x,z,pos.y)});
  const swing = createWebSwing({...world,canWalkAt:parkour.canOccupy,supportHeight:parkour.support});
  const webHUD=createWebAimHUD(swing,camera,canvas);
  let webHeld=false;
  const proposed = new THREE.Vector3(), previous = new THREE.Vector3();
  const eye = new THREE.Vector3(), target = new THREE.Vector3();
  const held = new Set();
  const abort = new AbortController();
  const signal = abort.signal;
  let screen = 'title', facing = Math.PI, yaw = Math.PI;
  let cameraMode = readCameraMode(), zoom = 1;
  let pitch = 0.18, touchRight = 0, touchForward = 0;
  let touchRun = false, airborne = false, jumpVelocity = 0, frameElapsed = 0;
  let lastReport = -1, dragId = null, lastX = 0, lastY = 0, manualOrbit = 0;
  let lastRiding = false, launched = false, jumps = 0, gliding = false;
  let charging = false, charge = 0, assistCount = 0, cancelJumpTouch = null;
  const pressed = action => held.has(settings.bindings[action]) || held.has(arrowKeys[action]);
  const webMode=()=>swing.mode??(swing.flying&&launched&&!gliding?'launch':null);
  function look(dx,dy) {
    yaw -= dx*.005;
    pitch = clamp(pitch+dy*.004,-.95,1.12);
    manualOrbit=1.8;
  }
  const touch=createTouchInput({
    canvas,signal,active:()=>screen==='play',
    move(right,forward){touchRight=right;touchForward=forward;},
    sprint(on){touchRun=on;},look,
    zoom(factor){zoom=clamp(zoom*factor,.48,2.1);},
    actions:[
      {id:'jump',label:()=>waterState.swimming?'Climb out':'Jump',
        down(){if(!airborne&&!avatar.riding)setCharging(true);},
        up(){if(!setCharging(false))jump();},
        cancel(){charging=false;charge=0;}},
      {id:'bike',label:()=>avatar.riding?'Dismount':'Bicycle',disabled:()=>waterState.swimming||waterState.wading,up(){toggleBike();}}
    ]
  });
  function refreshVisibility() {
    const hide = screen === 'title';
    avatar.body.visible = !hide && cameraMode !== 'first-person';
    avatar.bikeMesh.visible = !hide;
    touch.sync();
  }
  function currentState() {
    return {x:pos.x, y:pos.y, z:pos.z, yaw, facing, riding:avatar.riding, active:screen === 'play',
      swimming:waterState.swimming,wading:waterState.wading,waterName:waterState.water?.body.name||undefined,
      move:waterState.swimming?'swim':waterState.wading?'wade':avatar.riding?'ride':airborne?'air':'ground',
      touchInput:touch.detected, webEnabled:settings.abilities.web, glideEnabled:settings.abilities.glide,
      airborne, gliding, charging, charge, assistCount, traversal:parkour.mode, swinging:swing.active, speed:avatar.riding ? avatar.speed : Math.hypot(velocity.x,velocity.z),
      webMode:webMode(), vy:jumpVelocity, look:avatar.look, cameraMode};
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
    webHeld=false;webHUD.hide();
    cancelJumpTouch?.();
    charging = false; charge = 0;
    if (swing.active) releaseSwing();
    dragId = null;
    touchRun = false;
    touch.reset();touchRight=touchForward=0;
  }
  function setScreen(next) {
    screen = next;
    resetInput();
    refreshVisibility();
    notify();
  }
  function moveCamera(snap, dt) {
    const view = views[cameraMode];
    if (Math.abs(camera.fov-view.degrees)>0.02) {
      camera.fov = view.degrees;
      camera.updateProjectionMatrix();
    }
    if (cameraMode === 'first-person') {
      const headHeight = avatar.riding ? 1.65 : 1.58;
      camera.position.set(pos.x, Math.max(pos.y+headHeight,(waterState.water?.surface??-Infinity)+.17),pos.z);
      camera.lookAt(target.set(pos.x + Math.sin(yaw)*Math.cos(pitch), camera.position.y-Math.sin(pitch), pos.z+Math.cos(yaw)*Math.cos(pitch)));
      return;
    }
    const back = view.trail * zoom + (avatar.riding ? 0.9 : 0);
    const dx = -Math.sin(yaw) * Math.cos(pitch);
    const dz = -Math.cos(yaw) * Math.cos(pitch);
    target.set(pos.x, pos.y + 1.3, pos.z);
    // Keep the view on the player's side of a wall when backing up against it.
    let arm = back;
    for (let i = 0.5; i < back; i += 0.55) {
      if (!parkour.canOccupy(pos.x + dx*i,pos.z + dz*i,target.y+Math.sin(pitch)*i)) {
        arm = Math.max(0.35, i-0.45);
        break;
      }
    }
    eye.set(pos.x + dx*arm, target.y + Math.sin(pitch)*arm, pos.z + dz*arm);
    eye.y = Math.max(eye.y, parkour.support(eye.x,eye.z,Math.max(eye.y,target.y)) + 0.45);
    if (snap) camera.position.copy(eye);
    else camera.position.lerp(eye, blend(19,dt));
    if(waterState.water){
      const under=waterAt(camera.position.x,camera.position.z,camera.position.y);
      if(under)camera.position.y=Math.max(camera.position.y,under.surface+.17);
    }
    camera.lookAt(target);
  }
  function teleport(x, z, bearing, angle = 0.18) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    const spawn = world.findSpawn ? world.findSpawn(x,z) : {x,z};
    pos.set(spawn.x, Math.max(groundHeight(spawn.x,spawn.z),world.bridgeHeight?.(spawn.x,spawn.z)??-Infinity),spawn.z);
    waterState.reset();waterPose.reset();waterTrail.reset();
    const offset = Math.hypot(x-pos.x,z-pos.z);
    yaw = bearing ?? (offset > 2 ? Math.atan2(x-pos.x,z-pos.z) : Math.PI);
    facing = yaw;
    pitch = clamp(angle,-0.32,1.12);
    resetInput();
    velocity.set(0,0,0);
    swing.reset();
    jumpVelocity = 0;
    airborne = launched = gliding = false;
    jumps = 0; roofContact = false; parkour.reset();
    avatar.reset(pos, facing);
    avatar.update(0, frameElapsed, {pos, prePos:pos, vel:velocity, facing, lean:0});
    moveCamera(true,0);
    notify();
    return true;
  }
  function setCamera(mode,{persist=true}={}) {
    if (!cameraModes.includes(mode)) return false;
    cameraMode = mode;
    zoom = 1;
    if(persist)remember('wellesley.camera', mode);
    refreshVisibility();
    if (screen !== 'title') moveCamera(true,0);
    notify();
    return true;
  }
  function setAppearance(changes = {}) {
    const current = appearanceOf(avatar.look);
    for (const key of ['hair','color']) {
      if (/^#[0-9a-f]{6}$/i.test(changes[key])) current[key] = changes[key].toLowerCase();
    }
    if (['ponytail','short'].includes(changes.style)) current.style = changes.style;
    if (['hoodie','tee'].includes(changes.top)) current.top = changes.top;
    const look = (current.style === 'ponytail' ? 'f' : 'm') + (current.top === 'hoodie' ? 'h' : 't') +
      current.hair.slice(1) + current.color.slice(1);
    avatar.setLook(look);
    remember('wellesley.look',look);
    notify();
    return current;
  }
  function releaseSwing(jump = false) {
    if (!swing.active) return false;
    swing.release(velocity,jump);
    jumpVelocity = velocity.y;
    launched = airborne = true;
    return true;
  }
  function setSwing(down) {
    if (!down) {
      webHeld=false;
      const released = releaseSwing();
      if (released) notify();
      return false;
    }
    if (screen !== 'play' || avatar.riding || waterState.swimming || !settings.abilities.web) return false;
    if (swing.active) return true;
    webHeld=true;
    velocity.y = jumpVelocity;
    if (!swing.begin(pos,velocity)) return false;
    // Swing release needs a fresh press. A held zip can chain after its cooldown.
    webHeld=swing.mode==='zip';
    gliding = charging = false; charge = 0; parkour.reset(); assistCount++;
    jumps = 1;
    airborne = true;
    jumpVelocity = velocity.y;
    notify();
    return true;
  }
  function toggleBike() {
    if (screen !== 'play' || airborne || waterState.swimming || waterState.wading) return;
    charging=false; charge=0;
    if (avatar.mode === 'foot') {
      // The summoned bike faces the current view. Looking around on foot before
      // mounting never reverses the meaning of the first forward pedal stroke.
      facing=yaw;
      avatar.attach(pos,facing);
      avatar.whistle(true);
      if (avatar.mount()) yaw=facing=avatar.yaw;
    } else {
      avatar.dismount();
    }
    notify();
  }
  function setCharging(down) {
    if (down) {
      if (screen !== 'play' || !settings.abilities.charge || airborne || avatar.riding || waterState.swimming) return false;
      charging = true;
      return true;
    }
    if (!charging) return false;
    charging = false;
    if (charge > crouch.least && !airborne && settings.abilities.charge) {
      jumpVelocity = THREE.MathUtils.mapLinear(charge,crouch.least,1,crouch.launch[0],crouch.launch[1]);
      airborne = launched = true;
      jumps = 1; assistCount++;
      charge = 0; notify();
      return true;
    }
    charge = 0;
    return false;
  }
  function dropLedge() {
    if (screen !== 'play' || !parkour.drop(velocity)) return false;
    airborne = launched = true;
    jumpVelocity = velocity.y;
    notify(); return true;
  }
  function jump() {
    if (screen !== 'play') return;
    if(waterState.swimming){
      // Space/tap can pull the swimmer onto a low deck or a firm shore ahead.
      const surface=waterState.water.surface;
      for(let d=.35;d<=1.75;d+=.2){
        const x=pos.x+Math.sin(facing)*d,z=pos.z+Math.cos(facing)*d;
        const y=parkour.support(x,z,surface+.8);
        if(y<surface-.3||y>surface+.82||!parkour.canOccupy(x,z,y)||waterAt(x,z,y)?.depth>.32)continue;
        pos.set(x,y,z);velocity.set(0,0,0);jumpVelocity=0;jumps=0;airborne=launched=false;
        waterState.reset();notify();break;
      }
      return;
    }
    if (parkour.jump(pos,velocity)) {
      jumpVelocity = velocity.y;
      airborne = launched = true;
      jumps = 1; assistCount++;
      notify(); return;
    }
    if (parkour.mode!=='air') return;
    if (releaseSwing(true)) {notify(); return;}
    if (setCharging(false)) return;
    if (avatar.riding) avatar.hop();
    else if (!airborne || (settings.abilities.doublejump && jumps < 2)) {
      if (airborne) assistCount++;
      jumps = airborne ? jumps + 1 : 1;
      jumpVelocity = 6.6;
      airborne = true;
      gliding = false;
      notify();
    }
  }
  function toggleGlider() {
    if (screen !== 'play' || !airborne || avatar.riding || swing.active || parkour.mode!=='air' || !settings.abilities.glide) return false;
    gliding = !gliding;
    if(gliding) assistCount++;
    launched = gliding;
    notify();
    return gliding;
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
    if (!enabled) {
      if (action==='web') {webHeld=false;releaseSwing();webHUD.hide();}
      if (action==='glide') gliding=false;
      if (action==='charge') {charging=false;charge=0;}
      if ((action==='wallrun' && parkour.mode==='wall-run') ||
          (action==='ledge' && (parkour.mode==='ledge'||parkour.mode==='climb'))) {
        parkour.drop(velocity);jumpVelocity=velocity.y;airborne=true;launched=true;
      }
    }
    saveMovementSettings(settings); notify();return true;
  }
  function resetMovementSettings() {
    Object.assign(settings.bindings,movementDefaults.bindings);
    Object.assign(settings.abilities,movementDefaults.abilities);
    resetInput();saveMovementSettings(settings);notify();
  }
  function bindTouchJump(button) {
    let pointer=null, beganAt=0, consumedAt=-Infinity, onLedge=false;
    cancelJumpTouch=()=>{
      const id=pointer;pointer=null;onLedge=false;
      if(id!==null && button.hasPointerCapture?.(id))button.releasePointerCapture(id);
    };
    button.addEventListener('pointerdown',e=>{
      if(screen!=='play'||pointer!==null||!['touch','pen'].includes(e.pointerType))return;
      e.preventDefault();pointer=e.pointerId;button.setPointerCapture(pointer);
      beganAt=performance.now();onLedge=parkour.mode==='ledge';
      if(!airborne&&!avatar.riding)setCharging(true);
    },{signal});
    button.addEventListener('pointerup',e=>{
      if(e.pointerId!==pointer)return;
      pointer=null;consumedAt=performance.now();
      if(screen!=='play'){charging=false;charge=0;return;}
      if(onLedge && consumedAt-beganAt>420) dropLedge();
      else if(!setCharging(false))jump();
    },{signal});
    for(const type of ['pointercancel','lostpointercapture'])button.addEventListener(type,e=>{
      if(e.pointerId!==pointer)return;pointer=null;charging=false;charge=0;
    },{signal});
    button.addEventListener('click',e=>{
      if(e.detail!==0 && performance.now()-consumedAt<800){e.stopImmediatePropagation();e.preventDefault();}
    },{capture:true,signal});
  }
  window.addEventListener('keydown', e => {
    if (screen !== 'play' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target?.matches?.('input, textarea, select, [contenteditable=true]')) return;
    if (e.code === 'Space' && e.target?.closest?.('button,a') && e.target.matches(':focus-visible')) return;
    const code=normalKey(e.code), b=settings.bindings;
    if (code!=='Escape' && !Object.values(b).includes(code) && !Object.values(arrowKeys).includes(code)) return;
    e.preventDefault();held.add(code);
    if (e.repeat) return;
    if (code === 'Escape') {setScreen('pause'); onPause?.(); return;}
    if (code===b.jump) jump();
    if (code===b.bike) toggleBike();
    if (code===b.web) setSwing(true);
    if (code===b.glide) toggleGlider();
    if (code===b.drop) dropLedge();
    if (code===b.charge) setCharging(true);
    if (code===b.view) setCamera(cameraModes[(cameraModes.indexOf(cameraMode)+1)%cameraModes.length]);
  },{signal});
  window.addEventListener('keyup', e => {
    const code=normalKey(e.code);
    held.delete(code);
    if (code===settings.bindings.web) setSwing(false);
    if (code===settings.bindings.charge) setCharging(false);
  },{signal});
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
    if (screen === 'title') {world.titleView(elapsed); return;}
    if (screen !== 'play') return;
    const dt = Math.min(Math.max(0,delta),0.06);
    frameElapsed += dt;
    swing.advance(dt);
    if(webHeld&&!swing.active&&!swing.cooling)setSwing(true);
    let justZipped=false;
    if(charging && !airborne) charge=Math.min(1,charge+dt/crouch.seconds);
    const forward = touchForward + Number(pressed('forward')) - Number(pressed('back'));
    const right = touchRight + Number(pressed('right')) - Number(pressed('left'));
    if (parkour.mode==='ledge' && touchForward<-.65) dropLedge();
    const padSprint = touchRun;
    const sprint = !charging && (padSprint || pressed('run'));
    const turn = Number(pressed('lookLeft')) - Number(pressed('lookRight'));
    if (turn) {yaw += turn * dt * 1.65; manualOrbit = 1.8;}
    manualOrbit = Math.max(0,manualOrbit-dt);
    previous.copy(pos);
    if (avatar.riding) {
      avatar.ride(dt,bikeControls(right,forward,sprint));
      facing = avatar.yaw;
      if (!manualOrbit && avatar.speed > 0.3) yaw += angleDelta(yaw,facing)*blend(3.2,dt);
    } else if (swing.active) {
      const steerX = forward*Math.sin(yaw) - right*Math.cos(yaw);
      const steerZ = forward*Math.cos(yaw) + right*Math.sin(yaw);
      const shooting=swing.mode==='zip';
      swing.step(pos,velocity,dt,steerX,steerZ);
      justZipped=shooting&&!swing.active;
      jumpVelocity = velocity.y;
      launched = !swing.active;
    } else if (gliding) {
      // Steer the canopy left or right; forward input trades height for speed.
      const heading = yaw - Math.atan2(right, Math.max(.35, forward + 1));
      const speed = 8 + 3 * clamp(forward,-1,1);
      velocity.x = THREE.MathUtils.lerp(velocity.x, Math.sin(heading)*speed, blend(2.8,dt));
      velocity.z = THREE.MathUtils.lerp(velocity.z, Math.cos(heading)*speed, blend(2.8,dt));
      pos.x += velocity.x*dt;
      pos.z += velocity.z*dt;
    } else if (launched) {
      // After detaching, carry the pendulum's tangent into the next jump.
      if(swing.flying)swing.moveFlight(pos,velocity,dt);
      else{
        velocity.x += ((forward*Math.sin(yaw)-right*Math.cos(yaw))*5 - 0.18*velocity.x)*dt;
        velocity.z += ((forward*Math.cos(yaw)+right*Math.sin(yaw))*5 - 0.18*velocity.z)*dt;
        pos.x += velocity.x*dt;
        pos.z += velocity.z*dt;
      }
    } else {
      const magnitude = Math.max(1,Math.hypot(right,forward));
      const wet=waterState.swimming||waterState.wading;
      const speed = (charging ? 1.4 : wet ? waterSpeed(waterState,sprint) : sprint ? 7.2 : 3.8) / magnitude;
      const vx = (forward*Math.sin(yaw) - right*Math.cos(yaw))*speed;
      const vz = (forward*Math.cos(yaw) + right*Math.sin(yaw))*speed;
      const acceleration=blend(waterState.swimming?2.6:13,dt);
      velocity.x = THREE.MathUtils.lerp(velocity.x,vx,acceleration);
      velocity.z = THREE.MathUtils.lerp(velocity.z,vz,acceleration);
      pos.x += velocity.x*dt;
      pos.z += velocity.z*dt;
      avatar.pushOut(pos);
    }
    proposed.copy(pos);
    const oldMode=parkour.mode;
    velocity.y=jumpVelocity;
    const attached=!avatar.riding && !waterState.swimming && !swing.active && parkour.update(pos,previous,velocity,dt,{
      enabled:settings.abilities.wallrun || settings.abilities.ledge,
      wallrun:settings.abilities.wallrun,ledge:settings.abilities.ledge,
      airborne,run:padSprint || pressed('wallrun'),
      forwardX:Math.sin(yaw),forwardZ:Math.cos(yaw),
      approachX:forward*Math.sin(yaw)-right*Math.cos(yaw),approachZ:forward*Math.cos(yaw)+right*Math.sin(yaw)
    });
    if (!attached && oldMode!=='air' && parkour.mode==='air') {
      jumpVelocity=velocity.y; airborne=launched=true;
    }
    if (attached) {
      if (oldMode !== parkour.mode && parkour.mode !== 'air') assistCount++;
      jumpVelocity=velocity.y;
      gliding=false;
      airborne=parkour.mode!=='air' || pos.y>parkour.support(pos.x,pos.z,pos.y)+.08;
      if(!airborne){jumps=0;launched=false;}
    } else {
      // Reject a facade until the feet are above its roof. Resolve axes separately so
      // walking parallel to an irregular building still slides along the wall.
      const permitted=(x,z)=>parkour.canOccupy(x,z,pos.y)&&(!avatar.riding||!waterAt(x,z,pos.y));
      if (!permitted(pos.x,pos.z)) {
        if (permitted(pos.x,previous.z)) pos.z = previous.z;
        else if (permitted(previous.x,pos.z)) pos.x = previous.x;
        else {pos.x = previous.x; pos.z = previous.z;}
      }
      if (!avatar.riding) {
        const floor=parkour.support(pos.x,pos.z,Math.max(pos.y,previous.y));
        if (!airborne && !waterState.swimming && previous.y-floor>.45) {
          airborne=true;jumps=1;charging=false;charge=0;
        }
        if (airborne && !swing.active) {
          if (gliding) jumpVelocity=THREE.MathUtils.lerp(jumpVelocity,-1.65-Math.max(0,forward)*.55,blend(6,dt));
          else jumpVelocity-=18*dt;
          pos.y+=jumpVelocity*dt;
          if(pos.y<=floor){pos.y=floor;jumpVelocity=0;jumps=0;airborne=launched=gliding=false;}
        } else if(!airborne&&!waterState.swimming)pos.y=floor;
        const water=waterAt(pos.x,pos.z,pos.y);
        const wasSwimming=waterState.swimming;
        waterState.step(water,pos,jumpVelocity,dt);
        if(waterState.swimming){
          if(swing.active)releaseSwing();
          if(!wasSwimming){velocity.x*=.65;velocity.z*=.65;parkour.reset();}
          airborne=launched=gliding=charging=false;charge=0;jumps=0;jumpVelocity=waterState.vy;
        }else if(wasSwimming){
          pos.y=floor;jumpVelocity=0;jumps=0;airborne=launched=false;
        }
      }
    }
    roofContact = !waterState.swimming && pos.y > groundHeight(pos.x,pos.z)+.5 && (avatar.riding || !airborne);
    if(!avatar.riding) {
      if(dt>0 && !attached && !justZipped){velocity.x=(pos.x-previous.x)/dt;velocity.z=(pos.z-previous.z)/dt;}
      const normal=parkour.normal;
      if(normal && (parkour.mode==='ledge'||parkour.mode==='climb'))
        facing=Math.atan2(-normal.x,-normal.z);
      else if(Math.hypot(velocity.x,velocity.z)>.15)
        facing+=angleDelta(facing,Math.atan2(velocity.x,velocity.z))*blend(15,dt);
    }
    avatar.update(dt,frameElapsed,{pos,prePos:proposed,vel:velocity,facing,lean:0,air:airborne,vy:jumpVelocity,
      anchor:swing.anchor,webMode:webMode(),webProgress:swing.progress,gliding});
    poseTraversal(avatar, charging?'charge':parkour.mode,charging?charge:parkour.progress||0,frameElapsed);
    const speed=Math.hypot(velocity.x,velocity.z);
    waterPose(avatar,{swimming:waterState.swimming,wading:waterState.wading,depth:waterState.water?.depth,speed,pos,facing},dt);
    waterTrail.update(pos,facing,speed,waterState,dt);
    if (swing.active) swing.render(avatar.hand(hand,1));
    moveCamera(false,dt);
    webHUD.update(settings.abilities.web&&!avatar.riding&&!waterState.swimming,pos,frameElapsed);
    if (frameElapsed-lastReport > 0.12 || lastRiding !== avatar.riding) notify();
  }
  refreshVisibility();
  return {
    update, teleport, toggleBike, jump, setCamera, setAppearance, setSwing, toggleGlider, setCharging, dropLedge,
    getMovementSettings, setBinding, setAbility, resetMovementSettings, bindTouchJump,
    get cameraMode() {return cameraMode;},
    get appearance() {return appearanceOf(avatar.look);},
    start(spawn) {if (spawn) teleport(spawn.x,spawn.z,spawn.yaw,spawn.pitch); else if (screen==='title') teleport(0,0); setScreen('play');},
    pause() {setScreen('pause');}, resume() {setScreen('play');}, title() {setScreen('title');},
    setTouchMove(right,forward) {touchRight=clamp(right,-1,1); touchForward=clamp(forward,-1,1);},
    setRun(run) {touchRun = Boolean(run);},
    get state() {return currentState();},
    dispose() {
      abort.abort(); touch.dispose(); swing.dispose(); waterTrail.dispose();webHUD.hide();
      world.scene.remove(avatar.body,avatar.bikeMesh);
      avatar.body.geometry.dispose(); avatar.bikeMesh.geometry.dispose();
      avatar.body.skeleton.dispose(); avatar.bikeMesh.skeleton.dispose();
    }
  };
}
