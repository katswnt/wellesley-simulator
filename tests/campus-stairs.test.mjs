import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {Batch,contains} from '../dist/landscape-kit.js';
import {createPavementSurface} from '../dist/path-surface.js';
import {addCampusStairs,campusStairs,campusStairHeight,houghtonApproaches,houghtonPaving,foundersTerraceStair,foundersTerraceWalks,foundersTerraceStairPlan,foundersTerraceEntrance,foundersTerrainHeight,stairBarrier,childrensCenterStair} from '../dist/campus-stairs.js';
import {jewettPoint,jewettPaving,jewettPassage,wangApproachHeight,wangApproachPassage} from '../dist/campus-passages.js';
import {jewettLandingHeight} from '../dist/jewett-stair-site.js';
import {addChildrensWalk,porchRailX,porchRailTop} from '../dist/childrens-center-porch-site.js';
import {createGame} from '../dist/game.js';

const raw=(x,z)=>sampleGrid(geo.dem,x,z),ground=(x,z)=>foundersTerrainHeight(raw,x,z);
const surface=(x,z)=>campusStairHeight(ground,x,z);
const at=(p,s,v=0)=>[p.x+s*p.dx-v*p.dz,p.z+s*p.dz+v*p.dx];
const [jewett,east,wang]=campusStairs;

test('western terrace walk meets existing ground at its end',()=>{
  const p=foundersTerraceWalks.at(-1),end=p.rows.at(-1)[0];
  for(const v of [-1,0,1]){
    const before=at(p,end-.001,v),after=at(p,end+.001,v);
    assert.ok(Math.abs(surface(...before)-ground(...after))<.01);
  }
});

test('walking-map passages keep the head and side clearances of the building models',()=>{
  const [x,,z]=jewettPoint(18,0,-29);
  assert.equal(jewettPassage(x,z),true);
  assert.equal(jewettPassage(x,z,48.85),true);
  assert.equal(jewettPassage(x,z,48.87),false);
  const [edgeX,,edgeZ]=jewettPoint(18,0,-34.12);
  assert.equal(jewettPaving(edgeX,edgeZ),true);
  assert.equal(jewettPassage(edgeX,edgeZ),false);
  assert.equal(wangApproachPassage(-249,-145.44),true);
  assert.equal(wangApproachPassage(-249,-145.44,45.82),false);
  assert.equal(wangApproachPassage(-249,-142),false);
});

test('surveyed Jewett landings and Wang mid-level entry share their local walking elevations',()=>{
  for(const [route,station,height] of [[jewett,-1,47.60],[jewett,5.12,45.44],[jewett,11.84,44.60],
    [jewett,47,42.92],[east,0,44.18],[east,11.21,46.5],[wang,2.45,41.23],[wang,6.60,39.25]]){
    assert.ok(Math.abs(surface(...at(route,station))-height)<.002);
  }
  // The open court shows in the 2 m survey. Under the gallery the survey has no ground returns
  // and spans the passage from the lawns on either side, so the stair still has to cut through it.
  const deep=at(jewett,24.4);
  assert.ok(raw(...deep)-surface(...deep)>2.4);
  assert.ok(Math.abs(raw(...at(jewett,11.84))-surface(...at(jewett,11.84)))<.3,'the surveyed court floor');
  for(const p of [jewett,east])for(const row of [p.rows[0],p.rows.at(-1)]){
    const q=at(p,row[0]);
    const expected=p===jewett&&row===p.rows[0]?jewettLandingHeight(ground,...q):raw(...q);
    assert.ok(Math.abs(surface(...q)-expected)<.001);
  }
  const edge=at(wang,4,wang.width/2-.02);
  assert.equal(stairBarrier(raw,...edge,surface(...edge)),true);
  assert.equal(stairBarrier(raw,...edge,surface(...edge)+1.0),false);
  const batch=new Batch();addCampusStairs(batch,ground);
  // The Children’s Center adds an estimated six-step porch flight; the Founders terrace wall is drawn with the
  // retaining walls now (dist/yard-walls.js), and the south stair's skirt closes each riser with a triangle;
  // Houghton's north terrace and its eight-riser flight to Tupelo Lane about 90.
  assert.ok(batch.pos.length/9<4475 && batch.pos.every(Number.isFinite));
});

