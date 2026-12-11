import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from '../dist/vendor/three.module.min.js';
import {createFigure,createExplorer,distinctCorners} from '../dist/explorer.js';
import {createCycle,cycleFit} from '../dist/explorer-bike.js';
import {defaultOutfit,skinTones} from '../dist/explorer-outfit.js';

const box=new THREE.Box3(),at=new THREE.Vector3();
function finite(root){
  root.updateMatrixWorld(true);
  root.traverse(node=>{for(const value of node.matrixWorld.elements)assert.ok(Number.isFinite(value),node.name||node.type);});
}
// Bounds of what is drawn: a removed backpack is skipped.
function bounds(root){
  const all=new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverse(node=>{if(node.isMesh&&node.visible&&node.parent.visible)all.union(box.setFromObject(node));});
  return all;
}
function settle(figure,state,frames=90){for(let i=0;i<frames;i++)figure.pose(1/60,state);finite(figure.root);}
function part(figure,x,y){
  // The limb joint nearest a point in the figure's own frame while it stands at rest.
  let best=null,distance=Infinity;
  figure.root.traverse(node=>{
    if(node.isMesh||!node.children.length)return;
    node.getWorldPosition(at);const d=Math.hypot(at.x-x,at.y-y,at.z);
    if(d<distance){distance=d;best=node;}
  });
  return best;
}

test('the walker stands about 1.9 m tall on its own two boots and wears what it is given',()=>{
  const figure=createFigure();
  figure.pose(0,{});
  const size=bounds(figure.root);
  assert.ok(Math.abs(size.min.y)<.02,'boot soles rest on the ground');
  assert.ok(size.max.y>1.75&&size.max.y<2.0,'hat and bobble included');
  assert.ok(size.max.x-size.min.x<.75&&size.max.z-size.min.z<.6);
  assert.deepEqual(figure.outfit,defaultOutfit);
  const colours=()=>new Set(figure.meshes.map(mesh=>mesh.material.color.getHexString()));
  assert.ok(colours().has(defaultOutfit.coat.slice(1))&&colours().has(defaultOutfit.skin.slice(1)));
  const count=figure.meshes.length;
  const worn=figure.wear({coat:'#7a2e2a',skin:skinTones[9][0],pack:false,hat:'nope'});
  assert.deepEqual(worn,{...defaultOutfit,coat:'#7a2e2a',skin:skinTones[9][0],pack:false});
  assert.ok(colours().has('7a2e2a')&&colours().has(skinTones[9][0].slice(1))&&!colours().has(defaultOutfit.coat.slice(1)));
  assert.ok(figure.meshes.length<count,'the whole backpack comes off together');
  figure.dispose();
});

test('every way of moving poses the joints differently and stays finite',()=>{
  const figure=createFigure();
  const hipL=part(figure,.095,.9),kneeL=part(figure,.095,.47),armR=part(figure,-.235,1.41);
  const states={
    idle:{},walk:{speed:3.8},run:{speed:10},sprint:{speed:14},rise:{airborne:true,vy:6},fall:{airborne:true,vy:-9},
    ledge:{airborne:true,hold:'ledge'},climb:{airborne:true,hold:'climb',amount:.5},
    wade:{wading:true,depth:.8,speed:2.4},tread:{swimming:true,speed:0},crawl:{swimming:true,speed:2}
  };
  const seen=new Map();
  for(const [name,state] of Object.entries(states)){
    figure.still();settle(figure,state);
    const key=[hipL.rotation.x,kneeL.rotation.x,armR.rotation.x,armR.rotation.z,figure.root.children[0].rotation.x].map(v=>v.toFixed(2)).join();
    assert.equal(seen.has(key),false,name+' repeats '+seen.get(key));seen.set(key,name);
  }
  figure.still();settle(figure,states.ledge);
  assert.ok(figure.grip(new THREE.Vector3()).y>1.8,'mittens reach above the hat on a ledge');
  figure.still();settle(figure,states.crawl,240);
  assert.ok(figure.root.children[0].rotation.x>1,'a crawl lies the swimmer forward');
  settle(figure,states.tread,240);
  assert.ok(figure.root.children[0].rotation.x<.2,'treading water is upright');
  // Stride length follows speed: a runner's knees fold further than a walker's.
  const fold=speed=>{figure.still();let most=0;for(let i=0;i<120;i++){figure.pose(1/60,{speed});most=Math.max(most,kneeL.rotation.x);}return most;};
  assert.ok(fold(10)>fold(3.8)+.3&&fold(3.8)>.4);
  // A sprint is more than a run: the knees fold further still.
  assert.ok(fold(14)>fold(10)+.15);
  figure.dispose();
});

