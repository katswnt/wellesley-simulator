import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorSession} from '../dist/interiors.js';
import {profileFor,roomBuilder} from '../dist/indoor-kit.js';
import {furnishResidence} from '../dist/residential-props.js';
import {furnishAcademic} from '../dist/academic-props.js';
import {residenceRooms} from '../dist/residence-rooms.js';
import {academicRooms} from '../dist/room-catalog.js';
import {assignBinding,loadMovementSettings,saveMovementSettings} from '../dist/movement-settings.js';

function browser() {
  const frames=new Map();let counter=0,now=0;
  globalThis.requestAnimationFrame=fn=>{frames.set(++counter,fn);return counter;};
  globalThis.cancelAnimationFrame=id=>frames.delete(id);
  const resizeCallbacks=new Set();
  globalThis.ResizeObserver=class{
    constructor(fn){this.fn=fn;}
    observe(){resizeCallbacks.add(this.fn);}
    disconnect(){resizeCallbacks.delete(this.fn);}
  };
  const image=(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4).fill(180)});
  const nodes=[];
  class Node extends EventTarget{
    constructor(tag){super();this.tag=tag;this.style={};this.children=[];this.attrs={};this.clientWidth=64;this.clientHeight=48;nodes.push(this);}
    focus(){document.activeElement=this;}
    setAttribute(k,v){this.attrs[k]=v;}
    removeAttribute(k){delete this.attrs[k];}
    append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
    replaceChildren(...nodes){this.children=[];this.append(...nodes);}
    remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
    getContext(type){
      if(type!=='2d')return null;
      return new Proxy({}, {get:(_,k)=>{
        if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop(){}});
        if(k==='measureText')return v=>({width:v.length*12});
        if(k==='createImageData')return image;
        if(k==='getImageData')return (x,y,w,h)=>image(w,h);
        if(k==='putImageData')return i=>{this.image=i;};
        return ()=>{};
      }});
    }
  }
  globalThis.window=new EventTarget();window.devicePixelRatio=1;window.matchMedia=()=>({matches:false});
  globalThis.document={createElement:tag=>new Node(tag),createTextNode:text=>({textContent:text})};
  const frame=()=>{const next=Array.from(frames.values());frames.clear();now+=75;for(const fn of next)fn(now);};
  return {host:new Node('section'),nodes,frame,resize:()=>resizeCallbacks.forEach(fn=>fn()),steps(n){for(let i=0;i<n;i++)frame();}};
}

test('documented rooms can be entered, crossed into the model hall and exited on foot',async()=>{
  const {host,nodes,frame,steps}=browser();
  const rooms=residenceRooms.filter(r=>r.buildingId==='severance-hall');
  const seen=[];let exits=0;
  const session=await createInteriorSession(host,{place:{name:'Severance Hall'},rooms,initialRoomId:rooms[0].id,onRoomChange:r=>seen.push(r?.id??null),onExit:()=>exits++});
  frame();const canvas=nodes.find(n=>n.attrs['aria-label']==='Interior exploration view');
  assert.ok(new Set(canvas.image.data).size>15);assert.equal(session.state.roomId,rooms[0].id);
  function hold(code,count){
    canvas.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code}));
    steps(count);window.dispatchEvent(Object.assign(new Event('keyup'),{code}));frame();
  }
  hold('KeyS',16);
  assert.equal(session.roomName,'Connecting hall');assert.ok(seen.includes(null));
  // In the center of the corridor, west heads back through the exterior door.
  hold('KeyA',80);assert.equal(exits,1);
  const last=rooms.at(-1);assert.ok(session.focusRoom(last.id));assert.equal(session.roomName,last.name);
  assert.equal(session.focusRoom('not-a-room'),false);
  const before=session.state;session.setPaused(true);hold('KeyW',10);assert.deepEqual(session.state,before);
  session.dispose();assert.equal(host.children.length,0);
});

