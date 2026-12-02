import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {Batch} from '../dist/landscape-kit.js';
import {addHoughtonSteeple} from '../dist/houghton-steeple.js';
import {addSurveyRoof,addSurveyWalls,isWallFace,surveyEaves} from '../dist/survey-roof.js';
import {createParkour} from '../dist/parkour.js';
import {geo} from '../dist/map-data.js';

const measured={v:[0,50,0,100,70,0,100,70,100,0,50,100],t:[0,2,1,0,3,2],edges:[[0,1,2,3]]};
test('measured roof, rising eaves and collision all agree below the old overall building height',()=>{
  const roofs=new Batch(),walls=new Batch(),trim=new Batch(),scene=new T.Scene();
  addSurveyRoof(roofs,measured,'#777777');
  addSurveyWalls(walls,trim,measured,0,'#555555','#999999');
  assert.equal(roofs.pos.length,18);assert.equal(walls.pos.length,72);
  const tops=surveyEaves(measured);assert.ok(Math.abs(tops(5,0,99)-6)<.001);
  const roof=roofs.mesh(scene);roof.userData.walkableRoof=true;
  const b={name:'Measured wing',poly:[[0,0],[10,0],[10,10],[0,10]],height:19,roofSurvey:measured};
  const p=createParkour({scene,geo:{bounds:[-20,-20,20,20],buildings:[b]},groundHeight:()=>0,canWalk:()=>true});
  assert.equal(p.canOccupy(5,5,0),false);assert.equal(p.canOccupy(5,5,6.02),true);
  assert.ok(Math.abs(p.support(5,5,7)-6)<.01);
});
test('the mapped courtyard eaves remain distinct from the exterior ring',()=>{
  const b=geo.buildings.find(b=>b.name==='Keohane Sports Center');
  assert.ok(b.holes.length&&b.roofSurvey.edges.length===b.holes.length+1);
  const survey=b.roofSurvey,height=surveyEaves(survey);
  for(const ring of survey.edges){
    const a=ring[0]*3,x=survey.v[a]/10,y=survey.v[a+1]/10,z=survey.v[a+2]/10;
    assert.ok(Math.abs(height(x,z,0)-y)<.06);
  }
});

test('Houghton Chapel includes its narrow spire above the building-class returns',()=>{
  const chapel=geo.buildings.find(b=>b.name==='Houghton Chapel');
  const trim=new Batch(),roof=new Batch();addHoughtonSteeple(trim,roof);
  const peak=Math.max(...trim.pos.filter((_,i)=>i%3===1));
  const mainRoof=Math.max(...chapel.roofSurvey.v.filter((_,i)=>i%3===1))/10;
  assert.ok(peak-mainRoof>14);
  assert.equal(peak,69.6);
  const i=trim.pos.indexOf(peak);
  assert.ok(Math.hypot(trim.pos[i-1]-77.7,trim.pos[i+1]-193.5)<.04);
});

// A three-storey block beside a one-storey wing: the laser mesh joins the two
// roofs with an upright face. Weaver House and Billings Hall drew it as roof.
const stepped={v:[0,60,0,100,60,0,100,60,100,0,60,100,102,30,0,102,30,100,200,30,0,200,30,100],t:[0,2,1,0,3,2,1,2,4,2,5,4,4,5,6,5,7,6],edges:[[0,4,6,7,5,3]]};
test('an upright face between two roofs is drawn as a wall, not as roof',()=>{
  const point=(batch,i)=>batch.pos.slice(i,i+3),faces=batch=>Array.from({length:batch.pos.length/9},(_,i)=>[0,3,6].map(k=>point(batch,i*9+k)));
  const plain=new Batch();addSurveyRoof(plain,stepped,'#777777');
  assert.equal(faces(plain).filter(f=>isWallFace(...f)).length,2);
  const roofs=new Batch(),walls=new Batch();addSurveyRoof(roofs,stepped,'#777777',{wall:walls,color:'#aa6655'});
  assert.equal(faces(roofs).filter(f=>isWallFace(...f)).length,0);
  assert.equal(faces(roofs).length,6);
  // The wall is upright: every wall point stands on the tall block's edge, from the low roof to the high one.
  assert.ok(walls.pos.length>0);
  for(let i=0;i<walls.pos.length;i+=3){assert.equal(walls.pos[i],10);assert.ok(walls.pos[i+1]===3||walls.pos[i+1]===6);}
  // A real pitched roof, 45 degrees, is left alone.
  const pitched=new Batch(),none=new Batch();
  addSurveyRoof(pitched,{v:[0,30,0,100,30,0,50,80,0,0,30,100,100,30,100,50,80,100],t:[0,2,5,0,5,3,1,4,5,1,5,2],edges:[[0,1,4,3]]},'#777777',{wall:none,color:'#aa6655'});
  assert.equal(none.pos.length,0);assert.equal(pitched.pos.length,36);
});
