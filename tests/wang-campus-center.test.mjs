import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three.module.min.js';
import {Batch} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {sampleGrid} from '../dist/swimming.js';
import {addWangCampusCenter,wangApproachHeight,wangApproachPassage} from '../dist/wang-campus-center.js';
import {campusCollision} from '../dist/world.js';
import {wangNorthEntry,wangNorthDeck,wangNorthDoorDistance} from '../dist/wang-north-entry.js';

const canvasStub=()=>({getContext:()=>({fillRect(){},fillText(){},translate(){},scale(){},measureText(){return {width:28};}})});
import {wangDeck,wangEdge,wangEntrance,wangSetback,wangUndercroft,wangPiers,wangRamp,wangOpenDepth} from '../dist/campus-passages.js';

test('Wang retains the survey topology, corrects two undercroft returns and builds separate glazed curtain walls',()=>{
  const building=geo.buildings.find(b=>b.name==='Lulu Chow Wang Campus Center');
  const scene=new THREE.Scene(),batches={trim:new Batch(),roofs:new Batch(),modernWall:new Batch()};
  const original=globalThis.document;
  try{
    globalThis.document={createElement:canvasStub};
    assert.equal(addWangCampusCenter(scene,building,(x,z)=>sampleGrid(geo.dem,x,z),batches),true);
  }finally{
    if(original===undefined)delete globalThis.document;else globalThis.document=original;
  }
  const survey=building.roofSurvey,positions=batches.roofs.pos;
  for(let i=0;i<survey.t.length;i++){
    const vi=3*survey.t[i];
    const [x,y,z]=survey.v.slice(vi,vi+3).map(n=>n/10);
    const corrected=y===39.5&&x===-283.1&&z===-122.9?55.94:y===39.5&&x===-282.1&&z===-121.2?56.16:y;
    assert.deepEqual(positions.slice(i*3,i*3+3),[x,corrected,z]);
  }
  assert.ok(scene.getObjectByName('Wang Campus Center slate and copper cladding'));
  // Look up from the newly exposed lower walk at the signed north deck.
  const up=new THREE.Raycaster(new THREE.Vector3(-301,41,-180),new THREE.Vector3(0,1,0),0,3);
  const soffit=up.intersectObject(batches.trim.mesh(scene))[0];
  assert.ok(soffit&&Math.abs(soffit.point.y-42.94)<.005,'the 30 cm fascia meets the underside of the deck');
  const west=wangEdge(22),trim=batches.trim.pos;
  let outerEave=false;
  for(let i=0;i<trim.length;i+=3){
    const [station,out]=west.station(trim[i],trim[i+2]);
    if(station>0&&station<west.l&&out>2.4&&trim[i+1]>51)outerEave=true;
  }
  assert.ok(outerEave,'the west roof projects beyond the upper glazing');
  const glass=scene.getObjectByName('Wang Campus Center curtain walls');
  assert.equal(glass.material.transparent,true);
  assert.ok(glass.material.opacity<.60&&glass.material.opacity>.25);
  assert.equal(glass.material.depthWrite,false);
  for(const batch of Object.values(batches))assert.ok(batch.pos.every(Number.isFinite));
  assert.equal(addWangCampusCenter(scene,{name:'Davis Garage'},()=>0,batches),false);
});

test('the Wang ramp joins College Road to the east doorway and remains solid above the entry',()=>{
  const route=[[-213.55,-126.02,40.67],[-222.9,-130.40,41.03],[-231.9,-134.55,41.25],
    [-239,-138.82,41.64],[-244.55,-143,41.98],[-247.95,-145.23,42.20],[-249.74,-145.47,42.24]];
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i];
    for(let j=0;j<10;j++){
      const t=j/10,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
      assert.ok(Math.abs(wangApproachHeight(x,z)-(a[2]+t*(b[2]-a[2])))<.005);
    }
  }
  assert.equal(wangApproachHeight(-249.74,-145.47),42.24);
  assert.equal(wangApproachHeight(-243.82305,-144.07775),41.98);
  assert.equal(wangApproachPassage(-249,-145.44,42.25),true);
  assert.equal(wangApproachPassage(-249,-145.44,46),false);
  assert.equal(wangApproachPassage(-225,-131),false);
  assert.equal(wangApproachHeight(-239,-147),null);
});

