import assert from 'node:assert/strict';
import test from 'node:test';
import {raisedEdges,places,limits} from '../tools/audit-raised-edges.mjs';

// A flight, landing or terrace may not show open air under its edge. Munger's court stair did:
// treads and risers with no side walls, standing 2 m over the lawn. The audit builds the campus
// as the game does and looks along the ground at every raised edge a walker can stand beside.
// node tools/audit-raised-edges.mjs prints the places.
const {edges,rims}=raisedEdges();
const at=(list,x,z,within)=>list.filter(e=>Math.hypot((e.x??e[0])-x,(e.z??e[1])-z)<within);

// Bridges are open beneath as built, so their edges stay: [x, z, radius, edges now, what it is].
const bridges=[
  [-232,-136,24,86,'Wang’s east entrance bridge: a deck on a fascia with glass rails, open beneath as built. Its supports are not modelled.'],
  [-299.7,-178.2,5,6,'Wang’s north entrance bridge: the signed deck from College Road to the second level, 1.8 to 4.7 m over the lower level, which stays open beneath it as built.'],
];
// Faults left open: the same five fields. A count may only fall, and a place whose edges are all
// closed must come off the list.
const left=[
  [-148.5,221.5,2,2,'Acorns: one cell of ground between the platform and the house wall at its west end, 0.8 m under the deck.'],
  [-73,-102.5,2,2,'Pendleton West: the terrace’s north-west corner stands 1.85 m over the lawn and the rays meet nothing across 2 m of it. Not looked at closely.'],
  [6.5,-65.5,2,2,'Pendleton East: the head of the side stair stands 2.35 m over the lawn at its outer corner. The patrol already asks for a close photograph of this stair.'],
  [413.5,108,2,2,'Bates courtyard: under 2 m of the deck’s north edge the ray just over the grass meets nothing, though the one at mid-height does.'],
  [-209,-283,2,1,'Cazenove: one cell of raised floor by the arcade stands 0.5 m over the lawn to its east. Not looked at closely.'],
  [552,-260.5,5,2,'Child Study Center: the front stair modelled on 3 December has cheeks beside its treads but none beside its landing, 0.6 and 0.8 m over the lawn. Two quads would close it; the scenery triangle ceiling in campus-public-facades.test.mjs had two triangles left.'],
];

test('no raised footing shows open air under its edge, except at the listed places',()=>{
  const stray=edges.filter(e=>![...bridges,...left].some(([x,z,within])=>Math.hypot(e.x-x,e.z-z)<within));
  assert.deepEqual(places(stray).map(p=>`${p.count} open at ${p.x}, ${p.z} (${p.near}), drop ${p.least} to ${p.most} m`),[]);
  assert.equal(limits.rise,.3);
});

test('the list of open edges only shrinks, and each says what it is',()=>{
  for(const [x,z,within,ceiling,reason] of [...bridges,...left]){
    const count=at(edges,x,z,within).length;
    assert.ok(count<=ceiling,`${reason.split(':')[0]}: ${count} open edges, ceiling ${ceiling}`);
    assert.ok(count>0,`${reason.split(':')[0]} is closed: take it off the list`);
    assert.ok(reason.length>40);
  }
  assert.ok(left.length<=7,'a new open edge needs a wall, not a line in the list');
  assert.ok(bridges.length<=2&&bridges.every(([,,,,reason])=>/bridge: .*open beneath/.test(reason)),'only a bridge that is open beneath as built belongs with the bridges');
});

test('the flights that were hollow are looked at and found closed',()=>{
  // Munger’s court stair, Acorns’ lake stair and platform front, Wang’s south-west landing: each
  // has raised edges beside open ground, none open. Stone-Davis’s entry steps left the list when the
  // flight came down to the College Road panorama’s 43.18 m landing: the beds beside it are held at
  // the landing by its stone cheeks, so no tread stands over open ground. Keohane’s court steps
  // left the list with Codex’s 029095c and 68245d9: the court is paved up to the treads at their
  // grades, so no tread stands beside open ground, and both sides of every tread go down to it.
  // Stone-Davis's steps keep the open-edge check with no minimum of raised edges looked at.
  // Founders' green-door flight left the list when its treads were carried to the building's wall and
  // its open side became a stone cheek whose faces go down to the ground on both sides.
  for(const [name,x,z,within,least] of [['Munger court',-46,-256,12,2],['Stone-Davis steps',204,215.5,5,0],
    ['Acorns platform',-145,227,7,4],['Wang south-west landing',-288,-130.5,3,2],['Founders green-door flight',2.5,79,5,6]]){
    assert.ok(at(rims,x,z,within).length>=least,name+': '+at(rims,x,z,within).length+' raised edges looked at');
    assert.deepEqual(at(edges,x,z,within).filter(e=>Math.hypot(e.x+148.5,e.z-221.5)>2),[],name);
  }
  assert.ok(rims.length>300,rims.length+' raised edges looked at');
});