test('all catalog rooms have bounded scenery profiles and documented dimensions take precedence',()=>{
  for(const r of [...residenceRooms,...academicRooms]){
    const p=profileFor(r);
    assert.ok(p.width>2&&p.depth>3&&p.height>2&&Number.isFinite(p.seed),r.id);
    const builder={box(){},round(){}};
    const furnish=r.kind==='residence'?furnishResidence:furnishAcademic;
    const bounds=furnish(builder,p,r),spawn=p.depth/2-.75;
    for(const [l,t,right,bottom] of bounds){
      assert.ok([l,t,right,bottom].every(Number.isFinite)&&l<=right&&t<=bottom,r.id);
      assert.ok(!(l-.21<0&&right+.21>0&&t-.21<spawn&&bottom+.21>spawn),r.id+' has a clear entry');
    }
  }
  const p=profileFor({name:'Sample classroom',kind:'classroom',id:'x',dimensions:{width:5.4,depth:6.4,height:3.7}});
  assert.equal(p.width,5.4);assert.equal(p.depth,6.4);assert.equal(p.height,3.7);
});

test('Global Flora uses a continuous biome model and places the visitor on its raised walkway',async()=>{
  const {gardenRooms}=await import('../dist/garden-rooms.js');
  const {host,frame}=browser();
  const session=await createInteriorSession(host,{place:{id:'global-flora',name:'Global Flora'},rooms:gardenRooms,initialRoomId:'global-flora-wet'});
  frame();
  for(const r of gardenRooms){
    assert.ok(session.focusRoom(r.id));assert.equal(session.roomName,r.name);
    assert.ok(session.state.y>2.8,r.id+' starts on the elevated route');
  }
  const rooms=residenceRooms.filter(r=>r.buildingId==='beebe-hall');
  await session.enter({id:'beebe-hall',name:'Beebe Hall'},rooms,rooms[0].id);
  frame();assert.equal(session.roomName,rooms[0].name);assert.equal(session.state.y,1.62);
  session.dispose();assert.equal(host.children.length,0);
});

test('a direct conservatory load tolerates resize and key input before the custom scene resolves',async()=>{
  const {gardenRooms}=await import('../dist/garden-rooms.js');
  const {host,nodes,resize,frame}=browser(),place={id:'global-flora',name:'Global Flora'};
  const pending=createInteriorSession(host,{place,rooms:gardenRooms,initialRoomId:'global-flora-dry'});
  const canvas=nodes.find(n=>n.attrs['aria-label']==='Interior exploration view'&&n.tag==='canvas');
  resize();frame();
  canvas.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code:'KeyW'}));
  frame();
  const session=await pending;frame();
  assert.equal(session.state.roomId,'global-flora-dry');
  const select=nodes.find(n=>n.id==='wellesley-indoor-select');
  assert.deepEqual(select.children.map(n=>n.value),gardenRooms.map(r=>r.id));
  assert.equal(select.value,'global-flora-dry');
  const rooms=residenceRooms.filter(r=>r.buildingId==='beebe-hall');
  await session.enter({id:'beebe-hall',name:'Beebe Hall'},rooms,rooms[0].id);
  const old=session.state;
  await assert.rejects(session.enter(place,[{id:'invalid',name:'Invalid'}],'invalid'));
  resize();frame();
  assert.deepEqual(session.state,old);
  assert.deepEqual(select.children.map(n=>n.value),rooms.map(r=>r.id));
  const reload=session.enter(place,gardenRooms,'global-flora-wet');
  session.dispose();await reload;resize();frame();
  assert.equal(host.children.length,0);
});

test('cancelling a direct visit before its model loads leaves no canvas, observer or room callback',async()=>{
  const {gardenRooms}=await import('../dist/garden-rooms.js');
  const {host,frame,resize}=browser(),controller=new AbortController();
  const seen=[];
  const pending=createInteriorSession(host,{place:{id:'global-flora',name:'Global Flora'},rooms:gardenRooms,signal:controller.signal,onRoomChange:r=>seen.push(r)});
  resize();controller.abort();frame();
  await assert.rejects(pending,{name:'AbortError'});
  resize();frame();
  assert.equal(host.children.length,0);assert.deepEqual(seen,[]);
});

