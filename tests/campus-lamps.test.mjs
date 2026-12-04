import {lakeHousePaving} from '../dist/lake-house-entry-site.js';
import {stoneDavisDiningBlocks} from '../dist/stone-davis-site.js';
import {persephoneBlocks} from '../dist/bates-persephone-site.js';
import {daffodilHill,isPaintshopBoardwalk,spoonholderLayouts} from '../dist/lakeside-sites.js';
import {foot} from '../dist/landscape-kit.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {Scene} from '../dist/vendor/three.module.min.js';
import {campusLampGeometry,addCampusLamps} from '../dist/campus-lamps.js';
import {exteriorViews} from '../dist/exterior-views.js';
import {contains} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {mirrorPondCherry} from '../dist/botanic-beds.js';
import {valleyMarsh} from '../dist/alumnae-valley.js';
import {longfellowBasinContains} from '../dist/longfellow-basin.js';

test('Wellesley lantern hangs off the shaft at the campus study mounting height',()=>{
  for(const detail of [true,false]){
    const {panes,frame}=campusLampGeometry(detail);
    for(const g of [panes,frame]){
      assert.ok(g.attributes.position.array.every(Number.isFinite));g.computeBoundingBox();
      assert.equal(g.attributes.color.count,g.attributes.position.count);
    }
    const {min,max}=panes.boundingBox;
    assert.ok(max.x<-.10 && min.x<-.4);
    assert.ok(Math.abs((max.y+min.y)/2-3.048)<.05);
    assert.ok(frame.boundingBox.max.y>max.y+.56);
  }
  const scene=new Scene(),lamps=addCampusLamps(scene,[{x:1,y:0,z:1,yaw:0},{x:4,y:1,z:4,yaw:1}]);
  const [close,far]=scene.children;
  lamps.update(0,0);
  assert.equal(close.count,2);assert.equal(far.visible,false);
  lamps.setTime('night');assert.ok(close.material.emissiveIntensity>1);
  lamps.setTime('day');assert.equal(close.material.emissiveIntensity,0);
  assert.ok(close.geometry.attributes.lampGlass.array.some(v=>v===0)&&close.geometry.attributes.lampGlass.array.some(v=>v===1));
  lamps.update(350,90);
  assert.equal(close.visible,false);assert.equal(far.count,2);
  assert.ok(far.visible&&far.geometry.index.count<close.geometry.index.count*.35);
  assert.equal(far.geometry.attributes.lampGlass.array.filter(v=>v===1).length,close.geometry.attributes.lampGlass.array.filter(v=>v===1).length);
  lamps.update(2,5);assert.equal(close.count,2);assert.equal(far.count,0);
  lamps.update(2200,2100);assert.ok(scene.children.every(x=>!x.visible));
});

test('all street-level views start outdoors and face the advertised campus feature',()=>{
  for(const [id,{arrival,target,kind}] of Object.entries(exteriorViews)){
    assert.ok(!geo.buildings.some(b=>contains(b.poly,...arrival)),id+' camera outside');
    if(id==='alumnae-valley-marsh'){
      assert.ok(contains(valleyMarsh.poly,...target));
      assert.ok(!contains(valleyMarsh.poly,...arrival));
      assert.ok(geo.paths.some(p=>p.points.some(([x,z])=>Math.hypot(arrival[0]-x,arrival[1]-z)<.1)));
      continue;
    }
    if(id==='stone-davis-rotundas'){
      assert.ok(stoneDavisDiningBlocks.some(s=>contains(s.poly,...target)),'view faces the dining addition');
      assert.ok(stoneDavisDiningBlocks.every(s=>!contains(s.poly,...arrival)),'arrival clears the dining pavilion walls');
      continue;
    }
    if(id==='bates-persephone'){
      assert.ok(persephoneBlocks(...target)&&!persephoneBlocks(...arrival),'view faces the sculpture from the court');
      continue;
    }
    if(id==='longfellow-fountain'){
      assert.ok(!longfellowBasinContains(...arrival)&&longfellowBasinContains(...target),'fountain view faces the pool from dry land');
      continue;
    }
    if(id===mirrorPondCherry.id){
      assert.ok(Math.hypot(target[0]-mirrorPondCherry.x,target[1]-mirrorPondCherry.z)<.1,'cherry view faces the inventory stem');
      continue;
    }
    const gardenTargets={'betsys-garden-classroom':[208.13,-187.86],'mollys-garden':[45,-215],'woodland-labyrinth':[39.21,-237.3]};
    if(gardenTargets[id]){
      const [x,z]=gardenTargets[id];
      assert.ok(Math.hypot(target[0]-x,target[1]-z)<7,id+' looks into the mapped garden');
      continue;
    }
    if(id==='paintshop-pond-wetlands'){
      const traces=geo.paths.filter(isPaintshopBoardwalk);
      for(const point of [arrival,target])assert.ok(traces.some(p=>p.points.slice(1).some((b,i)=>{
        const near=foot(...point,p.points[i],b);
        return Math.hypot(point[0]-near[0],point[1]-near[1])<p.width/2;
      })),id+' follows the mapped boardwalk');
      continue;
    }
    if(id==='lake-house-lakeside'){
      assert.ok(lakeHousePaving(...target)&&!lakeHousePaving(...arrival),'look along the lakeside walk toward the landing');
      continue;
    }
    if(id==='lake-waban-spoonholders'){
      const decks=spoonholderLayouts(geo.paths);
      assert.equal(decks.length,3);
      assert.ok(decks.some(deck=>contains(deck.polygon,...target)),id+' faces a mapped overlook');
      for(const deck of decks){
        assert.ok(!deck.railAt(...deck.point(.15,0)));
        assert.ok(deck.railAt(...deck.point(deck.length-.10,0)));
      }
      continue;
    }
    if(id==='daffodil-hill'){
      assert.ok(contains(daffodilHill,...target),id+' faces the daffodils');
      assert.ok(contains(daffodilHill,192,308),'spring planting fills the uphill verge');
      assert.ok(!contains(daffodilHill,192,314),'the lake side of the footway remains lawn');
      continue;
    }
    if(kind==='garden'){
      assert.ok(Math.hypot(target[0]-195.8,target[1]+200.9)<2,id+' teaching garden');
      continue;
    }
    if(kind==='courtyard'){
      assert.ok(target[0]>40&&target[0]<66&&target[1]>0&&target[1]<25,id+' Harris Courtyard');
      continue;
    }
    assert.ok(geo.buildings.some(b=>contains(b.poly,...target)||b.poly.some(p=>Math.hypot(p[0]-target[0],p[1]-target[1])<8)),id+' target');
  }
});
