import test from 'node:test';
import assert from 'node:assert/strict';
import {cedarForecourt} from '../dist/service-courts.js';
import {parkingAt} from '../dist/parking.js';
import {contains} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';

test('Cedar forecourt joins the approach without covering the building or nearby tree',()=>{
  assert.ok(parkingAt(633.39,282.84));
  assert.ok(parkingAt(633,278));
  assert.equal(contains(cedarForecourt,644.2,281.2),false);
  for(let x=628;x<642;x+=.25)for(let z=276;z<289;z+=.25){
    assert.equal(contains(cedarForecourt,x,z)&&contains(geo.buildings[229].poly,x,z),false);
  }
});

test('Cedar stair follows the estimated raised porch and reaches the existing ground',async()=>{
  const {cedarPorchStair,campusStairHeight,cedarPorchPlan,cedarPorchTreads}=await import('../dist/campus-stairs.js');
  const p=cedarPorchStair,at=(s)=>[p.x+p.dx*s,p.z+p.dz*s],ground=()=>45.70;
  assert.equal(p.rows[2][2],3);
  assert.ok(Math.abs(campusStairHeight(ground,...at(0))-46.255)<.001);
  assert.ok(Math.abs(campusStairHeight(ground,...at(1.85))-45.725)<.001);
  assert.equal(cedarPorchPlan.length,4);assert.equal(cedarPorchTreads.length,4);
});

test('Cedar gabled entrance apron stays outside the shell and joins the approach',async()=>{
  const {cedarGabledApron}=await import('../dist/service-courts.js');
  assert.ok(parkingAt(625,294));
  for(let x=619;x<630;x+=.2)for(let z=288;z<299;z+=.2){
    assert.equal(contains(cedarGabledApron,x,z)&&contains(geo.buildings[229].poly,x,z),false);
  }
  const {Batch}=await import('../dist/landscape-kit.js');
  const {createResidenceExteriors}=await import('../dist/residence-exteriors.js');
  const trim=new Batch(),roofs=new Batch(),bricks=new Batch(),b=geo.buildings[229];
  assert.equal(createResidenceExteriors(geo,()=>45.73,{trim,roofs,bricks})(b),true);
  const [a,c]=[b.poly[1],b.poly[2]],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
  let canopy=0;
  for(let k=0;k<trim.pos.length;k+=3){
    const x=trim.pos[k]-a[0],z=trim.pos[k+2]-a[1],s=(x*dx+z*dz)/len,n=(x*dz-z*dx)/len;
    if(Math.abs(s-len/2)<2&&n>1.2&&trim.pos[k+1]>47.8)canopy++;
  }
  assert.ok(canopy>4,'projecting gabled canopy exists at the identified wall');
});

test('Cedar canopy piers block movement while their middle remains open',async()=>{
  const {cedarGabledEntry,cedarGabledPoint,cedarGabledPiers,cedarGabledPierBarrier}=await import('../dist/cedar-gabled-site.js');
  const {campusCollision}=await import('../dist/world.js');
  const {sampleGrid}=await import('../dist/swimming.js');
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),rules=campusCollision(ground);
  const {center,front,width}=cedarGabledEntry;
  for(const [s,corner] of [[0,geo.buildings[229].poly[1]],[center*2,geo.buildings[229].poly[2]]]){
    assert.ok(Math.hypot(...cedarGabledPoint(s,0).map((v,i)=>v-corner[i]))<1e-7,'pier geometry follows the mapped wall');
  }
  for(const side of [-1,1]){
    const p=cedarGabledPoint(center+side*(width/2-.18),front-.15);
    assert.ok(cedarGabledPierBarrier(...p));
    assert.ok(rules.solid(...p,0,ground(...p)),`pier ${side} is solid`);
  }
  for(const d of [.6,1.2,1.8]){
    const p=cedarGabledPoint(center,d);
    assert.equal(cedarGabledPierBarrier(...p,.35),false);
    assert.equal(rules.canTraverse(...p,ground(...p)),true,'covered centre stays walkable');
  }
  assert.equal(cedarGabledPiers.length,2);
});