test('public gallery deep links and both observing domes keep their own navigable rooms',async()=>{
  const {roomsIn}=await import('../dist/room-directory.js');
  const {host,nodes,steps,frame}=browser();
  const id='whitin-observatory',place={id,name:'Whitin Observatory'},rooms=roomsIn(id);
  const session=await createInteriorSession(host,{place,rooms,initialRoomId:id+'-fitz-clark-dome'});
  const canvas=nodes.find(n=>n.attrs['aria-label']==='Interior exploration view'&&n.tag==='canvas');
  function hold(code,ticks){
    canvas.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code}));
    steps(ticks);window.dispatchEvent(Object.assign(new Event('keyup'),{code}));frame();
  }
  frame();
  for(const room of rooms.filter(r=>r.kind==='observatory')){
    assert.ok(session.focusRoom(room.id));frame();
    const start=session.state,r=room.dimensions.width/2;
    assert.ok(new Set(canvas.image.data).size>18,room.id+' renders in the software renderer');
    hold('KeyD',20);
    assert.ok(Math.abs(session.state.x-start.x)>.4,room.id+' visitor can walk beside the scope');
    assert.ok(Math.hypot(session.state.x-start.x,r-.75)<=r-.209,room.id+' round wall stops the visitor');
    assert.equal(session.state.roomId,room.id);
    session.focusRoom(room.id);hold('KeyS',10);assert.equal(session.roomName,'Connecting hall');
  }
  assert.ok(session.focusRoom(id+'-114'));assert.equal(session.state.roomId,id+'-114');
  for(const [id,name,key] of [['davis-museum','Davis Museum','upper-gallery'],['jewett-arts-center','Jewett Arts Center','art-gallery']]){
    await session.enter({id,name},roomsIn(id),id+'-'+key);frame();
    assert.equal(session.state.roomId,id+'-'+key);assert.ok(new Set(canvas.image.data).size>18);
    hold('KeyS',10);assert.equal(session.roomName,'Connecting hall');
  }
  session.dispose();assert.equal(host.children.length,0);
});


test('the two Quad parlors keep clear entries and room-specific models on the software renderer',async()=>{
  const {Group}=await import('../dist/vendor/three.module.min.js');
  const {buildCazenoveParlor}=await import('../dist/cazenove-parlor.js');
  const {buildQuadParlor}=await import('../dist/quad-parlors.js');
  const {host,nodes,steps,frame}=browser();
  for(const [id,build] of [['cazenove-hall-drawing-room',buildCazenoveParlor],['pomeroy-hall-living-room',buildQuadParlor]]){
    const room=residenceRooms.find(r=>r.id===id),p=profileFor(room),group=new Group(),builder=roomBuilder(group);
    assert.equal(p.height,5.79);assert.ok(room.photoPage&&room.basis.includes('approximate'));
    assert.equal(build(group,builder,p,{id:'other-room'}),null);
    const blocks=build(group,builder,p,room);builder.finish();
    assert.ok(blocks.length>=10);
    for(const box of blocks){
      const [l,t,r,b]=box;
      assert.ok(box.every(Number.isFinite)&&l<r&&t<b);
      assert.ok(!(l-.21<0&&r+.21>0&&t-.21<p.depth/2-.75&&b+.21>p.depth/2-.75),id+' clear arrival');
    }
    let triangles=0,draws=0;
    group.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;draws++;}});
    assert.ok(triangles>500&&triangles<19000,`${id} has ${triangles} triangles`);
    assert.ok(draws<32,`${id} uses ${draws} draw calls`);
    const session=await createInteriorSession(host,{place:{id:room.buildingId,name:room.buildingId},rooms:residenceRooms.filter(r=>r.buildingId===room.buildingId),initialRoomId:id});frame();
    const canvas=nodes.filter(n=>n.attrs['aria-label']==='Interior exploration view'&&n.tag==='canvas').at(-1);
    assert.equal(session.state.roomId,id);assert.ok(new Set(canvas.image.data).size>18);
    const start=session.state;
    const hold=(code,ticks)=>{canvas.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code}));steps(ticks);window.dispatchEvent(Object.assign(new Event('keyup'),{code}));frame();};
    hold('KeyW',9);assert.ok(Math.hypot(session.state.x-start.x,session.state.z-start.z)>.60);
    session.focusRoom(id);hold('KeyS',12);assert.equal(session.roomName,'Connecting hall');
    assert.ok(session.focusRoom(room.buildingId+'-single'));assert.equal(session.state.roomId,room.buildingId+'-single');
    session.dispose();assert.equal(host.children.length,0);
  }
});


