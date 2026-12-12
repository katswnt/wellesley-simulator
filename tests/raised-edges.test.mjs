import assert from 'node:assert/strict';
import test from 'node:test';
import {raisedEdges,places,limits} from '../tools/audit-raised-edges.mjs';
import {wangNorthHeight} from '../dist/wang-north-entry.js';

// A flight, landing or terrace may not show open air under its edge. Munger's court stair did:
// treads and risers with no side walls, standing 2 m over the lawn. The audit builds the campus
// as the game does and looks along the ground at every raised edge a walker can stand beside.
// node tools/audit-raised-edges.mjs prints the places.
const {edges,rims}=raisedEdges();
const at=(list,x,z,within)=>list.filter(e=>Math.hypot((e.x??e[0])-x,(e.z??e[1])-z)<within);

// Every sampled side of the north deck, [x,z,dx,dz] toward the open lawn.
// Lowering the isolated 43 m survey return beside the lower walk exposed
// the west side at (-301,-180) in addition to the original five.
const northDeckEdges=[
  [-300,-180,1,0],[-300,-177,-1,0],[-300,-176,-1,0],[-299,-178,1,0],[-299,-177,1,0],
  [-301,-180,-1,0],
];
// Bridges are open beneath as built, so their edges stay: [x, z, radius, edges now, what it is].
const bridges=[
  [-232,-136,24,41,'Wang’s east entrance bridge: a deck on a fascia with glass rails, open beneath as built. Its supports are not modelled.'],
  [-299.7,-178.2,5,northDeckEdges.length,'Wang’s north entrance bridge: the signed deck from College Road to the second level, 2.24 to 4.73 m over the lower level, which stays open beneath it as built.'],
];
test('no raised footing shows open air under its edge, except beneath the two open bridges',()=>{
  const stray=edges.filter(e=>!bridges.some(([x,z,within])=>Math.hypot(e.x-x,e.z-z)<within));
  assert.deepEqual(places(stray).map(p=>`${p.count} open at ${p.x}, ${p.z} (${p.near}), drop ${p.least} to ${p.most} m`),[]);
  assert.equal(limits.rise,.3);
});

test('each open north edge lies on the signed deck beside lower ground',()=>{
  const [x,z,radius]=bridges[1],north=at(edges,x,z,radius);
  for(const {x,z,toward:[dx,dz]} of north){
    assert.ok(northDeckEdges.some(([u,v,i,j])=>u===x&&v===z&&i===dx&&j===dz),'unexpected opening at '+[x,z,dx,dz]);
    assert.equal(wangNorthHeight(x,z),43.24);
    assert.equal(wangNorthHeight(x+dx,z+dz),null);
  }
  // The newly exposed edge sees air at mid-height and the sloping ground
  // walk at the low ray. A 30 cm fascia leaves 1.94 m over the higher side.
  const west=north.find(e=>e.x===-301&&e.z===-180&&e.toward[0]===-1);
  assert.equal(west?.open,'mid');
  assert.equal(west.drop,2.24);
});

test('the list of open edges only shrinks, and each says what it is',()=>{
  for(const [x,z,within,ceiling,reason] of bridges){
    const count=at(edges,x,z,within).length;
    assert.ok(count<=ceiling,`${reason.split(':')[0]}: ${count} open edges, ceiling ${ceiling}`);
    assert.ok(count>0,`${reason.split(':')[0]} is closed: take it off the list`);
    assert.ok(reason.length>40);
  }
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
  // Pendleton East's side stair left the list when its treads, like Founders', were carried to the wall.
  // Founders' green-door flight left the list when its treads were carried to the building's wall and
  // its open side became a stone cheek whose faces go down to the ground on both sides.
  for(const [name,x,z,within,least] of [['Munger court',-46,-256,12,2],['Stone-Davis steps',204,215.5,5,0],
    ['Acorns platform',-145,227,7,4],['Wang south-west landing',-288,-130.5,3,2],['Founders green-door flight',2.5,79,5,6]]){
    assert.ok(at(rims,x,z,within).length>=least,name+': '+at(rims,x,z,within).length+' raised edges looked at');
    assert.deepEqual(at(edges,x,z,within),[],name);
  }
  assert.ok(rims.length>300,rims.length+' raised edges looked at');
});
