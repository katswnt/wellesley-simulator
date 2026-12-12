import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createCelebration,winnerAt,classStreamers} from '../dist/hoop-celebration.js';
import {classColour} from '../dist/class-colours.js';
import {hoopCourse,createHoopRun} from '../dist/hoop-activity.js';
import {geo} from '../dist/map-data.js';

test('the winner follows gravity, goes under, surfaces and swims out from the mapped bank',()=>{
  assert.equal(new Set(classStreamers).size,4);
  assert.ok(classStreamers.includes(classColour(2027).hex));
  const at=t=>winnerAt(t,.15);
  const g=(at(1.11).y-2*at(1.1).y+at(1.09).y)/.01**2;
  assert.ok(Math.abs(g+9.81)<.001);
  assert.ok(at(1.1).y>at(0).y+1);
  assert.ok(at(2.1).swimming&&at(2.1).y< -1.95);
  assert.ok(at(3).y> -1.2&&at(3).y< -1.1);
  assert.ok(at(5).distance>at(3).distance+1);
  for(let t=.02;t<5.8;t+=.02){
    const a=at(t-.02),b=at(t);
    assert.ok(Math.hypot(a.y-b.y,a.distance-b.distance)<.28);
  }
});

test('the same four supporters lift a dressed winner on repeat runs, then leave the scene',()=>{
  const course=hoopCourse(geo),scene=new T.Scene(),camera=new T.PerspectiveCamera(65,.46,.1,600);
  const shot=createCelebration({scene,camera,ground:()=>33,surfaceAt:()=>32.9,course});
  const group=scene.children[0];
  assert.ok(!group.visible);
  assert.equal(group.children.length,0,'no character allocations while exploring');
  shot.atGate({}, {phase:'rolling',left:16},.1,false);
  const n=group.children.length;
  assert.equal(group.children.filter(g=>g.name==='Explorer').length,4);
  for(const coat of ['#9d2943','#35805d']){
    shot.show(true,{outfit:{coat,season:'warm'}},coat);
    const figure=scene.getObjectByName('Hoop winner');
    const dye=new T.Color(coat);
    let seen=false;
    figure.traverse(m=>{if(m.material?.color?.equals(dye))seen=true;});
    assert.ok(seen&&figure.visible);
    for(let t=0;t<shot.seconds;t+=1/30){
      shot.frame(t);
      camera.updateMatrixWorld();
      const head=figure.position.clone().add(new T.Vector3(0,1.5,0)).project(camera);
      assert.ok(Math.abs(head.x)<1&&Math.abs(head.y)<1&&head.z<1,'in portrait at '+t);
    }
    assert.equal(group.children.length,n);
    shot.show(false);assert.ok(!group.visible);
  }
  shot.dispose();assert.equal(scene.children.length,0);
});

test('a seated visitor cannot take the starting hoop',()=>{
  const course=hoopCourse(geo),run=createHoopRun(course);
  assert.equal(run.canTake({...course.approach,seated:true}),false);
  assert.equal(run.canTake({...course.approach,seated:false}),true);
});
