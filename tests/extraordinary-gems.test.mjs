import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,statSync} from 'node:fs';
import {extraordinaryGems} from '../dist/extraordinary-gems.js';
import {exteriorViews} from '../dist/exterior-views.js';
import {classroomObstacles,oldLabyrinth,timberRows} from '../dist/garden-classroom-plan.js';
import {geo} from '../dist/map-data.js';
import {foot} from '../dist/landscape-kit.js';
import {campusCollision} from '../dist/world.js';
import {sampleGrid} from '../dist/swimming.js';

test('each physical stop in the College photo tour opens from the field guide in either renderer',()=>{
  const expected=['paintshop-pond-wetlands','lake-waban-spoonholders','daffodil-hill','harris-courtyard',
    'betsys-garden-classroom','mirror-pond-cherry','mollys-garden','woodland-labyrinth'];
  const html=readFileSync(new URL('../dist/field-guide/index.html',import.meta.url),'utf8');
  const section=html.match(/<section id="extraordinary-gems">([\s\S]*?)<\/section>/)[1];
  assert.deepEqual(extraordinaryGems.map(([id])=>id),expected);
  assert.deepEqual([...section.matchAll(/href="\.\.\/\?visit=([\w-]+)/g)].map(match=>match[1]),expected);
  for(const id of expected){
    assert.ok(exteriorViews[id]?.arrival,id);
    assert.ok(statSync(new URL('../dist/assets/view-'+id+'.webp',import.meta.url)).size>1500,id+' has a 2D arrival still');
  }
  assert.equal(exteriorViews['woodland-labyrinth'].historicalLabyrinth,true);
});
test('the classroom slabs leave the approach clear and the five-circuit labyrinth has an entrance and a route to the center',()=>{
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),rules=campusCollision(ground);
  for(const slab of classroomObstacles(ground)){
    const [x,z]=slab.poly.reduce(([a,b],[u,v])=>[a+u/slab.poly.length,b+v/slab.poly.length],[0,0]);
    assert.ok(rules.solid(x,z,.05),'a seated stone has collision at foot height');
    for(const p of geo.paths.filter(p=>p.points.some(([u,v])=>Math.hypot(u-x,v-z)<35))){
      for(let i=1;i<p.points.length;i++)for(const [u,v] of slab.poly){
        const q=foot(u,v,p.points[i-1],p.points[i]);
        assert.ok(Math.hypot(q[0]-u,q[1]-v)>p.width/2,'slab clear of the walking lane');
      }
    }
  }
  const rings=timberRows.slice(0,-1),[cx,cz]=[oldLabyrinth.x,oldLabyrinth.z];
  assert.equal(rings.length,6);
  const direction=p=>Math.atan2(p[1]-cz,p[0]-cx);
  for(const [i,row] of rings.entries()){
    const ends=[row[0],row.at(-1)],gap=Math.hypot(ends[0][0]-ends[1][0],ends[0][1]-ends[1][1]);
    assert.ok(gap>.95&&gap<1.04,'opening between timber ends');
    if(i)assert.ok(Math.abs(direction(ends[0])-direction(rings[i-1][0]))>.15,'successive turns open on opposite sides of the divider');
    for(const p of row)assert.ok(!rules.solid(...p,.05),'traversable grass');
  }
});
