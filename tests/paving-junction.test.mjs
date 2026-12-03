import test from 'node:test';
import assert from 'node:assert/strict';
import {joinPaving} from '../dist/paving-junction.js';
import {createPavementSurface,roadLift} from '../dist/path-surface.js';

const ground=(x,z)=>1+x*.08+z*.03;
function rect(x0,z0,x1,z1,lift=0){
  return [[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>[x,ground(x,z)+lift,z]);
}

test('a road, two walk fragments and their kerb meet without doubling the crossing or filling the lawn',()=>{
  const faces=[
    {face:rect(-3,-1,0,1),priority:2,way:'road',batch:'road'},
    {face:rect(0,-1,3,1),priority:2,way:'road',batch:'road'},
    {face:rect(-.5,-3,.5,3).reverse(),priority:1,way:'walk',batch:'walk'},
    {face:rect(.5,-3,.76,3),priority:0,way:'walk',batch:'kerb'}
  ];
  const areas={},surface=createPavementSurface(),byMaterial={};
  joinPaving(faces,ground,({batch},a,b,c)=>{
    const area=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2;
    areas[batch]=(areas[batch]??0)+area;
    (byMaterial[batch]??=createPavementSurface()).triangle(a,b,c);
    surface.triangle(a,b,c);
  });
  assert.ok(Math.abs(areas.road-12)<1e-8);
  assert.ok(Math.abs(areas.walk-4)<1e-8);
  assert.ok(Math.abs(areas.kerb-1.04)<1e-8);
  for(const [x,z] of [[.13,.37],[.6,.3]]){
    assert.ok(Math.abs(surface.groundAt(x,z)-ground(x,z)-roadLift)<1e-6);
    assert.equal(byMaterial.walk.groundAt(x,z),null);
    assert.equal(byMaterial.kerb.groundAt(x,z),null);
  }
  assert.equal(surface.groundAt(1.1,1.2),null);
  for(const x of [-.37,.28,.64]){
    const a=surface.groundAt(x,.99999),b=surface.groundAt(x,1.00001);
    assert.ok(a!==null&&b!==null&&Math.abs(a-b)<.0001,'continuous road-to-walk seam');
  }
});

test('the stone apron keeps its entire footprint and sets the height of the joining walk',()=>{
  const apron=rect(-4,-1,0,1,.23),walk=rect(-2,-.8,4,.8);
  const surface=createPavementSurface();
  joinPaving([{face:apron,priority:3,way:'library'},{face:walk,priority:1,way:'walk',batch:'walk'}],
    ground,(item,a,b,c)=>surface.triangle(a,b,c));
  assert.equal(surface.groundAt(-.02,.31),null);
  assert.ok(Math.abs(surface.groundAt(0,.31)-ground(0,.31)-.23)<1e-6);
  assert.ok(surface.groundAt(.02,.31)!==null);
});
