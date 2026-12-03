import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Texture} from '../dist/vendor/three.module.min.js';
import {Batch} from '../dist/landscape-kit.js';
import {addWindowLights,collectWindows,isGlass,isPane,isRestless,litShare,nominalHour,roomLit} from '../dist/window-lights.js';

const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
// A rectangle of glass on a wall that runs east to west at z, drawn the way the building modules draw one.
const pane=(batch,x0,x1,y0,y1,z,color='#6a8791')=>batch.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],color);
const drawn=(batch,map=null)=>{
  const scene=new Scene();batch.mesh(scene,map);
  const {position,color,uv}=scene.children[0].geometry.attributes;
  return {scene,source:{position:position.array,color:color.array,uv:uv.array,textured:Boolean(map)}};
};
const hall=[[0,0],[20,0],[20,10],[0,10]],shed=[[40,0],[50,0],[50,10],[40,10]];

test('fewer rooms are lit as the night goes on',()=>{
  const late=[20.5,22,23,24,25,26,27];
  for(let i=1;i<late.length;i++)assert.ok(litShare(late[i])<litShare(late[i-1]),late[i]+' is not darker than '+late[i-1]);
  assert.ok(litShare(20.5)>.55,'most rooms are lit in mid-evening');
  assert.ok(litShare(3)<=.06,'a few are lit at three in the morning');
  assert.ok(litShare(nominalHour.dusk)<litShare(20.5),'lights are still coming on at dusk');
  assert.equal(litShare(-2),litShare(22));
  assert.ok(Math.abs(litShare(23.999)-litShare(0))<.001,'midnight has no jump');
  for(let hour=0;hour<24;hour+=.25)assert.ok(litShare(hour)>0&&litShare(hour)<1);
});

test('most rooms hold steady and a few come and go',()=>{
  const seeds=Array.from({length:4000},(_,i)=>(i+.5)/4000),restless=seeds.filter(isRestless),steady=seeds.filter(seed=>!isRestless(seed));
  assert.ok(restless.length>600&&restless.length<1000,restless.length+' of 4,000 rooms are restless');
  for(const share of [.6,.3,.05]){
    const lit=seeds.filter(seed=>roomLit(seed,share,200)).length/seeds.length;
    assert.ok(Math.abs(lit-share)<.05,lit+' of rooms are lit for a share of '+share);
  }
  // A steady room does not change, and one dark at ten is dark at three.
  for(const seed of steady){
    assert.equal(roomLit(seed,.5,0),roomLit(seed,.5,3600));
    if(!roomLit(seed,.5,0))assert.equal(roomLit(seed,.05,0),false);
  }
  // Over ten minutes most restless rooms are switched at least once.
  const switched=restless.filter(seed=>{
    const first=roomLit(seed,.5,0);
    for(let seconds=5;seconds<=600;seconds+=5)if(roomLit(seed,.5,seconds)!==first)return true;
    return false;
  });
  assert.ok(switched.length>restless.length*.8,switched.length+' of '+restless.length+' restless rooms switched');
  assert.ok(seeds.every(seed=>!roomLit(seed,0,123)),'no room is lit by day');
});

test('window glass is told from slate, copper, brick and stone',()=>{
  for(const glass of ['#6a8791','#6d8583','#70837e','#82979d','#73867e','#70878a','#677975','#74867c'])assert.ok(isPane(...rgb(glass)),glass);
  for(const other of ['#818a8b','#6b7276','#737b83','#85a79b','#7ca99d','#986957','#c5baaa','#ddd2bd'])assert.ok(!isPane(...rgb(other)),other);
  // The painted window textures: glass, then frames, bars, sills and the timber door.
  for(const glass of ['#34515c','#a6bdc2','#526e78','#344846','#30404a','#506571','#303d40'])assert.ok(isGlass(...rgb(glass)),glass);
  for(const other of ['#c5c2ad','#aaa99a','#b6ad96','#a99d89','#e0d5bd','#908271','#573a2b'])assert.ok(!isGlass(...rgb(other)),other);
  assert.ok(!isGlass(0x34,0x51,0x5c,0),'nothing lights where the texture is clear');
});