test('Founders Terrace main flight follows the 2021 ground profile and reaches the second-floor approach',()=>{
  const p=foundersTerraceStair;
  for(const [s,y] of [[-3,38.20],[0,38.33],[14.1,42.232],[17,42.29]])
    assert.ok(Math.abs(surface(...at(p,s))-y-.025)<.002,'measured profile at '+s);
  // The foot stands a 3 cm lip above the ground a walker meets it on, which is still the bank
  // patch there, and within a few centimetres of the 2 m survey.
  assert.ok(Math.abs(ground(...at(p,-4.99))-surface(...at(p,-4.99)))<.04);
  assert.ok(Math.abs(raw(...at(p,-4.99))-surface(...at(p,-4.99)))<.08);
  assert.deepEqual(foundersTerraceEntrance.door,[3.5,74.8]);
  assert.ok(surface(...foundersTerraceEntrance.arrival)>43.8);
  assert.ok(contains(foundersTerraceStairPlan,...at(p,8)));
  const batch=new Batch(),drawn=createPavementSurface();addCampusStairs(batch,ground);
  for(let i=0;i<batch.pos.length;i+=9)
    drawn.triangle(batch.pos.slice(i,i+3),batch.pos.slice(i+3,i+6),batch.pos.slice(i+6,i+9));
  for(let s=.37;s<13.9;s+=.13)for(const v of [-.8,0,.8]){
    const q=at(p,s,v);
    assert.ok(Math.abs(surface(...q)-drawn.groundAt(...q))<.001,'stair surface at '+s);
  }
  for(const side of [-1,1]){
    const q=at(p,8,side*p.width/2);
    assert.equal(stairBarrier(ground,...q,surface(...q)),true);
    assert.equal(stairBarrier(ground,...q,surface(...q)+1),false);
  }
});

test('the three chapel landings line up with the photographed gable ends and reach the terrain',()=>{
  const chapel=geo.buildings.find(b=>b.name==='Houghton Chapel');
  for(const [index,route] of Object.entries(houghtonApproaches)){
    const a=chapel.poly[Number(index)],b=chapel.poly[(Number(index)+1)%chapel.poly.length];
    assert.ok(Math.hypot(route.x-(a[0]+b[0])/2,route.z-(a[1]+b[1])/2)<.5,route.name+' misses the door');
    const landing=at(route,.5);
    assert.ok(Math.abs(surface(...landing)-route.rows[0][1]-.025)<.001);
    assert.ok(houghtonPaving.some(poly=>contains(poly,...landing)));
    const end=at(route,route.rows.at(-1)[0]-.001);
    assert.ok(Math.abs(surface(...end)-raw(...end))<.04);
  }
});

test('the west chapel stair descends the lower bank with a jumpable centre rail and two clear lanes',()=>{
  const p=houghtonApproaches[2],foot=at(p,8.6);
  assert.ok(surface(...at(p,1.5))-surface(...foot)>1.5);
  assert.ok(Math.abs(raw(...foot)-37.59)<.12);
  for(const s of [1.8,3.9,6.25,8.5]){
    const xy=at(p,s),floor=surface(...xy);
    assert.equal(stairBarrier(ground,...xy,floor),true);
    assert.equal(stairBarrier(ground,...xy,floor+1.25),false);
    for(const side of [-1,1])assert.equal(stairBarrier(ground,...at(p,s,side),floor),false);
  }
});

