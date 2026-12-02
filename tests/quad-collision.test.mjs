import assert from 'node:assert/strict';
import test from 'node:test';
import {Batch,contains,edgeDistance} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {currentBuildingFootprint} from '../dist/kao-site.js';
import {addHazardQuad} from '../dist/quad-exteriors.js';
import {quadBlocks,quadFloor,quadOutline} from '../dist/quad-plan.js';
import {roomBuildingById} from '../dist/room-buildings.js';
import {sampleGrid} from '../dist/swimming.js';
import {Group,Raycaster,Vector3} from '../dist/vendor/three.module.min.js';

// The same union world.js walks against: present outlines, less their holes, plus the Quad's turrets and flues.
const halls=[40,41,39,42],ground=(x,z)=>sampleGrid(geo.dem,x,z);
const solids=geo.buildings.map(currentBuildingFootprint).concat(quadBlocks).filter(b=>b.poly.some(p=>p[0]>-262&&p[0]<-105&&p[1]>-320&&p[1]<-182));
const solid=(x,z,margin=0)=>solids.some(b=>(contains(b.poly,x,z)||margin>0&&edgeDistance(b.poly,x,z)<margin)&&!(b.holes||[]).some(h=>contains(h,x,z)));
const scene=new Group(),batches=Object.fromEntries(['bricks','trim','roofs','plainWindows','doors'].map(key=>[key,new Batch()]));
for(const i of halls)addHazardQuad(geo.buildings[i],ground,batches);
for(const [name,batch] of Object.entries(batches))batch.mesh(scene).name=name;
const ray=new Raycaster();
// Waist height is taken where the walker meets the wall: the lawn falls away from Beebe and Shafer.
function drawn(x,z,dx,dz,far=80,at=[x,z]){
  ray.set(new Vector3(x,ground(...at)+1.2,z),new Vector3(dx,0,dz));ray.far=far;
  return ray.intersectObjects(scene.children,false)[0];
}
function stopped(x,z,dx,dz,far=80){
  for(let d=0;d<far;d+=.05)if(solid(x+dx*d,z+dz*d))return d;
  return null;
}

test('each Quad court face stops the walker at the drawn brick, not at the mapped outline',()=>{
  // Hall, a station outside the court face, the side it faces, the mapped edge the facade used to miss, and the wing's length.
  const faces=[['Beebe Hall',-204,1,-216.3,-243,-210],['Shafer Hall',-156,-1,-150.15,-247,-213],['Cazenove Hall',-203,1,-212.15,-278.5,-255],['Pomeroy Hall',-165,-1,-157.15,-279.5,-258]];
  for(const [name,x,east,mapped,from,to] of faces){
    let moved=0;
    for(let z=from;z<to;z+=1.5){
      const stop=stopped(x,z,-east,0),wall=drawn(x,z,-east,0,80,[x-east*(stop??0),z]);
      assert.ok(wall&&stop!==null,name+' has a wall and an outline at z '+z);
      assert.ok(Math.abs(wall.distance-stop)<.32,`${name} at z ${z.toFixed(1)}: brick ${wall.distance.toFixed(2)} m, stop ${stop.toFixed(2)} m`);
      moved=Math.max(moved,Math.abs(x-east*stop-mapped));
    }
    assert.ok(moved>.35,name+' outline left the mapped edge for the facade');
  }
});

test('the whole plan of each Quad hall agrees with its collision outline',()=>{
  const limits={'Beebe Hall':[1,4],'Shafer Hall':[0,3],'Cazenove Hall':[3,12],'Pomeroy Hall':[3,12]};
  for(const i of halls){
    const b=geo.buildings[i],xs=b.poly.map(p=>p[0]),zs=b.poly.map(p=>p[1]),own=currentBuildingFootprint(b,i).poly;
    const box=[Math.min(...xs)-9,Math.min(...zs)-9,Math.max(...xs)+9,Math.max(...zs)+9];
    let through=0,short=0,open=0,unguarded=0;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const lo=dx?box[1]:box[0],hi=dx?box[3]:box[2],far=dx?box[2]-box[0]:box[3]-box[1];
      for(let s=lo+.25;s<hi;s+=.5){
        const x=dx?(dx>0?box[0]:box[2]):s,z=dz?(dz>0?box[1]:box[3]):s,stop=stopped(x,z,dx,dz,far);
        const px=x+dx*(stop??far/2),pz=z+dz*(stop??far/2),wall=drawn(x,z,dx,dz,far,[px,pz]);
        // A ray that first meets a neighbouring building says nothing about this hall.
        if(stop!==null&&!contains(own,px+dx*.6,pz+dz*.6)&&!quadBlocks.some(q=>q.hall===b.name&&contains(q.poly,px+dx*.3,pz+dz*.3)))continue;
        if(stop===null){if(wall)unguarded++;continue;}
        if(!wall){open++;continue;}
        if(wall.distance-stop<-.3)through++;
        if(wall.distance-stop>.5)short++;
      }
    }
    // Before the outline followed the drawing these read 98/25 (Beebe), 22/80, 87/61 and 62/85 of some 320 to 430 rays.
    // What remains grazes a wall end on, passes the 0.35 m strip beside an arcade reveal, or meets a flue above the ray.
    assert.equal(open,0,b.name+' has no outline where nothing is drawn');
    assert.equal(unguarded,0,b.name+' has no drawn wall without an outline');
    assert.ok(through<=limits[b.name][0],`${b.name}: ${through} rays reach brick before the outline`);
    assert.ok(short<=limits[b.name][1],`${b.name}: ${short} rays are stopped short of the brick`);
  }
});