test('under reduced motion nothing moves that the visitor is not steering',()=>{
  const figure=createFigure();
  const joints=()=>{const turns=[];figure.root.traverse(node=>turns.push(...node.rotation.toArray().slice(0,3).map(v=>v.toFixed(4))));return turns.join();};
  // Standing, treading water and hanging from a ledge all sway by themselves. Each must hold still when calm.
  const unsteered={stand:{},tread:{swimming:true,speed:0},hang:{airborne:true,hold:'ledge'}};
  for(const [name,state] of Object.entries(unsteered)){
    for(const calm of [false,true]){
      figure.still();settle(figure,{...state,calm},180);
      const poses=new Set();
      for(let i=0;i<8;i++){settle(figure,{...state,calm},23);poses.add(joints());}
      if(calm)assert.equal(poses.size,1,name+' holds one pose');
      else assert.ok(poses.size>4,name+' moves by itself when motion is welcome');
    }
  }
  // Calm treading is level: neither arm is left held out further than the other.
  figure.still();settle(figure,{swimming:true,speed:0,calm:true},180);
  const armL=part(figure,.235,1.41),armR=part(figure,-.235,1.41);
  assert.ok(Math.abs(armL.rotation.x-armR.rotation.x)<1e-6&&Math.abs(armL.rotation.z+armR.rotation.z)<1e-6);
  // What follows the controls carries on: a stride, a crawl and a climb.
  for(const [name,state] of Object.entries({walk:{speed:3.8},crawl:{swimming:true,speed:2}})){
    figure.still();settle(figure,{...state,calm:true},60);
    const before=joints();settle(figure,{...state,calm:true},7);
    assert.notEqual(joints(),before,name+' still moves when calm');
  }
  figure.dispose();
});

test('the step-through bicycle accelerates, steers, brakes, hops and stops at blocked ground',()=>{
  const cycle=createCycle({ground:(x,z)=>z>40?2:0,spotFree:(x,z)=>x<30}),pos=new THREE.Vector3();
  const roll=(frames,controls)=>{for(let i=0;i<frames;i++)cycle.roll(1/60,pos,controls);finite(cycle.root);};
  assert.equal(cycle.root.visible,false);
  cycle.wheelOut(pos,0);assert.ok(cycle.root.visible);
  roll(180,{forward:true});
  assert.ok(pos.z>10&&Math.abs(pos.x)<1e-9,'straight ahead along +Z');
  assert.ok(Math.abs(cycle.speed-6.9)<.01);
  roll(180,{forward:true,sprint:true});assert.ok(cycle.speed>10);
  const fast=cycle.speed;roll(30,{});assert.ok(cycle.speed<fast&&cycle.speed>fast-3,'coasting sheds speed slowly');
  roll(20,{back:true});assert.ok(cycle.speed<fast-4,'the brake is firm');
  roll(60,{forward:true,steer:1});assert.ok(cycle.heading>.5,'positive steer turns left, toward +X');
  assert.ok(cycle.lean<-.05,'and the frame leans into the turn');
  assert.ok(cycle.hop());assert.equal(cycle.hop(),false);
  roll(10,{forward:true});assert.ok(pos.y>.3);roll(60,{forward:true});assert.equal(pos.y,pos.z>40?2:0);
  roll(900,{forward:true,steer:.2});
  assert.ok(pos.x<30,'never enters ground the caller refuses');
  cycle.park(pos);assert.equal(cycle.speed,0);assert.equal(cycle.hop(),false);
  cycle.stow();assert.equal(cycle.root.visible,false);
  cycle.dispose();
});