test('panes on a hall are gathered into windows, each with its own room',()=>{
  const trim=new Batch();
  pane(trim,2,3,1,2.5,10.05);pane(trim,3.1,4.1,1,2.5,10.05);   // one window: two panes and a glazing bar
  pane(trim,8,9,1,2.5,10.05);                                   // the next window along
  pane(trim,12,13,1,2.5,15);                                    // a bay five metres out from the mapped outline
  pane(trim,14,15,1,2.5,10.05,'#818a8b');                       // slate
  trim.quad([2,4,10],[6,4,10],[6,5,8],[2,5,8],'#6a8791');       // a sloping roof in a glass colour
  pane(trim,42,43,1,2.5,10.05);                                 // glass on the shed
  pane(trim,33,34,1,2.5,5);                                     // nearer the shed than the hall
  const [found]=collectWindows([drawn(trim).source],[hall],[shed]);
  assert.equal(found.windows,3);
  assert.equal(found.position.length/9,8,'four panes of two triangles');
  const seed=n=>found.room[n*24],across=n=>[0,1,2,3,4,5].map(v=>found.room[n*24+v*4+1]);
  assert.equal(seed(0),seed(1),'both panes of a window switch together');
  assert.equal(new Set([seed(0),seed(2),seed(3)]).size,3,'each window is its own room');
  // Where a vertex sits across its window, from 0 to 1: the two panes share one span, one in each half.
  const near=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-5,value+' is not '+expected);
  const [left,right]=[across(0),across(1)].sort((m,n)=>m[0]-n[0]);
  near(Math.min(...left),0);near(Math.max(...right),1);
  assert.ok(Math.max(...left)<.5&&Math.min(...right)>.5);
  // And up it, from sill to head.
  const up=[0,1,2,3,4,5].map(v=>found.room[v*4+2]);
  near(Math.min(...up),0);near(Math.max(...up),1);
  assert.ok(found.room.every((value,i)=>i%4!==3||value===1),'flat panes are marked as needing no mask');
  assert.deepEqual(collectWindows([drawn(trim).source],[shed],[hall])[0].windows,2,'the shed lights its own two when it is the hall');
});

test('a textured window is lit whole and carries its texture coordinates',()=>{
  const windows=new Batch();
  windows.quad([2,1,10.05],[3,1,10.05],[3,2.5,10.05],[2,2.5,10.05],'#edf1e4');
  windows.quad([42,1,10.05],[43,1,10.05],[43,2.5,10.05],[42,2.5,10.05],'#edf1e4');
  const {source}=drawn(windows,new Texture()),[found]=collectWindows([source],[hall],[shed]);
  assert.equal(found.windows,1);assert.equal(found.position.length,18);
  assert.deepEqual(found.uv,[...source.uv.slice(0,12)]);
  assert.ok(found.room.every((value,i)=>i%4!==3||value===0));
});

test('the lights are off by day and follow the hour after dusk',()=>{
  const trim=new Batch(),panes=new Batch(),brick=new Batch(),glass=new Texture(),wall=new Texture();
  pane(trim,2,3,1,2.5,10.05);
  pane(panes,5,6,1,2.5,10.05,'#edf1e4');
  pane(brick,0,20,0,9,10,'#986957');
  const scene=new Scene();trim.mesh(scene);panes.mesh(scene,glass);brick.mesh(scene,wall);
  const drawnBefore=scene.children.length,masks=[];
  const lights=addWindowLights(scene,[hall],[shed],map=>{if(map!==glass)return null;masks.push(new Texture());return masks.at(-1);});
  assert.equal(lights.lights.length,2,'one mesh for flat panes and one for the window texture');
  assert.equal(lights.rooms,2);
  assert.equal(scene.children.length,drawnBefore+2,'the brick wall gains no light');
  const [first,second]=lights.lights,{share}=first.material.uniforms;
  assert.equal(second.material.uniforms.share,share,'one clock drives every mesh');
  assert.ok(!first.geometry.userData.campusBatch,'the batch culling leaves the lights alone');
  assert.ok(lights.lights.every(mesh=>!mesh.visible),'hidden until a time is set');
  lights.setTime('day');
  assert.ok(lights.lights.every(mesh=>!mesh.visible));assert.equal(share.value,0);
  lights.setTime('dusk');
  assert.ok(lights.lights.every(mesh=>mesh.visible));assert.equal(share.value,litShare(nominalHour.dusk));
  lights.setTime('night');assert.equal(share.value,litShare(nominalHour.night));
  lights.setTime('night',3);assert.equal(share.value,litShare(3));
  lights.setTime('night',3,{density:.004,color:{r:.2,g:.3,b:.4}});
  assert.equal(first.material.uniforms.haze.value,.004);assert.equal(first.material.uniforms.mist.value.b,.4);
  lights.update(42);assert.equal(second.material.uniforms.seconds.value,42);
  let disposed=0;masks[0].addEventListener('dispose',()=>disposed++);
  lights.dispose();assert.equal(disposed,1);
});
