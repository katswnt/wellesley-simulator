import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {classColour} from '../dist/class-colours.js';
import {createCampusLife} from '../dist/campus-life.js';
import {createMapLife} from '../dist/campus-life-map.js';
import {campusRoutines,followWay} from '../dist/campus-life-routes.js';
import {campusCollision} from '../dist/world.js';
import {buildTerrain} from '../dist/terrain.js';

const seat={x:-60.77,y:0,z:23,angle:2.814,height:.55,kind:'path'};
const quad={x:-50,z:20,active:true};
const scene=()=>({scene:new T.Scene(),geo,groundHeight:()=>0,canWalk:()=>true,benches:[seat]});

test('campus walkers and bicycles follow real dry ways and turn back without a jump',()=>{
  const terrain=buildTerrain(new T.Scene(),geo);
  const {hAt,canTraverse}=campusCollision(terrain.groundHeight);
  const free=(x,z)=>canTraverse(x,z)&&!terrain.waterAt(x,z);
  const tasks=campusRoutines(geo,free,hAt);
  assert.equal(tasks.length,17);
  assert.equal(tasks.filter(p=>p.activity==='ride').length,4);
  for(const p of tasks){
    const {length,at}=p.path;
    for(let d=0;d<length;d+=.31){
      const {x,y,z}=at(d);
      assert.ok(free(x,z),p.id+' '+[x,z]);
      assert.ok(Math.abs(y-hAt(x,z))<.27,p.id+' grade');
    }
    p.distance=length-.01;p.speed=p.pace=1.2;
    followWay(p,0,false);
    for(let i=0;i<190;i++){
      const {x,z}=p;
      followWay(p,.03,false);
      assert.ok(Math.hypot(p.x-x,p.z-z)<.14,p.id+' jumped on a turn');
      assert.ok(Number.isFinite(p.facing));
    }
    if(p.activity==='ride')assert.ok(p.path.loop);
    else assert.equal(p.direction,-1);
  }
  assert.deepEqual(campusRoutines(geo,()=>false,hAt),[],'no fallback across an obstruction');
});

test('a wave gets a reply, a reader shares a real seat, a local has a sprint line, and classes have the right colours',()=>{
  const world=scene(),life=createMapLife(world,geo);
  life.setLevel('lively');life.update(.04,1,quad);
  const cast=life.people;
  assert.equal(cast.filter(p=>p.activity==='talk').length,3);
  assert.equal(cast.filter(p=>p.talking>0).length,1);
  assert.ok(cast.some(p=>p.role==='professor'));
  assert.ok(cast.some(p=>p.role==='local'&&p.sprintComment));
  assert.ok(cast.some(p=>p.bench===seat&&p.activity==='read'));
  for(const p of cast){
    assert.ok(p.name&&p.greeting);
    if(p.role==='student')assert.equal(p.colour,classColour(p.year).hex);
  }
  life.update(.04,1.04,{...quad,waving:true});
  assert.equal(life.people.filter(p=>p.waving).length,1);
  for(let i=0;i<50;i++)life.update(.04,1.08+i*.04,{...quad,waving:true});
  assert.ok(!life.people.some(p=>p.waving),'a held wave does not restart a reply');
  life.update(.04,4,{...seat,seated:true,bench:seat});
  const companion=life.people.find(p=>p.bench===seat);
  assert.ok(companion&&Math.hypot(companion.x-seat.x,companion.z-seat.z)>.6);
  assert.equal(companion.opacity,1);
  life.setLevel('off');assert.equal(life.people.length,0);
  life.dispose();
});

test('weather, late hours, level and reduced motion change the crowd in both modes',()=>{
  for(const create of [createCampusLife,createMapLife]){
    const life=create(scene(),geo),calm={...quad,reducedMotion:true};
    life.setLevel('lively');life.setTime('night',{hour:2});life.update(.05,0,calm);
    assert.equal(life.people.length,0);
    life.setTime('day',{season:'summer'});life.update(.05,1,calm);
    const still=()=>life.people.map(p=>[p.id,p.x,p.z,p.heading]);
    const before=still();
    assert.ok(before.length>5&&before.length<=8);
    life.update(.05,2,calm);assert.deepEqual(still(),before);
    life.setTime('day',{season:'winter',weather:{kind:'snow'}});life.update(.05,3,quad);
    assert.ok(life.people.length&&life.people.every(p=>p.cold&&p.activity==='walk'));
    life.setTime('day',{season:'summer'});life.setLevel('quiet');life.update(.05,4,quad);
    assert.ok(life.people.length<=5);
    life.update(.05,5,{...quad,celebrating:true});assert.equal(life.people.length,0);
    life.dispose();
  }
});

test('the scene reuses one articulated mesh per actor plus one contact-shadow draw',()=>{
  const world=scene(),life=createCampusLife(world);
  life.setLevel('lively');life.update(.05,0,quad);
  const group=world.scene.getObjectByName('Campus life');
  const actors=group.children.filter(m=>m.isSkinnedMesh);
  assert.equal(actors.length,life.people.length);
  assert.equal(group.children.length,actors.length+1);
  const bike=actors.find(m=>m.name.endsWith('ride'));
  assert.ok(bike);bike.skeleton.update();
  const pose=bike.skeleton.boneMatrices.slice();
  life.update(.05,.05,quad);
  assert.ok(actors.every(m=>group.children.includes(m)));
  bike.skeleton.update();
  assert.ok(bike.skeleton.boneMatrices.every(Number.isFinite));
  assert.notDeepEqual(bike.skeleton.boneMatrices,pose);
  for(const place of geo.landmarks){
    const [x,z]=place.arrival;
    life.update(.05,1,{x,z,active:true});
    assert.ok(group.children.length<=13);
    assert.ok(group.children.filter(m=>m.visible&&m.isSkinnedMesh).length<=8);
  }
  life.setLevel('off');assert.ok(group.children.every(m=>m.count===0));
  life.dispose();assert.equal(group.parent,null);
});

test('approaching a character never fades them or removes their mesh, even at contact',()=>{
  for(const create of [createCampusLife,createMapLife]){
    const life=create(scene(),geo);
    life.setLevel('lively');life.update(.04,1,quad);
    const people=life.people.slice();
    for(const activity of ['walk','talk','read','ride']){
      const person=people.find(p=>p.activity===activity);
      assert.ok(person,activity);
      const {x,z}=person;
      for(const distance of [4,2.5,1,.55,.15,0]){
        life.update(.04,1.1,{active:true,x:x+distance,z,reducedMotion:true});
        assert.ok(life.people.includes(person),person.name+' stays nearby');
        assert.equal(person.opacity,1);
      }
      if(activity!=='read')assert.ok(Math.hypot(person.x-x,person.z-z)>.4);
    }
    life.dispose();
  }
});
