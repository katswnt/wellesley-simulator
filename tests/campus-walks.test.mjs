import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance,foot} from '../dist/landscape-kit.js';
import {buildWaterQuery} from '../dist/swimming.js';
import {lanternSites} from '../dist/lantern-sites.js';
import {kaoLocal} from '../dist/kao-site.js';

const additions=geo.paths.filter(p=>p.aerialWalk),original=geo.paths.filter(p=>!p.aerialWalk);
function samples(path,spacing){
  const points=[];
  for(let i=1;i<path.points.length;i++){
    const [x,z]=path.points[i-1],dx=path.points[i][0]-x,dz=path.points[i][1]-z;
    const n=Math.ceil(Math.hypot(dx,dz)/spacing);
    for(let j=0;j<n;j++)points.push([x+dx*j/n,z+dz*j/n]);
  }
  return points.concat([path.points.at(-1)]);
}
function distanceTo(path,x,z){
  let nearest=Infinity;
  for(let j=1;j<path.points.length;j++){
    const q=foot(x,z,path.points[j-1],path.points[j]);
    nearest=Math.min(nearest,Math.hypot(q[0]-x,q[1]-z));
  }
  return nearest;
}

test('photographed crooks stand beside the Kao approach rail and the Houghton plaza steps',()=>{
  const site=id=>{
    const found=lanternSites.filter(s=>s[3]===id);
    assert.equal(found.length,1,'one shaft per photographed location');
    return found[0];
  };
  const [x,z,angle]=site(-4),[u,v]=kaoLocal(x,z);
  assert.ok(u>=-15&&u<=-14&&v>12&&v<13,'on the cottage-side verge near the outer end of the lower rail');
  assert.ok(kaoLocal(x-Math.cos(angle),z+Math.sin(angle))[1]<v,'lantern hangs toward the walkway');
  const [px,pz,yaw]=site(-5),forecourt=additions.find(p=>p.aerialWalk==='chapel-west');
  assert.ok(Math.hypot(px-52.4,pz-196.3)<1.5,'beside the lower end of the west transept stair');
  const clearance=distanceTo(forecourt,px,pz)-forecourt.width/2;
  assert.ok(clearance>.24&&clearance<1,'shaft is on the grassy verge');
  assert.ok(distanceTo(forecourt,px-Math.cos(yaw),pz+Math.sin(yaw))<clearance+forecourt.width/2);
  assert.ok(Math.hypot(px-site(-2)[0],pz-site(-2)[1])>15,'separate from the foreground lantern in the 2017 Billings and chapel view');
});

test('only Dower’s five existing survey shafts replace nearby layout estimates',()=>{
  const survey=lanternSites.filter(site=>site[4]?.position==='surveyed');
  assert.deepEqual(survey.map(([x,z])=>[x,z]),[
    [330.1,280],[318.7,254.8],[400.3,207.6],[302.9,222.7],[343.4,226.4]
  ]);
  for(const [x,z,,id,evidence] of survey){
    assert.equal(id,-6);
    assert.equal(evidence.surveyDate,'2025-10');
    assert.deepEqual(evidence.uncertaintyMetres,[1,2]);
    assert.equal(evidence.head,'illustrative campus crook');
    assert.equal(evidence.yaw,'illustrative');
    assert.ok(lanternSites.filter(p=>p[3]>=0).every(p=>Math.hypot(x-p[0],z-p[1])>=15));
  }
  // These adjacent generated sites lie outside the 15 m spacing exclusion.
  // Adding a survey must not restart placement or shift the rest of the route.
  for(const [x,z,pathId] of [[305.3,246.5,73],[365.6,299.5,170],[340.4,206.1,265]])
    assert.ok(lanternSites.some(p=>p[0]===x&&p[1]===z&&p[3]===pathId));
});

test('traced pavements clear shorelines and building collision and join the campus walks',()=>{
  const water=buildWaterQuery(geo);
  assert.equal(new Set(additions.map(p=>p.aerialWalk)).size,additions.length);
  assert.ok(additions.length>=11);
  const connected=new Set(original);
  for(let pass=0;pass<additions.length;pass++)for(const path of additions){
    if(!connected.has(path)&&[...connected].some(parent=>[path.points[0],path.points.at(-1)].some(end=>distanceTo(parent,...end)<.3)))connected.add(path);
  }
  for(const p of additions){
    assert.ok(connected.has(p),p.aerialWalk+' missing connection');
    let nearExisting=0;
    const points=samples(p,.5);
    for(const [x,z] of points){
      assert.ok(contains(geo.campus,x,z));
      assert.equal(water.waterBody(x,z),null,p.aerialWalk+' water');
      assert.ok(!geo.buildings.some(b=>(contains(b.poly,x,z)||edgeDistance(b.poly,x,z)<.35)&&!b.holes?.some(h=>contains(h,x,z))),p.aerialWalk+' wall');
      if(original.some(parent=>distanceTo(parent,x,z)<.6))nearExisting++;
    }
    assert.ok(nearExisting/points.length<.20,p.aerialWalk+' duplicates existing pavement');
  }
});

test('simulated lanterns follow the verges, deduplicate junctions and cover mapped lit routes',()=>{
  assert.ok(lanternSites.length>=280);
  const mapped=lanternSites.filter(s=>s[3]>=0&&geo.paths[s[3]].lampRoute==='mapped');
  assert.ok(mapped.length>=75);
  const water=buildWaterQuery(geo);
  for(const [i,[x,z,yaw,id]] of lanternSites.entries()){
    assert.ok(Number.isFinite(yaw));assert.ok(contains(geo.campus,x,z));
    assert.equal(water.waterBody(x,z),null);
    for(let j=0;j<i;j++)assert.ok(Math.hypot(x-lanternSites[j][0],z-lanternSites[j][1])>=14.8,'duplicate site '+i);
    assert.ok(!geo.buildings.some(b=>contains(b.poly,x,z)&&!b.holes?.some(h=>contains(h,x,z))));
    if(id<0)continue;
    const path=geo.paths[id];assert.ok(path.lampRoute&&!path.bridge);
    assert.ok(distanceTo(path,x,z)<path.width/2+7.5);
    for(const p of geo.paths)assert.ok(distanceTo(p,x,z)>p.width/2+.24,'shaft on pavement '+i);
  }
  const distances=[];
  for(const path of geo.paths.filter(p=>p.lampRoute==='mapped')){
    assert.ok(Number.isInteger(path.osmWay)&&Number.isInteger(path.osmVersion));
    for(const [x,z] of samples(path,3))if(contains(geo.campus,x,z)&&x>geo.bounds[0]+4&&x<geo.bounds[2]-4&&z>geo.bounds[1]+4&&z<geo.bounds[3]-4){
      distances.push(Math.min(...lanternSites.map(s=>Math.hypot(s[0]-x,s[1]-z))));
    }
  }
  distances.sort((a,b)=>a-b);
  assert.ok(distances.length>900);
  assert.ok(distances[Math.floor(distances.length*.9)]<24);
});