test('Wang Center visitors can climb the switchback, descend and revisit its three other rooms',async()=>{
  const {roomsIn,matchingRooms}=await import('../dist/room-directory.js');
  const rooms=roomsIn('campus-center'),id='campus-center-main-stair';
  assert.ok(matchingRooms('Wang 105').some(b=>b.rooms.some(r=>r.id==='campus-center-tishman-commons')));
  const {host,nodes,steps,frame}=browser();
  const session=await createInteriorSession(host,{place:{id:'campus-center',name:'Lulu Chow Wang Campus Center'},rooms,initialRoomId:id});
  frame();const canvas=nodes.find(n=>n.attrs['aria-label']==='Interior exploration view');
  const initial=session.state,sign=Math.sign(Math.cos(initial.yaw));
  const z0=rooms.find(r=>r.id===id).dimensions.depth/2-.75;
  function location(){const state=session.state;return {x:sign*(state.x-initial.x),z:z0+sign*(state.z-initial.z),y:state.y};}
  function walk(key,shouldStop,limit=120){
    canvas.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code:key}));
    for(let i=0;i<limit&&!shouldStop(location());i++)steps(1);
    window.dispatchEvent(Object.assign(new Event('keyup'),{code:key}));frame();
    assert.ok(shouldStop(location()),`${key} stopped at ${JSON.stringify(location())}`);
  }
  walk('KeyA',p=>p.x< -3.32);walk('KeyW',p=>p.z<.25);
  assert.ok(location().y>initial.y+.72&&location().y<initial.y+1.12);
  walk('KeyW',p=>p.z< -3.52);assert.ok(Math.abs(location().y-initial.y-1.70)<.02);
  walk('KeyD',p=>p.x>3.32);walk('KeyS',p=>p.z>3.60);
  assert.ok(Math.abs(location().y-initial.y-3.40)<.02);
  // The rail across the upper landing prevents a drop back to the entrance.
  canvas.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code:'KeyS'}));steps(12);
  window.dispatchEvent(Object.assign(new Event('keyup'),{code:'KeyS'}));frame();
  assert.ok(location().z<4.54&&Math.abs(location().y-initial.y-3.40)<.02);
  walk('KeyW',p=>p.z< -3.52);walk('KeyA',p=>p.x< -3.32);walk('KeyS',p=>p.z>3.62);
  assert.equal(location().y,initial.y);
  for(const roomId of ['campus-center-tishman-commons','campus-center-210','campus-center-413']){
    assert.ok(session.focusRoom(roomId));frame();assert.equal(session.state.roomId,roomId);assert.equal(session.state.y,1.62);
    assert.ok(new Set(canvas.image.data).size>18);
  }
  session.dispose();assert.equal(host.children.length,0);
});