test('Houghton thresholds, treads, and aprons use the rendered triangle heights',()=>{
  const batch=new Batch(),drawn=createPavementSurface();
  addCampusStairs(batch,ground);
  for(let i=0;i<batch.pos.length;i+=9)
    drawn.triangle(batch.pos.slice(i,i+3),batch.pos.slice(i+3,i+6),batch.pos.slice(i+6,i+9));
  for(const route of Object.values(houghtonApproaches))
    for(let s=.42;s<route.rows.at(-1)[0]-.05;s+=.067)
      for(const v of [-.44*route.width,0,.44*route.width]){
        const point=at(route,s,v);
        assert.ok(Math.abs(surface(...point)-drawn.groundAt(...point))<.001,route.name+' at '+s);
      }
});

test('a touch walk climbs and descends the measured flights continuously at 30 Hz',()=>{
  const ctx=new Proxy({},{get:()=>()=>({width:12})});
  class Element extends EventTarget{
    style={};clientWidth=390;clientHeight=840;
    setAttribute(){}append(){}remove(){}getContext(){return ctx;}
  }
  globalThis.document=new Element();document.createElement=()=>new Element();document.body=new Element();
  globalThis.window=new EventTarget();window.matchMedia=()=>new EventTarget();
  globalThis.localStorage={getItem:()=>null,setItem(){}};
  const passage=(x,z,feet)=>jewettPassage(x,z,feet)||wangApproachPassage(x,z,feet);
  const canTraverse=(x,z,feet)=>!stairBarrier(ground,x,z,feet)&&(passage(x,z,feet)||
    !geo.buildings.some(b=>contains(b.poly,x,z)&&!(b.holes??[]).some(h=>contains(h,x,z))));
  const world={scene:new T.Scene(),geo,camera:new T.PerspectiveCamera(60,.46,.18,3200),renderer:{domElement:new Element()},
    groundHeight:(x,z)=>wangApproachHeight(x,z)??surface(x,z),canTraverse,canWalk:canTraverse,findSpawn:(x,z)=>({x,z}),passageAt:passage};
  const game=createGame(world);
  try{
    for(const [p,lo,hi] of [[jewett,0,55],[east,.1,11.1],[wang,1.6,6.65]]){
      for(const direction of [1,-1]){
        const start=direction===1?lo:hi,[x,z]=at(p,start);
        const yaw=Math.atan2(p.dx*direction,p.dz*direction);
        game.start({x,z,yaw});game.setTouchMove(0,1);
        let station=start,last=game.state.y;
        for(let i=0;i<1200 && direction*(station-start)<hi-lo;i++){
          game.update(1/30,i/30);const next=game.state;
          station=(next.x-p.x)*p.dx+(next.z-p.z)*p.dz;
          // Jewett’s upper flight has thirteen modeled 16.6 cm risers.
          const limit=p===jewett&&station>.3&&station<5.4?.17:.14;
          assert.ok(Math.abs(next.y-last)<limit,p.name+' abrupt change at '+station);
          assert.equal(next.airborne,false,p.name+' airborne');
          last=next.y;
        }
        assert.ok(direction*(station-start)>=hi-lo,p.name+' blocked at '+station);
      }
    }
    for(const direction of [1,-1]){
      const p=foundersTerraceStair,start=direction===1?-4.5:16.5,goal=direction===1?16.5:-4.5;
      const [x,z]=at(p,start);game.start({x,z,yaw:Math.atan2(p.dx*direction,p.dz*direction)});
      game.setTouchMove(0,1);let station=start,last=game.state.y;
      for(let i=0;i<900&&direction*(station-goal)<0;i++){
        game.update(1/30,i/30);const next=game.state;
        station=(next.x-p.x)*p.dx+(next.z-p.z)*p.dz;
        assert.ok(Math.abs(next.y-last)<.20,'Founders stair footfall jumps');
        assert.equal(next.airborne,false,'Founders stair walk remains grounded');
        last=next.y;
      }
      assert.ok(direction*(station-goal)>=0,'Founders stair walk reaches both ends');
    }
    const lower=[[-3.65,105.58],[-1.55,103],[-1.55,101],[-1.55,94],[-1.55,87],[-1.55,84]];
    const door=[[0,84],[2.2,80],[3.2,77.5],foundersTerraceEntrance.arrival];
    const west=[[-4,86],[-8,83.8],[-15,80],[-23,77]];
    function follow(points){
      game.start({x:points[0][0],z:points[0][1],yaw:0});
      for(const [tx,tz] of points.slice(1)){
        let frames=0;
        for(;frames<300;frames++){
          const before=game.state,dx=tx-before.x,dz=tz-before.z,d=Math.hypot(dx,dz);
          if(d<.23)break;
          game.setTouchMove(-dx/d,dz/d);game.update(1/30,frames/30);
          assert.equal(game.state.airborne,false,'Founders approach stays grounded');
          assert.ok(Math.abs(game.state.y-before.y)<.21,'Founders approach has no footfall jump');
        }
        assert.ok(frames<300,'Founders route blocked before '+tx+','+tz);
      }
    }
    for(const branch of [door,west]){
      const points=[...lower,...branch];follow(points);follow(points.reverse());
    }
    // The east bridge bends into a section of the surveyed roof footprint.
    // Its narrow entrance corridor remains traversable at the deck elevation.
    const ramp=[[-213.6,-126.04],[-222.9,-130.40],[-231.9,-134.55],[-239,-138.82],
      [-244.55,-143],[-247.95,-145.23],[-249.62,-145.45]];
    game.start({x:ramp[0][0],z:ramp[0][1],yaw:0});
    for(const [x,z] of ramp.slice(1)){
      for(let f=0;f<350;f++){
        const prior=game.state,dx=x-prior.x,dz=z-prior.z,d=Math.hypot(dx,dz);
        if(d<.18)break;
        game.setTouchMove(-dx/d,dz/d);game.update(1/30,f/30);
        assert.equal(game.state.airborne,false);
        assert.ok(Math.abs(game.state.y-prior.y)<.07);
      }
      assert.ok(Math.hypot(x-game.state.x,z-game.state.z)<.18,'Wang ramp blocked');
    }
    assert.ok(Math.abs(game.state.y-42.24)<.04);
  }finally{game.dispose();}
});


