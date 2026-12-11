import assert from 'node:assert/strict';
import test from 'node:test';
import {Batch,contains,edgeDistance} from '../dist/landscape-kit.js';
import {geo} from '../dist/map-data.js';
import {currentBuildingFootprint} from '../dist/kao-site.js';
import {addHazardQuad} from '../dist/quad-exteriors.js';
import {arcade,arcadeBackings,arcadeBackingDepth,arcadeCeiling,arcadeGate,arcadePiers,arcadePoint,arcadeRear,nearbyArcadeDoor,arcadeDoorDestination,cant,flat,pavilions,quadBlocks,quadFloor,quadOutline} from '../dist/quad-plan.js';
import {roomBuildingById} from '../dist/room-buildings.js';
import {sampleGrid} from '../dist/swimming.js';
import {Group,Raycaster,Vector3} from '../dist/vendor/three.module.min.js';

// The same union world.js walks against: present outlines, less their holes, plus the Quad's turrets and flues.
const halls=[40,41,39,42],ground=(x,z)=>sampleGrid(geo.dem,x,z);
const solids=geo.buildings.map(currentBuildingFootprint).concat(quadBlocks,arcadePiers,arcadeBackings).filter(b=>b.poly.some(p=>p[0]>-262&&p[0]<-105&&p[1]>-320&&p[1]<-182));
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
  // Third figure: rays that meet a drawing no outline guards. Shafer's two both meet one column of sash drawn
  // astride the south-west corner (x -148.45 to -147.35 at z -247.6, outline corner at x -147.61). The rays ran
  // below its sills until the survey raised the court by 1.7 m; the sash, not the ground, is what is wrong.
  const limits={'Beebe Hall':[1,2,0],'Shafer Hall':[0,0,2],'Cazenove Hall':[5,12,0],'Pomeroy Hall':[3,12,0]};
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
        if(stop!==null&&!contains(own,px+dx*.6,pz+dz*.6)&&![...quadBlocks,...arcadePiers].some(q=>q.hall===b.name&&contains(q.poly,px+dx*.3,pz+dz*.3)))continue;
        // A ray that runs along a face can meet a sash standing a few centimetres proud of it;
        // the walker's own 0.35 m keeps them off that, so only a wall clear of every outline counts.
        if(stop===null){if(wall&&!solid(wall.point.x,wall.point.z,.35))unguarded++;continue;}
        if(!wall){open++;continue;}
        if(wall.distance-stop<-.3)through++;
        if(wall.distance-stop>.5)short++;
      }
    }
    // Before the outline followed the drawing these read 98/25 (Beebe), 22/80, 87/61 and 62/85 of some 320 to 430 rays.
    // What remains grazes a wall end on or passes the 0.35 m strip beside an arcade reveal.
    // On the 2 m survey the waist-height ray at one more Beebe station passes a wall end (2 short, 1 before).
    // The surveyed court also puts waist height on the north halls' sill line (50.07 m), so two more rays
    // graze a projecting sill end on at Cazenove (5 through, 3 before).
    assert.equal(open,0,b.name+' has no outline where nothing is drawn');
    assert.ok(unguarded<=limits[b.name][2],`${b.name}: ${unguarded} rays meet a drawn wall without an outline`);
    assert.ok(through<=limits[b.name][0],`${b.name}: ${through} rays reach brick before the outline`);
    assert.ok(short<=limits[b.name][1],`${b.name}: ${short} rays are stopped short of the brick`);
  }
});

