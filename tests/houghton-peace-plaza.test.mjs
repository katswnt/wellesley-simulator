import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {Group,Raycaster,Vector3} from '../dist/vendor/three.module.min.js';
import {Batch} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {addSurveyWalls} from '../dist/survey-roof.js';
import {addHoughtonPeaceFlank} from '../dist/houghton-flank.js';
import {houghtonApproaches,campusStairHeight} from '../dist/campus-stairs.js';
import {campusCollision} from '../dist/world.js';
import {roomBuildingById} from '../dist/room-buildings.js';
import {createPavementSurface} from '../dist/path-surface.js';
import {addPeacePlaza,addPeacePlazaDoor,cutPeacePlazaWall,peacePlazaDoor,peacePlazaHeight,peacePlazaThreshold} from '../dist/houghton-peace-plaza.js';

const ground=(x,z)=>sampleGrid(geo.dem,x,z);

test('the original lower entrance has a genuine round recess below a straight stone cap',()=>{
  const chapel=roomBuildingById.get('houghton-chapel'),survey=geo.buildings[chapel.footprint].roofSurvey;
  assert.deepEqual(chapel.door,[61.42,197.65]);
  assert.equal(chapel.door,peacePlazaDoor);
  assert.deepEqual(chapel.arrival,[58.41,196.59]);
  const floor=peacePlazaThreshold(ground),wall=new Batch(),trim=new Batch(),doors=new Batch(),group=new Group();
  addSurveyWalls(wall,trim,survey,36,'#e7e2cd','#aaa08f',
    (a,b)=>cutPeacePlazaWall(a,b,wall,trim,36,'#e7e2cd',floor));
  addPeacePlazaDoor(trim,doors,floor);
  const poly=geo.buildings[chapel.footprint].poly;
  function addFlank(edge){
    const [a,b]=poly.slice(edge,edge+2),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
    const vert=(t,y,d=0)=>[a[0]+ux*t-uz*d,y,a[1]+uz*t+ux*d];
    const rect=(batch,l,r,lo,hi,c,d)=>batch.quad(vert(l,lo,d),vert(r,lo,d),vert(r,hi,d),vert(l,hi,d),c);
    addHoughtonPeaceFlank(trim,edge,{vert,rect,len},floor);
    return {len,vert,ux,uz};
  }
  const gableSide=addFlank(3),plazaFace=addFlank(4);
  for(const [name,batch] of Object.entries({wall,trim,doors}))batch.mesh(group).name=name;
  const span=Math.hypot(5.4,1.9),u=[-1.9/span,5.4/span],n=[-u[1],u[0]],ray=new Raycaster();
  const first=(l,y)=>{
    const [x,z]=peacePlazaDoor;
    ray.set(new Vector3(x+l*u[0]+3*n[0],floor+y,z+l*u[1]+3*n[1]),new Vector3(-n[0],0,-n[1]));
    ray.far=3.6;
    return ray.intersectObjects(group.children,false)[0];
  };
  const leaf=first(.25,1.1),archCrown=first(0,2.25),shoulder=first(.84,2.25),cap=first(0,2.82);
  assert.equal(leaf.object.name,'doors');
  assert.ok(archCrown.distance>shoulder.distance+.24,'the round opening exposes the dark recess above the leaf');
  assert.ok(cap.distance<leaf.distance-.26,'the cap projects over the recessed leaf');

  function fromWall(face,t,y){
    const origin=face.vert(t*face.len,floor+y,.50);
    ray.set(new Vector3(...origin),new Vector3(face.uz,0,-face.ux));
    ray.far=.67;
    return ray.intersectObjects(group.children,false)[0];
  }
  for(const [face,t,y] of [[gableSide,.32,5.08],[gableSide,.69,5.08],
    [gableSide,.81,.56],[plazaFace,.45,4.36],[plazaFace,.75,4.58]]){
    const hit=fromWall(face,t,y);
    assert.equal(hit?.object.name,'trim','each photographed flank opening is drawn before the backing masonry');
    assert.ok(hit.distance>=.32&&hit.distance<.44,'the opening stays shallow on the existing wall');
  }
  assert.equal(fromWall(plazaFace,.55,7.24)?.object.name,'wall','stone remains behind and above the new flank features');
});

test('the lower paving meets the two existing walks and the door without affecting upper or southwest stairs',()=>{
  const rules=campusCollision(ground),paint=new Batch(),surface=createPavementSurface();
  addPeacePlaza(paint,surface,ground);
  const paths=[
    [[52.7,199.25],[60.86,197.74]],
    [[58.41,196.59],[60.87,197.46]],
    [[55.68,203.7],[56.90,199.45]],
    [[56.90,199.45],[60.86,197.76]]
  ];
  for(const ends of paths)for(const [a,b] of [ends,ends.toReversed()]){
    let prior=rules.hAt(...a);
    for(let i=0;i<=70;i++){
      const t=i/70,x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]),h=rules.hAt(x,z);
      assert.ok(rules.canTraverse(x,z,prior),`walk blocked at ${x.toFixed(2)}, ${z.toFixed(2)}`);
      assert.ok(Math.abs(h-prior)<.025,'the paving approaches the door without a lip');
      assert.ok(Math.abs(h-surface.groundAt(x,z))<1e-6,`render and floor agreement at ${x}, ${z} [${h}, ${surface.groundAt(x,z)}]`);
      prior=h;
    }
  }
  assert.ok(Math.abs(peacePlazaHeight(ground,...peacePlazaDoor)-peacePlazaThreshold(ground))<.001);
  assert.ok(rules.solid(59.12,199.67,0),'the low edge is solid beside the walking lane');
  assert.ok(!rules.canTraverse(...peacePlazaDoor,peacePlazaThreshold(ground)),'the closed building still stops the walker');
  assert.notEqual(peacePlazaHeight(ground,58.29,200.47),null,'paving reaches the foot of the masonry edge');
  assert.notEqual(peacePlazaHeight(ground,55.7,203.7),null,'the paving joins the south path at its mapped bend');
  for(const [x,z] of [[55.5,206.6],[54.1,211.6],[56.4,184.4]]){
    assert.equal(peacePlazaHeight(ground,x,z),null);
    assert.equal(rules.hAt(x,z),campusStairHeight(ground,x,z));
  }
  const upper=houghtonApproaches[2];
  assert.equal(rules.hAt(upper.x+upper.dx*.25,upper.z+upper.dz*.25),39.375);
});