test('the lower Wang ramp deck clears the terrain across its width',()=>{
  for(let i=1;i<=2;i++){
    const [left,right]=wangDeck[i-1], [nextLeft,nextRight]=wangDeck[i];
    for(let row=0;row<=20;row++){
      const t=row/20;
      const a=left.map((value,j)=>value+(nextLeft[j]-value)*t);
      const b=right.map((value,j)=>value+(nextRight[j]-value)*t);
      for(let column=0;column<=6;column++){
        const [x,y,z]=a.map((value,j)=>value+(b[j]-value)*column/6);
        assert.ok(y>sampleGrid(geo.dem,x,z), `ramp pavement is below ground at ${x}, ${z}`);
      }
    }
  }
});

// Everything the module draws, and the nearest of it a level ray meets.
function drawnWang(){
  const building=geo.buildings.find(b=>b.name==='Lulu Chow Wang Campus Center'),ground=(x,z)=>sampleGrid(geo.dem,x,z);
  const scene=new THREE.Scene(),batches={trim:new Batch(),roofs:new Batch(),modernWall:new Batch()},original=globalThis.document;
  try{
    globalThis.document={createElement:canvasStub};
    addWangCampusCenter(scene,building,ground,batches);
  }finally{
    if(original===undefined)delete globalThis.document;else globalThis.document=original;
  }
  const p=[...batches.trim.pos,...batches.modernWall.pos];
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const {index,attributes:{position}}=o.geometry;
    if(!index)p.push(...position.array);
    else for(const i of index.array)p.push(position.getX(i),position.getY(i),position.getZ(i));
  });
  return (ox,oy,oz,dx,dz,far)=>{
    let best=far;
    for(let o=0;o<p.length;o+=9){
      const ax=p[o],ay=p[o+1],az=p[o+2],e1x=p[o+3]-ax,e1y=p[o+4]-ay,e1z=p[o+5]-az,e2x=p[o+6]-ax,e2y=p[o+7]-ay,e2z=p[o+8]-az;
      const hx=-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y,det=e1x*hx+e1y*hy+e1z*hz;
      if(Math.abs(det)<1e-9)continue;
      const f=1/det,sx=ox-ax,sy=oy-ay,sz=oz-az,u=f*(sx*hx+sy*hy+sz*hz);
      if(u<0||u>1)continue;
      const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(dx*qx+dz*qz);
      if(v<0||u+v>1)continue;
      const d=f*(e2x*qx+e2y*qy+e2z*qz);
      if(d>=0&&d<best)best=d;
    }
    return best;
  };
}

test('a walker steps under the Wang overhang and stops at the drawn ground-storey wall',()=>{
  const rules=campusCollision((x,z)=>sampleGrid(geo.dem,x,z)),cast=drawnWang();
  // Square at the wall from 3 m outside the roof outline (or from nearer, inside the south-east patio's
  // cheek, dist/yard-walls.js), in 5 cm steps; stopped is measured from 3 m out either way.
  const walk=(e,t,from=3)=>{
    let s=0;
    for(;s<9;s+=.05){const [x,z]=e.at(t,from-s-.05);if(!rules.canTraverse(x,z,rules.hAt(x,z)))break;}
    const [x,z]=e.at(t,3);
    // Waist height where the walker stops: the surveyed ground climbs under the overhang.
    return {stopped:3-from+s,wall:cast(x,rules.hAt(...e.at(t,from-s))+1.2,z,-e.nx,-e.nz,12)};
  };
  for(const [i,part] of [[0,.8],[1,.62],[2,.4],[3,.5],[4,.5],[5,.5],[6,.6],[8,.6],[9,.6],[10,.5],[11,.5],[12,.5],[13,.32],[14,.5],[17,.7],[18,.5],[19,.5],[20,.5],[21,.8],[22,.6],[23,.7],[24,.5]]){
    // Under the north-west box the walker goes on past the outline's setback to the inner wall.
    const inset=i===24?wangOpenDepth:wangSetback(i);
    // Edge 9's walk lies behind the patio's cheek: the walker starts on it, 0.1 m out from the outline.
    const e=wangEdge(i),{stopped,wall}=walk(e,e.l*part,i===9?.1:3);
    assert.ok(Math.abs(wall-3-inset)<.03,`edge ${i} is drawn ${wall-3} m inside the outline`);
    assert.ok(wall-stopped>.25&&wall-stopped<.45,`edge ${i}: stopped ${wall-stopped} m short of the drawn wall`);
  }
  // The deep recess under the south prow is bounded by the glazing.
  const prow=wangEdge(16);
  const {stopped,wall}=walk(prow,prow.l*.5);
  assert.ok(Math.abs(wall-8.15)<.05);
  assert.ok(wall-stopped>.25&&wall-stopped<.45);
  // The covered strip is walked, not planted, and the piers in it are solid.
  const [x,z]=wangEdge(1).at(11.3,-.5);
  assert.equal(wangUndercroft(x,z),true);
  assert.equal(rules.canTraverse(x,z,rules.hAt(x,z)),true);
  assert.equal(rules.rooted(x,z,0),true);
  assert.equal(wangPiers.length,16);
  for(const [px,pz] of wangPiers)assert.equal(rules.canTraverse(px,pz,rules.hAt(px,pz)),false);
  // The map keeps the roof outline.
  assert.equal(geo.buildings.find(b=>b.name==='Lulu Chow Wang Campus Center').poly.length,25);
});

