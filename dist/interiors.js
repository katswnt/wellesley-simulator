import * as T from './vendor/three.module.min.js';
import {roomBuilder,profileFor} from './indoor-kit.js';
import {hallHalf,doorHalf,buildHall,buildShell,groundFurniture,prepareWindowViews} from './indoor-architecture.js';
import {furnishResidence} from './residential-props.js';
import {furnishAcademic} from './academic-props.js';
import {createIndoorRenderer} from './indoor-renderer.js';
import {residentialFloorPlans} from './residential-floor-plans.js';
import {loadMovementSettings,movementKeyLabel} from './movement-settings.js';

const radius=.21, eyeHeight=1.62;
const clamp=T.MathUtils.clamp;
const style=`
.room-world{position:absolute;inset:0;overflow:hidden;background:#aaa598;color:#faf6f3;font:300 14px/1.35 var(--sans,Arial,sans-serif)}
.room-world .room-picker{position:absolute;left:max(15px,var(--pad-l,0px));top:70px;display:grid;gap:4px;padding:9px 12px;max-width:min(290px,calc(100% - 36px));border:1px solid #fff4;border-radius:10px;background:#101820bb;backdrop-filter:blur(12px)}
.room-world .room-picker label{color:#fbf8f1;font:500 13px var(--sans,Arial,sans-serif)}
.room-world select{min-width:0;max-width:100%;font:400 14px var(--sans,Arial,sans-serif);color:white;background:#293238;border:1px solid #fff4;border-radius:6px;padding:5px}
.room-world .room-note{font:300 12px/1.3 var(--sans,Arial,sans-serif);color:#e3e1da}
.room-world .room-facts{max-height:32vh;overflow:auto;font:300 13px/1.4 var(--sans,Arial,sans-serif);color:#f4f0e8}
.room-world .room-facts summary{cursor:pointer;color:white;text-decoration:underline;text-underline-offset:3px}
.room-world .room-facts p{margin:.5em 0 0}.room-world .room-facts a{display:inline-block;margin-top:.45em;color:#fff9cc}
.room-world .room-tip{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 28px);margin:0;padding:6px 11px;border:1px solid #fff3;border-radius:24px;color:white;background:#101820ad;text-align:center;pointer-events:none}
.room-world .room-door-action{position:absolute;bottom:max(58px,var(--pad-b,0px));right:max(16px,var(--pad-r,0px));min-height:46px;padding:8px 16px;border-radius:9px;border:1px solid #fff8;background:#193934;color:white;font:500 15px/1.25 var(--sans,Arial,sans-serif);cursor:pointer}
.room-world .room-door-action:focus-visible{outline:3px solid #d4c28b;outline-offset:3px}
.room-world .room-door-feedback{position:absolute;bottom:110px;right:16px;max-width:180px;padding:6px 9px;background:#101820cc;border-radius:6px;color:white}
.room-world .room-door-feedback:empty,.room-world .room-door-action[hidden]{display:none}
.room-world .room-stick{position:absolute;bottom:max(21px,var(--pad-b,0px));left:max(18px,var(--pad-l,0px));width:94px;height:94px;border-radius:50%;border:1px solid #fff7;background:#1d313e66;touch-action:none;display:none}
.room-world .room-knob{position:absolute;top:30px;left:30px;width:32px;height:32px;border-radius:50%;background:#f7f1d7c2}
/* On a touch screen the room list is a 44 px target with 16 px text, so iOS does not zoom into it, and the notes' links gain a margin of touch. */
@media(any-pointer:coarse){.room-world select{min-height:44px;font-size:16px}.room-world .room-facts summary{padding-block:12px}.room-world .room-facts a{padding-block:13px;margin-block:-13px}}
@media(any-pointer:coarse){.room-world .room-stick{display:block}.room-world .room-tip{left:auto;right:12px;bottom:14px;transform:none;font-size:12px}}
@media(max-width:650px){.room-world .room-picker{top:62px;left:10px;gap:3px;padding:7px 9px;max-width:min(230px,65vw)}}
`;
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function pageStart(rooms,index){
  return rooms[index].kind==='residence'?index:index-index%4;
}
function pageFor(rooms,index){
  const first=pageStart(rooms,index),isolated=rooms[index].kind==='residence';
  const slice=isolated?[rooms[index]]:rooms.slice(first,first+4);
  const units=slice.map((room,i)=>({room,p:profileFor(room),i:first+i,side:i%2===0?-1:1,solids:[]}));
  const left=-1;let cursor=left+1.3;
  for(let i=0;i<units.length;i+=2){
    const w=Math.max(units[i].p.width,units[i+1]?.p.width||0);
    for(const u of units.slice(i,i+2)){
      u.x=cursor+w/2;u.z=u.side*(hallHalf+u.p.depth/2);
      u.sign=u.side<0?1:-1;
    }
    cursor+=w+.54;
  }
  return {units,left,right:cursor+1,first,isolated};
}
function insideRoom(u,x,z){
  const lx=(x-u.x)*u.sign,lz=(z-u.z)*u.sign;
  return Math.abs(lx)<u.p.width/2 && Math.abs(lz)<u.p.depth/2;
}
const publicKinds=new Set(['cafe','gallery','observatory','commons','circulation','atrium','society-parlor','campus-interior','architectural-study','visitor-interior','photo-interior']);
function publicRoomBuilder(rooms){
  if(rooms.some(room=>room.kind==='photo-interior')){
    const others=rooms.filter(room=>room.kind!=='photo-interior');
    return Promise.all([import('./academic-photo-rooms.js'),publicRoomBuilder(others)]).then(([photo,rest])=>
      (group,b,p,room)=>room.kind==='photo-interior'?photo.buildPhotoRoom(group,b,p,room):rest?.(group,b,p,room));
  }
  if(rooms.some(r=>r.id==='founders-hall-el-table')){
    const others=rooms.filter(r=>r.id!=='founders-hall-el-table');
    return Promise.all([import('./el-table.js'),publicRoomBuilder(others)]).then(([cafe,rest])=>
      (group,b,p,room)=>room.id==='founders-hall-el-table'?cafe.buildElTable(group,b,p,room):rest?.(group,b,p,room));
  }
  if(rooms.some(r=>r.kind==='visitor-interior'))return import('./additional-visitor-models.js').then(m=>m.buildVisitorRoom);
  if(rooms.some(r=>r.kind==='architectural-study'))return import('./structure-study.js').then(m=>m.buildStructureStudy);
  if(rooms.some(r=>r.kind==='campus-interior'))return import('./campus-interiors.js').then(m=>m.buildCampusInterior);
  if(rooms.some(r=>r.kind==='society-parlor')){
    return Promise.all([import('./tze-parlor.js'),import('./tze-service-rooms.js'),import('./society-affiliation.js')]).then(([tze,services,affiliation])=>
      (group,b,p,room)=>tze.buildTzeParlor(group,b,p,room,{member:affiliation.isTzeMember()})||services.buildTzeServiceRoom(group,b,p,room));
  }
  if(rooms.some(r=>r.id==='science-center-focus'||r.id==='science-center-study-lounge'))return import('./science-focus.js').then(m=>m.buildScienceFocus);
  if(rooms.some(r=>r.kind==='commons'||r.kind==='circulation')){
    return Promise.all([import('./wang-main-stair.js'),import('./tishman-commons.js'),import('./lulu-dining.js')]).then(([stair,commons,dining])=>
      (group,b,p,room)=>dining.buildLuluDining(group,b,p,room)||
        (room.kind==='circulation'?stair.buildWangMainStair(group,b,p,room):commons.buildTishmanCommons(group,b,p,room)));
  }
  if(rooms.some(room=>room.parlorModel==='tower-great-hall'))return import('./great-hall.js').then(m=>m.prepareGreatHall());
  if(rooms.some(room=>room.parlorModel==='cazenove'))return import('./cazenove-parlor.js').then(m=>m.buildCazenoveParlor);
  if(rooms.some(room=>room.parlorModel==='pomeroy'))return import('./quad-parlors.js').then(m=>m.buildQuadParlor);
  if(rooms.some(room=>room.kind==='observatory'))return import('./whitin-domes.js').then(m=>m.buildWhitinDome);
  if(rooms.some(room=>room.kind==='gallery'))return import('./teaching-galleries.js').then(m=>m.buildTeachingGallery);
  return null;
}
function safePoint(layout,x,z,feet=0) {
  if(Math.abs(z)<hallHalf-radius && x>layout.left+radius && x<layout.right-radius)return true;
  if(Math.abs(z)<doorHalf-radius && x>layout.left-.6 && x<layout.left+1)return true;
  for(const u of layout.units){
    const lx=(x-u.x)*u.sign,lz=(z-u.z)*u.sign;
    const halfW=u.p.width/2,halfD=u.p.depth/2;
    const room=u.room.kind==='observatory'?
      Math.hypot(lx,lz)<Math.min(halfW,halfD)-radius:
      Math.abs(lx)<halfW-radius&&Math.abs(lz)<halfD-radius;
    const door=Math.abs(lx)<doorHalf-radius&&Math.abs(lz-halfD)<.66;
    if(!room&&!door)continue;
    if(u.contains&&!u.contains(lx,lz,feet))continue;
    if(u.door?.blocks(lx,lz,radius))continue;
    if(u.solids.some(([l,t,r,b])=>lx>l-radius&&lx<r+radius&&lz>t-radius&&lz<b+radius))continue;
    return true;
  }
  return false;
}
function releaseGroup(root){
  const geometries=new Set(),materials=new Set(),maps=new Set();
  root.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);
    for(const m of o.material?[].concat(o.material):[]){materials.add(m);if(m.map)maps.add(m.map);}
  });
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of maps)t.dispose();
  root.removeFromParent();
}