test('an illustrative room door opens from each side, blocks a closed crossing and retains state while changing rooms',async()=>{
  const {roomsIn}=await import('../dist/room-directory.js');
  const {host,nodes,steps,frame}=browser();
  const id='beebe-hall-2018-110',rooms=roomsIn('beebe-hall'),closedRoom=rooms.find(r=>r.id===id);
  assert.ok(closedRoom);
  const session=await createInteriorSession(host,{place:{id:'beebe-hall',name:'Beebe Hall'},rooms,initialRoomId:id});frame();
  const canvas=nodes.find(n=>n.attrs['aria-label']==='Interior exploration view');
  const button=nodes.find(n=>n.className==='room-door-action');
  const note=nodes.find(n=>n.className==='room-note');
  const hold=(code,ticks=1)=>{canvas.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code}));steps(ticks);window.dispatchEvent(Object.assign(new Event('keyup'),{code}));frame();};
  assert.match(note.textContent,/illustrative room study/i);assert.equal(button.textContent,'Close door');assert.equal(button.hidden,false);
  hold('KeyF');assert.equal(button.textContent,'Open door');
  hold('KeyS',17);assert.equal(session.state.roomId,id);
  hold('KeyF');assert.equal(button.textContent,'Close door');hold('KeyS',8);
  assert.equal(session.state.roomId,null);assert.match(session.roomName,/110/);
  button.onclick();frame();assert.equal(button.textContent,'Open door');hold('KeyW',14);assert.equal(session.state.roomId,null);
  button.onclick();frame();hold('KeyW',6);assert.equal(session.state.roomId,id);
  session.focusRoom('beebe-hall-single');frame();assert.equal(session.state.roomId,'beebe-hall-single');
  assert.equal(button.textContent,'Close door');button.onclick();frame();assert.equal(button.textContent,'Open door');
  session.focusRoom(id);frame();assert.equal(button.textContent,'Close door');
  session.focusRoom('beebe-hall-single');frame();assert.equal(button.textContent,'Open door');
  session.dispose();
});


test('entering a room reloads saved movement, look and run keys and leaves an accessible door button',async t=>{
  const {roomsIn}=await import('../dist/room-directory.js');
  const saved=new Map();
  const originalStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}});
  t.after(()=>{if(originalStorage)Object.defineProperty(globalThis,'localStorage',originalStorage);else delete globalThis.localStorage;});
  const {host,nodes,steps,frame}=browser(),id='beebe-hall-2018-110',rooms=roomsIn('beebe-hall'),place={id:'beebe-hall',name:'Beebe Hall'};
  const session=await createInteriorSession(host,{place,rooms,initialRoomId:id});
  t.after(()=>session.dispose());
  const canvas=nodes.find(n=>n.attrs['aria-label']==='Interior exploration view');
  const tip=nodes.find(n=>n.className==='room-tip'),button=nodes.find(n=>n.className==='room-door-action');
  function hold(...codes){
    for(const code of codes)canvas.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code}));
    steps(3);
    for(const code of codes)window.dispatchEvent(Object.assign(new Event('keyup'),{code}));
    frame();
  }
  function travel(...codes){
    session.focusRoom(id);frame();const start=session.state;
    hold(...codes);
    return {x:session.state.x-start.x,z:session.state.z-start.z,yaw:session.state.yaw-start.yaw};
  }
  assert.equal(button.attrs['aria-keyshortcuts'],'F');
  assert.deepEqual(travel('ShiftRight','ArrowUp'),travel('ShiftLeft','ArrowUp'));
  const settings=loadMovementSettings();
  for(const [action,key] of Object.entries({forward:'KeyF',left:'KeyJ',back:'KeyK',right:'KeyI',lookLeft:'Digit3',lookRight:'Digit4',run:'KeyU'})){
    assert.equal(assignBinding(settings,action,key),true,action);
  }
  assert.equal(saveMovementSettings(settings),true);
  await session.enter(place,rooms,id);frame();
  assert.match(tip.textContent,/F\/J\/K\/I or arrows to walk.*3\/4 to look.*U to run/);
  assert.equal(button.attrs['aria-keyshortcuts'],undefined);assert.doesNotMatch(button.title,/\(F\)/);
  assert.deepEqual(travel('KeyW','KeyQ'),{x:0,z:0,yaw:0});
  const forward=travel('KeyF');
  assert.ok(Math.hypot(forward.x,forward.z)>.15);
  assert.equal(button.textContent,'Close door');
  assert.deepEqual(travel('ArrowUp'),forward);
  for(const [remap,arrow] of [['KeyJ','ArrowLeft'],['KeyK','ArrowDown'],['KeyI','ArrowRight']]){
    const movement=travel(remap);assert.ok(Math.hypot(movement.x,movement.z)>.15);assert.deepEqual(travel(arrow),movement);
  }
  assert.ok(travel('Digit3').yaw>0);assert.ok(travel('Digit4').yaw<0);
  const run=travel('KeyU','KeyF');assert.ok(Math.hypot(run.x,run.z)>Math.hypot(forward.x,forward.z)*1.7);
  assert.deepEqual(travel('ShiftLeft','KeyF'),forward);
  session.focusRoom(id);frame();
  assert.equal(button.tag,'button');assert.equal(button.hidden,false);button.focus();assert.equal(document.activeElement,button);
  button.onclick();assert.equal(button.textContent,'Open door');assert.equal(document.activeElement,canvas);
});