test('the east doors stand in a wall across the head of the ramp with a clear landing',()=>{
  const rules=campusCollision((x,z)=>sampleGrid(geo.dem,x,z)),cast=drawnWang(),{origin,along,inward,sill,head,span}=wangEntrance;
  const end=wangRamp.at(-1),back=2.5,start=[end[0]-inward[0]*back,end[2]-inward[1]*back];
  // Nothing is drawn across the landing before the door wall, at ankle, knee or head height.
  for(const h of [.12,.5,1.6])for(const s of [-1.2,0,1.2]){
    assert.ok(Math.abs(cast(start[0]+along[0]*s,sill+h,start[1]+along[1]*s,...inward,12)-back-.30)<.06,`${h} m up, ${s} m off the centreline`);
  }
  // The wall spans the deck and stands from the deck to the soffit, with no gap beside it.
  assert.ok(span[0]<=-1.68&&span[1]>1.6&&head-sill>3.8);
  for(const s of [span[0]+.03,span[1]-.03])for(const h of [.05,head-sill-.05])assert.ok(cast(start[0]+along[0]*s,sill+h,start[1]+along[1]*s,...inward,12)<back+.4,`open at ${s}, ${h}`);
  // The walker reaches the threshold and no further.
  let reach=0;
  while(reach<8&&rules.canTraverse(start[0]+inward[0]*(reach+.05),start[1]+inward[1]*(reach+.05),sill))reach+=.05;
  assert.ok(Math.abs(reach-back)<.08,`walked ${reach} m`);
  assert.ok(Math.hypot(origin[0]+249.88,origin[1]+145.47)<.25);
});

test('the recessed brick continues under the north bridge without a panel through the lower walk',()=>{
  const cast=drawnWang(),rules=campusCollision((x,z)=>sampleGrid(geo.dem,x,z));
  const x=-296.02,z=-176.48,dx=-303.07-x,dz=-174.45-z,len=Math.hypot(dx,dz);
  const e=wangEdge(1),[px,pz]=e.at(.65,.7);
  for(const y of [38.8,39.5,40.1]){
    assert.equal(cast(x,y,z,dx/len,dz/len,len),len,'the full crossing is open');
    const wall=cast(px,y,pz,-e.nx,-e.nz,4);
    assert.ok(Math.abs(wall-.70-wangSetback(1))<.01,'the ground wall meets the recessed line');
  }
  const at=d=>e.at(.65,d);
  assert.ok(rules.canTraverse(...at(-.65),38.55),'clear to within one step of the wall');
  assert.equal(rules.canTraverse(...at(-.75),38.55),false,'the walker stops before touching the brick');
  assert.equal(rules.canTraverse(...at(-1.2),38.55),false,'the upper doorway cannot open the wall below');
  assert.ok(rules.canTraverse(...at(-1.2),wangNorthEntry.sill),'the deck still leads to the upper door');
});

test('3D movement clears the ramp and recessed south front in both directions',()=>{
  const rules=campusCollision((x,z)=>sampleGrid(geo.dem,x,z)),edge=wangEdge(16);
  const routes=[wangRamp.map(([x,,z])=>[x,z]),[edge.at(12,2),edge.at(12,-4.3),edge.at(16,-4.3)]];
  for(const route of routes)for(const points of [route,route.slice().reverse()]){
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i],steps=Math.ceil(Math.hypot(bx-ax,bz-az)/.12);
      let feet=rules.hAt(ax,az);
      for(let j=1;j<=steps;j++){
        const t=j/steps,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
        assert.ok(rules.canTraverse(x,z,feet),'blocked at '+[x,z]);
        feet=rules.hAt(x,z);
      }
    }
  }
});

