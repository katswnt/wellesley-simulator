import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createGame} from '../dist/game.js';
import {geo} from '../dist/map-data.js';
import {createMapGame} from '../dist/walk-map.js';
import {stairGuardTop} from '../dist/campus-stairs.js';
import {jewettPosts,jewettStair,jewettStairPoint,onJewettLanding} from '../dist/jewett-stair-site.js';
import {walk,reversed,rules,terrain} from './support/campus-walker.mjs';

function browser(t){
  const ctx=new Proxy({},{get:(_,key)=>key==='measureText'?()=>({width:40}):()=>{}});
  class Element extends EventTarget{
    style={};dataset={};clientWidth=390;clientHeight=844;
    setAttribute(){}append(){}replaceChildren(){}remove(){}getContext(){return ctx;}
  }
  const doc=new Element();doc.body=new Element();doc.createElement=()=>new Element();
  const win=new EventTarget();win.matchMedia=()=>new EventTarget();
  for(const [key,value] of Object.entries({document:doc,window:win,Path2D:class{moveTo(){}lineTo(){}closePath(){}}})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  return new Element();
}

test('six solid bollards separate the flight from the paved fork in both walks',t=>{
  const {game,world}=createMapGame(browser(t),geo);t.after(()=>game.dispose());
  assert.equal(jewettPosts.length,6);
  for(const p of [...jewettPosts,jewettStairPoint(3.2,5.18),jewettStairPoint(3.2,-5.18)]){
    assert.equal(world.canWalk(...p),false,'Canvas obstruction');
    assert.equal(rules.canTraverse(...p,rules.hAt(...p)),false,'3D obstruction');
  }
  assert.ok(onJewettLanding(-61.1,-11.2),'paved cross-path');
  assert.ok(!onJewettLanding(-54,-9),'grass between the branches');
  const branches=[[[-60.2,-15.4],[-53,-13.6],[-43,-11.2]],[[-62.6,-5.7],[-56,-1.2],[-43.7,7]]];
  for(const side of branches)for(const offset of [-3.12,0,3.12]){
    const route=[jewettStairPoint(13,offset),jewettStairPoint(-.65,offset),jewettStairPoint(-3.5,offset),...side];
    for(const points of [route,reversed(route)]){
      const result=walk(points);assert.equal(result.open,true,JSON.stringify(result));
      assert.ok(result.rise<.19);
      for(let i=1;i<points.length;i++){
        const [x,z]=points[i-1],[tx,tz]=points[i],steps=Math.ceil(Math.hypot(tx-x,tz-z)/.1);
        for(let j=0;j<=steps;j++)assert.ok(world.canWalk(x+(tx-x)*j/steps,z+(tz-z)*j/steps),'Canvas walking lane');
      }
    }
  }
});

for(const mode of ['3D','Canvas'])test(mode+' bicycle can ride through Jewett bollard gaps from either side',t=>{
  const element=browser(t);
  const game=mode==='3D'?createGame({
    scene:new T.Scene(),camera:new T.PerspectiveCamera(),renderer:{domElement:element},
    geo:rules.walkingGeo,groundHeight:rules.hAt,canTraverse:rules.canTraverse,passageAt:rules.passageAt,
    stairGuardTop:(x,z)=>stairGuardTop(terrain,x,z)
  }):createMapGame(element,geo).game;
  t.after(()=>game.dispose());

  function approach(start,end,{bicycle=true,sprint=false,dt=1/30}={}){
    const [x,z]=jewettStairPoint(...start),[tx,tz]=jewettStairPoint(...end);
    const yaw=Math.atan2(tx-x,tz-z),length=Math.hypot(tx-x,tz-z);
    game.start({x,z,yaw});
    if(bicycle)game.toggleBike();
    assert.equal(game.state.riding,bicycle);
    game.setRun(sprint);
    game.setTouchMove(0,1);
    for(let i=0;i<Math.ceil(5/dt);i++){
      game.update(dt,i*dt);
      const along=(game.state.x-x)*Math.sin(yaw)+(game.state.z-z)*Math.cos(yaw);
      if(along>=length-.03)return true;
    }
    return false;
  }
  const centered=[-3.12,-1.56,0,1.56,3.12].map(v=>[[-2.15,v],[2.5,v]]);
  // The path passes the outer post at an angle with 42 cm between the
  // bicycle's center and the post's center, clear of the pedal and stone.
  const angled=[[-2.15,-4.13],[.5,-2.89]];
  for(const route of [...centered,angled])for(const [start,end] of [route,reversed(route)]){
    assert.ok(approach(start,end),`riding blocked from ${start} toward ${end}`);
    assert.ok(approach(start,end,{bicycle:false}),`walking blocked from ${start} toward ${end}`);
  }
  for(const [start,end] of [[[-2.15,-3.9],[.5,-3.9]],[[.5,-3.9],[-2.15,-3.9]],[[3.2,4.5],[3.2,5.8]]]){
    assert.equal(approach(start,end),false,`rode through a post or the side rail from ${start}`);
  }
  // At the Canvas sprint cap, a long frame can cover 91 cm across the post.
  // This approach puts the center of a post between successive frame endpoints.
  if(mode==='Canvas'){
    assert.ok(approach([-23,-3.12],[.5,-3.12],{sprint:true,dt:.07}),'fast approach reaches the open gap');
    assert.equal(approach([-23,-2.34],[.5,-2.34],{sprint:true,dt:.07}),false,'long frame crossed a solid post');
  }
});