test('mounting seats the rider on the saddle with boots on the pedals and mittens on the grips',()=>{
  const scene=new THREE.Scene(),pos=new THREE.Vector3(4,0,-3);
  const explorer=createExplorer({scene,outfit:defaultOutfit});
  assert.equal(scene.children.length,2);
  explorer.place(pos,1.2);explorer.show(true,true);
  assert.equal(explorer.cycle.visible,false,'no bicycle until it is asked for');
  assert.ok(explorer.mount(pos,.6));assert.equal(explorer.mount(pos,0),false);
  assert.ok(explorer.riding&&explorer.cycle.visible);assert.equal(explorer.heading,.6);
  for(let i=0;i<120;i++){explorer.pedal(1/60,pos,{forward:true});explorer.animate(1/60,{pos,facing:0});}
  assert.ok(explorer.speed>6&&Math.hypot(pos.x-4,pos.z+3)>6);
  finite(explorer.figure);finite(explorer.cycle);
  const local=explorer.cycle.worldToLocal(explorer.grip(new THREE.Vector3()));
  assert.ok(Math.abs(local.x+cycleFit.grip.x)<.08&&Math.abs(local.y-cycleFit.grip.y)<.08&&Math.abs(local.z-cycleFit.grip.z)<.08,
    'right mitten on the right grip: '+local.toArray().map(v=>v.toFixed(2)));
  const lowest=bounds(explorer.figure).min.y;
  assert.ok(lowest>.02&&lowest<.2,'boots ride on the pedals, clear of the ground: '+lowest.toFixed(2));
  assert.ok(explorer.dismount(pos));assert.equal(explorer.riding,false);
  explorer.animate(1/60,{pos,facing:.6});
  assert.ok(explorer.cycle.position.distanceTo(explorer.figure.position)>.4,'parked beside the walker, not inside them');
  explorer.place(pos,0);assert.equal(explorer.cycle.visible,false);
  explorer.dispose();assert.equal(scene.children.length,0);
});

test('walking soles follow a flat path, a slope, and the changes at each stair tread',()=>{
  const figure=createFigure();
  const point=new THREE.Vector3();
  const shoes=figure.meshes.filter(mesh=>mesh.geometry.type==='CapsuleGeometry');
  for(const footing of [()=>0,(x,z)=>.08*x+.2*z,(_x,z)=>Math.floor(z/.49)*.145]){
    figure.still();
    for(let i=0;i<210;i++){
      const z=(i-100)*.05;
      figure.root.position.set(0,footing(0,z),z);
      figure.pose(1/60,{speed:3.8,footing});
      let clearance=Infinity;
      for(const shoe of shoes){
        const vertices=shoe.geometry.attributes.position;
        for(let j=0;j<vertices.count;j++){
          point.fromBufferAttribute(vertices,j).applyMatrix4(shoe.matrixWorld);
          clearance=Math.min(clearance,point.y-footing(point.x,point.z));
        }
      }
      assert.ok(clearance>=-.012&&clearance<=.035,`foot clearance ${clearance} at z=${z}`);
    }
  }
  figure.dispose();
});

test('planting a boot asks the ground once per distinct corner, and skips none of them',()=>{
  // The frame-rate check of 4 December 2026 found boot planting a quarter of the script time per frame.
  // Fewer corners than these moved a foot by up to 20 cm on some stairs, so only exact repeats are dropped.
  const figure=createFigure();
  for(const shoe of figure.meshes.filter(mesh=>mesh.geometry.type==='CapsuleGeometry')){
    const p=shoe.geometry.attributes.position,corners=distinctCorners(shoe.geometry);
    assert.equal(p.count,198);assert.equal(corners.length,184);
    assert.equal(distinctCorners(shoe.geometry),corners,'worked out once per shape');
    const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(6)).join();
    const kept=new Set(corners.map(key));
    for(let i=0;i<p.count;i++)assert.ok(kept.has(key(i)),'corner '+i+' is checked, or its twin is');
    assert.equal(kept.size,corners.length,'no corner twice');
  }
  figure.dispose();
});
