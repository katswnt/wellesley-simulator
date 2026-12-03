import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {lakeDepth,lakeBedGrid} from '../dist/lake-bed.js';
import {buildWaterQuery,createWaterState,waterBed,headUnder} from '../dist/swimming.js';
import {buildTerrain} from '../dist/terrain.js';
import {createGame} from '../dist/game.js';
import {createUnderwater,murkAt} from '../dist/underwater.js';

const waban=geo.water.find(body=>body.name==='Lake Waban'),surface=waban.surfaceElevation;
const water=buildWaterQuery(geo);
// Every 4 m across the lake: the points the survey covers, and all mapped water.
const step=4,sounded=[],mapped=[];
{
  const xs=waban.poly.map(p=>p[0]),zs=waban.poly.map(p=>p[1]);
  for(let z=Math.min(...zs);z<=Math.max(...zs);z+=step)for(let x=Math.min(...xs);x<=Math.max(...xs);x+=step){
    if(water.waterBody(x,z)?.body!==waban)continue;
    const depth=lakeDepth(x,z);mapped.push([x,z]);
    if(depth!==null)sounded.push([x,z,depth]);
  }
}
// Connected regions of sounded points deeper than a level, largest first, in square metres.
function basins(level){
  const key=(x,z)=>x+','+z,deep=new Map(sounded.filter(p=>p[2]>level).map(p=>[key(p[0],p[1]),p])),areas=[];
  for(const start of deep.keys()){
    if(!deep.has(start))continue;
    const queue=[deep.get(start)];deep.delete(start);let count=0;
    while(queue.length){
      const [x,z]=queue.pop();count++;
      for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){
        const k=key(x+dx,z+dz);if(deep.has(k)){queue.push(deep.get(k));deep.delete(k);}
      }
    }
    areas.push(count*step*step);
  }
  return areas.sort((a,b)=>b-a);
}

test('the deepest point of lake waban is between 11 and 13.5 metres',()=>{
  const deepest=Math.max(...sounded.map(p=>p[2]));
  assert.ok(deepest>11&&deepest<13.5,'deepest sounded point is '+deepest.toFixed(2)+' m');
});

test('two separate basins lie deeper than 11 metres and join into one above 10',()=>{
  // The published map draws the two basins inside one shared 9 to 10 m band.
  const low=basins(11);
  assert.equal(low.length,2);assert.ok(low[1]>5000,'each basin covers more than half a hectare');
  assert.equal(basins(10).length,1);assert.equal(basins(9).length,1);
});

test('the surveyed water averages between 4.5 and 6.5 metres deep',()=>{
  // The map's own classes give 5.4 m. The 3 m figure in the 2019 abstract is for the whole lake.
  const mean=sounded.reduce((sum,p)=>sum+p[2],0)/sounded.length;
  assert.ok(mean>4.5&&mean<6.5,'mean sounded depth is '+mean.toFixed(2)+' m');
  assert.ok(sounded.length/mapped.length>.8&&sounded.length/mapped.length<.9,'the survey covers most of the mapped lake and not its coves');
});

test('the sounded depth falls to nothing at the mapped shoreline',()=>{
  const onShore=[];
  for(let i=0;i<waban.poly.length;i++){
    const a=waban.poly[i],b=waban.poly[(i+1)%waban.poly.length],parts=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2));
    for(let k=0;k<parts;k++){
      const depth=lakeDepth(a[0]+(b[0]-a[0])*k/parts,a[1]+(b[1]-a[1])*k/parts);
      if(depth!==null)onShore.push(depth);
    }
  }
  onShore.sort((a,b)=>a-b);
  assert.ok(onShore.length>800);
  assert.ok(onShore[Math.floor(onShore.length*.9)]<.3,'nine tenths of the shoreline reads under 0.3 m');
  assert.ok(onShore.at(-1)<2,'the steepest bank reads '+onShore.at(-1).toFixed(2)+' m at the waterline');
});

