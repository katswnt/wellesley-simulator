import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {addServicesAndHousing} from '../dist/services-and-housing-exteriors.js';
import {createFacultyEastExteriors,shepardSurvey} from '../dist/faculty-east-exteriors.js';
import {addSurveyRoof} from '../dist/survey-roof.js';
import {campusCollision} from '../dist/world.js';
import {roomBuildingById} from '../dist/room-buildings.js';

const ground=(x,z)=>sampleGrid(geo.dem,x,z);

test('Shepard at 668 Washington and Ridgeway at 2 Norfolk retain their measured roof triangles',()=>{
  for(const footprint of [206,159]) {
    const b=geo.buildings[footprint],trim=new Batch(),roofs=new Batch(),expected=new Batch();
    const paint=createFacultyEastExteriors(geo,ground,{trim,roofs});
    assert.equal(paint(geo.buildings[181]),false);
    assert.equal(paint(b),true);
    assert.ok(trim.pos.length>1000&&trim.pos.every(Number.isFinite));
    // Shepard's one rim corner that the laser threw 1.2 m up is seated; nothing else moves.
    const survey=footprint===206?shepardSurvey(b.roofSurvey):b.roofSurvey;
    const moved=b.roofSurvey.v.map((v,i)=>[i,v-survey.v[i]]).filter(([,d])=>d!==0);
    assert.equal(moved.length,footprint===206?1:0);
    if(moved.length)assert.ok(moved[0][0]%3===1&&moved[0][1]>0&&moved[0][1]<=13);
    addSurveyRoof(expected,survey,'#ffffff');
    assert.deepEqual(roofs.pos,expected.pos);
  }
});

test('Shepard’s enclosed bays stop walkers without closing the frontage',()=>{
  const rules=campusCollision(ground);
  const canWalk=(x,z)=>rules.canTraverse(x,z,rules.hAt(x,z));
  for(const [x,z] of [[715.8,262.2],[710.8,255.8]]){
    assert.equal(canWalk(x+.65,z-.50),false,'inside the glazed bay');
    assert.ok(canWalk(x+1.22,z-.98),'ahead of the bay');
    assert.ok(canWalk(x+1.97,z+1.25),'beside the bay');
  }
  const entry=roomBuildingById.get('shepard-house');
  assert.ok(canWalk(...entry.arrival),'the visitor-room approach is open');
  assert.equal(canWalk(...entry.door),false,'the threshold follows the bay front');
});

function build(name) {
  const building=geo.buildings.find(b=>b.name===name),trim=new Batch(),roofs=new Batch();
  assert.equal(addServicesAndHousing(building,ground,{trim,roofs}),true);
  for(const batch of [trim,roofs]) {
    assert.ok(batch.pos.length>0&&batch.pos.every(Number.isFinite));
    assert.equal(batch.col.length,batch.pos.length);
  }
  return {building,trim,roofs};
}

test('the service roof and the stepped modular roofs cover the mapped plans',()=>{
  for(const [name,levels] of [['Services Building',[53.13]],['Modular buildings',[46.2,46.65,47.15,47.8]]]) {
    const {building,roofs}=build(name),p=roofs.pos;
    const heights=new Set(p.filter((_,i)=>i%3===1));
    assert.deepEqual([...heights].sort((a,b)=>a-b),levels);
    let area=0;
    for(let j=0;j<p.length;j+=9)area+=Math.abs((p[j+3]-p[j])*(p[j+8]-p[j+2])-(p[j+6]-p[j])*(p[j+5]-p[j+2]))/2;
    const ring=building.poly;
    const footprint=Math.abs(ring.reduce((total,[x,z],i)=>{
      const q=ring[(i+1)%ring.length];return total+x*q[1]-q[0]*z;
    },0))/2;
    assert.ok(Math.abs(area-footprint)<.05);
  }
});

test('the President’s House link has its own lower roof and the wing a flat one at the surveyed eave',()=>{
  const {roofs,building}=build("President's House"),ring=building.poly,a=ring[8],b=ring[9];
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len;
  const local=i=>[(roofs.pos[i]-a[0])*tx+(roofs.pos[i+2]-a[1])*tz,(roofs.pos[i]-a[0])*tz-(roofs.pos[i+2]-a[1])*tx,roofs.pos[i+1]];
  let link=0,wing=0;
  for(let i=0;i<roofs.pos.length;i+=3){
    const [s,n,y]=local(i);
    if(s>17.9&&s<23.5&&n<0&&n>-8.6){link++;assert.ok(y>=46.99&&y<=47.86,`link roof ${y}`);}
    if(s>23.75&&s<34.6&&n<2.3&&n>-6.5){wing++;assert.equal(y,44.2);}
  }
  assert.ok(link>0&&wing>0);
});

test('the President’s House roof distinguishes the low wing, main crest and chimney caps',()=>{
  const {roofs,trim}=build("President's House");
  const heights=roofs.pos.filter((_,i)=>i%3===1);
  assert.ok(heights.includes(44.2)&&heights.includes(47.7));
  assert.ok(Math.abs(Math.max(...heights)-49.27)<.01);
  assert.ok(Math.max(...trim.pos.filter((_,i)=>i%3===1))>51.20);
  assert.equal(addServicesAndHousing({name:'Green Hall'},ground,{}),false);
});
