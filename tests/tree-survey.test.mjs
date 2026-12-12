import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {treeAppearance,addSurveyTree,seasonalFoliage} from '../dist/survey-trees.js';

test('crown dimensions, survey matches and source identifiers survive the offline export',()=>{
  const ids=new Set(),sources=new Set();
  for(const [index,row] of geo.trees.entries()) {
    const [x,z,height,major,minor,angle,base,taper]=row;
    assert.equal(row.length,10);assert.ok(row.every(Number.isFinite));
    assert.ok(geo.bounds[0]<x&&x<geo.bounds[2]&&geo.bounds[1]<z&&z<geo.bounds[3]);
    assert.ok(major>=minor&&minor>0&&height>base&&base>0&&taper>0);
    assert.ok(angle>=0&&angle<=180);
    const record=geo.treeInventory[index];
    if(!record)continue;
    const [source,id,species]=record;
    assert.ok(Number.isInteger(id)&&typeof geo.treeTaxa[species]==='string');
    assert.ok(!ids.has(source+id));ids.add(source+id);sources.add(source);
  }
  assert.deepEqual([...sources].sort(),['class','garden','town']);
});

test('recorded taxa and anonymous crowns determine rendered form',()=>{
  assert.equal(treeAppearance('Pinus strobus').form,'pine');
  assert.equal(treeAppearance('Tsuga canadensis').form,'spire');
  assert.equal(treeAppearance('Salix babylonica').form,'weeping');
  assert.equal(treeAppearance('',.42).form,'tapered');
  assert.equal(treeAppearance('',.9).form,'spreading');
});

test('the surveyed tree in front of the Shafer bay loses its canopy in winter',()=>{
  const row=geo.trees.find(([x,z])=>x===-150.8&&z===-206.2);
  assert.ok(row);
  const tops=[],parts={clusters:{add(){}},shadows:{add(){}}};
  const {appearance,seed}=addSurveyTree(row,'',()=>48.3,parts,tops,true);
  assert.equal(appearance.form,'spreading');
  assert.equal(seasonalFoliage(appearance,.55,seed).leaf,1);
  assert.equal(seasonalFoliage(appearance,.04,seed).leaf,0);
  assert.deepEqual(tops,[[row[0]+row[8],48.3+row[2],row[1]+row[9]]]);
});

test('each form ends at its measured height and records a matching swing anchor',()=>{
  const rows=Object.entries(geo.treeInventory);
  for(const name of ['Pinus strobus','Salix babylonica','Tsuga canadensis','Acer rubrum']) {
    const [index]=rows.find(([,v])=>geo.treeTaxa[v[2]]===name);
    const row=geo.trees[index],ground=38,parts={};
    for(const id of ['clusters','pines','shadows','timber']){
      parts[id]={rows:[],add(...args){this.rows.push(args);}};
    }
    const tops=[];
    addSurveyTree(row,name,()=>ground,parts,tops);
    const peak=Math.max(...parts.clusters.rows.map(v=>v[1]+v[4]),...parts.pines.rows.map(v=>v[1]+v[4]/2));
    assert.ok(Math.abs(peak-ground-row[2])<.001);
    assert.deepEqual(tops,[[row[0]+row[8],ground+row[2],row[1]+row[9]]]);
    assert.ok(parts.timber.rows.length>=1);
  }
});

test('close-range limbs and foliage preserve the measured stem, crown center and distant extent',()=>{
  const row=[20,-4,18,8,5,35,5,.74,2,-1],ground=34;
  const build=()=>{
    const parts=Object.fromEntries(['clusters','timber','fineWood','shadows','distantCrowns'].map(key=>
      [key,{rows:[],add(...args){this.rows.push(args);}}]
    ));
    const tops=[];
    addSurveyTree(row,'Quercus rubra',()=>ground,parts,tops);
    return {parts,tops};
  };
  const {parts,tops}=build();
  assert.ok(parts.fineWood.rows.length>=8);
  assert.ok(new Set(parts.fineWood.rows.map(r=>r[1].toFixed(2))).size>=5);
  assert.ok(parts.fineWood.rows.every(r=>r.slice(0,6).every(Number.isFinite)));
  assert.deepEqual(tops,[[22,52,-5]]);
  assert.deepEqual(parts.distantCrowns.rows[0].slice(0,6),[22,45.5,-5,8,6.5,5]);
  assert.deepEqual(parts.clusters.rows,build().parts.clusters.rows);
});

test('an inferred trunk can clear the kerb without moving its measured crown',async()=>{
  const {fitInferredStem}=await import('../dist/survey-trees.js');
  const tree=Object.freeze([0,0,18,7,4,10,6,.65,.5,.2]);
  const moved=fitInferredStem(tree,(x,z)=>x>.7&&Math.abs(z)<.2);
  assert.ok(moved&&moved[0]>.7);
  assert.equal(moved[0]+moved[8],tree[8]);
  assert.equal(moved[1]+moved[9],tree[9]);
  assert.deepEqual(moved.slice(2,8),tree.slice(2,8));
  assert.equal(fitInferredStem(tree,()=>false),null);
});
