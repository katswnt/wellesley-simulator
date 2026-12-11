import * as THREE from './vendor/three.module.min.js';

// An upright step-through with a wicker basket, cream mudguards and a chain case.
// Forward is +Z and the origin sits on the ground midway between the tyres.
const clamp=THREE.MathUtils.clamp;
const ease=(rate,dt)=>1-Math.exp(-rate*dt);
const wheelRadius=.31,rearZ=-.5,frontZ=.52,headZ=.4;
export const cycleFit={
  seat:{y:.9,z:-.2},bracket:{y:.27,z:-.04},crank:.16,pedal:.13,grip:{x:.25,y:1.0,z:.17}
};
const up=new THREE.Vector3(0,1,0),span=new THREE.Vector3();

function paint(colour){return new THREE.MeshLambertMaterial({color:colour,flatShading:true});}
function add(parent,geometry,material,x=0,y=0,z=0){
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;
}
function rod(parent,material,from,to,radius=.016){
  span.set(to[0]-from[0],to[1]-from[1],to[2]-from[2]);
  const mesh=add(parent,new THREE.CylinderGeometry(radius,radius,span.length(),6),material,
    (from[0]+to[0])/2,(from[1]+to[1])/2,(from[2]+to[2])/2);
  mesh.quaternion.setFromUnitVectors(up,span.normalize());return mesh;
}
function wheel(parent,z,tyre,steel){
  const turning=new THREE.Group();turning.position.set(0,wheelRadius,z);parent.add(turning);
  add(turning,new THREE.TorusGeometry(wheelRadius-.026,.026,6,20),tyre).rotation.y=Math.PI/2;
  for(let i=0;i<4;i++)add(turning,new THREE.BoxGeometry(.008,(wheelRadius-.04)*2,.008),steel).rotation.x=i*Math.PI/4;
  add(turning,new THREE.CylinderGeometry(.028,.028,.09,8),steel).rotation.z=Math.PI/2;
  return turning;
}
function mudguard(parent,z,start,material){
  const arc=new THREE.Group();arc.position.set(0,wheelRadius,z);arc.rotation.x=start;parent.add(arc);
  const guard=add(arc,new THREE.TorusGeometry(wheelRadius+.03,.02,4,10,Math.PI*.78),material);
  guard.rotation.y=Math.PI/2;guard.scale.z=2.1;
}

