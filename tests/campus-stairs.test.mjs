import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {Batch,contains} from '../dist/landscape-kit.js';
import {createPavementSurface} from '../dist/path-surface.js';
import {addCampusStairs,campusStairs,campusStairHeight,houghtonApproaches,houghtonPaving,foundersTerraceStair,foundersTerraceStairPlan,stairBarrier} from '../dist/campus-stairs.js';
import {jewettPoint,jewettPaving,jewettPassage,wangApproachHeight,wangApproachPassage} from '../dist/campus-passages.js';
import {createGame} from '../dist/game.js';

const raw=(x,z)=>sampleGrid(geo.dem,x,z),surface=(x,z)=>campusStairHeight(raw,x,z);
const at=(p,s,v=0)=>[p.x+s*p.dx-v*p.dz,p.z+s*p.dz+v*p.dx];
const [jewett,east,wang]=campusStairs;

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
  const deep=at(jewett,16);
  assert.ok(raw(...deep)-surface(...deep)>2.4);
  for(const p of [jewett,east])for(const row of [p.rows[0],p.rows.at(-1)]){
    const q=at(p,row[0]);assert.ok(Math.abs(surface(...q)-raw(...q))<.001);
  }
  const edge=at(wang,4,wang.width/2-.02);
  assert.equal(stairBarrier(raw,...edge,surface(...edge)),true);
  assert.equal(stairBarrier(raw,...edge,surface(...edge)+1.0),false);
  const batch=new Batch();addCampusStairs(batch,raw);
  // The chapel approaches and Founders Terrace flight add treads, shoulders and handrails.
  assert.ok(batch.pos.length/9<2100 && batch.pos.every(Number.isFinite));
});

test('Founders Terrace treads join the south path and its upper landing at rendered footfall heights',()=>{
  const p=foundersTerraceStair;
  assert.ok(Math.abs(raw(...at(p,19.59))-surface(...at(p,19.59)))<.03);
  assert.ok(contains(foundersTerraceStairPlan,...at(p,8)));
  const batch=new Batch(),drawn=createPavementSurface();addCampusStairs(batch,raw);
  for(let i=0;i<batch.pos.length;i+=9)
    drawn.triangle(batch.pos.slice(i,i+3),batch.pos.slice(i+3,i+6),batch.pos.slice(i+6,i+9));
  for(let s=.5;s<19.5;s+=.13)for(const v of [-1.3,0,1.3]){
    const q=at(p,s,v);
    assert.ok(Math.abs(surface(...q)-drawn.groundAt(...q))<.001,'stair surface at '+s);
  }
  for(const side of [-1,1]){
    const q=at(p,8,side*p.width/2);
    assert.equal(stairBarrier(raw,...q,surface(...q)),true);
    assert.equal(stairBarrier(raw,...q,surface(...q)+1),false);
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

test('Houghton thresholds, treads, and aprons use the rendered triangle heights',()=>{
  const batch=new Batch(),drawn=createPavementSurface();
  addCampusStairs(batch,raw);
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
  const canTraverse=(x,z,feet)=>!stairBarrier(raw,x,z,feet)&&(passage(x,z,feet)||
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
          assert.ok(Math.abs(next.y-last)<.14,p.name+' abrupt change');
          assert.equal(next.airborne,false,p.name+' airborne');
          last=next.y;
        }
        assert.ok(direction*(station-start)>=hi-lo,p.name+' blocked at '+station);
      }
    }
    for(const direction of [1,-1]){
      const p=foundersTerraceStair,start=direction===1?.5:18.5,goal=direction===1?18.5:.5;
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