test('each residential study has an independent openable door between its own vignette and short corridor',async()=>{
  const {residentialFloorPlans}=await import('../dist/residential-floor-plans.js');
  const {createPlanFloor}=await import('../dist/indoor-floor-plan.js');
  const {Group}=await import('../dist/vendor/three.module.min.js');
  const catalog=new Map(residenceRooms.map(r=>[r.id,r]));browser();
  for(const plan of residentialFloorPlans){
    assert.equal(plan.illustrative,true);assert.equal(plan.rooms.length,1);assert.equal(plan.halls.length,1);
    const model=createPlanFloor(new Group(),plan,catalog),[{door:[a,b],id}]=plan.rooms;
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/len,nz=(b[0]-a[0])/len,x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
    const spawn=model.spawn(id);assert.equal(model.roomAt(spawn.x,spawn.z)?.id,id);assert.ok(model.contains(spawn.x,spawn.z));
    const side=.40,inside=model.roomAt(x+side*nx,z+side*nz)?.id===id?1:-1;
    const from=[x+inside*side*nx,z+inside*side*nz],to=[x-inside*side*nx,z-inside*side*nz];
    const near=model.nearestDoor(...from);assert.ok(near,id+' nearby door');assert.equal(near.door.isOpen,true);
    for(const t of [-.4,-.2,0,.2,.4])assert.ok(model.contains(x+t*nx,z+t*nz),id+' clear open threshold');
    assert.equal(model.roomAt(...from)?.id,id);assert.equal(model.roomAt(...to),undefined);
    near.door.setOpen(false);assert.equal(model.contains(x,z),false);
  }
});

test('ordinary bedrooms open onto independent sample corridors with no additional bedroom doors',async()=>{
  const {roomsIn}=await import('../dist/room-directory.js');
  const {host,nodes,frame,steps}=browser(),seen=[];
  const rooms=roomsIn('beebe-hall');
  const session=await createInteriorSession(host,{place:{id:'beebe-hall',name:'Beebe Hall'},rooms,initialRoomId:'beebe-hall-single',onRoomChange:r=>seen.push(r?.id)});
  const canvas=nodes.find(n=>n.attrs['aria-label']==='Interior exploration view');frame();
  const hold=(code,ticks)=>{canvas.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code}));steps(ticks);window.dispatchEvent(Object.assign(new Event('keyup'),{code}));frame();};
  hold('KeyS',60);
  assert.equal(session.state.roomId,null);
  assert.match(nodes.find(n=>n.className==='room-note').textContent,/illustrative corridor/i);
  for(const code of ['KeyD','KeyS','KeyA'])hold(code,15);
  assert.ok(seen.every(id=>!id||id==='beebe-hall-single'));
  assert.ok(session.focusRoom('beebe-hall-double'));assert.equal(session.state.roomId,'beebe-hall-double');session.dispose();
});

