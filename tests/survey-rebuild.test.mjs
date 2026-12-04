// The survey rebuild in survey/: corrected trees, a 2 m height grid and refitted roofs. The trees and
// the grid are in the published map; the roofs are still staged beside it. SURVEY-REBUILD.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {applyLayers,readStaged,terrainGrid} from '../tools/apply-survey-rebuild.mjs';

const staged=readStaged(),{layers}=staged;
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');

test('both survey builders convert through the one shared function',()=>{
  const trees=read('../tools/build-trees.py'),roofs=read('../tools/build-roofs.py');
  assert.match(trees,/def local_metres\(mx, my\):/);
  assert.match(trees,/x, z = local_metres\(cloud\.x, cloud\.y\)/);
  assert.match(roofs,/x, z = survey\.local_metres\(/);
  // The old shortcut scaled a Mercator offset by cos(latitude): 0.17% too long north to south.
  for(const source of [trees,roofs,read('../tools/build-terrain.py')])
    assert.doesNotMatch(source,/\(my - [^)]*\) \* (COS|scale)/,'no Mercator offset is scaled by a cosine');
});

test('the map frame in the tools is the one DATA-SOURCES.md documents',()=>{
  const trees=read('../tools/build-trees.py');
  assert.match(trees,/ORIGIN = \(-71\.3055, 42\.2932\)/);
  assert.match(trees,/EAST, SOUTH = 111320 \* COS, 111132/);
  assert.match(read('../DATA-SOURCES.md'),/x = \(longitude \+ 71\.3055\) × 111320 × cos\(42\.2932°\)` and `z = \(42\.2932 − latitude\) × 111132/);
  assert.deepEqual(geo.origin,[-71.3055,42.2932]);
});

test('the staged height grid covers the map at two metres and decodes to its recorded hash',()=>{
  const grid=terrainGrid(layers,staged.bytes),[west,north,east,south]=geo.bounds;
  assert.deepEqual([grid.x,grid.z,grid.step],[west,north,2]);
  assert.equal(grid.x+(grid.cols-1)*grid.step,east);
  assert.equal(grid.z+(grid.rows-1)*grid.step,south);
  assert.equal(grid.heights.length,grid.cols*grid.rows);
  assert.ok(grid.heights.every(h=>h>25&&h<95),'every node is a campus elevation');
  assert.throws(()=>terrainGrid(layers,Buffer.concat([staged.bytes.subarray(2),Buffer.alloc(2)])),/hash/);
});

test('the published ground is the staged two-metre grid, to the centimetre',()=>{
  // Terrain and trees were swapped into the map from these layers. Rebuild both together, or neither.
  const grid=terrainGrid(layers,staged.bytes),{heights,...shape}=geo.dem,{heights:rebuilt,...stagedShape}=grid;
  assert.deepEqual(shape,stagedShape);
  assert.equal(heights.length,rebuilt.length);
  let worst=0;
  for(let i=0;i<heights.length;i++)worst=Math.max(worst,Math.abs(heights[i]-rebuilt[i]));
  assert.ok(worst<.0051,`a node differs by ${worst} m`);
  // Lake Waban stays flat at its measured level.
  const lake=geo.water.find(w=>w.name==='Lake Waban');
  const middle=[0,1].map(axis=>lake.poly.reduce((sum,p)=>sum+p[axis],0)/lake.poly.length);
  assert.equal(sampleGrid(geo.dem,...middle),lake.surfaceElevation);
});

test('the published trees are the staged ones, each a full row inside the map',()=>{
  const [west,north,east,south]=geo.bounds;
  // Compared as written to the map file, where a negative zero is a zero.
  for(const key of ['trees','treeInventory','treeTaxa'])assert.equal(JSON.stringify(geo[key]),JSON.stringify(layers[key]),key);
  for(const row of layers.trees){
    assert.equal(row.length,10);
    assert.ok(row[0]>west&&row[0]<east&&row[1]>north&&row[1]<south&&row[2]>=4&&row[2]<48);
  }
  for(const [index,[source,,taxon]] of Object.entries(layers.treeInventory)){
    assert.ok(layers.trees[index]&&['town','garden','class'].includes(source)&&layers.treeTaxa[taxon]);
  }
});

test('no builder asks a State Plane service for WGS84 degrees',()=>{
  // The Town's server moves such a request 0.96 m north (SURVEY-REBUILD.md). Each builder
  // asks in the layer's own datum: NAD83 outright, or whatever degrees_frame reads from it.
  const builders=['build-trees.py','build-roofs.py','build-terrain.py','survey-referee.py','survey-outline-offsets.py'];
  for(const name of builders)
    assert.doesNotMatch(read('../tools/'+name),/["']?outSR["']?\s*[:=]\s*["']?4326/,name+' fixes its answer to WGS84');
  const trees=read('../tools/build-trees.py');
  assert.match(trees,/"outSR": frame/);
  assert.match(trees,/return 4326 if WGS84 & \{native\.get\("wkid"\), native\.get\("latestWkid"\)\} else 4269/);
});

test('a staged roof replaces a published roof only on the outline it was fitted to',()=>{
  assert.ok(layers.roofs.length>250);
  // Outlines are edited often. A staged roof whose outline has changed since is already stale.
  const before=applyLayers(geo,staged,{terrain:false,trees:false});
  assert.equal(before.swapped+before.stale.length,layers.roofs.length);
  assert.ok(before.swapped>layers.roofs.length*.8,'most staged roofs still match their outline');
  const copy=structuredClone(geo),moved=layers.roofs.find(roof=>!before.stale.includes(roof.index)).index;
  copy.buildings[moved].poly[0][0]+=.1;
  const result=applyLayers(copy,staged,{terrain:false,trees:false});
  assert.deepEqual(result.stale.toSorted((a,b)=>a-b),[...before.stale,moved].toSorted((a,b)=>a-b));
  assert.equal(result.swapped,before.swapped-1);
  assert.deepEqual(result.geo.buildings[moved].roofSurvey,copy.buildings[moved].roofSurvey);
  // A courtyard is part of the outline: the fit leaves it open, so an edited one is stale too.
  const fresh=roof=>!before.stale.includes(roof.index);
  const court=layers.roofs.find(roof=>fresh(roof)&&roof.holes.length).index;
  const plain=layers.roofs.find(roof=>fresh(roof)&&!roof.holes.length).index;
  const courts=structuredClone(geo);
  courts.buildings[court].holes[0][0][0]+=.1;
  courts.buildings[plain].holes=[[[0,0],[1,0],[1,1]]];
  assert.deepEqual(applyLayers(courts,staged,{terrain:false,trees:false}).stale.toSorted((a,b)=>a-b),
    [...before.stale,court,plain].toSorted((a,b)=>a-b));
  for(const [index,building] of result.geo.buildings.entries())
    assert.equal('roofSurvey' in building,'roofSurvey' in copy.buildings[index],'no roof is added or removed');
  assert.deepEqual(result.geo.trees,copy.trees,'layers not asked for are left alone');
  assert.equal(result.geo.dem.step,copy.dem.step);
});

test('the simulator ships the swapped map and never reads the staged layers itself',()=>{
  for(const name of readdirSync(new URL('../dist/',import.meta.url)))if(/\.(js|html)$/.test(name))
    assert.doesNotMatch(read('../dist/'+name),/rebuilt-layers|terrain-2m|survey\//,name);
});
