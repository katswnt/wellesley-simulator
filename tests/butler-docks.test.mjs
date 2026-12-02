import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch,contains,edgeDistance} from '../dist/landscape-kit.js';
import {butlerDocks,butlerDockAt,butlerLandingAt,butlerShoreline} from '../dist/butler-waterfront.js';
import {addButlerDocks} from '../dist/butler-docks.js';
import {currentBuildingFootprint} from '../dist/kao-site.js';
import {buildTerrain} from '../dist/terrain.js';
import {buildWaterQuery,sampleGrid} from '../dist/swimming.js';
import {createGame} from '../dist/game.js';
import {createMapGame} from '../dist/walk-map.js';
import {entrancePortals,walkInRoom} from '../dist/room-directory.js';
import {exteriorLookouts} from '../dist/exterior-lookouts.js';
import {campusCollision} from '../dist/world.js';
import {createParkour} from '../dist/parkour.js';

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

test('every drawn plank is footing, and a walker steps onto each dock from the bank all along its landward edges',()=>{
  // The bank beside the docks lies 0.5 to 0.8 m below the boards and a stride climbs 0.35 m: away from the
  // three landings a visitor used to walk in under the planks and wade, at all 73 of these stations.
  const terrain=buildTerrain(new T.Scene(),geo),rules=campusCollision(terrain.groundHeight);
  const parkour=createParkour({geo:rules.walkingGeo,groundHeight:rules.hAt,passageAt:rules.passageAt,canTraverse:rules.canTraverse,bridgeHeight:terrain.bridgeHeight});
  const level=terrain.bridgeHeight(-422,95.2),wetAt=(x,z,y)=>{const w=terrain.waterSample(x,z,y);return Boolean(w&&y<w.surface-.035);};
  assert.ok(Math.abs(level-33.17)<.001);
  const batch=new Batch();addButlerDocks(batch,level,terrain.groundHeight);
  const mesh=batch.mesh(new T.Scene());mesh.updateMatrixWorld(true);
  const drawn=(x,z)=>new T.Raycaster(new T.Vector3(x,40,z),new T.Vector3(0,-1,0)).intersectObject(mesh)[0]?.point.y;
  // As game.js moves a walker: refused where it cannot stand, otherwise set on the footing within a step of its feet.
  // It starts on the bank as it would arrive there, which near a dock's inside corner is already part way up.
  function walk([x,z],[tx,tz]){
    let y=terrain.bridgeHeight(x,z)??rules.hAt(x,z),wet=false;
    const n=Math.ceil(Math.hypot(tx-x,tz-z)/.06),sx=x,sz=z;
    for(let k=1;k<=n;k++){
      x=sx+(tx-sx)*k/n;z=sz+(tz-sz)*k/n;
      if(!parkour.canOccupy(x,z,y))return {stuck:true};
      y=parkour.support(x,z,y);wet||=wetAt(x,z,y);
    }
    return {y,wet};
  }
  const stations={},planks={},wall={};
  for(const dock of butlerDocks){
    const p=dock.poly,turn=Math.sign(p.reduce((n,a,i)=>{const b=p[(i+1)%p.length];return n+a[0]*b[1]-b[0]*a[1];},0));
    stations[dock.name]=0;
    for(const [i,a] of p.entries()){
      const b=p[(i+1)%p.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len,nx=uz*turn,nz=-ux*turn;
      for(let t=.15;t<len;t+=.3){
        const ex=a[0]+ux*t,ez=a[1]+uz*t,out=[ex+nx*1.2,ez+nz*1.2],onto=[ex-nx*.7,ez-nz*.7];
        // A station is dry open ground beside the planks, off the landings, with boards across the edge from it.
        if(butlerDockAt(...out)||!butlerDockAt(...onto)||terrain.waterSample.waterBody(...out)||butlerLandingAt(...out)||!parkour.canOccupy(...out,rules.hAt(...out)))continue;
        stations[dock.name]++;
        assert.ok(level-rules.hAt(...out)>.42,'the bank there is more than a step below the boards');
        const end=walk(out,onto);
        assert.ok(!end.stuck&&!end.wet&&Math.abs(end.y-level)<.01,`${dock.name} edge ${i} at ${ex.toFixed(1)}, ${ez.toFixed(1)}: ${JSON.stringify(end)}`);
        // The made-up bank is drawn where the walker's feet rise on it.
        const mid=[ex+nx*.6,ez+nz*.6],surface=drawn(...mid);
        assert.ok(surface!==undefined&&Math.abs(surface-terrain.bridgeHeight(...mid))<.2,`${dock.name} bank at ${mid.map(n=>n.toFixed(1))}: drawn ${surface?.toFixed(2)}, footing ${terrain.bridgeHeight(...mid)?.toFixed(2)}`);
      }
    }
  }
  assert.deepEqual(stations,{'North boat floats':41,'North launch deck':9,'South rowing dock':23});
  for(let x=-428;x<=-408;x+=.2)for(let z=35.5;z<=97.5;z+=.2){
    const dock=butlerDockAt(x,z);
    if(!dock||drawn(x,z)===undefined)continue;
    planks[dock.name]=(planks[dock.name]||0)+1;
    assert.equal(parkour.support(x,z,level),level,`${dock.name} plank at ${x.toFixed(1)}, ${z.toFixed(1)} is footing`);
    assert.ok(!wetAt(x,z,level),'and dry');
    // Only the boathouse wall, along the head of the south dock, keeps a walker off drawn boards.
    if(!parkour.canOccupy(x,z,level)){wall[dock.name]=(wall[dock.name]||0)+1;assert.ok(rules.solid(x,z,.35)&&x>-411.6,`blocked plank at ${x.toFixed(1)}, ${z.toFixed(1)}`);}
  }
  assert.ok(planks['North boat floats']>1600&&planks['North launch deck']>2100&&planks['South rowing dock']>2700);
  assert.ok(wall['South rowing dock']<70&&Object.keys(wall).length===1);
  // Out over the lake the docks are unchanged: no footing beside a float's lake edge, and water under a swimmer.
  for(const [x,z] of [[-425.6,41.5],[-421.5,58],[-420,92.2],[-427.9,95.6]]){
    assert.equal(terrain.bridgeHeight(x,z),null);assert.ok(wetAt(x,z,rules.hAt(x,z)));
  }
});