export function createCycle({ground=()=>0,spotFree=()=>true}={}){
  const root=new THREE.Group();root.name='Explorer bicycle';root.rotation.order='YXZ';root.visible=false;
  const enamel=paint('#2c7a7b'),cream=paint('#efe6cf'),tyre=paint('#23252b'),steel=paint('#a9adb3');
  const leather=paint('#6d4126'),straw=paint('#c9a66b');
  const materials=[enamel,cream,tyre,steel,leather,straw];
  const {seat,bracket}=cycleFit;
  const bb=[0,bracket.y,bracket.z],rearAxle=[0,wheelRadius,rearZ],saddleTop=[0,.85,-.2];
  // Two low tubes leave the frame open to step through.
  rod(root,enamel,[0,.67,.4],bb,.021);rod(root,enamel,[0,.8,.385],[0,.46,-.09],.017);
  rod(root,enamel,bb,saddleTop,.02);
  for(const x of [-.05,.05]){
    rod(root,enamel,[x,bb[1],bb[2]],[x,wheelRadius,rearZ],.013);
    rod(root,enamel,[x*.4,.64,-.14],[x,wheelRadius,rearZ],.012);
    rod(root,steel,[x*1.6,.63,-.56],[x,wheelRadius,rearZ],.008);
  }
  add(root,new THREE.BoxGeometry(.17,.05,.27),leather,0,.875,-.21);
  add(root,new THREE.BoxGeometry(.15,.018,.36),steel,0,.64,-.55);
  add(root,new THREE.BoxGeometry(.014,.1,.5),cream,-.07,.3,-.27);
  add(root,new THREE.CylinderGeometry(.09,.09,.016,12),cream,-.07,bb[1],bb[2]).rotation.z=Math.PI/2;
  mudguard(root,rearZ,-.3,cream);
  const stand=rod(root,steel,[.03,.3,-.3],[.17,.01,-.36],.01);
  const back=wheel(root,rearZ,tyre,steel);
  const cranks=new THREE.Group();cranks.position.set(...bb);root.add(cranks);
  add(cranks,new THREE.CylinderGeometry(.014,.014,.2,6),steel).rotation.z=Math.PI/2;
  const pedals=[1,-1].map(side=>{
    add(cranks,new THREE.BoxGeometry(.016,cycleFit.crank,.022),steel,side*.095,side*cycleFit.crank/2,0);
    return add(cranks,new THREE.BoxGeometry(.09,.022,.07),tyre,side*cycleFit.pedal,side*cycleFit.crank,0);
  });
  // Fork, handlebar, basket and front wheel turn together about the head tube.
  const front=new THREE.Group();front.position.set(0,0,headZ);root.add(front);
  rod(front,enamel,[0,.62,.01],[0,.98,-.045],.022);
  for(const x of [-.05,.05]){
    rod(front,enamel,[x,.64,.01],[x,wheelRadius,frontZ-headZ],.013);
    rod(front,steel,[x*1.4,.74,.2],[x,wheelRadius,frontZ-headZ],.008);
  }
  rod(front,steel,[-.2,1,-.08],[.2,1,-.08],.013);
  for(const side of [-1,1]){
    rod(front,steel,[side*.2,1,-.08],[side*cycleFit.grip.x,1,-.16],.013);
    rod(front,leather,[side*cycleFit.grip.x,1,-.16],[side*cycleFit.grip.x,1,-.29],.019);
  }
  const basket=new THREE.Group();basket.position.set(0,.74,.21);front.add(basket);
  add(basket,new THREE.BoxGeometry(.34,.02,.24),straw,0,.01,0);
  for(const z of [-.12,.12])add(basket,new THREE.BoxGeometry(.36,.2,.02),straw,0,.11,z);
  for(const x of [-.17,.17])add(basket,new THREE.BoxGeometry(.02,.2,.24),straw,x,.11,0);
  mudguard(front,frontZ-headZ,-.55,cream);
  const lead=wheel(front,frontZ-headZ,tyre,steel);

  let heading=0,speed=0,bar=0,spin=0,turn=0,rise=0,aloft=false,slope=0,parked=true,used=false;
  function show(){
    root.rotation.set(-slope,heading,parked?.13:-clamp(bar*speed*.11,-.36,.36));
    front.rotation.y=parked?.5:bar;
    back.rotation.x=lead.rotation.x=spin;cranks.rotation.x=turn;
    for(const pedal of pedals)pedal.rotation.x=-turn;
    stand.visible=parked;
  }
  // Rolls the bicycle for one frame, moving pos in place.
  // top, if given, is the pace's top speed; otherwise sprint chooses between the two old gears.
  function roll(dt,pos,{forward=false,back:brake=false,steer=0,sprint=false,top=sprint?10.6:6.9}={}){
    if(brake)speed=speed>.05?Math.max(0,speed-11*dt):Math.max(-1.7,speed-2.6*dt);
    else if(forward)speed=speed<top?Math.min(top,speed+5.4*dt):Math.max(top,speed-3.5*dt);
    else{
      speed-=Math.sign(speed)*Math.min(Math.abs(speed),(.5+.22*Math.abs(speed))*dt);
    }
    bar+=(clamp(steer,-1,1)*.5-bar)*ease(9,dt);
    if(Math.abs(bar)<1e-4)bar=0;
    heading+=bar*clamp(speed/2.2,-1,1)*3.6/(1+Math.abs(speed)*.07)*dt;
    const x=pos.x+Math.sin(heading)*speed*dt,z=pos.z+Math.cos(heading)*speed*dt;
    if(spotFree(x,z)){pos.x=x;pos.z=z;}else speed=0;
    const floor=ground(pos.x,pos.z,pos.y);
    if(!aloft&&pos.y-floor>.34){aloft=true;rise=0;}
    if(aloft){
      rise-=18*dt;pos.y+=rise*dt;
      if(pos.y<=floor){pos.y=floor;rise=0;aloft=false;}
    }else{
      pos.y=floor;
      const ahead=ground(pos.x+Math.sin(heading)*.5,pos.z+Math.cos(heading)*.5,pos.y+.5);
      const behind=ground(pos.x-Math.sin(heading)*.5,pos.z-Math.cos(heading)*.5,pos.y+.5);
      slope+=(clamp(Math.atan2(ahead-behind,1),-.5,.5)-slope)*ease(8,dt);
    }
    spin+=speed*dt/wheelRadius;
    if(forward&&!brake)turn+=Math.max(1.2,speed)*dt/wheelRadius/2.3;
    root.position.copy(pos);show();
  }
  return {
    root,roll,
    get heading(){return heading;},get speed(){return speed;},get bar(){return bar;},
    get crank(){return turn;},get slope(){return slope;},get aloft(){return aloft;},get used(){return used;},
    get lean(){return root.rotation.z;},
    wheelOut(pos,facing){
      heading=facing;speed=bar=rise=slope=0;aloft=parked=false;used=true;
      root.position.copy(pos);root.visible=true;show();
    },
    // Left on its stand half a step to the rider's right, where that spot is clear.
    park(pos){
      parked=true;speed=bar=rise=0;aloft=false;
      const x=pos.x-Math.cos(heading)*.5,z=pos.z+Math.sin(heading)*.5;
      if(spotFree(x,z))root.position.set(x,ground(x,z,pos.y),z);else root.position.copy(pos);
      show();
    },
    hop(){if(aloft||parked)return false;aloft=true;rise=4.8;return true;},
    // Another visitor's bicycle goes where their updates put it; only the wheels and pedals turn here.
    glide(dt,pos,facing,rate){
      heading=facing;speed=rate;bar=slope=0;parked=aloft=false;used=true;
      spin+=rate*dt/wheelRadius;if(rate>.3)turn+=Math.max(1.2,rate)*dt/wheelRadius/2.3;
      root.position.copy(pos);root.visible=true;show();
    },
    stow(){parked=true;used=false;speed=bar=0;aloft=false;root.visible=false;},
    dispose(){
      root.removeFromParent();
      root.traverse(node=>node.geometry?.dispose());
      for(const material of materials)material.dispose();
    }
  };
}
