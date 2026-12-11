import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {Batch} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {createCampusHouseExteriors} from '../dist/campus-house-exteriors.js';
import {createGame} from '../dist/game.js';
import {createMapGame} from '../dist/walk-map.js';
import {createSlaterEntry,slaterEntry,slaterPoint,slaterPaving,slaterPatioEnd,slaterColumns,slaterRails} from '../dist/slater-entry-site.js';

// The owner rode a bicycle through the edge of Slater's platform, saw the slab hang over the
// lawn and the walk run under it. tests/slater-entry.test.mjs walks the middle of the rebuilt
// stair. This comes at the timber deck from every side, on foot and on the bicycle, and looks at
// every edge: the walker is on top of what is drawn or stopped by it, and no edge is open.
const scene=new T.Scene(),ground=buildTerrain(scene,geo).groundHeight,walk=campusCollision(ground),porch=createSlaterEntry(ground);
const {center,deckNorth,stairSouth,deckSouth,deckFront,walkFront,pathHalfWidth,landingBack,foot}=slaterEntry;
const parts=Object.fromEntries(['bricks','trim','roofs'].map(key=>[key,new Batch()]));
createCampusHouseExteriors(geo,ground,parts)(geo.buildings[63]);
const drawn=new T.Scene();
for(const key of Object.keys(parts)){const mesh=parts[key].mesh(drawn);if(mesh){mesh.material.side=T.DoubleSide;mesh.updateMatrixWorld(true);}}
const ray=new T.Raycaster();
// The highest level surface drawn over (x,z) between the feet and the chest, or null.
function floorOver(x,z,feet){
  ray.set(new T.Vector3(x,feet+1.2,z),new T.Vector3(0,-1,0));ray.far=1.2-.03;
  const hit=ray.intersectObjects(drawn.children).find(h=>Math.abs(h.face.normal.y)>.98);
  return hit?hit.point.y:null;
}

test('nothing level is drawn over a spot a walker can stand on, and the walker stands on the paving',()=>{
  let stood=0;
  for(let s=-2;s<=18.4;s+=.2)for(let d=.1;d<=12;d+=.2){
    const [x,z]=slaterPoint(s,d),feet=walk.hAt(x,z);
    if(!walk.canTraverse(x,z,feet))continue;
    assert.equal(floorOver(x,z,feet),null,`a floor is drawn over the walker at ${s.toFixed(1)}, ${d.toFixed(1)}`);
    if(!slaterPaving(x,z)||d>slaterPatioEnd(s)-.06)continue;
    stood++;
    ray.set(new T.Vector3(x,feet+.3,z),new T.Vector3(0,-1,0));ray.far=.6;
    const under=ray.intersectObjects(drawn.children)[0];
    assert.ok(under&&Math.abs(under.point.y-feet)<.004,`the walker is ${under?(feet-under.point.y).toFixed(3):'far'} m off the paving at ${s.toFixed(1)}, ${d.toFixed(1)}`);
  }
  assert.ok(stood>1000,stood+' paved samples');
});