test('the bed is never above the shore and meets it at the model skirt',()=>{
  for(const [x,z] of mapped){
    const here=water(x,z,-Infinity);     // under any dock or bridge as well
    assert.ok(here.bed<=surface-.299,'bed at '+x+', '+z+' is '+(surface-here.bed).toFixed(2)+' m under the surface');
    assert.ok(here.depth<=.30+water.shoreAt(x,z,water.waterBody(x,z)).distance*.6+1e-9,'no bank is steeper than 0.6');
  }
  const lake=water.waterBody(-201,535);
  assert.equal(waterBed(lake,-201,535,0),surface-.30);
});

test('unsurveyed coves and the other ponds fall back to the formula',()=>{
  // The north-east cove, the south-west cove and the strip on the north-west shore are grey on the map.
  for(const [x,z] of [[120,420],[-590,1100],[-580,260]]){
    const lake=water.waterBody(x,z);
    assert.equal(lake?.body,waban,'point '+x+', '+z+' is in the lake');
    assert.equal(lakeDepth(x,z),null);
    const distance=water.shoreAt(x,z,lake).distance;
    assert.equal(water(x,z,-Infinity).bed,surface-.30-Math.min(distance,15)*.14);
  }
  assert.equal(lakeDepth(-5000,0),null,'dry land far away has no depth');
  const pond=geo.water.find(body=>body.name==='Paintshop Pond'),[px,pz]=[-900,40];
  assert.equal(water.waterBody(px,pz)?.body,pond);
  assert.equal(water(px,pz,-Infinity).depth,.30+Math.min(water.shoreAt(px,pz,water.waterBody(px,pz)).distance,15)*.14);
});

test('the shipped grid is small and reaches the whole mapped lake',()=>{
  const {x,z,cols,rows,step:cell}=lakeBedGrid;
  for(const [px,pz] of waban.poly)assert.ok(px>x&&px<x+(cols-1)*cell&&pz>z&&pz<z+(rows-1)*cell);
});

test('a diver sinks while asked, holds depth when left alone and stops at the bed',()=>{
  const lake={surface:30,bed:22,depth:8},s=createWaterState(),p={y:29};
  for(let i=0;i<60;i++)s.step(lake,p,0,1/60);
  assert.equal(s.swimming,true);assert.equal(s.under,0);assert.ok(Math.abs(p.y-28.83)<.02);
  for(let i=0;i<120;i++)s.step(lake,p,0,1/60,1);
  assert.ok(Math.abs(s.under-3)<.01,'two seconds of diving sinks 3 m');assert.ok(s.under>headUnder);
  // No air supply: an hour later the diver is where they stopped.
  for(let i=0;i<3600;i++)s.step(lake,p,0,1,0);
  assert.ok(Math.abs(s.under-3)<.01);assert.ok(Math.abs(p.y-25.83)<.02);
  for(let i=0;i<600;i++)s.step(lake,p,0,1/60,1);
  assert.ok(p.y>=lake.bed&&p.y-lake.bed<.12,'the diver rests '+(p.y-lake.bed).toFixed(2)+' m above the bed');
  for(let i=0;i<600;i++)s.step(lake,p,0,1/60,-1);
  assert.equal(s.under,0);assert.ok(Math.abs(p.y-28.83)<.02);
});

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

