import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {createMapGame} from '../dist/walk-map.js';
import {jewettPosts,jewettStairPoint,onJewettLanding} from '../dist/jewett-stair-site.js';
import {walk,reversed,rules} from './support/campus-walker.mjs';

test('six solid bollards separate the flight from the paved fork in both walks',t=>{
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
  const {game,world}=createMapGame(new Element(),geo);t.after(()=>game.dispose());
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