// The August 2020 west lawn panorama shows brick boxes standing proud of one another
// over a dark ground storey: the lower box cantilevers past the wall the walker stops
// at, the upper box overhangs the lower one and rises to the fold, and the left box
// carries a ribbon over a slatted recess.
test('the west boxes overhang the undercroft and each other, with openings punched in brick',()=>{
  const cast=drawnWang();
  const depth=(i,station,height)=>{
    const edge=wangEdge(i),[x,z]=edge.at(station,4);
    return 4-cast(x,height,z,-edge.nx,-edge.nz,14);
  };
  const near=(value,expected,message)=>assert.ok(Math.abs(value-expected)<.08,`${message}: ${value.toFixed(2)} m`);
  // Middle front (edge 22): lower box brick, upper box brick well out over it, right up under the fold.
  near(depth(22,10.2,44.2),.45,'lower box brick');
  near(depth(22,4.8,50.5),1.25,'upper box brick');
  near(depth(22,4.8,55.6),1.25,'upper box under the fold');
  assert.ok(depth(22,4.8,50.5)-depth(22,10.2,44.2)>.6,'the upper box overhangs the lower');
  // The projecting glazed box is rectangular: its front stands square a metre out of the lower box.
  for(const t of [2,5.5,9])near(depth(22,t,46),1.40,'projecting glazed box front at '+t);
  near(depth(22,5.5,44.0),.45,'brick under the glazed box');
  // The ground storey stands on the line the walker stops at, under both boxes.
  near(depth(22,6,40),-wangSetback(22),'dark base wall');
  near(depth(24,7,40),-wangOpenDepth,'the undercroft runs back to its inner wall');
  // Left box (edge 24): a ribbon in the head of the lower box over a slatted recess.
  near(depth(24,2,45),-.10,'slatted recess');
  near(depth(24,5,47.5),.29,'ribbon glass');
  near(depth(24,10,45),.45,'left box brick');
});

// The west lawn panorama sees planting through the undercroft under the north-west
// box: a walker goes in from the lawn, between its pilotis, and out on the north side.
test('the north-west undercroft is open from the west lawn through to the north side',()=>{
  const rules=campusCollision((x,z)=>sampleGrid(geo.dem,x,z)),west=wangEdge(24),north=wangEdge(0);
  const route=[west.at(8.5,3),west.at(8.5,-3),north.at(2.6,-1.5),north.at(2.6,1.6)];
  for(const points of [route,route.slice().reverse()]){
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i],steps=Math.ceil(Math.hypot(bx-ax,bz-az)/.1);
      for(let j=1;j<=steps;j++){
        const t=j/steps,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
        assert.equal(rules.canTraverse(x,z,rules.hAt(x,z)),true,'blocked at '+[x.toFixed(2),z.toFixed(2)]);
      }
    }
  }
  // Nothing is planted under the box, and every piloti there is solid.
  const [x,z]=west.at(8.5,-3);
  assert.equal(wangUndercroft(x,z),true);
  const under=wangPiers.filter(([px,pz])=>{const [t,d]=west.station(px,pz);return t>0&&t<west.l&&d<0&&d>-wangOpenDepth;});
  assert.equal(under.length,4);
});

test('the signed north bridge admits a walk both ways and the recessed leaves stop it',()=>{
  const ground=(x,z)=>sampleGrid(geo.dem,x,z),rules=campusCollision(ground),cast=drawnWang();
  const {at,sill,door}=wangNorthEntry,end=wangNorthDoorDistance;
  for(let d=-4;d<end-.3;d+=.055){
    const p=at(0,d);
    assert.equal(rules.canTraverse(...p,rules.hAt(...p)),true,'open centerline at '+d);
    const q=at(0,end-.31-(d+4));
    assert.equal(rules.canTraverse(...q,rules.hAt(...q)),true,'open return centerline at '+d);
  }
  assert.equal(rules.canTraverse(...at(0,3.2),42),false,'the concrete abutment is solid below deck');
  assert.equal(rules.canTraverse(...at(0,5),40),true,'the underpass opens beyond the abutment');
  assert.equal(rules.canTraverse(...at(0,5),41.8),false,'insufficient headroom below the soffit');
  for(const [a,b] of wangNorthDeck){
    for(const [x,y,z] of [a,b])assert.ok(ground(x,z)<y,'deck visible beyond the terrain');
  }
  for(const side of [-1,1])assert.equal(rules.canTraverse(...at(side*1.22,7),sill),false,'rail stays solid');
  assert.equal(rules.canTraverse(...at(0,end+.26),sill),false,'glazed leaf closes the recess');
  const from=at(0,end-2.5),dx=(door[0]-from[0])/2.5,dz=(door[1]-from[1])/2.5;
  assert.ok(Math.abs(cast(from[0],sill+1.2,from[1],dx,dz,5)-2.5)<.06,'the drawn doorway meets the registered leaf');
});
