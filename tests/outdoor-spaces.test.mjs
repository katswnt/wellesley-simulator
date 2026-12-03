import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {audit,auditFootprint,inside,model,readFixture,readRegister,review,verdicts} from '../tools/outdoor-space-audit.mjs';
import {diningRotundas} from '../dist/stone-davis-site.js';

// The outdoor-space audit compares what blocks the player with public building outlines.
// These tests run it over a checked-in copy of the outlines; see OUTDOOR-AUDIT.md.
const at=name=>fileURLToPath(new URL(`./fixtures/outdoor-spaces/${name}`,import.meta.url));
const data=readFixture(at('outlines.json')),rows=audit(data.outlines);
const {fresh,gone}=review(rows,readRegister(at('reviewed.json')));
const row=footprint=>rows.find(r=>r.footprint===footprint);
const STONE_DAVIS=66,TOWER_COURT=51,CLAPP=57;

test('every difference between the model and the public outlines has been looked at',t=>{
  for(const e of gone)t.diagnostic(`no longer found: ${e.verdict} ${e.kind} at ${e.at.join(',')} on footprint ${e.footprint}; take it out of reviewed.json if a fix removed it`);
  assert.deepEqual(fresh.map(f=>`${f.id} ${f.kind} ${f.area} m² at ${f.at.join(',')}`),[],
    'new difference: check it against the aerial and a ground view (node tools/outdoor-space-audit.mjs --aerial DIR --views), then record it in tests/fixtures/outdoor-spaces/reviewed.json');
  for(const e of readRegister(at('reviewed.json'))){
    assert.ok(e.verdict in verdicts,`${e.verdict} is not a verdict`);
    assert.ok(e.note?.length>20,`the ${e.verdict} entry at ${e.at} says what was seen`);
  }
});

test('known miss: no outline layer has the Stone-Davis dining rotundas, and the audit says so',()=>{
  const found=row(STONE_DAVIS).findings.find(f=>f.kind==='filled'&&f.handBlock>=.5);
  assert.ok(found,'the hand-built dining pavilion is reported as solid where the outlines are open');
  assert.ok(found.area>300&&found.by.massgis>=.9&&found.by.osm>=.9);
  assert.equal(found.verdict,'documented');
  const {rules}=model();
  for(const {x,z} of diningRotundas){
    assert.ok(rules.solid(x,z,0,rules.hAt(x,z)),'the rotunda blocks the player');
    // The lesson of this control: outlines alone could never have shown the omission.
    assert.equal(data.outlines.filter(o=>inside(o.rings[0],x,z)).length,0,'no public outline covers a rotunda centre');
  }
});

test('known opening: Tower Court keeps its courtyard open to the sky',()=>{
  const r=row(TOWER_COURT),court=r.openings.find(f=>f.by.massgis>=.9);
  assert.ok(court,'the state roofprint has an enclosed court');
  assert.ok(court.area>200&&court.walkable>=.8&&court.underRoof<=.1,'the player can walk in it under open sky');
  assert.equal(court.by.osm,0,'OpenStreetMap has no inner ring here');
  const hole=r.holes.find(f=>f.area>200);
  assert.ok(hole&&hole.walkable===1&&hole.underRoof<=.1,'the model\'s own hole is walkable and unroofed');
});

test('negative control: an ordinary solid building raises nothing',()=>{
  const r=row(CLAPP);
  assert.equal(r.key,'clapp-library');
  assert.deepEqual([r.findings.length,r.openings.length,r.holes.length],[0,0,0]);
  assert.ok(r.layers.massgis.covers>=.9&&r.layers.osm.covers>=.9,'both layers have the building');
});

test('a courtyard filled in by mistake is caught as a new difference',()=>{
  const {rules,solids}=model(),building=rules.walkingGeo.buildings[TOWER_COURT],solid=solids[TOWER_COURT];
  const holes=building.holes,rings=solid.rings;
  building.holes=[];solid.rings=[rings[0]];
  try{
    const r=auditFootprint(TOWER_COURT,data.outlines);
    const filled=r.findings.find(f=>f.kind==='filled'&&f.court?.includes('massgis'));
    assert.ok(filled&&filled.area>200,'the lost court is reported');
    assert.equal(r.openings.find(f=>f.by.massgis>=.9).walkable,0);
    assert.deepEqual(review([r],readRegister(at('reviewed.json'))).fresh.map(f=>f.kind),['filled'],'and no register entry excuses it');
  }finally{
    building.holes=holes;solid.rings=rings;
  }
  assert.equal(auditFootprint(TOWER_COURT,data.outlines).findings.some(f=>f.kind==='filled'),false);
});

test('a register entry excuses the one patch its point lies on',()=>{
  // An L-shaped patch wraps a small one, so the small patch's point lies inside the L's bounding box.
  const grid={nx:10,x:i=>i+.5,z:j=>j+.5},corner=[];
  for(let k=0;k<10;k++)corner.push(k,k*10);
  const patches=()=>[{footprint:1,grid,findings:[
    {kind:'filled',cells:[...new Set(corner)],at:[.5,.5],box:[0,0,10,10]},
    {kind:'filled',cells:[55],at:[5.5,5.5],box:[5,5,6,6]}]}];
  const entry=at=>({footprint:1,kind:'filled',at,verdict:'ruled-out',note:'a note'});
  let rows=patches(),result=review(rows,[entry([5.5,5.5])]);
  assert.deepEqual(rows[0].findings.map(f=>f.verdict),['new','ruled-out'],'the patch that only surrounds the point stays new');
  assert.equal(result.fresh.length,1);
  // One entry within 2 m of two patches goes to the nearer and leaves the other new.
  rows=patches();rows[0].findings[1].cells=[22];
  result=review(rows,[entry([2.2,2.2])]);
  assert.deepEqual(rows[0].findings.map(f=>f.verdict),['new','ruled-out']);
  // An entry more than 2 m from every patch matches nothing and is reported as gone.
  rows=patches();result=review(rows,[entry([8.5,8.5])]);
  assert.deepEqual([result.fresh.length,result.gone.length],[2,1]);
});

test('the fixture is small and holds outlines only: no College geometry and no imagery',()=>{
  assert.ok(statSync(at('outlines.json')).size<100_000);
  assert.deepEqual([...new Set(data.outlines.map(o=>o.layer))].sort(),['massgis','osm']);
  const drawings=readdirSync(at('overlays'));
  assert.ok(drawings.length>=7);
  for(const name of drawings){
    assert.match(name,/\.svg$/,'overlays are line drawings');
    const svg=readFileSync(at(`overlays/${name}`),'utf8');
    assert.doesNotMatch(svg,/<image|href|data:|<foreignObject/,`${name} embeds nothing`);
  }
});
