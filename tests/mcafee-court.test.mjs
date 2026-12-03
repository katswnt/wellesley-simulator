import test from 'node:test';
import assert from 'node:assert/strict';
import {campusCollision} from '../dist/world.js';
import {createMapGame} from '../dist/walk-map.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {mcafeeCanopy,mcafeeCanopyWall,mcafeeCourtPoint,mcafeeCourtPiers,mcafeePierStations} from '../dist/mcafee-court-site.js';

test('McAfee court opening is walkable, while posts and the recessed wall block',()=>{
  const walk=campusCollision((x,z)=>sampleGrid(geo.dem,x,z));
  const at=(u,d)=>{const [x,z]=mcafeeCourtPoint(u,d);return walk.solid(x,z,.35,walk.hAt(x,z));};
  assert.equal(mcafeeCourtPiers.length,mcafeePierStations.length);
  assert.equal(at(4.7,-.5),false); // approach from the open court
  assert.equal(at(4.7,.4),false);  // between two narrow supports
  assert.equal(at(4.7,1.4),false); // sheltered passage
  assert.equal(at(3.18,.04),true); // a support
  assert.equal(at(4.7,mcafeeCanopy.depth),true); // enclosed room behind
  const [x,z]=mcafeeCourtPoint(4.7,.5);
  assert.equal(walk.solid(x,z,.35,mcafeeCanopy.head-1.1),true); // roof is not a tall doorway
});

test('the canvas walking map shares the open span and solid piers',t=>{
  const ctx=new Proxy({},{get:(_,key)=>key==='measureText'?()=>({width:40}):()=>{}});
  class Element extends EventTarget{
    style={};dataset={};clientWidth=800;clientHeight=600;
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
  assert.equal(world.canWalk(...mcafeeCourtPoint(4.7,.5)),true);
  assert.equal(world.canWalk(...mcafeeCourtPoint(3.18,.04)),false);
  assert.equal(world.canWalk(...mcafeeCourtPoint(4.7,mcafeeCanopy.depth)),false);
});

test('McAfee wall omission is limited to the mapped low court edge',()=>{
  const point=(u,d=0)=>{const [x,z]=mcafeeCourtPoint(u,d);return [x,50.1,z];};
  assert.equal(mcafeeCanopyWall(point(1),point(4)),true);
  // The east end is one measured survey segment: its full length must be
  // omitted where the walking passage crosses it.
  assert.equal(mcafeeCanopyWall([469.5,49.9,122.8],[466.7,50.1,123.5]),true);
  assert.equal(mcafeeCanopyWall(point(1,1),point(4,1)),false);
  assert.equal(mcafeeCanopyWall([458.8,52.7,147],[473.7,52.7,143.4]),false);
});
