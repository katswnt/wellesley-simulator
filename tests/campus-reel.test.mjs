import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance} from '../dist/landscape-kit.js';
import {buildWalks,createCampusReel,walkPlans,walkSeconds,walkPace,eyeHeight} from '../dist/campus-reel.js';
import {rules,terrain} from './support/campus-walker.mjs';

// world.js gives the reel the same rule: walkable, a stride from any wall, and dry.
const wet=(x,z)=>geo.water.some(body=>contains(body.poly,x,z));
const clear=(x,z)=>rules.canTraverse(x,z)&&!rules.rooted(x,z,1.5)&&!wet(x,z);
const walks=buildWalks(geo,clear);
const footprints=rules.walkingGeo.buildings.concat(geo.buildings);

test('the reel has five or six named walks, each at least 25 m of mapped path',()=>{
  assert.ok(walks.length>=5&&walks.length<=6);
  assert.equal(new Set(walks.map(walk=>walk.name)).size,walks.length);
  for(const walk of walks){
    assert.ok(walk.length>=25,walk.name+' is '+walk.length.toFixed(1)+' m');
    // A walk shows what a 20-second stroll covers, plus the stretch the camera looks along.
    assert.ok(walk.length<=walkSeconds*walkPace+14,walk.name);
  }
});

test('each walk stays on walkable ground, outside every building footprint and out of the water',()=>{
  for(const walk of walks)for(const [x,z] of walk.points){
    const at=walk.name+' at '+x.toFixed(1)+', '+z.toFixed(1);
    assert.ok(rules.canTraverse(x,z),at+' is not walkable');
    assert.ok(!wet(x,z),at+' is in the water');
    for(const b of footprints){
      assert.ok(!contains(b.poly,x,z),at+' is inside '+(b.name||'a building'));
      assert.ok(edgeDistance(b.poly,x,z)>=1.5,at+' brushes '+(b.name||'a building'));
    }
  }
});

test('walks follow mapped paths, turn softly and keep clear of tree trunks',()=>{
  const foot=geo.paths.filter(way=>['footway','path','track','service'].includes(way.kind));
  const offPath=(x,z)=>Math.min(...foot.map(way=>edgeDistance(way.points.concat(way.points.slice().reverse()),x,z)));
  for(const walk of walks){
    let turn=0;
    for(let i=2;i<walk.points.length;i++){
      const [ax,az]=walk.points[i-2],[bx,bz]=walk.points[i-1],[cx,cz]=walk.points[i];
      const bend=Math.atan2(cx-bx,cz-bz)-Math.atan2(bx-ax,bz-az);
      turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(bend),Math.cos(bend))));
    }
    // Half a metre of path never turns more than a few degrees.
    assert.ok(turn<.12,walk.name+' turns '+turn.toFixed(2)+' rad in one step');
    for(const [x,z] of walk.points){
      assert.ok(offPath(x,z)<4.5,walk.name+' leaves the mapped path at '+x.toFixed(1)+', '+z.toFixed(1));
      for(const tree of geo.trees)assert.ok(Math.hypot(tree[0]-x,tree[1]-z)>1.5,walk.name+' walks into a tree');
    }
  }
});

test('the camera is carried at eye height and walking pace, with a gentle hand-held motion',()=>{
  const camera={position:{set(x,y,z){this.x=x;this.y=y;this.z=z;}},lookAt(x,y,z){this.target=[x,y,z];},rotateZ(r){this.roll=r;}};
  const carry=createCampusReel(camera,walks,terrain);
  const names=new Set();
  for(let shot=0;shot<walks.length;shot++){
    let last=null;
    for(let t=0;t<walkSeconds-.05;t+=1/30){
      const view=carry(shot*walkSeconds+t);
      names.add(view.name);
      assert.equal(view.sequence,shot);
      const {x,y,z}=camera.position,above=y-terrain(x,z);
      assert.ok(above>eyeHeight-.35&&above<eyeHeight+.35,view.name+' eye is '+above.toFixed(2)+' m up');
      assert.ok(clear(x,z),view.name+' camera leaves clear ground');
      assert.ok(Math.abs(camera.roll)<.03);
      // Looking ahead, never down at the feet or up at the sky.
      const [tx,ty,tz]=camera.target,ahead=Math.hypot(tx-x,tz-z);
      assert.ok(ahead>6&&Math.abs(ty-y)/ahead<.3,view.name+' looks along the path');
      if(last){
        const step=Math.hypot(x-last.x,z-last.z)*30;
        assert.ok(step<walkPace*1.25,view.name+' moves at '+step.toFixed(2)+' m/s');
        assert.ok(Math.abs(y-last.y)<.03,view.name+' jolts');
      }
      last={x,y,z};
    }
  }
  assert.equal(names.size,walks.length);
  // After the last walk the reel starts again.
  assert.equal(carry(walks.length*walkSeconds+1).name,walkPlans[0].name);
});