test('all sixteen lawn arches, eight each side of the tower, enter the covered Quad gallery, with a clear walk along its length',()=>{
  const openLine=(a,b)=>{
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
    assert.equal(drawn(...a,dx,dz,length),undefined,`wall between ${a} and ${b}`);
    for(let step=0;step<=length;step+=.1)assert.ok(!solid(a[0]+dx*step,a[1]+dz*step,.35),`blocked ${step} m from ${a}`);
  };
  for(const front of [1,-1]){
    const {first:start,span,n}=arcade(front);
    assert.equal(n,8,'the MHC area form counts eight arched bays each side of the tower');
    for(let i=0;i<n;i++){
      const t=start+(i+.5)*span,a=arcadePoint(t,2),b=arcadePoint(t,-2.4);
      openLine(a,b);openLine(b,a);
      assert.ok(Math.abs(quadFloor(...b,ground)-(ground(...b)+.025))<1e-8);
      assert.equal(quadFloor(...a,ground),null);
      const backing=arcadePoint(t,arcadeBackingDepth),dist=Math.hypot(backing[0]-a[0],backing[1]-a[1]);
      const dx=(backing[0]-a[0])/dist,dz=(backing[1]-a[1])/dist;
      const wall=drawn(...a,dx,dz,dist+.1),collision=stopped(...a,dx,dz,dist+.1);
      if(!(front>0&&i===0||front<0&&i===n-1)){
        assert.ok(wall&&Math.abs(wall.distance-dist)<.12,'the lawn opening ends at the inset wall');
        assert.ok(collision!==null&&Math.abs(collision-dist)<.08,'the inset wall stops the walker at the drawn face');
      }
      const pier=arcadePoint(start+(i+.05)*span,-.25);
      assert.ok(solid(...pier,.35),'the lawn-side stone pier stops the walker');
    }
  }
  for(const d of [-1.4,-2.4,-3.1]){
    const a=arcadePoint(-209,d),b=arcadePoint(-161,d);
    openLine(a,b);openLine(b,a);
  }
  assert.equal(geo.buildings.filter(b=>quadOutline(b)!==b).length,4);
});

test('the street door has two accessible faces and no walk-through tunnel',async()=>{
  const {campusCollision}=await import('../dist/world.js'),rules=campusCollision(ground);
  const {passageCenter,passageHalf}=arcadeGate;
  for(const [side,depth] of [['street',-2.6],['quad',-15.2]]){
    const point=arcadePoint(passageCenter,depth);
    assert.equal(nearbyArcadeDoor(...point),side);
    const destination=arcadeDoorDestination(side).point;
    assert.ok(rules.canTraverse(...destination,rules.hAt(...destination)));
  }
  assert.ok(rules.solid(...arcadePoint(passageCenter,-8)),'no invented tunnel');
  for(const t of [passageCenter-passageHalf-.15,passageCenter+passageHalf+.15,-201,-167])
    assert.ok(rules.solid(...arcadePoint(t,arcadeRear+.12)),'street wings remain solid');
});

test('the arcade deck supports a player above its open passage',async()=>{
  const {campusCollision}=await import('../dist/world.js'),{createParkour}=await import('../dist/parkour.js');
  const rules=campusCollision(ground),parkour=createParkour({geo:rules.walkingGeo,groundHeight:rules.hAt,canTraverse:rules.canTraverse,passageAt:rules.passageAt});
  const [x,z]=arcadePoint(-192,-2),floor=rules.hAt(x,z);
  assert.ok(parkour.canOccupy(x,z,floor));
  assert.equal(parkour.support(x,z,floor),floor);
  assert.ok(!parkour.canOccupy(x,z,arcadeCeiling-1));
  assert.equal(parkour.support(x,z,arcadeCeiling+.10),53.51);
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
      // The Shafer living-room bay occupies only the first storey.
      ray.set(new Vector3(mapped-8,54,z),new Vector3(1,0,0));ray.far=80;
      const hit=ray.intersectObjects(scene.children,false)[0];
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
  for(const [id,x] of [['beebe-hall',-212.48],['shafer-hall',-147.50]]){
    const {door,arrival,footprint}=roomBuildingById.get(id);
    assert.equal(door[0],x);
    assert.ok(edgeDistance(currentBuildingFootprint(geo.buildings[footprint],footprint).poly,...door)<(id==='shafer-hall'?.12:.012)&&!solid(...arrival,.35));
    assert.ok(Math.abs(drawn(...arrival,Math.sign(door[0]-arrival[0]),0).distance-3.2)<.25,id+' arrival faces drawn brick 3.2 m away');
  }
});

