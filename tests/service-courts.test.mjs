import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {contains,triangles} from '../dist/landscape-kit.js';
import {parkingSites} from '../dist/parking-sites.js';
import * as courts from '../dist/service-courts.js';
import {parkingAt} from '../dist/parking.js';
import {davisServicePaving} from '../dist/davis-service-landing-site.js';

const {serviceCourts}=courts;
// Yards traced from photographs in the paved-yards pass. Older courts were fitted
// to the aerial against a building's own drawn yard and are checked only for overlap.
const traced=['servicesSouthApron','shaferEastCourt','davisNorthYard','keohaneWestLot','policeForecourt','fiskeNorthLot','claflinWestCourt'];

// Sample points of a court: its corners, and the middle and edge midpoints of every face.
function samples(poly){
  const points=[...poly];
  for(const face of triangles(poly)){
    points.push([(face[0][0]+face[1][0]+face[2][0])/3,(face[0][1]+face[1][1]+face[2][1])/3]);
    for(let i=0;i<3;i++)points.push([(face[i][0]+face[(i+1)%3][0])/2,(face[i][1]+face[(i+1)%3][1])/2]);
  }
  return points;
}

test('hand-traced service courts stay out of buildings and off the mapped car parks',()=>{
  for(const name of traced){
    const poly=courts[name];
    assert.ok(serviceCourts.some(site=>site.poly===poly),name+' is drawn');
    for(const [x,z] of samples(poly)){
      const roof=geo.buildings.find(b=>contains(b.poly,x,z)&&!b.holes?.some(h=>contains(h,x,z)));
      assert.ok(!roof,`${name} under ${roof?.name} at ${x.toFixed(1)},${z.toFixed(1)}`);
    }
  }
  for(const [k,{poly}] of serviceCourts.entries()){
    assert.ok(poly.length>=3);
    for(const [x,z] of samples(poly)){
      // A court that overlapped a car park would leave a seam with no verge.
      assert.ok(!parkingSites.some(s=>contains(s.poly,x,z)),`court ${k} overlaps a car park at ${x.toFixed(1)},${z.toFixed(1)}`);
    }
  }
});

test('yards the photographs show paved are asphalt, not lawn',()=>{
  const paved={
    'Services Building south apron, in front of the storefront':[-712,-210],
    'Services Building south apron, the accessible bays':[-700,-212],
    'Shafer Hall east court, before the loading platform':[-130,-226],
    'Shafer Hall east court, at the green door':[-132,-214],
    'Davis Museum north yard, at the loading dock':[-130,-71],
    'Davis Museum north yard, along the west of the north wall':[-150,-77],
    'Davis Museum north yard, the small lot north of the drive':[-122,-82],
    'Davis Museum north yard, before Jewett’s loading dock':[-115,-70.5],
    'Shafer east court, where the wall curves north to the drive':[-113.5,-235],
    'Services Building south apron, between the west-block bed and the drive':[-722,-201.5],
    'Keohane west car park, the marked bays':[-592,-255],
    'Campus Police forecourt, at the entrance':[-310,-251],
    'Fiske House north car park':[484,-280],
    'Claflin west court, where the truck stands at the range':[-324,96],
    'Claflin west court, from the drive past the north pavilion':[-338,85],
  };
  for(const [name,[x,z]] of Object.entries(paved))assert.ok(parkingAt(x,z),name);
  // Left as ground: the planted bed east of the Services Building walk, the
  // shaded corner beside Shafer's east block, the bank north-east of the Davis lot,
  // the bed along the Services Building's west block, the strip at Keohane's west wall,
  // Jewett's loading dock and the foot of its steps, the bed behind Shafer's court wall,
  // and the shrub bed before Claflin's north pavilion.
  for(const [x,z] of [[-693,-215],[-120,-216],[-118,-88],[-720,-206],[-587,-255],[-114,-70],[-112,-80],[-117,-234],[-330,78]])assert.ok(!parkingAt(x,z),`${x},${z}`);
});

test('the Davis service landing keeps its own paving',()=>{
  for(const [x,z] of [[-126,-67.2],[-128,-67.9]]){
    assert.ok(davisServicePaving(x,z));
    assert.ok(!parkingAt(x,z));
  }
});

test('the OpenStreetMap service lines into the Davis yard and its passage stop at their edge, over the paving',()=>{
  const {davisNorthYard,davisJewettPassage,stopRibbonAtYard}=courts;
  const paved=(x,z)=>contains(davisNorthYard,x,z)||contains(davisJewettPassage,x,z);
  const changed=geo.paths.map(p=>[p,stopRibbonAtYard(p)]).filter(([p,q])=>p!==q&&p.kind==='service');
  // The line up the passage from the plaza, the line west along the museum, and the two
  // short lines between them that lie wholly on the yard and the passage and are not drawn.
  assert.equal(changed.length,4);
  const dropped=changed.filter(([,q])=>q.points.length===0);
  assert.equal(dropped.length,2);
  for(const [p] of dropped)assert.ok(p.points.every(q=>paved(...q)));
  for(const [p,q] of changed.filter(([,q])=>q.points.length)){
    assert.equal(q.kind,'service');
    const ends=[q.points[0],q.points.at(-1)];
    // One end is still the mapped node outside the yard, where it joins the next way.
    assert.equal(ends.filter(([x,z])=>p.points.some(([px,pz])=>px===x&&pz===z)).length,1);
    const stop=ends.find(([x,z])=>!p.points.some(([px,pz])=>px===x&&pz===z));
    const inner=q.points[0]===stop?q.points[1]:q.points.at(-2);
    const len=Math.hypot(stop[0]-inner[0],stop[1]-inner[1]),ux=(stop[0]-inner[0])/len,uz=(stop[1]-inner[1])/len;
    // The square end meets the paving with no lawn between: just past the end, each point
    // across the ribbon is either on the paving or on ground beside it that the paving never reaches.
    const half=q.width/2,across=[-1,-.5,0,.5,1].map(k=>[stop[0]-uz*k*half,stop[1]+ux*k*half]);
    const ahead=([x,z],d)=>paved(x+ux*d,z+uz*d);
    assert.ok(across.some(p=>ahead(p,.25)),'the stopped end touches the paving');
    for(const p of across)assert.ok(ahead(p,.25)||!ahead(p,2.25),`lawn gap past ${p}`);
    // And the ribbon is not drawn on across the paving: 3 m back from its end it is off it.
    assert.ok(!across.some(p=>ahead(p,-3)),'ribbon drawn over the paving');
  }
  // Ways that do not run into a drawn yard are untouched.
  const other=geo.paths.find(p=>p.kind==='service'&&!changed.some(([q])=>q===p));
  assert.equal(stopRibbonAtYard(other),other);
});
