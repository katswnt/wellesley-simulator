import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {contains,foot} from '../dist/landscape-kit.js';
import {valleyMarsh,valleyMeadows} from '../dist/alumnae-valley.js';
import {addValleyPlanting} from '../dist/valley-planting.js';

test('the wetland and dry meadow stands leave the basin, field and paths open',()=>{
  const scene=new Scene();
  const nearbyPaths=geo.paths.filter(path=>path.points.some(([x,z])=>x> -480&&x< -295&&z> -120&&z<20));
  const segments=nearbyPaths.flatMap(path=>path.points.slice(1).map((b,i)=>({a:path.points[i],b,half:path.width/2})));
  const onPath=(x,z,margin)=>segments.some(({a,b,half})=>{
    const [u,v]=foot(x,z,a,b);
    return Math.hypot(x-u,z-v)<half+margin;
  });
  const basin=geo.water.find(w=>contains(w.poly,-342,-52));
  const wet=(x,z)=>contains(basin.poly,x,z);
  const playingFields=geo.greens.filter(g=>g.kind==='pitch');
  const update=addValleyPlanting(scene,()=>1,onPath,wet);
  const patches=[valleyMarsh,...valleyMeadows];
  assert.equal(scene.children.length,patches.length);
  scene.children.forEach((stand,index)=>{
    assert.ok(stand.isInstancedMesh&&stand.count>0);
    for(let i=0;i<stand.count;i++){
      const a=stand.instanceMatrix.array, x=a[i*16+12],z=a[i*16+14];
      assert.ok(contains(patches[index].poly,x,z));
      assert.ok(!wet(x,z)&&!onPath(x,z,.83));
      assert.ok(!playingFields.some(field=>contains(field.poly,x,z)));
    }
  });
  assert.equal(scene.children[1].geometry,scene.children[2].geometry);
  update(0,0,130);
  assert.ok(scene.children.every(stand=>!stand.visible));
  update(-340,-60,94);
  assert.ok(scene.children.every(stand=>stand.visible));
});
