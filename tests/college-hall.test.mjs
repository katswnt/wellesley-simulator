import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {createCollegeHall,collegeHallAnchors,collegeHallTimeline,collegeHallSources} from '../dist/college-hall.js';
import {pavilions,turrets,columns,worldPoint,localPoint,floor,stair,shore} from '../dist/college-hall-site.js';
import {walk} from './support/campus-walker.mjs';

const hall=createCollegeHall();
after(()=>hall.dispose());
const open=(u,v)=>hall.canWalk(...worldPoint(u,v));
const at=(u,v)=>{const [x,z]=worldPoint(u,v);return {x,z,y:hall.groundHeight(x,z)};};

test('College Hall keeps the documented envelope, ten columns and courtyard registration',()=>{
  const x=pavilions.flatMap(p=>[p.x-p.w/2,p.x+p.w/2]);
  const z=pavilions.flatMap(p=>[p.z-p.d/2,p.z+p.d/2]).concat(turrets.flatMap(t=>[t.z-t.r,t.z+t.r]));
  assert.ok(Math.abs(Math.max(...x)-Math.min(...x)-475*.3048)<1e-6);
  assert.ok(Math.abs(Math.max(...z)-Math.min(...z)-150*.3048)<1e-6);
  assert.equal(columns.length,10);
  assert.deepEqual(worldPoint(0,0),[-264,92]);
  assert.ok(walk([worldPoint(0,0)]).open);
  assert.ok(collegeHallTimeline.some(event=>event.date==='March 17, 1914'));
  assert.ok(collegeHallSources.every(source=>source.label&&new URL(source.url).protocol==='https:'));
});

test('Every viewpoint is usable and the comparison points also stand on open ground today',()=>{
  assert.equal(collegeHallAnchors[0].id,'green');
  assert.equal(new Set(collegeHallAnchors.map(a=>a.id)).size,collegeHallAnchors.length);
  for(const a of collegeHallAnchors){
    assert.ok([a.x,a.z,a.yaw,a.pitch,hall.groundHeight(a.x,a.z)].every(Number.isFinite),a.id);
    assert.ok(hall.canWalk(a.x,a.z),a.id);
    assert.equal(hall.nearest(a.x,a.z)?.id,a.id);
    if(a.compare)assert.ok(walk([[a.x,a.z]]).open,a.id);
    const p=worldPoint(...localPoint(a.x,a.z));
    assert.ok(Math.hypot(a.x-p[0],a.z-p[1])<1e-6);
  }
  assert.equal(hall.nearest(...worldPoint(50,-49)),null);
});

function follow(points){
  let {x,z,y}=at(...points[0]);
  assert.ok(hall.canWalk(x,z));
  for(const [u,v] of points.slice(1)){
    const [a,b]=worldPoint(u,v),n=Math.ceil(Math.hypot(a-x,b-z)/.076);
    const dx=(a-x)/n,dz=(b-z)/n;
    for(let i=0;i<n;i++){
      ({x,z}=hall.move(x,z,dx,dz));
      const next=hall.groundHeight(x,z);
      assert.ok(Math.abs(next-y)<.19,'step exceeded 19 cm going to '+[u,v]);
      y=next;
    }
    assert.ok(Math.hypot(a-x,b-z)<.001,'blocked at '+localPoint(x,z)+' going to '+[u,v]);
  }
}
test('The approach, front doorway, both stairs, gallery and a full lap work in both directions',()=>{
  const routes=[
    [[72,-92],[40,-51],[0,-29],[0,-6.4],[8.1,-6.4],[8.1,4.5],[-8.1,4.5],[-8.1,-6.4],[0,-6.4],[0,-29]],
    [[0,-29],[76,-29],[76,26],[-81,26],[-81,-29],[0,-29]],
    [[0,26],[0,34],[-24,34],[-24,58]],
    [[-94,-39],[-81,-29]],
    [[87,-19],[76,-19]]
  ];
  for(const route of routes){follow(route);follow(route.slice().reverse());}
  assert.equal(at(0,4).y,floor+stair.rise);
});

test('Walls, posts, planting, stair flanks and the lake stop walking and fast steps cannot tunnel through',()=>{
  for(const p of [...columns,[0,0],[6,-22],[6,-16.24],[73,0],[45,0],[0,shore(0)],[8.1+stair.halfWidth,0]])
    assert.equal(open(...p),false,String(p));
  for(const [a,b] of [[[0,-7],[0,6]],[[0,4],[0,-6]],[[5,-21],[5,-7]],[[6,1],[9,1]],[[0,34],[0,99]]]){
    const [x,z]=worldPoint(...a),[tx,tz]=worldPoint(...b);
    const q=hall.move(x,z,tx-x,tz-z);
    assert.ok(hall.canWalk(q.x,q.z));
    assert.ok(Math.hypot(tx-q.x,tz-q.z)>.5);
    if(a[1]===34)assert.ok(localPoint(q.x,q.z)[1]<shore(0));
    else assert.ok(Math.abs(hall.groundHeight(q.x,q.z)-hall.groundHeight(x,z))<.1);
  }
});

test('Rendered terrain, steps and gallery support the walking height and the front door opens onto Center',()=>{
  const meshes=[];
  hall.scene.traverse(m=>{if(m.isMesh&&!/sky|shade/.test(m.name))meshes.push(m);});
  const down=new T.Vector3(0,-1,0),cast=new T.Raycaster();
  const samples=[[0,-21],[0,-16],[0,-11],[0,-6],[8.1,-4.7],[8.1,-3],[8.1,-2.07],[8.1,-.34],[8.1,1.71],[8.1,2.91],[-8.1,2.91],[5.1,3.91]];
  for(const [u,v] of [...samples,...collegeHallAnchors.map(a=>localPoint(a.x,a.z))]){
    const {x,y,z}=at(u,v);
    cast.set(new T.Vector3(x,y+1.63,z),down);cast.far=2;
    const hit=cast.intersectObjects(meshes,false)[0];
    assert.ok(hit&&Math.abs(hit.point.y-y)<.095,'no matching floor under '+[u,v]);
  }
  const p=at(-1.1,-24),q=at(-1.1,-4.5);
  cast.set(new T.Vector3(p.x,floor+1.6,p.z),new T.Vector3(q.x-p.x,0,q.z-p.z).normalize());
  cast.far=19.5;
  assert.equal(cast.intersectObjects(meshes,false).length,0);
});

test('The independent scene has finite geometry, a bounded number of draws and releases its own resources',()=>{
  let count=0,triangles=0;
  hall.scene.traverse(m=>{
    if(!m.isMesh)return;
    ++count;
    const g=m.geometry;
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite),m.name);
    if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite),m.name);
    triangles+=(g.index?.count??g.attributes.position.count)*(m.count??1)/3;
  });
  assert.ok(count<=22&&triangles<420000);
  const another=createCollegeHall();
  another.dispose();
  assert.equal(another.scene.children.length,0);
  assert.ok(hall.scene.children.length>0);
});