test('diving in the north basin reaches the measured bed and the view goes under with the swimmer',()=>{
  const {key,canvas}=mockBrowser(),scene=new T.Scene(),terrain=buildTerrain(scene,geo);
  const camera=new T.PerspectiveCamera(55,1.5,.1,3200);
  const game=createGame({scene,geo,camera,renderer:{domElement:canvas},groundHeight:terrain.groundHeight,
    bridgeHeight:terrain.bridgeHeight,waterSample:terrain.waterSample,canTraverse:()=>true,canWalk:()=>true,findSpawn:(x,z)=>({x,z})});
  const frames=n=>{for(let i=0;i<n;i++)game.update(1/60,i/60);};
  const [x,z]=[-201,535],bed=terrain.groundHeight(x,z),ceiling=scene.getObjectByName('Water surface from below');
  try{
    game.start({x,z,yaw:0});frames(120);
    let st=game.state;
    assert.equal(st.move,'swim');assert.equal(st.underwater,false);
    assert.ok(Math.abs(st.waterDepth-(surface-bed))<1e-6&&st.waterDepth>10.5,'the readout has '+st.waterDepth.toFixed(1)+' m of water under the swimmer');
    assert.ok(camera.position.y>surface);assert.equal(ceiling.visible,false);assert.equal(scene.fog,null);
    key('keydown','KeyZ');frames(600);key('keyup','KeyZ');
    st=game.state;
    assert.ok(st.y-bed<.12&&st.y>=bed,'the diver is '+(st.y-bed).toFixed(2)+' m above the bed');
    assert.equal(st.underwater,true);assert.equal(st.swimming,true);
    assert.ok(camera.position.y<surface-.29&&camera.position.y>bed,'the camera is under water and above the bed');
    assert.ok(ceiling.visible&&scene.getObjectByName('Lake bed near the diver').visible);
    assert.ok(scene.fog.density>murkAt(0).sight**-1,'the murk is thicker at depth than under the surface');
    frames(300);
    assert.ok(Math.abs(game.state.y-st.y)<.01,'with no key held the diver stays down');
    for(const mode of ['first-person','walk']){
      game.setCamera(mode,{persist:false});frames(2);
      assert.ok(camera.position.y<surface-.29,mode+' view stays under with the diver');
    }
    key('keydown','Space');frames(500);key('keyup','Space');frames(30);
    st=game.state;
    assert.equal(st.underwater,false);assert.equal(st.swimming,true);assert.ok(Math.abs(st.y-(surface-1.17))<.05);
    assert.ok(camera.position.y>surface);assert.equal(ceiling.visible,false);assert.equal(scene.fog,null,'the air comes back as it was');
  }finally{game.dispose();}
});

test('the underwater view darkens with depth, gives the air back and keeps still for reduced motion',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const air=scene.fog=new T.FogExp2(0xdbe1d2,.001),sky=scene.background=new T.Color(0xdfe6d8);
  const world={scene,camera,waterSample:(x,z)=>x<100?{surface:10,bed:0}:null,groundHeight:()=>0};
  let calm=false;
  const view=createUnderwater(world,{reducedMotion:()=>calm}),ceiling=scene.getObjectByName('Water surface from below');
  const brightness=c=>c.r+c.g+c.b;
  camera.position.set(0,11,0);assert.equal(view.update(1),false);assert.equal(scene.fog,air);
  camera.position.set(0,9,0);assert.equal(view.update(2),true);
  const near={light:brightness(scene.fog.color),density:scene.fog.density,brown:scene.fog.color.r/scene.fog.color.g};
  assert.notEqual(scene.fog,air);assert.equal(ceiling.material.uniforms.clock.value,2);assert.equal(ceiling.position.y,10);
  camera.position.set(0,1,0);view.update(3);
  assert.ok(brightness(scene.fog.color)<near.light*.6,'darker at 9 m than at 1 m');
  assert.ok(scene.fog.density>near.density*1.5,'sight is shorter at depth');
  assert.ok(scene.fog.color.r/scene.fog.color.g>near.brown,'the green turns brown with depth');
  calm=true;view.update(4);assert.equal(ceiling.material.uniforms.clock.value,0,'the ripples hold still');
  camera.position.set(200,1,0);assert.equal(view.update(5),false);
  assert.equal(scene.fog,air);assert.equal(scene.background,sky);assert.equal(ceiling.visible,false);
  view.dispose();assert.equal(scene.getObjectByName('Water surface from below'),undefined);
});