test('Children’s Center stair meets the modeled porch and approach',()=>{
  const p=childrensCenterStair;
  assert.equal(p.rows[2][2],6);
  assert.ok(Math.abs(surface(...at(p,4.0))-51.555)<.01);
  const end=at(p,7.15),outside=at(p,7.151);
  assert.ok(Math.abs(surface(...end)-ground(...outside))<.04);
  for(let i=0;i<6;i++)assert.ok(Math.abs(surface(...at(p,4.05+i*.45+.2))-surface(...at(p,4.05+i*.45+.46)))<.20);
});

test('Children’s Center pavement reaches the full stair width and the player can clear each rail',()=>{
  const pavement=createPavementSurface();
  addChildrensWalk(new Batch(),pavement,ground);
  for(const x of [529.4,530.85,532.35,533.85,535.3]){
    const walk=pavement.groundAt(x,-204.50);
    assert.notEqual(walk,null);
    assert.ok(Math.abs(walk-surface(x,-204.49999))<.001);
  }
  for(const x of porchRailX){
    for(const z of [-203.90,-202.80,-201.75]){
      const top=porchRailTop(z);
      assert.equal(stairBarrier(ground,x,z,top-.01),true);
      assert.equal(stairBarrier(ground,x,z,top+.01),false);
    }
  }
});