test('every edge of the deck, the steps and the patio is closed down to the lawn',()=>{
  const walkLeft=center-pathHalfWidth,walkRight=center+pathHalfWidth;
  let raised=0;
  // Look level at each edge from 0.6 m outside, at the lawn, halfway up and just under the top.
  function edge(s0,d0,s1,d1,ns,nd,name){
    for(let t=.02;t<1;t+=.02){
      const s=s0+(s1-s0)*t,d=d0+(d1-d0)*t,inner=slaterPoint(s-ns*.03,d-nd*.03),outer=slaterPoint(s+ns*.6,d+nd*.6);
      const top=walk.hAt(...inner),lawn=ground(...slaterPoint(s+ns*.03,d+nd*.03));
      if(top-lawn<.04)continue;
      raised++;
      for(const y of [lawn+.02,(lawn+top)/2,top-.02]){
        ray.set(new T.Vector3(outer[0],y,outer[1]),new T.Vector3(inner[0]-outer[0],0,inner[1]-outer[1]).normalize());ray.far=.66;
        assert.ok(ray.intersectObjects(drawn.children).length,`${name} is open ${(y-lawn).toFixed(2)} m over the lawn at ${s.toFixed(2)}, ${d.toFixed(2)}`);
      }
    }
  }
  edge(deckNorth,landingBack,deckNorth,foot,-1,0,'the north end of the deck and the steps');
  edge(stairSouth,walkFront,stairSouth,foot,1,0,'the south end of the steps');
  edge(stairSouth,walkFront,deckSouth,walkFront,0,1,'the front of the south walk');
  edge(deckSouth,landingBack,deckSouth,walkFront,1,0,'the south end of the walk');
  edge(slaterCorner,landingBack,deckSouth,landingBack,0,-1,'the inner side of the walk past the corner');
  edge(walkLeft,foot,deckNorth,foot,0,-1,'the patio north of the lowest riser');edge(stairSouth,foot,walkRight,foot,0,-1,'the patio south of the lowest riser');
  edge(walkLeft,foot,walkLeft,slaterPatioEnd(walkLeft),-1,0,'the north edge of the patio');edge(walkRight,foot,walkRight,slaterPatioEnd(walkRight),1,0,'the south edge of the patio');
  assert.ok(raised>250,raised+' raised edge samples');
  // The patio meets the lowest riser at its toe, and every riser is a step.
  assert.ok(Math.abs(walk.hAt(...slaterPoint(center,foot+.01))-porch.toe)<.01);
  assert.ok(porch.treads.at(-1).top-porch.toe>.15&&porch.treads.at(-1).top-porch.toe<.19);
});

test('the south walk climbs with the lawn past the corner, never under it and never steeper than a ramp',()=>{
  const {ramp}=porch;
  assert.equal(ramp[0].s,stairSouth);assert.equal(ramp[0].top,porch.floor);assert.ok(Math.abs(ramp.at(-1).s-deckSouth)<1e-9);
  assert.ok(deckSouth>slaterCorner+2,'the walk runs on past the south corner');
  for(let j=1;j<ramp.length;j++){
    const slope=(ramp[j].top-ramp[j-1].top)/(ramp[j].s-ramp[j-1].s);
    assert.ok(slope>=0&&slope<.19,`slope ${slope.toFixed(3)} at ${ramp[j].s.toFixed(2)}`);
  }
  for(let s=stairSouth+.05;s<deckSouth;s+=.1)for(let d=landingBack+.01;d<walkFront;d+=.1){
    const [x,z]=slaterPoint(s,d);
    assert.ok(walk.hAt(x,z)-ground(x,z)>.02,`the walk is under the lawn at ${s.toFixed(2)}, ${d.toFixed(2)}`);
  }
});

test('the four columns are solid',()=>{
  assert.equal(slaterColumns.length,4);
  for(const {s,d,radius} of slaterColumns){
    const [x,z]=slaterPoint(s,d);
    assert.equal(walk.canTraverse(x,z,porch.floor),false);
    for(let a=0;a<6.28;a+=.4)assert.equal(walk.canTraverse(...slaterPoint(s+Math.cos(a)*(radius+.05),d+Math.sin(a)*(radius+.05)),porch.floor),false);
    // A roof climber above the pediment is not held by a column far below.
    assert.equal(walk.solid(x,z,0,porch.floor+6),false);
  }
  // The doorway between the inner pair stays as wide as the door.
  for(const s of [center-1.1,center,center+1.1])assert.ok(walk.canTraverse(...slaterPoint(s,.43),porch.floor));
});

function browser(t){
  const context=new Proxy({measureText:()=>({width:40})},{get:(obj,key)=>obj[key]??(()=>{})});
  class Element extends EventTarget{
    style={};dataset={};clientWidth=390;clientHeight=844;
    setAttribute(){}append(){}replaceChildren(){}remove(){}getContext(){return context;}
  }
  const doc=new Element();doc.body=new Element();doc.createElement=()=>new Element();
  const win=new EventTarget();win.matchMedia=()=>new EventTarget();
  const globals={document:doc,window:win,Path2D:class{moveTo(){}lineTo(){}closePath(){}arc(){}}};
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  return new Element();
}