test('TZE visitors can walk the stage beneath the gallery and members can reach its upper surface',async()=>{
  const {roomsIn,nearestEntrance,matchingRooms}=await import('../dist/room-directory.js');
  const {roomBuildingById}=await import('../dist/room-buildings.js');
  const {setTzeMember}=await import('../dist/society-affiliation.js');
  const id='tau-zeta-epsilon',roomId=id+'-visitor-parlor',place=roomBuildingById.get(id),rooms=roomsIn(id);
  assert.equal(place.footprint,59);assert.equal(nearestEntrance(...place.arrival)?.id,id);
  assert.equal(rooms.length,4);assert.deepEqual(matchingRooms('tze').flatMap(s=>s.rooms.map(r=>r.id)),rooms.map(r=>r.id));
  const {host,nodes,frame,steps}=browser();
  const session=await createInteriorSession(host,{place,rooms,initialRoomId:id+'-upstairs'});frame();
  const canvas=nodes.find(n=>n.attrs['aria-label']==='Interior exploration view');
  function move(code,n,until=()=>false){
    canvas.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code}));
    for(let i=0;i<n&&!until(session.state);i++)steps(1);
    window.dispatchEvent(Object.assign(new Event('keyup'),{code}));frame();
  }
  try{
    for(const r of rooms){assert.ok(session.focusRoom(r.id));frame();assert.equal(session.state.roomId,r.id);assert.ok(new Set(canvas.image.data).size>16);}
    assert.ok(!session.focusRoom(id+'-upstairs'));assert.ok(session.focusRoom(roomId,'stage'));
    assert.ok(session.state.yaw>3&&session.state.pitch>.12);
    const z=session.state.z;move('KeyW',27,s=>s.z>z+3.62);
    assert.ok(session.state.y>1.79&&session.state.y<1.84,'a visitor stands on the stage below its gallery');
    for(const member of [false,true,false]){
      setTzeMember(member);
      const nearStair={x:-3.48,z:.05,yaw:Math.PI,pitch:.18};
      await session.enter(place,rooms.map(r=>r.id===roomId?{...r,entryPose:nearStair}:r),roomId);frame();
      const start=session.state;move('KeyW',52,s=>member&&s.z-start.z>6.82);
      const landing=session.state;
      if(member){
        assert.ok(landing.y>4.30);
        move('KeyA',36,s=>s.x-start.x>3.42);
        assert.ok(session.state.x>start.x+3.4&&session.state.y>4.30,'member walks onto the balcony above the same stage');
      }else{
        assert.ok(landing.z-start.z>2.2&&landing.z-start.z<2.5,'guest stops at the fleur-de-lis gate');
        move('KeyW',12);assert.ok(session.state.z-start.z<2.41,'the closed gate stays impassable under continued input');
        move('KeyS',30);assert.equal(session.state.y,start.y);
      }
    }
  }finally{setTzeMember(false);session.dispose();}
});

