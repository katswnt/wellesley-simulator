import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {addHayAmphitheater,hayTerraceTrees} from '../dist/hay-amphitheater.js';
import {createHayAmphitheater,hayAisles,hayBench,hayBottom,hayEdges,hayHardscape,hayPoint,haySkirt,hayTiers,hayTop} from '../dist/hay-amphitheater-site.js';
import {rules,terrain,walk} from './support/campus-walker.mjs';

const hay=createHayAmphitheater(terrain);

test('both Hay stair aisles connect the lawn and upper landing in two directions',()=>{
  for(const aisle of [0,1]){
    const route=[26.2,hayBottom+.15,hayTop+.06,8.2,5.2].map(d=>hayPoint(hayAisles(d)[aisle],d));
    for(const direction of [route,route.slice().reverse()]){
      const result=walk(direction);
      assert.ok(result.open,JSON.stringify(result));
      assert.ok(result.rise<.14,'aisle has intermediate stair treads');
    }
    assert.ok(rules.hAt(...route.at(-1))-rules.hAt(...route[0])>3,'landing is above the lawn');
  }
  const bench=hayPoint(hayBench.center,hayBench.depth);
  assert.ok(!rules.canTraverse(...bench,rules.hAt(...bench)),'low center monument has collision');
  assert.ok(rules.canTraverse(...bench,hay.benchY+hayBench.height+.15));
  for(const d of [haySkirt.near-.02,haySkirt.far+.02]){
    const point=hayPoint(26,d);
    assert.equal(hay.height(...point),null,'outlying terrain is unaffected');
  }
});

test('Hay brick fronts, stone seating, aisle treads and landing agree with walking height',t=>{
  const document=globalThis.document;
  const ctx=new Proxy({},{get:(_target,name)=>name==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{if(document)globalThis.document=document;else delete globalThis.document;});
  const scene=new T.Scene();
  addHayAmphitheater(scene,terrain);
  const stone=scene.getObjectByName('Hay Amphitheater · seating, aisles and upper terrace');
  const brick=scene.getObjectByName('Hay Amphitheater · brick risers');
  const skirt=scene.getObjectByName('Hay Amphitheater · lawn junction');
  assert.ok(brick.geometry.attributes.position.count>1000);
  const pick=([x,z])=>new T.Raycaster(new T.Vector3(x,45,z),new T.Vector3(0,-1,0)).intersectObjects([stone,skirt])[0]?.point.y;
  for(let tier=0;tier<hayTiers;tier++){
    const run=(hayBottom-hayTop)/hayTiers;
    const a=hayTop+tier*run;
    for(const d of [a+.24*run,a+.72*run]){
      const [west,east]=hayAisles(d),[left,right]=hayEdges(d);
      for(const u of [(left+west)/2,west,(west+east)/2,east,(east+right)/2]){
        const point=hayPoint(u,d);
        assert.ok(hayHardscape(...point));
        assert.ok(Math.abs(pick(point)-rules.hAt(...point))<.012,'drawn stone supports the player');
      }
    }
  }
  for(const d of [hayTop-.325,hayTop-.16,hayTop-.04,hayBottom+.10,hayBottom+.42]){
    for(const u of [...hayAisles(d),24]){
      const point=hayPoint(u,d);
      assert.ok(Math.abs(pick(point)-rules.hAt(...point))<.03,'drawn terrace stays at walking grade up to each aisle at '+u+', '+d);
    }
  }
  for(const tree of hayTerraceTrees){
    const point=tree.slice(0,2);
    assert.ok(hayHardscape(...point),'the added trunk stands in the pictured upper terrace');
    assert.ok(Math.abs(pick(point)-rules.hAt(...point))<.035,'trunk foot follows the new platform');
  }
  const eastWalk=[[-381.52,-143.86],[-369.99,-138.99],[-361.1,-133.38],[-356.03,-135.96],[-351,-137.25]];
  for(const point of eastWalk){
    assert.ok(hayHardscape(...point),'side path keeps grass out to the mapped footway');
    assert.ok(Math.abs(pick(point)-rules.hAt(...point))<.055,'side path follows the walking surface');
  }
  const route=[...eastWalk,[-350.2,-137.5]]; // centre of the adjoining 3.3 m footway
  assert.ok(walk(route).open&&walk(route.toReversed()).open);
});
