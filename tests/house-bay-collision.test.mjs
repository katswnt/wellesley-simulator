import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {campusCollision} from '../dist/world.js';
import {createFacultyHouseExteriors} from '../dist/faculty-house-exteriors.js';
import {cheeverPorch,cheeverPorchPoint,cheeverPorchBase} from '../dist/cheever-porch-site.js';
import {cheeverWingEntry,cheeverWingPoint} from '../dist/cheever-rear-site.js';
import {westLodgeBay,westLodgePoint} from '../dist/west-lodge-site.js';
import {presidentFloor,presidentPortico,presidentPorticoPoint,presidentPorticoSteps} from '../dist/presidents-portico-site.js';
import {addServicesAndHousing} from '../dist/services-and-housing-exteriors.js';
import {addSocietyExterior} from '../dist/society-exteriors.js';
import {tzePoint,tzeShed} from '../dist/tze-shed-site.js';
import * as T from '../dist/vendor/three.module.min.js';

const ground=(x,z)=>sampleGrid(geo.dem,x,z);

// Each drawn porch column has a block of its own, so the walker stops at it
// rather than passing through, and the door between the pairs stays open.
test('Cheever House porch draws four front columns in two pairs, each solid to the walker',()=>{
  const walk=campusCollision(ground),{center,front,back,columns}=cheeverPorch;
  assert.equal(columns.length,4);
  for(const [t,d] of [...columns.map(dx=>[center+dx,front]),[center-2.81,back],[center+2.81,back]]){
    const [x,z]=cheeverPorchPoint(t,d);assert.equal(walk.solid(x,z,0,walk.hAt(x,z)),true);
  }
  const [x,z]=cheeverPorchPoint(center,front);assert.equal(walk.solid(x,z,0,walk.hAt(x,z)),false);
  const trim=new Batch();
  createFacultyHouseExteriors(geo,ground,{trim,roofs:new Batch(),bricks:new Batch()})(geo.buildings[16]);
  // Vertices of each drawn column ring sit within 0.21 m of its station.
  for(const dx of columns){
    const [cx,cz]=cheeverPorchPoint(center+dx,front);let near=0;
    for(let i=0;i<trim.pos.length;i+=3)if(Math.hypot(trim.pos[i]-cx,trim.pos[i+2]-cz)<.21)near++;
    assert.ok(near>=60,`a column is drawn ${dx} m from the door`);
  }
});

// The bay under West Lodge's north cross gable stands about 0.7 m proud of the
// gable, and the walking outline is widened to its faces.
test('West Lodge north bay window projects 0.7 m and the walker keeps outside it',()=>{
  const walk=campusCollision(ground),{at,depth,half}=westLodgeBay;
  for(const d of [.2,depth-.1]){const [x,z]=westLodgePoint(at,d);assert.equal(walk.solid(x,z,0,walk.hAt(x,z)),true);}
  const [x,z]=westLodgePoint(at,depth+.8);assert.equal(walk.canTraverse(x,z,walk.hAt(x,z)),true);
  const trim=new Batch();
  createFacultyHouseExteriors(geo,ground,{trim,stone:new Batch(),roofs:new Batch(),bricks:new Batch()})(geo.buildings[295]);
  const [ax,az]=westLodgePoint(0,0),[bx,bz]=westLodgePoint(1,0),ux=bx-ax,uz=bz-az;let front=0;
  for(let i=0;i<trim.pos.length;i+=3){
    const dx=trim.pos[i]-ax,dz=trim.pos[i+2]-az,t=dx*ux+dz*uz,d=dx*uz-dz*ux;
    if(Math.abs(t-at)<half+.01&&Math.abs(d-depth)<.01)front++;
  }
  assert.ok(front>=4,'the bay front is drawn at its full depth');
});

test('Cheever House wing entry stands 0.7 m proud in its corner, drawn and solid, with the lawn open before it',()=>{
  const walk=campusCollision(ground),{from,to,depth}=cheeverWingEntry;
  for(const t of [from+.2,(from+to)/2,to-.2])for(const d of [.15,depth-.1]){
    const [x,z]=cheeverWingPoint(t,d);assert.equal(walk.solid(x,z,0,walk.hAt(x,z)),true,`open inside the entry at ${t}, ${d}`);
  }
  for(const t of [(from+to)/2,to+.9]){const [x,z]=cheeverWingPoint(t,depth+.9);assert.equal(walk.canTraverse(x,z,walk.hAt(x,z)),true);}
  const trim=new Batch();
  createFacultyHouseExteriors(geo,ground,{trim,stone:new Batch(),roofs:new Batch(),bricks:new Batch()})(geo.buildings[16]);
  const [ax,az]=cheeverWingPoint(0,0),[bx,bz]=cheeverWingPoint(1,0),ux=bx-ax,uz=bz-az;let front=0;
  for(let i=0;i<trim.pos.length;i+=3){
    const dx=trim.pos[i]-ax,dz=trim.pos[i+2]-az,t=dx*ux+dz*uz,d=dx*uz-dz*ux;
    if(t>from-.01&&t<to+.01&&Math.abs(d-depth)<.01)front++;
  }
  assert.ok(front>=4,'the entry front is drawn at its full depth');
});