test('the green-door flight runs up against the building, with a stone cheek and rail on its open side',async()=>{
  const {foundersTerraceDoorStair:p,foundersDoorCheek,foundersDoorPitch,foundersDoorCheekAt,stairGuardTop}=await import('../dist/campus-stairs.js');
  const green=geo.buildings.find(b=>b.name==='Green Hall and Founders Hall');
  // Its west side reaches the south-east face (edge 49) all the way up: no trench of ground between.
  const [a,b]=[green.poly[49],green.poly[50]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const gap=([x,z])=>((x-a[0])*(b[1]-a[1])-(z-a[1])*(b[0]-a[0]))/l;
  for(const s of [0,4,8,10])assert.ok(Math.abs(gap(at(p,s,-p.width/2)))<.45,`flight ${gap(at(p,s,-p.width/2)).toFixed(2)} m from the wall at ${s}`);
  // The door keeps its place on the landing, which still meets the south face.
  assert.ok(Math.abs(surface(...foundersTerraceEntrance.arrival)-43.95-.025)<.01);
  // The cheek's coping stands 0.3 m over the nosings and the rail 0.95 m, from either side.
  for(const s of [1,4,7,9.5]){
    const top=foundersDoorPitch(s)+foundersDoorCheek.rail;
    assert.ok(Math.abs(stairGuardTop(ground,...foundersDoorCheekAt(s,foundersDoorCheek.thick/2))-top)<1e-9,`rail at ${s}`);
    assert.ok(top-surface(...at(p,s,0))>.75&&top-surface(...at(p,s,0))<1.1,`rail height at ${s}`);
    assert.equal(stairBarrier(ground,...foundersDoorCheekAt(s,.2),surface(...at(p,s,p.width/2-.3))),true,`cheek from the treads at ${s}`);
    assert.equal(stairBarrier(ground,...foundersDoorCheekAt(s,.3),ground(...foundersDoorCheekAt(s,.6))),true,`cheek from the bank at ${s}`);
  }
  assert.equal(stairGuardTop(ground,...at(p,4,0)),-Infinity,'the treads themselves are open');
});

test('the Founders terrace wall stands about 1.3 m over the bank by the stair head and stops a walker',async()=>{
  const {foundersTerraceWall,onFoundersTerraceWall}=await import('../dist/campus-stairs.js');
  const {buildTerrain}=await import('../dist/terrain.js');
  const {campusCollision}=await import('../dist/world.js');
  const scene=new T.Scene(),land=buildTerrain(scene,geo).groundHeight,{hAt,canTraverse}=campusCollision(land);
  const [[ax,az],[bx,bz]]=foundersTerraceWall.line,length=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/length,uz=(bz-az)/length;
  const beside=(s,v)=>[ax+ux*s-uz*v,az+uz*s+ux*v];
  // By the stair the bank meets the wall about 1.3 m under its top; the top is about 1 m over the stair head.
  for(const s of [.3,1.2]){
    const rise=foundersTerraceWall.top-land(...beside(s,.6));
    assert.ok(rise>.95&&rise<1.6,`wall stands ${rise.toFixed(2)} m over the bank at ${s} m`);
  }
  assert.ok(Math.abs(foundersTerraceWall.top-1-surface(...at(foundersTerraceStair,14)))<.15);
  // Westward the bank and the walk behind rise toward the top; the wall never sinks under either.
  for(let s=0;s<=length;s+=.5){
    assert.ok(foundersTerraceWall.top>land(...beside(s,.6))+.1,`bank under the top at ${s} m`);
    assert.ok(foundersTerraceWall.top>surface(...beside(s,-.6))-.05,`walk side under the top at ${s} m`);
  }
  for(const s of [1,3.5,6]){
    const [x,z]=beside(s,0),front=beside(s,.8),back=beside(s,-.8);
    assert.ok(onFoundersTerraceWall(x,z));
    assert.equal(canTraverse(x,z,hAt(...front)),false,`wall stops a walker from the bank at ${s} m`);
    assert.equal(canTraverse(x,z,hAt(...back)),false,`wall stops a walker from the terrace at ${s} m`);
    assert.ok(canTraverse(...front,hAt(...front)),`bank open in front of the wall at ${s} m`);
  }
  // The second bluestone walk beside it stays open.
  const walk=foundersTerraceWalks[1];
  for(const s of [1,6,11])assert.ok(canTraverse(...at(walk,s,-1.1),surface(...at(walk,s,-1.1))),`walk open at ${s} m`);
});
