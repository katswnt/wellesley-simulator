import assert from 'node:assert/strict';
import test from 'node:test';
import {classTrees,nearbyClassTree} from '../dist/class-trees.js';
import {geo} from '../dist/map-data.js';
import {inventoryTrees,nearestTree} from '../dist/tree-map.js';
import {mirrorPondCherry} from '../dist/botanic-beds.js';
import {nearbyBotanicCollection} from '../dist/botanic-map.js';

test('each tree marker retains the measured geometry and its exact inventory reference',()=>{
  const records=inventoryTrees(geo);
  const original=new Map(Object.entries(geo.treeInventory).map(([index,[source,id,taxon]])=>
    [source+'/'+id,{row:geo.trees[index],name:geo.treeTaxa[taxon]}]));
  const matched=records.filter(t=>t.source!=='garden-stem');
  assert.equal(matched.length,original.size);
  for(const tree of matched){
    const {row,name}=original.get(tree.source+'/'+tree.id);
    assert.deepEqual([tree.x,tree.z,tree.height],row.slice(0,3));
    assert.equal(tree.name,name);
    // ArcGIS changed the live feature key in the class layer. Its
    // original ObjectID, still in map-data, is a different column.
    const key=tree.source==='class'?({52:37,116:116,70:34,43:15,4:10,35:30,42:33,125:125,65:55,98:98,
      121:121,76:6,128:128,26:58,23:78,91:26,40:50})[tree.id]:tree.id;
    assert.ok(tree.url.endsWith('/'+key));
    assert.match(tree.position,tree.source==='town'?/stem/:/Approximate crown/);
  }
  assert.ok(records.every((v,i)=>i===0||records[i-1].name.localeCompare(v.name)<=0));
});

test('the separate Mirror Pond stem remains identifiable beside the matched ginkgo',()=>{
  const records=inventoryTrees(geo),site=mirrorPondCherry;
  const cherry=nearestTree(records,site.x,site.z,1);
  assert.equal(records.length,Object.keys(geo.treeInventory).length+1);
  assert.equal(records.filter(r=>r.url===site.source).length,1);
  assert.equal(cherry.name,site.name);assert.equal(cherry.source,'garden-stem');
  assert.match(cherry.url,/FeatureServer\/2\/753$/);
  assert.equal(cherry.visitUrl,'?visit=mirror-pond-cherry&light=day');
  assert.match(cherry.position,/trunk in August 2022/);
  assert.match(cherry.heightNote,/5\.9 m.*lidar/);
  // The ginkgo is a crown from the survey, so a rebuild moves it. Find it by its garden record.
  const ginkgo=records.find(r=>r.source==='garden'&&r.id===579);
  assert.equal(ginkgo.name,'Ginkgo biloba');
  const apart=Math.hypot(ginkgo.x-site.x,ginkgo.z-site.z);
  assert.ok(apart>site.radius&&apart<12,`the ginkgo stands ${apart.toFixed(1)} m from the cherry`);
  assert.equal(nearestTree(records,ginkgo.x,ginkgo.z,1),ginkgo);
  assert.equal(nearbyBotanicCollection(218.1,-267.63).id,site.id);
  assert.equal(nearbyBotanicCollection(191,-274).id,'mirror');
});

test('tree identification selects the closest known record within the map hit radius',()=>{
  const a={x:7,z:0},b={x:0,z:-5};
  assert.equal(nearestTree([a,b],0,0,6),b);
  assert.equal(nearestTree([a,b],0,0,3),null);
  assert.equal(nearestTree([a,b],6,0),a);
  assert.equal(nearestTree([],0,0),null);
  assert.deepEqual(inventoryTrees({}),[]);
});

test('class tree visits follow existing crowns and keep the two undrawn 1945 trees map-only',()=>{
  const sites=classTrees(geo),trees=inventoryTrees(geo).filter(t=>t.source==='class');
  assert.equal(trees.length,17);
  assert.deepEqual(sites.map(t=>t.year),[1890,1899,1905,1914,1919,1926,1940,1948,1949,1952,1966,1971,1975,2000,2002]);
  assert.deepEqual(trees.filter(t=>!t.visitUrl).map(t=>t.classYear),[1945,1945]);
  for(const tree of sites){
    const pin=trees.find(t=>t.id===tree.id);
    assert.equal(pin.classYear,tree.year);
    assert.equal(pin.name,tree.taxon);
    assert.equal(pin.visitUrl,'?classTree='+tree.year);
    assert.ok(Math.hypot(tree.stem[0]-pin.x,tree.stem[1]-pin.z)<1);
    assert.equal(nearbyClassTree(geo,...tree.marker),tree);
    assert.equal(nearbyClassTree(geo,...tree.arrival),tree);
    assert.equal(nearbyClassTree(geo,...tree.target),tree);
  }
  assert.equal(nearbyClassTree(geo,0,0),null);
});