// The deck and its steps were drawn on the lawn with no footing: the walker's
// feet passed through them. They now stand where the walker stands.
test('Cheever House porch deck and steps are footing at their drawn heights',()=>{
  const walk=campusCollision(ground),{center,slabTop,steps}=cheeverPorch,base=cheeverPorchBase(ground);
  const trim=new Batch();
  createFacultyHouseExteriors(geo,ground,{trim,roofs:new Batch(),bricks:new Batch()})(geo.buildings[16]);
  const drawnAt=(x,z,y)=>{for(let i=0;i<trim.pos.length;i+=3)if(Math.abs(trim.pos[i+1]-y)<1e-6&&Math.hypot(trim.pos[i]-x,trim.pos[i+2]-z)<4)return true;return false;};
  for(const [d,lift] of [[1.2,slabTop],[2.67,steps[0][1]],[2.85,steps[1][1]]]){
    const [x,z]=cheeverPorchPoint(center,d),y=walk.hAt(x,z);
    assert.ok(Math.abs(y-(base+lift))<1e-9,`footing at ${d} m out`);
    assert.equal(walk.canTraverse(x,z,y),true);
    assert.ok(drawnAt(x,z,y),`a surface is drawn at the footing ${d} m out`);
  }
});

// The President's House drive portico: its two round columns stop the walker,
// the way between them stays open, and its steps carry the walker's feet.
test('President’s House drive portico columns are solid and its steps are footing at their drawn heights',()=>{
  const walk=campusCollision(ground),{center,depth,wide,radius,tread}=presidentPortico;
  const house=geo.buildings.find(b=>b.name==="President's House"),trim=new Batch();
  assert.ok(addServicesAndHousing(house,ground,{trim,roofs:new Batch()}));
  for(const dx of [-wide,wide]){
    const [x,z]=presidentPorticoPoint(center+dx,depth);assert.equal(walk.solid(x,z,0,walk.hAt(x,z)),true);
    let ring=0;
    for(let i=0;i<trim.pos.length;i+=3)if(Math.abs(Math.hypot(trim.pos[i]-x,trim.pos[i+2]-z)-radius)<.005)ring++;
    assert.ok(ring>=32,`a column is drawn ${dx} m from the door`);
  }
  for(const d of [depth,depth+.6]){const [x,z]=presidentPorticoPoint(center,d);assert.equal(walk.canTraverse(x,z,walk.hAt(x,z)),true);}
  const {count,rise}=presidentPorticoSteps(ground);
  assert.ok(count>=2&&rise<.2,'risers under 0.2 m');
  const drawnAt=(x,z,y)=>{for(let i=0;i<trim.pos.length;i+=3)if(Math.abs(trim.pos[i+1]-y)<1e-6&&Math.hypot(trim.pos[i]-x,trim.pos[i+2]-z)<3)return true;return false;};
  for(let k=1;k<count;k++){
    const [x,z]=presidentPorticoPoint(center,(k+.5)*tread),y=walk.hAt(x,z);
    assert.ok(Math.abs(y-(presidentFloor-k*rise))<1e-9,`footing on tread ${k}`);
    assert.ok(drawnAt(x,z,y),`a tread is drawn at the footing on tread ${k}`);
  }
});

// The lean-to shed in Tau Zeta Epsilon's north-east corner is drawn only with a
// block of its own: without one the walker passed through its boards.
test('Tau Zeta Epsilon’s corner shed is drawn and solid, and the door beside it stays reachable',()=>{
  const walk=campusCollision(ground),{x0,x1,z0,z1}=tzeShed;
  for(const [x,z] of [[(x0+x1)/2,(z0+z1)/2],[x1-.1,z0+.1],[x0+.1,z0+.1]]){
    const p=tzePoint(x,z);assert.equal(walk.solid(...p,0,walk.hAt(...p)),true);
  }
  const out=tzePoint((x0+x1)/2,z0-.8);assert.equal(walk.canTraverse(...out,walk.hAt(...out)),true);
  const door=tzePoint(x0+.6,1.75);assert.equal(walk.canTraverse(...door,walk.hAt(...door)),true,'the walker reaches the east door');
  const house=geo.buildings.find(b=>b.name==='Tau Zeta Epsilon (TZE) House'),trim=new Batch();
  assert.ok(addSocietyExterior(new T.Scene(),house,ground,{trim,bricks:new Batch(),roofs:new Batch()}));
  const [fx,fz]=tzePoint((x0+x1)/2,z0);let front=0;
  for(let i=0;i<trim.pos.length;i+=3)if(Math.hypot(trim.pos[i]-fx,trim.pos[i+2]-fz)<(x1-x0)/2+.01)front++;
  assert.ok(front>=40,'the boarded front is drawn on the block line');
});