test('no drawn wall covers a turret face: from open ground three metres off its axis, every shaft is the first thing met',()=>{
  // The full-length facade ran on to each door turret's centre and hid the canted face beside the door behind flush brick.
  // A fin of wall 66 m high also stood before Beebe's road turret, and Shafer's extension wall crossed its north-east one.
  const open={};
  for(const [hall,{centers}] of Object.entries(pavilions))centers.forEach(([x,z],j)=>{
    open[hall+' '+j]=0;
    for(let k=0;k<72;k++){
      const dx=Math.cos(k*Math.PI/36),dz=Math.sin(k*Math.PI/36),sx=x+3*dx,sz=z+3*dz;
      if(solid(sx,sz,.35))continue;
      open[hall+' '+j]++;
      for(const y of [50.6,54,57.5,61]){
        if(y>=arcadeCeiling&&quadFloor(sx,sz,ground)!==null)continue;
        ray.set(new Vector3(sx,y,sz),new Vector3(-dx,0,-dz));ray.far=3;
        const hit=ray.intersectObjects(scene.children,false)[0];
        assert.ok(hit&&hit.distance>3-2.12-.13&&hit.distance<3-flat+.03,`${hall} turret ${j} from ${k*5}° at ${y} m: ${hit?hit.distance.toFixed(2)+' m to '+hit.object.name:'nothing'}`);
      }
    }
  });
  // The only change in the open arcs is four stations on each Shafer west
  // turret falling inside the deliberate first-storey bay and its clearance.
  assert.deepEqual(open,{'Beebe Hall 0':0,'Beebe Hall 1':23,'Beebe Hall 2':49,'Beebe Hall 3':28,'Shafer Hall 0':23,'Shafer Hall 1':17,'Shafer Hall 2':34,'Shafer Hall 3':48,
    'Cazenove Hall 0':31,'Cazenove Hall 1':51,'Cazenove Hall 2':14,'Cazenove Hall 3':0,'Pomeroy Hall 0':52,'Pomeroy Hall 1':32,'Pomeroy Hall 2':12,'Pomeroy Hall 3':23});
  // Standing before each Quad door, the whole canted face beside it is in view, quoin edge to quoin edge.
  for(const [name,side] of [['Beebe Hall',1],['Shafer Hall',-1]]){
    const {centers,door}=pavilions[name],[x,z]=centers[side>0?1:0],eye=[x+side*(1.74+8.98),door];
    assert.ok(!solid(...eye,.35));
    for(const t of [.06,.5,.94])for(const y of [50.6,54,57.5]){
      const to=[x+side*(cant+t*(flat-cant)),z-flat+t*(flat-cant)],d=Math.hypot(to[0]-eye[0],to[1]-eye[1]);
      ray.set(new Vector3(eye[0],y,eye[1]),new Vector3((to[0]-eye[0])/d,0,(to[1]-eye[1])/d));ray.far=d+1;
      const hit=ray.intersectObjects(scene.children,false)[0];
      assert.ok(hit&&Math.abs(hit.distance-d)<.2,`${name} door turret, ${t} along its canted face at ${y} m: ${hit&&(hit.distance-d).toFixed(2)}`);
    }
  }
  // Both returns are drawn where the outline turns: facade end to turret corner.
  for(const [x,z,dx,at] of [[-205,-209.5,-1,-212.91],[-155,-212.3,1,-147.25]]){
    const hit=drawn(x,z,dx,0,20,[at-dx*.8,z]),stop=stopped(x,z,dx,0,20);
    assert.ok(Math.abs(hit.point.x-at)<.12&&Math.abs(hit.distance-stop)<.12,`return at z ${z}: brick ${hit.point.x.toFixed(2)}, stop ${stop.toFixed(2)}`);
  }
});
