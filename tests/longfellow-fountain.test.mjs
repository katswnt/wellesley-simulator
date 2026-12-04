import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance,extent,foot} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {longfellowBasinContains,longfellowBasinOutline,longfellowFountainCenter,nearbyLongfellowFountain} from '../dist/longfellow-basin.js';
import {longfellowUnderstory,longfellowGroundcover} from '../dist/longfellow-fountain-planting.js';
import {addLongfellowFountain} from '../dist/longfellow-fountain.js';
import {exteriorViews} from '../dist/exterior-views.js';

test('the fountain label follows its west bank and stops at the library wall and the public walk',()=>{
  for(const point of [exteriorViews['longfellow-fountain'].arrival,[-150.34,161.54]]){
    assert.equal(longfellowBasinContains(...point),false,'visitors stand on dry land');
    assert.equal(nearbyLongfellowFountain(...point)?.name,'Longfellow Fountain');
  }
  for(const point of [[-129.5,168.9],exteriorViews['clapp-library-front'].arrival,[-127.125,143.875]]){
    assert.equal(nearbyLongfellowFountain(...point),null);
  }
});

test('the curved pool meets the 1975 west wall and leaves the public path open',()=>{
  const outline=longfellowBasinOutline,library=geo.buildings[57],box=extent(outline);
  assert.equal(library.name,'Clapp Library');
  assert.ok(box[0]>-149&&box[2]<-125&&box[1]>154&&box[3]<184);
  assert.ok(edgeDistance(library.poly,...outline[0])<.08);
  assert.ok(edgeDistance(library.poly,...outline.at(-1))<.08);
  assert.ok(outline.every(p=>!contains(library.poly,...p)));
  assert.equal(longfellowBasinContains(...longfellowFountainCenter),true);
  for(const path of geo.paths)for(let i=1;i<path.points.length;i++){
    const a=path.points[i-1],b=path.points[i];
    if(Math.max(a[0],b[0])<box[0]||Math.min(a[0],b[0])>box[2]||Math.max(a[1],b[1])<box[1]||Math.min(a[1],b[1])>box[3])continue;
    for(let t=0;t<=1;t+=.025)assert.equal(longfellowBasinContains(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),false);
  }
  for(let x=-150;x<=-125;x++)for(let z=154;z<184;z++){
    if(edgeDistance(outline,x,z)>.10)assert.equal(longfellowBasinContains(x,z),contains(outline,x,z));
  }
});

test('the level pool, concrete coping and photographed spray fit the landscape budget',()=>{
  const g=new T.Group(),raw=(x,z)=>sampleGrid(geo.dem,x,z),h=addLongfellowFountain(g,raw);
  const water=g.getObjectByName('Longfellow reflecting basin');
  assert.ok(water&&g.getObjectByName('Curving concrete coping at Longfellow Fountain'));
  assert.ok(g.getObjectByName('Longfellow fan jet as photographed in 2026'));
  assert.equal(g.children.length,3);let total=0;
  for(const mesh of g.children){
    const pos=mesh.geometry.attributes.position;
    assert.ok(pos.array.every(Number.isFinite));
    if(mesh===water)for(let i=0;i<pos.count;i++)assert.ok(Math.abs(pos.getY(i)-h)<.00001);
    total+=(mesh.geometry.index?.count??pos.count)/3;
  }
  assert.ok(total<2500);
  assert.ok(h>=Math.max(...longfellowBasinOutline.map(p=>raw(...p))));
});

test('the photographed planting sits on the dry north lawn outside the library and the public path',()=>{
  const library=geo.buildings[57],northPath=geo.paths.find(p=>p.points.some(([x,z])=>x===-138.9&&z===141.8));
  assert.ok(northPath);
  for(const [x,z] of [longfellowUnderstory,...longfellowGroundcover]){
    assert.ok(!longfellowBasinContains(x,z)&&!contains(library.poly,x,z));
    assert.ok(northPath.points.slice(1).every((b,i)=>{
      const [u,v]=foot(x,z,northPath.points[i],b);
      return Math.hypot(x-u,z-v)>3;
    }));
  }
});