test('Clapp enters Special Collections, keeps a separate working door and can be left on foot',async()=>{
  const {roomsIn,entrancePortals,walkInRoom,matchingRooms}=await import('../dist/room-directory.js');
  const {crossesThreshold}=await import('../dist/walk-in.js');
  const {featuredRooms}=await import('../dist/places.js');
  const [building,id]=featuredRooms['rare-books'],rooms=roomsIn(building);
  assert.equal(building,'clapp-library');
  assert.equal(id,'clapp-library-special-collections');
  assert.ok(rooms.some(r=>r.id==='clapp-library-book-arts'));
  const portals=entrancePortals.filter(p=>p.building.id===building&&!p.exteriorOnly);
  assert.ok(portals.length>=2);
  for(const p of portals){
    const [x,z]=p.door,dx=p.arrival[0]-x,dz=p.arrival[1]-z,l=Math.hypot(dx,dz);
    const at=d=>({x:x+d*dx/l,z:z+d*dz/l,move:'ground'}),depth=p.walkInDepth??1.42;
    assert.ok(crossesThreshold(p,at(depth+.43),at(depth-.23)));
    assert.equal(walkInRoom(building,p),id);
  }
  for(const q of ['lib rare books','special collections'])assert.ok(matchingRooms(q).some(row=>row.rooms.some(r=>r.id===id)));
  const {host,nodes,frame,steps}=browser(),seen=[];
  let exits=0;
  const session=await createInteriorSession(host,{place:portals[0].building,rooms,initialRoomId:walkInRoom(building),onRoomChange:r=>seen.push(r?.id??null),onExit:()=>exits++});
  frame();
  const canvas=nodes.find(n=>n.attrs['aria-label']==='Interior exploration view');
  const button=nodes.find(n=>n.className==='room-door-action');
  const hold=(code,count=1)=>{
    canvas.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code}));
    steps(count);window.dispatchEvent(Object.assign(new Event('keyup'),{code}));frame();
  };
  assert.equal(session.state.roomId,id);
  assert.match(nodes.find(n=>n.className==='room-note').textContent,/Fourth floor.*Illustrative/);
  assert.ok(new Set(canvas.image.data).size>15);
  assert.equal(button.textContent,'Close door');
  const entry=session.state;
  hold('KeyW',54);
  assert.ok(session.state.z<entry.z-7.9,'walk down the center aisle');
  assert.equal(button.hidden,true,'the Browning exhibit is not an exit');
  hold('KeyW',12);
  assert.ok(session.state.z>entry.z-8.8,'stop at the display');
  assert.equal(exits,0);
  session.focusRoom(id);frame();
  hold('KeyF');assert.equal(button.textContent,'Open door');
  session.focusRoom('clapp-library-book-arts');frame();
  session.focusRoom(id);frame();assert.equal(button.textContent,'Open door');
  hold('KeyS',18);assert.equal(session.state.roomId,id);
  button.onclick();frame();assert.equal(button.textContent,'Close door');
  hold('KeyS',9);assert.equal(session.roomName,'Connecting hall');
  button.onclick();frame();assert.equal(button.textContent,'Open door');
  hold('KeyW',12);assert.equal(session.state.roomId,null);
  hold('KeyF');hold('KeyW',7);assert.equal(session.state.roomId,id);
  session.focusRoom(id);frame();hold('KeyS',16);hold('KeyA',70);
  assert.ok(seen.includes(null));assert.equal(exits,1);
  session.dispose();assert.equal(host.children.length,0);
});

test('Clapp has walkable close-ups of three collection items and the Browning door',async()=>{
  const {featuredRooms}=await import('../dist/places.js');
  const {roomsIn}=await import('../dist/room-directory.js');
  const {buildPhotoRoom}=await import('../dist/academic-photo-rooms.js');
  const {Group}=await import('../dist/vendor/three.module.min.js');
  const {host,frame}=browser(),[building,id]=featuredRooms['rare-books'];
  const rooms=roomsIn(building),room=rooms.find(r=>r.id===id),group=new Group(),b=roomBuilder(group);
  const {solids,door}=buildPhotoRoom(group,b,profileFor(room),room);b.finish();
  const labels=group.children.map(m=>m.name).join(' ');
  assert.match(labels,/Quattro reami/);assert.match(labels,/Plantarum succulentarum historia/);
  assert.match(labels,/Songs of Innocence/);assert.match(labels,/Browning door/);
  assert.match(room.basis,/illustrative/);
  assert.equal(room.source,'https://library.wellesley.edu/special-collections/');
  group.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));});
  const session=await createInteriorSession(host,{place:{id:building,name:'Clapp Library'},rooms,initialRoomId:id});frame();
  const entry=session.state;
  for(const suffix of ['manuscript','botanical','blake','letters']){
    const [buildingId,roomId,view]=featuredRooms['rare-books-'+suffix];
    assert.equal(buildingId,building);assert.equal(roomId,id);
    const pose=room.views[view];assert.ok(pose);
    session.focusRoom(id,view);frame();
    assert.ok(Math.abs(session.state.x-entry.x-pose.x)<1e-6,view);
    assert.ok(Math.abs(session.state.z-entry.z-(pose.z-room.entryPose.z))<1e-6,view);
    for(let n=0;n<=80;n++){
      const x=pose.x*n/80,z=room.entryPose.z+(pose.z-room.entryPose.z)*n/80;
      assert.ok(!door.blocks(x,z));
      assert.ok(!solids.some(([l,t,r,b])=>x>l-.21&&x<r+.21&&z>t-.21&&z<b+.21),'clear walk to '+view);
    }
  }
  session.dispose();
});
