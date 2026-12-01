import * as T from './vendor/three.module.min.js';
import {geo} from './map-data.js';
import {Grid, extent, contains} from './landscape-kit.js';

const reach=62, grip=1.52;
const clamp=T.MathUtils.clamp;
const aimRays = [[0,0],[-.5,0],[.5,0],[0,.5],[0,-.5],[-1,0],[1,0],[0,1],[0,-1],
  [-.75,.75],[.75,.75],[-.75,-.75],[.75,-.75],[-1,1],[1,1],[-1,-1],[1,-1]];

function anchorIndex(world) {
  const surfaces=new Grid(32), crowns=new Grid(32);
  function addSurface(poly,holes,top,base,building) {
    if(poly.length<3)return;
    const box=extent(poly);
    surfaces.add({poly,holes,top,base,box,building,rings:[poly,...holes]},
      [box[0]-reach,box[1]-reach,box[2]+reach,box[3]+reach]);
  }
  function addCrown(x,y,z) {
    crowns.add(new T.Vector3(x,y,z),[x-reach,z-reach,x+reach,z+reach]);
  }
  for(const b of (world.geo??geo).buildings) {
    const poly=b.poly;
    if(poly.length<3)continue;
    const box=extent(poly), small=(box[2]-box[0])*(box[3]-box[1])<140;
    const ring=poly.filter((p,i)=>!i||p[0]!==poly[0][0]||p[1]!==poly[0][1]);
    const ground=ring.map(p=>world.groundHeight(...p));
    const base=Math.min(...ground)-.3, floor=ground.reduce((a,h)=>a+h,0)/ground.length;
    const top=floor+Math.max(3.8,Number(b.height)||(small?5:11));
    addSurface(ring,b.holes??[],top,base,b);
    for(const part of b.volumes??[]) {
      const upper=part.roofY??(floor+part.height);
      if(upper>top+.1)addSurface(part.poly,[],upper,top,b);
    }
  }
  const tower=world.scene.getObjectByName('Galen Stone Tower');
  if(tower) {
    tower.updateWorldMatrix(true,false);
    const poly=[[-4.82,-4.82],[4.82,-4.82],[4.82,4.82],[-4.82,4.82]].map(([x,z])=>{
      const p=tower.localToWorld(new T.Vector3(x,0,z));return [p.x,p.z];
    });
    addSurface(poly,[],tower.position.y+49.65,tower.position.y);
    for(const x of [-4.22,4.22]) for(const z of [-4.22,4.22]) {
      const p=tower.localToWorld(new T.Vector3(x,54.8,z));addCrown(p.x,p.y,p.z);
    }
  }
  for(const [x,y,z] of world.treeTops??[])addCrown(x,y,z);

  // Test the facade and roof polygons in the local grid, keeping only the
  // nearest hit. Courtyard rings have open centers and solid inner facades.
  function rayHit(from,dir,limit,nearby,out) {
    let best=limit;
    const endX=from.x+dir.x*limit,endZ=from.z+dir.z*limit;
    const minX=Math.min(from.x,endX),maxX=Math.max(from.x,endX);
    const minZ=Math.min(from.z,endZ),maxZ=Math.max(from.z,endZ);
    for(const s of nearby) {
      if(s.building&&world.buildingPresent?.(s.building)===false)continue;
      if(maxX<s.box[0]||minX>s.box[2]||maxZ<s.box[1]||minZ>s.box[3])continue;
      const roofT=(s.top-from.y)/dir.y;
      if(roofT>.05 && roofT<best) {
        const x=from.x+dir.x*roofT,z=from.z+dir.z*roofT;
        if(contains(s.poly,x,z)&&!s.holes.some(h=>contains(h,x,z)))best=roofT;
      }
      for(const ring of s.rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const a=ring[j],b=ring[i],dx=b[0]-a[0],dz=b[1]-a[1];
        const det=dir.x*dz-dir.z*dx;
        if(Math.abs(det)<1e-8)continue;
        const ax=a[0]-from.x,az=a[1]-from.z;
        const t=(ax*dz-az*dx)/det;
        if(t<=.05||t>=best)continue;
        const u=(ax*dir.z-az*dir.x)/det,y=from.y+dir.y*t;
        if(u>=0&&u<=1&&y>=s.base&&y<=s.top)best=t;
      }
    }
    if(best===limit)return false;
    out.copy(from).addScaledVector(dir,best);return true;
  }
  const ray=new T.Vector3(),hit=new T.Vector3(),projected=new T.Vector3(),blocked=new T.Vector3();
  function clearGround(from,to) {
    const steps=Math.ceil(from.distanceTo(to)/1.4);
    for(let i=1;i<steps;i++){
      const t=i/steps,x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t;
      if(from.y+(to.y-from.y)*t<world.groundHeight(x,z)+.035)return false;
    }
    return true;
  }
  return function pick(origin,camera,width,height) {
    camera.updateMatrixWorld();
    const zx=Math.max(.34,180/Math.max(1,width)),zy=Math.max(.30,140/Math.max(1,height));
    const nearby=surfaces.at(origin.x,origin.z), candidates=[];
    function consider(p) {
      projected.copy(p).project(camera);
      const u=projected.x/zx,v=projected.y/zy;
      if(projected.z<-1||projected.z>=1||Math.abs(u)>1.001||Math.abs(v)>1.001)return;
      const dx=p.x-origin.x,dy=p.y-origin.y,dz=p.z-origin.z;
      const horizontal=Math.hypot(dx,dz),distance=Math.hypot(horizontal,dy);
      if(distance<6||distance>reach||horizontal<3)return;
      const elevation=Math.atan2(dy,horizontal);
      const tall=elevation>.22 && p.y-world.groundHeight(p.x,p.z)>=8;
      const score=-Math.abs(u)*1.4-Math.abs(distance-26)/28+Math.min(dy,40)*.012+
        (tall?-Math.abs(elevation-.8)*1.1:-.7-Math.abs(v)*.4-Math.max(0,distance-35)/20);
      candidates.push({point:p.clone(),mode:tall?'swing':'zip',score,distance});
    }
    const cam=camera.position,rayLength=reach+cam.distanceTo(origin)+1;
    for(const [u,v] of aimRays) {
      ray.set(u*zx,v*zy,.5).unproject(camera).sub(cam).normalize();
      if(rayHit(cam,ray,rayLength,nearby,hit))consider(hit);
    }
    for(const crown of crowns.at(origin.x,origin.z))consider(crown);
    candidates.sort((a,b)=>b.score-a.score);
    for(const c of candidates) {
      const p=c.point;
      ray.subVectors(p,origin).normalize();
      if(rayHit(origin,ray,c.distance-.18,nearby,blocked))continue;
      ray.subVectors(p,cam);
      const d=ray.length();
      if(rayHit(cam,ray.divideScalar(d),d-.18,nearby,blocked))continue;
      if(clearGround(origin,p)&&clearGround(cam,p))return c;
    }
    return null;
  };
}

