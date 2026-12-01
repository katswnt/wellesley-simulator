import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch,contains,edgeDistance} from '../dist/landscape-kit.js';
import {butlerDocks,butlerDockAt,butlerShoreline} from '../dist/butler-waterfront.js';
import {addButlerDocks} from '../dist/butler-docks.js';
import {currentBuildingFootprint} from '../dist/kao-site.js';
import {buildTerrain} from '../dist/terrain.js';
import {buildWaterQuery,sampleGrid} from '../dist/swimming.js';
import {createGame} from '../dist/game.js';
import {createMapGame} from '../dist/walk-map.js';
import {entrancePortals,walkInRoom} from '../dist/room-directory.js';
import {exteriorLookouts} from '../dist/exterior-lookouts.js';

const paths=[
  [[-413.2,51.3],[-418,51.94]],        // From the north abutment onto the launch.
  [[-404.9,92.75],[-423.5,95.28]],      // From land all the way out along the L.
  [[-417.5,40.18],[-422.6,42.8]],       // The small floats up the northern shore.
  [[-419.1,54],[-418.7,60.25]]         // Along the north launch.
];

test('the 2025 dock footprints stop at the open bay and leave the former northwest station in water',()=>{
  const lake=geo.water.find(b=>b.name==='Lake Waban'),raw=lake.poly;
  const corrected=butlerShoreline(lake),query=buildWaterQuery(geo);
  assert.notEqual(corrected,raw);
  assert.equal(lake.poly,raw);
  assert.equal(butlerShoreline(lake),corrected);
  const view=exteriorLookouts['butler-boathouse'];
  assert.equal(butlerDockAt(view[0],view[1]).name,'North launch deck');
  assert.equal(query(view[0],view[1]),null);
  for(const [x,z] of [[-430,32],[-414.8,71],[-417.5,73.5],[-418,92],[-429,96]]){
    assert.ok(query(x,z),'lake between or beyond deck edges');
    assert.equal(query.deckAt(x,z),null);
  }
  const block=currentBuildingFootprint(geo.buildings[56],56);
  assert.ok(contains(geo.buildings[56].poly,-416,57));
  assert.equal(contains(block.poly,-416,57),false);
  assert.equal(contains(block.poly,-403,67),true);
  const p=entrancePortals.find(v=>v.building.id==='butler-boathouse');
  assert.ok(edgeDistance(block.poly,...p.door)<.09);
  assert.ok(edgeDistance(block.poly,...p.arrival)>3);
  assert.equal(query(...p.arrival),null);
  assert.equal(walkInRoom(p.building.id,p),'butler-boathouse-shell-bay');
  const batch=new Batch();
  addButlerDocks(batch,33.17,(x,z)=>sampleGrid(geo.dem,x,z));
  assert.ok(batch.pos.length/9<1400);
  const mesh=batch.mesh(new T.Scene());mesh.updateMatrixWorld(true);
  function surfaceAt(x,z){
    return new T.Raycaster(new T.Vector3(x,40,z),new T.Vector3(0,-1,0)).intersectObject(mesh)[0]?.point.y;
  }
  for(const [start,end] of paths)assert.ok(Math.abs(surfaceAt(...end)-33.17)<.02,start.join(','));
  assert.equal(surfaceAt(-415,72),undefined);
});

function browser(t){
  const ctx=new Proxy({measureText:s=>({width:s.length*4})},{get:(o,k)=>o[k]??(()=>{})});
  class Element extends EventTarget{
    style={};dataset={};clientWidth=600;clientHeight=440;
    setAttribute(){} append(){} replaceChildren(){} remove(){} getContext(){return ctx;}
  }
  const doc=new Element(),canvas=new Element();
  doc.body=new Element();doc.createElement=()=>new Element();
  const win=new EventTarget();win.matchMedia=()=>new EventTarget();
  const globals={document:doc,window:win,localStorage:{getItem:()=>null,setItem(){}},Path2D:class{moveTo(){}lineTo(){}closePath(){}}};
  for(const [k,v] of Object.entries(globals)){
    const was=Object.getOwnPropertyDescriptor(globalThis,k);
    Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
    t.after(()=>{if(was)Object.defineProperty(globalThis,k,was);else delete globalThis[k];});
  }
  return {canvas,key:type=>win.dispatchEvent(Object.assign(new Event(type),{code:'KeyW'}))};
}

for(const mode of ['3D','walking map'])test(mode+' keeps a visitor on the actual boards from the landward approaches',t=>{
  const {canvas,key}=browser(t);
  let game;
  if(mode==='3D'){
    const scene=new T.Scene(),terrain=buildTerrain(scene,geo);
    game=createGame({scene,geo:{...geo,buildings:geo.buildings.map(currentBuildingFootprint)},
      camera:new T.PerspectiveCamera(60,1,.1,3200),renderer:{domElement:canvas},
      groundHeight:terrain.groundHeight,bridgeHeight:terrain.bridgeHeight,waterSample:terrain.waterSample,
      canWalk:(x,z)=>!terrain.waterSample(x,z),canTraverse:()=>true,findSpawn:(x,z)=>({x,z})});
  }else game=createMapGame(canvas,geo).game;
  try{
    for(const [[x,z],[tx,tz]] of paths){
      const yaw=Math.atan2(tx-x,tz-z);game.start({x,z,yaw});
      key('keydown');let reached=false;
      for(let i=0;i<450;i++){
        game.update(1/60,i/60);
        const state=game.state;
        assert.ok(!state.wading&&!state.swimming,'visitor stays on top of the slip');
        if(Math.hypot(state.x-tx,state.z-tz)<.17){
          reached=true;
          if(mode==='3D') assert.ok(Math.abs(state.y-33.17)<.045);
          break;
        }
      }
      key('keyup');assert.ok(reached,'board walk reaches its endpoint');game.pause();
    }
  }finally{game.dispose();}
});
