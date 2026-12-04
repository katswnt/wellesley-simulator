import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {createMapGame} from '../dist/walk-map.js';
import {zetaPoint,zetaPorticoPassage,zetaStepHeight,zetaTreads} from '../dist/zeta-alpha-site.js';
import {reversed,rules,walk} from './support/campus-walker.mjs';

test('two broad photographed steps reach the Zeta Alpha door from the centered walk',()=>{
  const points=[-7,-1.5,-.9,-.3,.2].map(z=>zetaPoint(4.28,z));
  assert.equal(zetaTreads.length,3); // two steps plus the covered landing
  assert.deepEqual(points.slice(1).map(p=>zetaStepHeight(...p)),[38.41,38.55,38.68,38.68]);
  assert.ok(zetaPorticoPassage(...points.at(-1)));
  assert.ok(walk(points).open);
  assert.ok(walk(reversed(points)).open);
  assert.equal(rules.canTraverse(...zetaPoint(1.4,.4),38.68),false);
});

test('the canvas walk reaches the same center doorway',t=>{
  const context=new Proxy({},{get:(_,key)=>key==='measureText'?()=>({width:40}):()=>{}});
  class Element extends EventTarget{
    style={};dataset={};clientWidth=800;clientHeight=600;
    setAttribute(){}append(){}replaceChildren(){}remove(){}getContext(){return context;}
  }
  const doc=new Element();doc.body=new Element();doc.createElement=()=>new Element();
  const win=new EventTarget();win.matchMedia=()=>new EventTarget();
  for(const [key,value] of Object.entries({document:doc,window:win,Path2D:class{moveTo(){}lineTo(){}closePath(){}}})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  const {game,world}=createMapGame(new Element(),geo);
  t.after(()=>game.dispose());
  for(const z of [-7,-1.5,-.9,-.3,.2])assert.ok(world.canWalk(...zetaPoint(4.28,z)),`center at ${z}`);
  assert.equal(world.canWalk(...zetaPoint(1.4,.4)),false);
});
