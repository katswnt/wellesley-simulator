import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {featureHeights,allowanceFor,limits} from '../tools/audit-feature-heights.mjs';

// Every hand-built outdoor height against the surveyed ground: hand-set literals, the walker's
// footing wherever it leaves the ground, door leaves and window sills. A door may not stand in
// the lawn again without this failing. node tools/audit-feature-heights.mjs prints the table.
const {rows,flagged,left,unused}=featureHeights();
const allowances=JSON.parse(readFileSync(new URL('../survey/feature-height-allowances.json',import.meta.url),'utf8'));
const line=r=>`${r.building}: ${r.feature} at ${r.x}, ${r.z} is ${r.source==='footing'?r.low+' to '+r.high:r.gap} m from the ground`;

test('no hand-built height lies under the ground, or hangs over it with no way up, unless it is listed with its reason',()=>{
  assert.deepEqual(flagged.map(line),[]);
  assert.equal(limits.under,.25);
  assert.equal(limits.over,.6);
});

test('the list of heights left as they are only shrinks, and each says why',()=>{
  // A listed height that no longer needs its place must come off the list.
  assert.deepEqual(unused.map(a=>a.building+' ('+a.source+')'),[]);
  assert.equal(left.length,allowances.length);
  for(const a of allowances){
    assert.ok(['set','footing','door','sills'].includes(a.source),a.building);
    assert.ok(a.reason.length>40,a.building+' needs its reason');
  }
  // The raised grass at Founders' south face came off in the quad pass's tenth round: the face's
  // foot is the surveyed strip at 39.1 m behind its retaining wall (dist/yard-walls.js).
  assert.ok(allowances.length<=9,'a new exception needs a decision, not a line in the list');
  assert.equal(allowanceFor({source:'door',building:'Beebe Hall',x:-212.5,z:-211.3},allowances),undefined);
});

test('the audit sees every kind of height it claims to walk',()=>{
  const count=source=>rows.filter(r=>r.source===source).length;
  const set=JSON.parse(readFileSync(new URL('../survey/hand-set-heights.json',import.meta.url),'utf8'));
  assert.equal(count('set'),set.length);
  assert.ok(set.length>=152);
  assert.ok(count('footing')>=45,count('footing')+' pieces of footing off the ground');
  assert.ok(count('door')>=24,count('door')+' door leaves');
  // The footing it finds includes the flights and terraces a visitor knows.
  const footing=rows.filter(r=>r.source==='footing');
  for(const [name,x,z] of [['Beebe',-211.5,-212],['Shafer',-148.5,-214.5],['Houghton west',58,186.5],['Houghton east',99,201],['Houghton north',85.5,168.5],
    ['Founders Terrace',-1.5,94],['Jewett stair',-97,-21],['Tower Court lake stair',-263,141.5],['Zeta Alpha portico',-59.6,280]])
    assert.ok(footing.some(r=>Math.hypot(r.x-x,r.z-z)<6),name+' is not found as footing');
  // With both upper flights, the same cut now runs from the garden to
  // the lower apron. Pin its surveyed low point as well as its new centre.
  const harris=footing.find(r=>Math.hypot(r.x-43.1,r.z-41.3)<1);
  assert.deepEqual(harris?.lowAt,[42,43]);
  assert.ok(harris?.low<-.25&&harris.open>=-.25&&!harris.allowed,
    'Harris’s measured footing difference is confined to the rendered stair cut');
  // A short flight is found by walking its rim, not by where the 1 m lattice happens to fall:
  // the Davis service steps rise 0.17 m a tread, and that is the step the audit reads.
  const service=footing.find(r=>Math.hypot(r.x+127,r.z+67.5)<3);
  assert.ok(service?.raised&&service.meets<=.2&&service.high>.8,'the Davis service landing is reached by its steps');
  const slater=footing.find(r=>r.building==='Slater International Center');
  // Slater's deck stands over the surveyed lawn; its steps come down into the patio's cut.
  assert.ok(slater?.raised&&slater.meets<.1&&slater.open>=-.05&&slater.low<-.4&&slater.high>.6&&!slater.allowed,
    'Slater’s deck meets the lawn and its steps come down into the patio’s cut');
});

test('the doors that stood in the lawn stand on their stairs',()=>{
  const at=(source,x,z)=>rows.filter(r=>r.source===source&&Math.hypot(r.x-x,r.z-z)<1.2);
  // Beebe and Shafer: each leaf's sill within a few centimetres of the landing before it.
  for(const [x,z] of [[-212.5,-211.3],[-147.5,-214.8]]){
    const [door]=at('door',x,z);
    assert.ok(door&&Math.abs(door.gap)<.1,'door at '+x+', '+z);
  }
  // Each stair foot is the surveyed ground, and each landing above it by its risers.
  for(const [site,what,low,high] of [['Beebe Quad doorway','stair foot',-.05,.05],['Beebe Quad doorway','landing',.3,.6],
    ['Shafer Quad doorway','stair foot',-.05,.05],['Shafer Quad doorway','landing',.3,.6],
    ['Houghton Chapel west entrance','step foot',-.05,.05],['Houghton Chapel north entrance','step foot',-.05,.05],
    ['Houghton Chapel east entrance','landing',-.1,.25],['Zeta Alpha House portico','raised landing',-.1,.25],
    ['Weaver House north entrance','lowest of 5 treads',-.05,.05]]){
    const row=rows.find(r=>r.source==='set'&&r.building===site&&r.feature.startsWith(what));
    assert.ok(row&&row.gap>=low&&row.gap<=high,site+' '+what+': '+row?.gap);
  }
});