test('a walker stands on the floor of every arcade bay, between solid piers and before the recessed rear wall',()=>{
  const outer=x=>-279.6+(x+185.7)*-.019;
  for(const [name,start,end] of [['Cazenove Hall',-212.38,-185.70],['Pomeroy Hall',-185.70,-157.37]]){
    const hall=quadOutline(geo.buildings.find(b=>b.name===name)),span=(end-start)/4;
    assert.equal(hall.holes.length,4);
    for(let i=0;i<4;i++){
      const t=start+(i+.5)*span,edge=start+i*span;
      for(const d of [2.5,.3,-1,-2,-3.3])assert.ok(!solid(t+.019*d,outer(t)+d,.35),`${name} bay ${i} is open ${-d} m in`);
      for(const side of [-1,1])assert.ok(!solid(t+side*(span*.395-.4),outer(t)-2,.35),name+' bay is open beside each reveal');
      assert.ok(solid(t,outer(t)-3.7,.35)&&solid(t,outer(t)-6),name+' rear wall and rooms behind it are closed');
      assert.ok(solid(edge+.3,outer(edge)-1.5,.35),name+' pier is solid');
      const back=drawn(t,outer(t)+3,0,-1,20);
      assert.ok(Math.abs(back.point.z-(outer(t)-3.78))<.2,name+' drawn door or sash on the rear plane is where the bay ends');
      assert.equal(quadFloor(t,outer(t)-2),49.315);
      assert.equal(quadFloor(t,outer(t)+1),null);
      assert.equal(quadFloor(edge,outer(edge)-2),null);
    }
  }
  assert.equal(geo.buildings.filter(b=>quadOutline(b)!==b).length,4);
});

test('Shafer has walls beside both east turrets and the west pavilions of Shafer and Pomeroy are not boxed in',()=>{
  // The extension walls used to stop 2.2 m short of the turrets at x −131.3 … −129.1.
  for(const x of [-131.2,-130.6,-130,-129.4]){
    assert.ok(Math.abs(drawn(x,-190,0,-1,80,[x,-199.6]).point.z+200.1)<.2,'south wall at x '+x);
    assert.ok(Math.abs(drawn(x,-222,0,1,80,[x,-212.7]).point.z+212.2)<.2,'north wall at x '+x);
  }
  // Each pavilion face shows between its turrets where a plain wall stood on the mapped edge.
  for(const [name,z0,z1,mapped,face] of [['Shafer Hall',-207.4,-202.4,-150.05,-145.66],['Pomeroy Hall',-303,-298,-159.6,-155.8]]){
    for(let z=z0;z<=z1;z+=1){
      const hit=drawn(mapped-8,z,1,0,80,[mapped-1,z]);
      assert.ok(Math.abs(hit.point.x-face)<.45,`${name} pavilion face at z ${z}: ${hit.point.x.toFixed(2)}`);
      assert.ok(!solid(mapped+.5,z,.35)&&solid(face+.5,z),name+' can be approached as far as that face');
    }
  }
});

test('the wing ends close against the court facades and the mapped doors sit on the drawn walls',()=>{
  // Rays along each end wall and across each facade end used to pass straight through the corner.
  for(const [x,z,dx,dz,at] of [[-214,-252,0,1,-243.7],[-204,-243,-1,0,-212.48],[-146,-256,0,1,-247.5],[-214.5,-246,0,-1,-254.55],[-203,-255.5,-1,0,-210.43],[-154.5,-249,0,-1,-257.4],[-166,-258.5,1,0,-157.78]]){
    const hit=drawn(x,z,dx,dz,30,dx?[at-dx*.8,z]:[x,at-dz*.8]);
    assert.ok(hit&&Math.abs((dx?hit.point.x:hit.point.z)-at)<.25,`corner wall from ${x},${z}: ${hit&&(dx?hit.point.x:hit.point.z).toFixed(2)}`);
  }
  for(const [id,x] of [['beebe-hall',-212.48],['shafer-hall',-147.61]]){
    const {door,arrival,footprint}=roomBuildingById.get(id);
    assert.equal(door[0],x);
    assert.ok(edgeDistance(currentBuildingFootprint(geo.buildings[footprint],footprint).poly,...door)<.012&&!solid(...arrival,.35));
    assert.ok(Math.abs(drawn(...arrival,Math.sign(door[0]-arrival[0]),0).distance-3.2)<.25,id+' arrival faces drawn brick 3.2 m away');
  }
});