export function createWebSwing(world) {
  const pick=anchorIndex(world);
  const canOccupy=world.canWalkAt ?? world.canWalk;
  const support=world.supportHeight ?? world.groundHeight;
  const lineGeometry=new T.BufferGeometry();
  const linePoints=new T.BufferAttribute(new Float32Array(13*3),3).setUsage(T.DynamicDrawUsage);
  lineGeometry.setAttribute('position',linePoints);
  const rope=new T.Line(lineGeometry,new T.LineBasicMaterial({color:'#fff6de',transparent:true,opacity:.94,depthWrite:false}));
  rope.name='Swinging web'; rope.visible=false; rope.frustumCulled=false; world.scene.add(rope);
  const hand=new T.Vector3(),radial=new T.Vector3(),next=new T.Vector3(),launch=new T.Vector3();
  let anchor=null,mode=null,length=0,shortest=0,age=0,flight=0,flightDuration=0,cooldown=0;
  function drop() {anchor=null;mode=null;rope.visible=false;}
  function aim(pos) {
    hand.copy(pos);hand.y+=grip;
    const canvas=world.renderer.domElement;
    return pick(hand,world.camera,canvas.clientWidth,canvas.clientHeight);
  }
  function begin(pos,velocity) {
    if(anchor) return true;
    if(cooldown>0)return false;
    const target=aim(pos);
    if(!target){cooldown=.1;return false;}
    anchor=target.point;mode=target.mode;cooldown=1;flight=0;age=0;
    length=anchor.distanceTo(hand);
    if(mode==='zip')return true;
    launch.set(anchor.x-pos.x,0,anchor.z-pos.z).normalize();
    shortest=clamp(anchor.y-world.groundHeight(anchor.x,anchor.z)-grip-3.5,4,length);
    velocity.addScaledVector(launch,6);
    if(pos.y<support(pos.x,pos.z,pos.y)+.35) velocity.y=Math.max(velocity.y,8.5);
    return true;
  }
  function release(velocity,jump=false) {
    if(!anchor) return false;
    drop();
    if(jump) velocity.y=Math.max(0,velocity.y)+6.8;
    return true;
  }
  function step(pos,velocity,dt,steerX=0,steerZ=0) {
    if(!anchor) return false;
    if(mode==='zip'){
      age+=dt;
      velocity.multiplyScalar(Math.exp(-6*dt));
      if(age>=.16){
        // Give the feet a ballistic trajectory to the surface. The line releases
        // at the yank and ordinary movement collision remains in charge of flight.
        next.subVectors(anchor,pos);next.y+=.3;
        flightDuration=flight=clamp(next.length()/40,.22,1.6);
        velocity.copy(next).divideScalar(flight);velocity.y+=9*flight;
        drop();return false;
      }
      return true;
    }
    const frame=clamp(dt,0,.15), steps=Math.max(1,Math.ceil(frame*100)), h=frame/steps;
    if(!h) return true;
    for(let i=0;i<steps;i++) {
      age+=h;
      length=Math.max(shortest,length-h*15);
      velocity.x+=(launch.x*6.4+steerX*15-velocity.x*.20)*h;
      velocity.z+=(launch.z*6.4+steerZ*15-velocity.z*.20)*h;
      velocity.y-=18*h;
      velocity.clampLength(0,35);
      next.copy(pos).addScaledVector(velocity,h);
      radial.copy(next).sub(anchor); radial.y+=grip;
      const distance=radial.length();
      if(distance>length) {
        radial.multiplyScalar(1/distance);
        next.addScaledVector(radial,length-distance);
        // Feed the constrained displacement back into velocity for a continuous release.
        velocity.subVectors(next,pos).divideScalar(h);
      }
      if(!canOccupy(next.x,next.z,next.y)) {
        // Keep the last free position. Only retain motion along a free tangent.
        const xFree=canOccupy(next.x,pos.z,next.y), zFree=canOccupy(pos.x,next.z,next.y);
        if(!xFree) velocity.x=0;
        if(!zFree) velocity.z=0;
        if(xFree && zFree) {
          if(Math.abs(velocity.x)<Math.abs(velocity.z)) velocity.x=0;
          else velocity.z=0;
        }
        drop(); return false;
      }
      const ground=support(next.x,next.z,Math.max(next.y,pos.y));
      if(next.y<=ground) {
        pos.set(next.x,ground,next.z); velocity.y=Math.max(velocity.y,0);
        drop(); return false;
      }
      pos.copy(next);
    }
    return true;
  }
  function render(handPosition) {
    rope.visible=Boolean(anchor);
    if(!anchor) return;
    const progress=Math.min(1,.15+age*7.8), sag=Math.min(.45,.02*length)*Math.exp(-age*5);
    for(let i=0;i<linePoints.count;i++) {
      const t=i/(linePoints.count-1)*progress, arc=Math.sin(t*Math.PI);
      linePoints.setXYZ(i,handPosition.x+(anchor.x-handPosition.x)*t,
        handPosition.y+(anchor.y-handPosition.y)*t-sag*arc,
        handPosition.z+(anchor.z-handPosition.z)*t+.16*arc*Math.sin(t*14-age*20)*Math.exp(-age*7));
    }
    linePoints.needsUpdate=true;
  }
  function moveFlight(pos,velocity,dt){
    const steps=Math.max(1,Math.ceil(Math.hypot(velocity.x,velocity.z)*dt/.25));
    const dx=velocity.x*dt/steps,dz=velocity.z*dt/steps;
    for(let i=1;i<=steps;i++){
      const y=pos.y+velocity.y*dt*i/steps;
      if(!canOccupy(pos.x+dx,pos.z+dz,y)){flight=0;break;}
      pos.x+=dx;pos.z+=dz;
    }
  }
  function dispose(){ drop(); rope.removeFromParent(); lineGeometry.dispose(); rope.material.dispose(); }
  return {aim,begin,step,release,render,dispose,moveFlight,
    advance(dt){cooldown=Math.max(0,cooldown-dt);flight=Math.max(0,flight-dt);},
    reset(){drop();cooldown=0;flight=0;},
    get flying(){return flight>0;},get progress(){return flightDuration?1-flight/flightDuration:0;},
    get cooling(){return cooldown>0;},get mode(){return mode;},
    get active(){return Boolean(anchor);},get anchor(){return anchor;}};
}