// Routes across the deck: [name, from, toward, what must happen].
const north=deckNorth-3,south=deckSouth+2,slaterCorner=Math.hypot(...[0,1].map(k=>geo.buildings[63].poly[1][k]-geo.buildings[63].poly[0][k]));
const routes=[
  ['up the patio and the steps to the door',[center-1,9.3],[center-1,.5],'arrives'],
  ['down from the door to the patio',[center-.6,.6],[center-.6,9.3],'arrives'],
  ['along the south walk from the lawn to the door',[south,.3],[center+.5,.7],'arrives'],
  ['down the south walk from the door to its end',[center+.8,1.2],[deckSouth-.3,1.2],'arrives'],
  ['across the patio from the north lawn',[center-pathHalfWidth-3,7.6],[center+pathHalfWidth+3,7.6],'arrives'],
  ['across the patio from the south lawn',[center+pathHalfWidth+3,7.6],[center-pathHalfWidth-3,7.6],'arrives'],
  ['at the deck from the north lawn',[north,1.2],[center,1.2],'stopped'],
  ['at the steps from the north lawn',[north,4.0],[center,4.0],'stopped'],
  ['off the deck to the north',[center,1.1],[north,1.1],'stopped'],
  ['off the deck past the steps to the south',[center-.5,3.0],[stairSouth+3,3.0],'stopped'],
  ['at the outer north column from the patio',[slaterColumns[2].s,6],[slaterColumns[2].s,.4],'stopped']
];
for(const riding of [false,true])test(`${riding?'a bicycle':'a walker'} is on top of the portico or stopped by it from every side`,t=>{
  const game=createGame({scene,camera:new T.PerspectiveCamera(),renderer:{domElement:browser(t)},
    geo:walk.walkingGeo,groundHeight:walk.hAt,passageAt:walk.passageAt,canTraverse:walk.canTraverse});
  t.after(()=>game.dispose());
  for(const [name,from,toward,outcome] of routes){
    const [x,z]=slaterPoint(...from),[tx,tz]=slaterPoint(...toward);
    game.start({x,z,yaw:Math.atan2(tx-x,tz-z)});
    if(riding!==game.state.riding)game.toggleBike();
    assert.equal(game.state.riding,riding);
    game.setTouchMove(0,1);
    let arrived=false,onPaving=0;
    for(let i=1;i<=420&&!arrived;i++){
      game.update(1/60,i/60);
      const now=game.state,feet=walk.hAt(now.x,now.z);
      // Never inside the masonry: the feet are on the footing (a bicycle may be in the air off a step).
      assert.ok(now.y>=feet-.001,`${name}: ${(feet-now.y).toFixed(2)} m under the footing at ${now.x.toFixed(2)}, ${now.z.toFixed(2)}`);
      if(!riding)assert.ok(now.y-feet<.5,`${name}: ${(now.y-feet).toFixed(2)} m over the footing`);
      assert.equal(floorOver(now.x,now.z,now.y),null,`${name}: a drawn floor is over the feet at ${now.x.toFixed(2)}, ${now.z.toFixed(2)}`);
      assert.equal(walk.solid(now.x,now.z,0,now.y),false,`${name}: inside a rail or a column`);
      if(slaterPaving(now.x,now.z))onPaving++;
      arrived=Math.hypot(now.x-tx,now.z-tz)<.2;
    }
    assert.equal(arrived,outcome==='arrives',`${name}: ${arrived?'passed through':'did not arrive'}`);
    if(outcome==='arrives')assert.ok(onPaving>20,name+' crosses the paving');
  }
  // The north rail closes the deck's end and the south handrail the steps' south end.
  assert.deepEqual(slaterRails.map(r=>r.s),[deckNorth+.05,stairSouth-.05]);
});

test('the 2D map holds the same rails and columns',t=>{
  const game=createMapGame(browser(t),geo).game;
  t.after(()=>game.dispose());
  for(const [name,from,toward,outcome] of routes){
    const [x,z]=slaterPoint(...from),[tx,tz]=slaterPoint(...toward);
    game.start({x,z,yaw:Math.atan2(tx-x,tz-z)});
    game.setTouchMove(0,1);
    let arrived=false;
    for(let i=1;i<=420&&!arrived;i++){
      game.update(1/60,i/60);
      arrived=Math.hypot(game.state.x-tx,game.state.z-tz)<.2;
    }
    assert.equal(arrived,outcome==='arrives',name);
  }
});
