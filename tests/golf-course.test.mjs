import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch,contains} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {drape,stripe} from '../dist/draped-surface.js';
import {golfCourse} from '../dist/golf-course.js';
import {addGolfCourse,flagstick,golfLifts} from '../dist/golf-course-3d.js';
import {walkLift,roadLift} from '../dist/path-surface.js';

const [west,north,east,south]=geo.bounds;
const onMap=([x,z])=>x>=west&&x<=east&&z>=north&&z<=south;
const areas=[...golfCourse.fairways,...golfCourse.greens,...golfCourse.tees,...golfCourse.bunkers];
const keys=item=>Object.keys(item).sort().join(',');

test('every golf feature lies inside the map, outside buildings and water',()=>{
  assert.equal(areas.length,10+9+17+19);
  for(const feature of areas) {
    assert.ok(feature.poly.length>=3&&feature.poly.every(onMap),feature.osm+' is on the map');
    for(const solid of [...geo.buildings,...geo.water]) {
      assert.ok(!feature.poly.some(p=>contains(solid.poly,...p)),feature.osm+' keeps off '+(solid.name||'a mapped outline'));
      assert.ok(!solid.poly.some(p=>contains(feature.poly,...p)),feature.osm+' holds no part of '+(solid.name||'a mapped outline'));
    }
  }
  for(const hole of golfCourse.holes)assert.ok(hole.line.length>=2&&hole.line.every(onMap),'hole '+hole.ref+' plays on the map');
});

test('the nine holes carry the numbers and pars that add up to the course par',()=>{
  assert.deepEqual(golfCourse.holes.map(h=>h.ref),[1,2,3,4,5,6,7,8,9]);
  assert.equal(golfCourse.holes.reduce((sum,h)=>sum+h.par,0),golfCourse.par);
  for(const tee of golfCourse.tees)for(const ref of tee.holes)assert.ok(golfCourse.holes.some(h=>h.ref===ref));
});

test('each green that ends a hole has a flag inside it, numbered for that hole',()=>{
  const height=(x,z)=>sampleGrid(geo.dem,x,z);
  const {mesh,flags,signs}=addGolfCourse(new T.Scene(),height);
  const played=golfCourse.greens.filter(g=>g.hole!==null);
  // The ninth green and the first tee lie east of the map.
  assert.deepEqual(played.map(g=>g.hole).sort(),[1,2,3,4,5,6,7,8]);
  assert.deepEqual(flags.map(f=>f.hole).sort(),[1,2,3,4,5,6,7,8]);
  for(const green of played) {
    assert.ok(contains(green.poly,...green.flag),'the pin of hole '+green.hole+' stands on its green');
    const flag=flags.find(f=>f.hole===green.hole);
    assert.deepEqual([flag.x,flag.z],green.flag);
    assert.ok(Math.abs(flag.y-height(...green.flag)-golfLifts.green)<1e-9);
  }
  for(const green of golfCourse.greens.filter(g=>g.hole===null))assert.equal(green.flag,null,'a green that ends no hole has no pin');
  assert.deepEqual(signs.map(s=>s.hole).sort(),[2,3,4,5,6,7,8,9],'a sign stands at each mapped first tee on the map');
  assert.equal(mesh.name,'Nehoiden golf course');
  assert.ok(flagstick.height>=2.13);
});

test('the course is one mesh of finite points that stays on the map and under the walks',()=>{
  const scene=new T.Scene(),height=(x,z)=>sampleGrid(geo.dem,x,z);
  addGolfCourse(scene,height);
  assert.equal(scene.children.length,1);
  const p=scene.children[0].geometry.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    assert.ok(Number.isFinite(x+y+z));
    assert.ok(x>west-1.2&&x<east+1.2&&z>north-1.2&&z<south+1.2);
    assert.ok(y>height(x,z)-.03&&y<height(x,z)+flagstick.height+.1);
  }
  for(const lift of [golfLifts.fairway,golfLifts.tee,golfLifts.green,golfLifts.collar,golfLifts.sand])assert.ok(lift>0&&lift<Math.min(walkLift,roadLift));
});

test('a draped sheet follows ground it knows nothing about',()=>{
  // No grid here: the sheet may only ask for heights.
  const height=(x,z)=>3*Math.sin(x/7)+2*Math.cos(z/5)+.4*Math.sin((x+z)/1.9);
  const batch=new Batch(),lift=.05;
  drape(batch,[[3.3,1.2],[41.8,4.4],[37.1,29.9],[20,18],[6.5,33.3]],height,lift,'#ffffff',[[[20,8],[26,8],[26,13],[20,13]]]);
  stripe(batch,[-4,-9],[35.5,52],.12,height,lift,'#ffffff');
  const p=batch.pos;
  assert.ok(p.length>900);
  for(let i=0;i<p.length;i+=9) {
    const x=(p[i]+p[i+3]+p[i+6])/3,y=(p[i+1]+p[i+4]+p[i+7])/3,z=(p[i+2]+p[i+5]+p[i+8])/3;
    assert.ok(Math.abs(y-height(x,z)-lift)<.04,'the middle of each face stays within 4 cm of its lift');
    const normal=(p[i+5]-p[i+2])*(p[i+6]-p[i])-(p[i+3]-p[i])*(p[i+8]-p[i+2]);
    assert.ok(normal>=0,'each face looks up');
  }
});

test('the generated course holds only the fields intended',()=>{
  assert.equal(keys(golfCourse),'bunkers,fairways,greens,holes,name,osm,par,tees');
  for(const hole of golfCourse.holes)assert.equal(keys(hole),'line,osm,par,ref');
  for(const fairway of golfCourse.fairways)assert.equal(keys(fairway),'holes,osm,poly');
  for(const green of golfCourse.greens)assert.equal(keys(green),'flag,hole,osm,poly');
  for(const tee of golfCourse.tees)assert.equal(keys(tee),'holes,osm,poly');
  for(const bunker of golfCourse.bunkers)assert.equal(keys(bunker),'osm,poly');
  for(const item of [golfCourse,...golfCourse.holes,...areas])assert.match(item.osm,/^(way|relation)\/\d+$/);
});