export function createWebAimHUD(swing,camera,canvas) {
  const zone=document.getElementById?.('webZone'),mark=document.getElementById?.('webMark');
  const lastEye=new T.Vector3(),lastOrientation=new T.Quaternion(),lastPlayer=new T.Vector3(),screen=new T.Vector3();
  let previous=null,lastTime=-Infinity,lastLens=0,lastSize=0;
  function hide(){
    if(zone)zone.hidden=true;
    if(mark)mark.hidden=true;
    previous=null;lastTime=-Infinity;
  }
  function update(enabled,pos,time){
    if(!zone||!mark)return;
    if(!enabled){if(!zone.hidden)hide();return;}
    zone.hidden=false;
    if(!swing.active && time-lastTime>=.12){
      const size=canvas.clientWidth+canvas.clientHeight*65536;
      const changed=lastTime===-Infinity || lastEye.distanceToSquared(camera.position)>.0025 ||
        lastOrientation.angleTo(camera.quaternion)>.002 || lastPlayer.distanceToSquared(pos)>.0025 ||
        lastLens!==camera.fov || size!==lastSize;
      if(changed){
        previous=swing.aim(pos);
        lastEye.copy(camera.position);lastOrientation.copy(camera.quaternion);lastPlayer.copy(pos);
        lastLens=camera.fov;lastSize=size;
      }
      lastTime=time;
    }
    const point=swing.anchor??previous?.point,mode=swing.mode??previous?.mode;
    zone.dataset.cooling=String(!swing.active&&swing.cooling);
    zone.dataset.armed=String(Boolean(point)&&!swing.cooling);
    if(!point){mark.hidden=true;return;}
    camera.updateMatrixWorld();screen.copy(point).project(camera);
    mark.hidden=screen.z< -1||screen.z>=1||Math.abs(screen.x)>1||Math.abs(screen.y)>1;
    if(!mark.hidden){
      mark.dataset.mode=mode;
      mark.style.left=(50+screen.x*50)+'%';mark.style.top=(50-screen.y*50)+'%';
    }
  }
  return {hide,update};
}