export async function createInteriorSession(container,{place,rooms,initialRoomId,initialView,onExit,onRoomChange,signal}={}){
  signal?.throwIfAborted();
  let building=place,inventory=[],layout=null,meshRoot=null,current=null;
  let special=null,specialUnits=null,renderPublicRoom=null,version=0;
  let planRooms=new Map(),catalog=new Map(),doorStates=new Map(),ordinaryRooms=[],planBuilder=null;
  let yaw=0,pitch=0,x=0,z=0,last=0,frame=0,paused=false,disposed=false,exiting=false,dirty=true;
  let drag=null,stickId=null,sx=0,sz=0;
  const pressed=new Set(),events=new AbortController(),opts={signal:events.signal};
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.055,120);
  camera.rotation.order='YXZ';scene.background=new T.Color('#d7ded7');scene.fog=new T.Fog('#d7ded7',55,110);
  const sky=new T.HemisphereLight('#fff3dc','#c7c4ab',2.25);
  const sun=new T.DirectionalLight('#fff1cf',1.12);sun.position.set(-7,9,4);scene.add(sky,sun,sun.target);
  const root=element('div','room-world'),css=element('style','',style);
  container.append(root);root.append(css);
  let graphics;
  try{graphics=createIndoorRenderer(root,{scene,camera});}catch(e){root.remove();throw e;}
  const picker=element('div','room-picker'),label=element('label','','Choose a room'),select=element('select'),note=element('span','room-note','Illustrative layout and furnishings');
  const hallChoice=element('option','','Illustrative hallway');hallChoice.value='';hallChoice.disabled=true;
  const about=element('details','room-facts'),summary=element('summary','','About this room'),facts=element('div');
  about.append(summary,facts);
  select.id='wellesley-indoor-select';label.htmlFor=select.id;picker.append(label,select,note,about);
  const tip=element('p','room-tip'),stick=element('div','room-stick'),knob=element('i','room-knob');
  const touch=window.matchMedia('(any-pointer:coarse)').matches;
  stick.setAttribute('aria-label','Indoor movement joystick');stick.append(knob);root.append(picker,tip,stick);
  const doorAction=element('button','room-door-action','Open door'),doorFeedback=element('span','room-door-feedback');
  doorAction.type='button';doorAction.hidden=true;doorFeedback.setAttribute('role','status');
  root.append(doorAction,doorFeedback);
  const canvas=graphics.canvas;
  const movement=new Set();
  let bindings,doorShortcut=false;
  function refreshBindings(){
    bindings=loadMovementSettings().bindings;
    movement.clear();
    for(const code of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])movement.add(code);
    for(const action of ['forward','left','back','right','lookLeft','lookRight','run'])movement.add(bindings[action]);
    if(movement.has('ShiftLeft'))movement.add('ShiftRight');
    doorShortcut=!movement.has('KeyF');
    if(doorShortcut)doorAction.setAttribute('aria-keyshortcuts','F');
    else doorAction.removeAttribute('aria-keyshortcuts');
    const label=action=>movementKeyLabel(bindings[action]);
    tip.textContent=touch?'Joystick to walk · Drag to look':
      ['forward','left','back','right'].map(label).join('/')+' or arrows to walk · Drag or '+label('lookLeft')+'/'+label('lookRight')+' to look · '+label('run')+' to run';
  }
  function held(action,arrow){
    const code=bindings[action];
    return pressed.has(code)||(code==='ShiftLeft'&&pressed.has('ShiftRight'))||(arrow!==undefined&&pressed.has(arrow));
  }
  function resetInput(){pressed.clear();drag=null;stickId=null;sx=sz=0;knob.style.transform='';}
  function request(){if(!disposed&&!paused&&(layout||special)&&!frame)frame=requestAnimationFrame(tick);}
  function invalidate(){dirty=true;request();}
  function makePage(pageRoot,pageRooms,index,name,publicRoom,states){
    const page=pageFor(pageRooms,index);
    for(const u of page.units){
      const group=new T.Group();u.group=group;group.position.set(u.x,0,u.z);group.rotation.y=u.side>0?Math.PI:0;pageRoot.add(group);
      const b=roomBuilder(group);
      const model=(publicKinds.has(u.room.kind)||u.room.parlorModel)&&publicRoom?.(group,b,u.p,u.room);
      let shellObstacles;
      if(model){
        u.solids=Array.isArray(model)?model:model.solids;u.heightAt=model.heightAt;u.contains=model.contains;u.customRoom=true;
        u.door=model.door;
      }else{
        const shell=buildShell(group,u.p,u.room,b);shellObstacles=shell.solids;u.door=shell.door;
        u.solids=shell.furniture??(['bedroom','lounge','kitchen'].includes(u.p.kind)?furnishResidence(b,u.p,u.room):furnishAcademic(b,u.p,u.room));
      }
      if(u.door&&states.has(u.room.id))u.door.setOpen(states.get(u.room.id));
      b.finish();
      if(shellObstacles){groundFurniture(group,u.solids);u.solids.push(...shellObstacles);}
    }
    page.elevated=page.units.filter(u=>u.heightAt);
    buildHall(pageRoot,page,name);
    return page;
  }
  function swapScene(nextRoot,nextLayout,nextSpecial){
    if(meshRoot)releaseGroup(meshRoot);
    meshRoot=nextRoot;scene.add(meshRoot);layout=nextLayout;special=nextSpecial;current=undefined;doorFeedback.textContent='';
  }
  function report(unit){
    if(unit===current)return;current=unit;
    const room=unit?.room;
    note.textContent=room?.geometryBasis|| (special?.plan?special.plan.note:special?'Modeled from the published planting map':
      room?.parlorModel?'Based on photographs of the parlor':
      room?.kind==='commons'||room?.kind==='circulation'?'Based on published plans and photographs':
      room?.kind==='gallery'?'Based on published gallery views':
      room?.kind==='observatory'?'Based on College telescope photographs':'Illustrative layout and furnishings');
    facts.replaceChildren();about.open=false;
    if(room){
      hallChoice.remove();select.value=room.id;summary.textContent='About this room';
      if(room.description)facts.append(element('p','',room.description));
      if(room.basis)facts.append(element('p','','Source basis · '+room.basis));
      if(special?.plan&&special.plan.basis!==room.basis)facts.append(element('p','',special.plan.basis));
      const factsLine=[room.capacity?'Published capacity '+room.capacity:'',room.occupancy?'Room occupancy '+room.occupancy:''].filter(Boolean).join(' · ');
      if(factsLine)facts.append(element('p','',factsLine));
      const sources=[['Room study reference',special?.plan?.source],[room.sourceLabel??'Room source',room.source],['Equipment record',room.recordSource],['Photographs',room.photoPage],['College listing',room.listingSource]];
      for(const url of room.sources||[])sources.push(['Additional room record',url]);
      const seen=new Set();
      for(const [title,url] of sources)if(typeof url==='string'&&/^https:\/\//i.test(url)&&!seen.has(url)){
        seen.add(url);
        const a=element('a','',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';facts.append(a,document.createTextNode(' '));
      }
      if(!facts.children.length)facts.append(element('p','','This modeled space illustrates the published room type.'));
    }else{
      summary.textContent='About this hall';
      if(special?.plan){
        if(catalog.get(special.plan.rooms[0].id)?.views?.hallway){select.append(hallChoice);select.value='';}
        facts.append(element('p','',special.plan.basis));const a=element('a','','Room study reference');a.href=special.plan.source;a.target='_blank';a.rel='noopener noreferrer';facts.append(a);
      }else if(layout?.isolated){
        note.textContent='Illustrative corridor';facts.append(element('p','','This sample corridor serves the selected room. Use the room chooser to visit another space.'));
      }else facts.append(element('p','',special?'This circulation space connects the conservatory biomes. The simulation follows the published planting map.':'This connecting hall lets you walk between the room models. The modeled arrangement is illustrative.'));
    }
    onRoomChange?.(room||null);
  }
  function nearbyDoor(){
    if(special)return special.nearestDoor?.(x,z)??null;
    if(!layout)return null;
    const active=layout.units.find(u=>insideRoom(u,x,z));let result=null,best=1.8;
    for(const u of active?[active]:layout.units){
      if(!u.door)continue;const lx=(x-u.x)*u.sign,lz=(z-u.z)*u.sign,dist=u.door.near(lx,lz);
      if(dist<=best){result={door:u.door,key:u.room.id,x:lx,z:lz};best=dist;}
    }
    return result;
  }
  function updateDoor(){
    const nearby=nearbyDoor();doorAction.hidden=!nearby;
    if(nearby){doorAction.textContent=nearby.door.isOpen?'Close door':'Open door';doorAction.title=doorAction.textContent+(!touch&&doorShortcut?' (F)':'');}
    else doorFeedback.textContent='';
  }
  function operateDoor(){
    if(disposed||paused)return;const nearby=nearbyDoor();if(!nearby)return;
    if(nearby.door.toggle(nearby.x,nearby.z,radius)){
      doorStates.set(nearby.key,nearby.door.isOpen);doorFeedback.textContent='';
    }else doorFeedback.textContent='Step clear of the door to move it.';
    updateDoor();invalidate();
  }
  doorAction.onclick=()=>{operateDoor();canvas.focus({preventScroll:true});};
  function roomElevation(x,z,unit){return unit?.heightAt?.((x-unit.x)*unit.sign,(z-unit.z)*unit.sign,Math.max(0,camera.position.y-eyeHeight))??0;}
  function updateCamera(){
    const unit=layout?.units.find(u=>insideRoom(u,x,z));
    const ground=special?.heightAt?.(x,z)??roomElevation(x,z,unit);
    camera.position.set(x,eyeHeight+ground,z);camera.rotation.set(pitch,yaw,0,'YXZ');
    // Preserve a practical horizontal view of the telescope or window bays
    // when the tall room fills a portrait screen.
    let fov=68;
    const studyRoom=special?.plan&&special.roomAt(x,z);
    if(!studyRoom&&catalog.get(special?.plan?.rooms[0].id)?.views?.hallway)fov=80;
    if((studyRoom?.entryPitch!==undefined||unit?.room.kind==='photo-interior'||unit?.room.model==='shell-bay'||unit?.room.kind==='observatory'||unit?.room.kind==='commons'||unit?.room.kind==='circulation'||unit?.room.parlorModel||unit?.room.entryPitch!==undefined)&&camera.aspect<1){
      const halfAngle=unit?.room.kind==='observatory'?(unit.room.id==='whitin-observatory-fitz-clark-dome'?30:25):29;
      const portraitFov=2*Math.atan(Math.tan(T.MathUtils.degToRad(halfAngle))/camera.aspect);
      fov=T.MathUtils.clamp(T.MathUtils.radToDeg(portraitFov),68,108);
    }
    if(unit?.room.viewFov)fov=camera.aspect<1?unit.room.portraitFov:unit.room.viewFov;
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    updateDoor();
    if(special){const r=special.roomAt(x,z);report(r?specialUnits.get(r.id)||null:null);return;}
    // The solid walls hide the other rooms except for the door across the hall.
    for(const u of layout.units)u.group.visible=!unit||u===unit||Math.abs(u.x-unit.x)<1;
    report(unit||null);
  }
  function canStep(nx,nz){
    if(special)return special.contains(nx,nz);
    if(!safePoint(layout,nx,nz,Math.max(0,camera.position.y-eyeHeight)))return false;
    if(!layout.elevated.length)return true;
    const height=(px,pz)=>roomElevation(px,pz,layout.elevated.find(u=>insideRoom(u,px,pz)));
    return Math.abs(height(nx,nz)-height(x,z))<.31;
  }
  function move(dx,dz){
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.14));
    for(let i=0;i<steps;i++){
      const nx=x+dx/steps,nz=z+dz/steps;
      if(canStep(nx,z))x=nx;
      if(canStep(x,nz))z=nz;
    }
  }
  function tick(now){
    frame=0;if(paused||disposed||(!layout&&!special))return;
    const dt=Math.min(.08,last?Math.max(.001,(now-last)/1000):1/60);last=now;
    const f=sz+Number(held('forward','ArrowUp'))-Number(held('back','ArrowDown'));
    const r=sx+Number(held('right','ArrowRight'))-Number(held('left','ArrowLeft'));
    const turn=Number(held('lookLeft'))-Number(held('lookRight'));
    const moving=Math.abs(f)+Math.abs(r)+Math.abs(turn)>.005;
    if(moving){
      yaw+=turn*dt*1.8;
      const speed=(held('run')?3.8:2.1)*dt/Math.max(1,Math.hypot(f,r));
      move((r*Math.cos(yaw)-f*Math.sin(yaw))*speed,(-f*Math.cos(yaw)-r*Math.sin(yaw))*speed);
      if((special?special.isExit?.(x,z):x<layout.left+.015) && !exiting){
        exiting=true;resetInput();onExit?.();if(disposed)return;
        if(special)focusRoom(current?.room.id||inventory[0].id);else x=layout.left+.70;
        exiting=false;
      }
    }
    if(moving||dirty){updateCamera();graphics.render();dirty=false;}
    if(moving)request();else last=0;
  }
  function focusRoom(id,view){
    if(disposed||!catalog.has(id))return false;
    const plan=planRooms.get(id);
    if(plan&&special?.plan!==plan){
      const next=new T.Group();let model;
      try{model=planBuilder(next,plan,catalog,doorStates);model.spawn(id);}catch(e){releaseGroup(next);throw e;}
      swapScene(next,null,model);
    }
    if(special&&(!special.plan||plan)){
      const pos=special.spawn(id,view);
      x=pos.x;z=pos.z;yaw=pos.yaw??0;pitch=pos.pitch??-.045;
      resetInput();updateCamera();invalidate();return true;
    }
    const i=ordinaryRooms.findIndex(r=>r.id===id);
    if(!layout||layout.first!==pageStart(ordinaryRooms,i)){
      const next=new T.Group();let page;
      try{page=makePage(next,ordinaryRooms,i,building.name,renderPublicRoom,doorStates);}catch(e){releaseGroup(next);throw e;}
      swapScene(next,page,null);
    }
    const u=layout.units.find(v=>v.i===i);
    x=u.x;z=u.z+u.sign*(u.p.depth/2-.75);yaw=u.sign===1?0:Math.PI;
    pitch=u.room.entryPitch??(u.room.kind==='commons'?.16:u.room.kind==='observatory'||u.room.kind==='circulation'?.13:(u.room.kind==='gallery'||u.room.parlorModel)?.065:-.065);
    // Narrow entrances and actual furniture dimensions can constrain a view.
    // Pick the first clear point inside the same doorway.
    for(const offset of [0,-.27,.27,-.54,.54]){
      const testX=u.x+offset;
      if(safePoint(layout,testX,z)){x=testX;break;}
    }
    const pose=(view&&Object.hasOwn(u.room.views||{},view)?u.room.views[view]:null)||u.room.entryPose;
    if(pose&&Number.isFinite(pose.x)&&Number.isFinite(pose.z)){
      const px=u.x+u.sign*pose.x,pz=u.z+u.sign*pose.z;
      if(insideRoom(u,px,pz)&&safePoint(layout,px,pz)){
        x=px;z=pz;yaw+=pose.yaw??0;pitch=pose.pitch??pitch;
      }
    }
    resetInput();updateCamera();invalidate();return true;
  }
  async function enter(newPlace,newRooms,roomId,view){
    if(disposed)return;
    if(!Array.isArray(newRooms)||!newRooms.length)throw Error('This building has no modeled rooms.');
    const nextVersion=++version;
    const nextCatalog=new Map(newRooms.map(r=>[r.id,r])),nextPlans=new Map(),nextStates=new Map();
    for(const plan of residentialFloorPlans){
      for(const r of plan.rooms)if(nextCatalog.has(r.id))nextPlans.set(r.id,plan);
    }
    const ordinary=newRooms.filter(r=>!nextPlans.has(r.id));
    const garden=newPlace.id==='global-flora',porch=newPlace.id==='nehoiden-golf-house';
    const [buildSpecial,planSupport,nextBuilder]=await Promise.all([
      garden?import('./conservatory.js').then(m=>m.buildConservatory):
        porch?import('./golf-porch-visit.js').then(m=>m.buildGolfPorch):null,
      nextPlans.size?import('./indoor-floor-plan.js'):null,
      porch?null:publicRoomBuilder(ordinary),prepareWindowViews(newPlace.id)
    ]);
    if(disposed||nextVersion!==version)return;
    const target=nextCatalog.get(roomId)||newRooms[0],plan=nextPlans.get(target.id);
    const next=new T.Group();let page=null,custom=null;
    try{
      if(buildSpecial)custom=buildSpecial(next,newRooms);
      else if(plan)custom=planSupport.createPlanFloor(next,plan,nextCatalog,nextStates);
      else page=makePage(next,ordinary,ordinary.indexOf(target),newPlace.name,nextBuilder,nextStates);
      if(custom)custom.spawn(target.id);
    }catch(e){releaseGroup(next);throw e;}
    swapScene(next,page,custom);
    building=newPlace;inventory=newRooms;ordinaryRooms=ordinary;catalog=nextCatalog;planRooms=nextPlans;doorStates=nextStates;
    planBuilder=planSupport?.createPlanFloor;renderPublicRoom=nextBuilder;
    specialUnits=new Map(inventory.map(room=>[room.id,{room}]));
    label.textContent=building.name+(garden?' · Biomes':porch?'':' · Rooms');
    select.replaceChildren();
    for(const room of inventory){const o=element('option','',room.name);o.value=room.id;select.append(o);}
    refreshBindings();
    focusRoom(target.id,view);
    canvas.focus({preventScroll:true});
  }
  select.onchange=()=>{focusRoom(select.value);canvas.focus({preventScroll:true});};
  canvas.addEventListener('keydown',e=>{
    if(paused||e.ctrlKey||e.metaKey||e.altKey)return;
    if(doorShortcut&&e.code==='KeyF'&&nearbyDoor()){e.preventDefault();e.stopPropagation();if(!e.repeat)operateDoor();return;}
    if(!movement.has(e.code))return;
    e.preventDefault();e.stopPropagation();pressed.add(e.code);request();
  },opts);
  window.addEventListener('keyup',e=>{pressed.delete(e.code);},opts);
  canvas.addEventListener('blur',resetInput,opts);window.addEventListener('blur',resetInput,opts);
  canvas.addEventListener('pointerdown',e=>{
    if(paused||drag||e.button!==0)return;
    canvas.focus({preventScroll:true});e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
  },opts);
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    yaw-=(e.clientX-drag.x)*.004;pitch=clamp(pitch-(e.clientY-drag.y)*.0033,-1.15,1.13);
    drag.x=e.clientX;drag.y=e.clientY;invalidate();
  },opts);
  function stickMove(e){
    const box=stick.getBoundingClientRect();let dx=(e.clientX-box.left-box.width/2)/31,dz=(e.clientY-box.top-box.height/2)/31;
    const len=Math.max(1,Math.hypot(dx,dz));sx=dx/len;sz=-dz/len;knob.style.transform='translate('+sx*28+'px,'+(-sz*28)+'px)';request();
  }
  stick.addEventListener('pointerdown',e=>{
    if(paused||stickId!==null)return;
    e.preventDefault();canvas.focus({preventScroll:true});stickId=e.pointerId;stick.setPointerCapture(stickId);stickMove(e);
  },opts);
  stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)stickMove(e);},opts);
  for(const ev of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null;},opts);
    stick.addEventListener(ev,e=>{if(stickId===e.pointerId){stickId=null;sx=sz=0;knob.style.transform='';}},opts);
  }
  const observer=new ResizeObserver(invalidate);observer.observe(container);
  function setPaused(value){if(disposed)return;paused=!!value;resetInput();last=0;if(paused){cancelAnimationFrame(frame);frame=0;}else{canvas.focus({preventScroll:true});invalidate();}}
  function dispose(){if(disposed)return;disposed=true;events.abort();observer.disconnect();cancelAnimationFrame(frame);graphics.dispose();if(meshRoot)releaseGroup(meshRoot);root.remove();}
  signal?.addEventListener('abort',dispose,{once:true,signal:events.signal});
  try{await enter(place,rooms,initialRoomId,initialView);signal?.throwIfAborted();}catch(e){dispose();throw e;}
  return {enter,focusRoom,dispose,setPaused,get roomName(){return current?.room.name||(special?.plan?special.plan.label:special?'Conservatory':'Connecting hall');},get state(){return {x,y:camera.position.y,z,yaw,pitch,roomId:current?.room.id||null};}};
}
