import {createCelebration} from './hoop-celebration.js';
import * as THREE from './vendor/three.module.min.js';
import {hoopRadius,hoopCourse,createHoopRun,createHoopActivity} from './hoop-activity.js';
export * from './hoop-activity.js';

const paint=colour=>new THREE.MeshLambertMaterial({color:colour,flatShading:true});
const wood=paint(0xb98a4e),tape=paint(0x0f3d8c);
function hoopWheel() {
  const wheel=new THREE.Group();
  const rim=new THREE.Mesh(new THREE.TorusGeometry(hoopRadius,.022,6,36),wood);
  rim.rotation.y=Math.PI/2;rim.castShadow=true;
  // A wrap of blue tape shows the hoop turning.
  const wrap=new THREE.Mesh(new THREE.BoxGeometry(.06,.07,.16),tape);
  wrap.position.y=hoopRadius;
  wheel.add(rim,wrap);
  return wheel;
}
// Two posts and a ribbon across the lane. `posts` lists where they stand.
export function hoopGate(gate,ground,ribbonColour) {
  const group=new THREE.Group(),posts=[],post=paint(0xf3eedc),knob=paint(0x0f3d8c),high=2.5;
  for(const side of [-1,1]) {
    const x=gate.x+gate.dz*gate.half*side,z=gate.z-gate.dx*gate.half*side,y=ground(x,z);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.05,.065,high,8),post);
    pole.position.set(x,y+high/2,z);pole.castShadow=true;
    const top=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),knob);
    top.position.set(x,y+high+.06,z);
    group.add(pole,top);posts.push([x,y,z]);
  }
  const [a,b]=posts,ribbon=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(b[0]-a[0],b[2]-a[2]),.16,.02),paint(ribbonColour));
  ribbon.position.set((a[0]+b[0])/2,Math.max(a[1],b[1])+high-.22,(a[2]+b[2])/2);
  ribbon.rotation.y=Math.atan2(a[2]-b[2],b[0]-a[0]);
  group.add(ribbon);
  return {group,posts};
}

export function createHoopRolling({container,promptHost,geo,game,world,onStart}) {
  const course=hoopCourse(geo);
  if(!course)return null;
  const run=createHoopRun(course),ground=world.groundHeight;
  const props=new THREE.Group();world.scene.add(props);
  const startGate=hoopGate(course.start,ground,0x0f3d8c),finishGate=hoopGate(course.finish,ground,0xd9a520);
  // Spare hoops lean on a start post until one is taken.
  const spare=new THREE.Group(),[sx,sy,sz]=startGate.posts[1];
  for(const angle of [.2,.36]) {
    const tilt=new THREE.Group(),resting=hoopWheel();
    resting.position.y=hoopRadius;tilt.add(resting);
    tilt.position.set(2*hoopRadius*Math.sin(angle)+.09,0,angle*.3-.08);tilt.rotation.z=angle;
    spare.add(tilt);
  }
  // The spare hoops stand on the outer side of the post, facing along the lane.
  spare.position.set(sx,sy,sz);spare.rotation.y=Math.atan2(course.start.dx,course.start.dz);
  props.add(startGate.group,finishGate.group,spare);
  // The rolling hoop: placed on the ground, leaned about its line of travel, then spun.
  const rolling=new THREE.Group(),lean=new THREE.Group(),wheel=hoopWheel();
  wheel.position.y=hoopRadius;lean.add(wheel);rolling.add(lean);rolling.visible=false;
  const stick=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,1,6),wood);
  stick.visible=false;
  props.add(rolling,stick);
  const shot=course.splash?createCelebration({scene:world.scene,camera:world.camera,course,ground,
    surfaceAt:(x,z)=>world.waterSample?.(x,z)?.surface??ground(x,z)}):null;

  const from=new THREE.Vector3(),to=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  function draw(state,dt,calm) {
    shot?.atGate(state,run,dt,calm);
    const {phase,hoop}=run,held=phase!=='idle'&&phase!=='done';
    spare.visible=!held;rolling.visible=held;
    if(held) {
      rolling.position.set(hoop.x,ground(hoop.x,hoop.z),hoop.z);
      rolling.rotation.y=hoop.heading;lean.rotation.z=hoop.lean;wheel.rotation.x=hoop.spin;
    }
    stick.visible=held&&phase!=='down';
    if(stick.visible) {
      const fx=Math.sin(state.facing),fz=Math.cos(state.facing);
      from.set(state.x+fx*.22-fz*.3,state.y+.98,state.z+fz*.22+fx*.3);
      to.set(hoop.x-Math.sin(hoop.heading)*hoopRadius*.75,rolling.position.y+hoopRadius*1.6,hoop.z-Math.cos(hoop.heading)*hoopRadius*.75);
      stick.position.copy(from).add(to).multiplyScalar(.5);
      stick.scale.y=from.distanceTo(to);
      stick.quaternion.setFromUnitVectors(up,to.sub(from).normalize());
    }
  }
  return createHoopActivity({container,promptHost,course,run,game,onStart,visuals:{
    draw,toStart:(x,z,yaw)=>game.teleport(x,z,yaw,.2),
    shot,
    restoreCamera:()=>game.setCamera(game.cameraMode,{persist:false}),
    dispose(){
      shot?.dispose();props.removeFromParent();
      const materials=new Set();
      props.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material);}});
      for(const material of materials)material.dispose();
    }
  }});
}
