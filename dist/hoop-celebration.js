// A short shot beside the actual lake. All positions are in campus metres.
// Keep the racing player at the finish so retry and resume both work.
import * as T from './vendor/three.module.min.js';
import {createFigure} from './explorer.js';
import {skinTones,hairStyles,hairColours} from './explorer-outfit.js';

import {classColour} from './class-colours.js';
export const classStreamers=[2026,2027,2028,2029].map(year=>classColour(year).hex);
const lift=.47,flight=1.32,impact=lift+flight,gravity=9.81;
const unit=t=>Math.max(0,Math.min(1,t));
function smooth(t){t=unit(t);return t*t*(3-2*t);}

// The parabola passes through both endpoints. Model the swimmer's feet below
// the surface and let the same skeleton tread water and then swim away.
export function winnerAt(t,launchHeight){
  const u=unit((t-lift)/flight),wet=t-impact;
  if(wet<0){
    const base=launchHeight+.63+.47*smooth(t/lift);
    return {distance:-.85+5.85*u,y:base*(1-u)+.5*gravity*flight*flight*u*(1-u),toss:u};
  }
  const sink=smooth(wet/.26),rise=smooth((wet-.24)/.62);
  const speed=1.12*smooth((wet-1.12)/.6);
  return {distance:5+.24*sink+speed*Math.max(0,wet-1.42),y:-2.05*sink+.88*rise,swimming:true,speed};
}

export function createCelebration({scene,camera,ground,course,surfaceAt}){
  const {finish,splash}=course;
  const {x,z,bank:[bx,bz],out:[dx,dz]}=splash,level=surfaceAt(x,z);
  const along=(s,w=0)=>[bx+dx*s+dz*w,bz+dz*s-dx*w];
  const launch=ground(...along(-.85))-level;
  const group=new T.Group();
  group.visible=false;group.name='Hoop rolling supporters';scene.add(group);
  const cheers=[],scratch=new T.Object3D();
  let winner,foam,rings,streamers,live=false,elapsed=0,last=0;
  const water=new T.MeshBasicMaterial({color:0xe3f6fb,transparent:true,opacity:.85,depthWrite:false});
  const colours=new T.MeshBasicMaterial({side:T.DoubleSide});
  function prepare(){
    if(winner)return;
    for(let i=0;i<4;i++){
      const figure=createFigure({coat:classStreamers[i],hat:classStreamers[i],pack:false,
        skin:skinTones[[6,2,8,4][i]][0],season:'warm',hairStyle:hairStyles[i][0],
        legs:i%2?'#39404d':'#c9b79a',hair:hairColours[[0,4,2,1][i]][0]});
      cheers.push(figure);group.add(figure.root);
    }
    winner=createFigure();winner.root.name='Hoop winner';group.add(winner.root);
    foam=new T.InstancedMesh(new T.SphereGeometry(1,6,4),water,44);
    streamers=new T.InstancedMesh(new T.PlaneGeometry(.055,.16),colours,48);
    for(const mesh of [foam,streamers]){
      mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      group.add(mesh);
    }
    rings=[0,.28,.82].map(delay=>{
      const mat=water.clone();mat.side=T.DoubleSide;
      const ring=new T.Mesh(new T.RingGeometry(.95,1,48),mat);
      ring.rotation.x=-Math.PI/2;ring.position.set(x,level+.034,z);group.add(ring);
      return {ring,delay};
    });
  }
  function crowd(atBank,t,dt,calm){
    cheers.forEach((f,i)=>{
      const side=i%2?1:-1,row=i>>1,gap=finish.half+.74;
      const [px,pz]=atBank?along(-.49-row*.78,side*.62):
        [finish.x+finish.dx*(row*2.25-1)+finish.dz*side*gap,
          finish.z+finish.dz*(row*2.25-1)-finish.dx*side*gap];
      const [tx,tz]=atBank?along(-.49-row*.78+4*smooth((t-lift)/1.15)):[finish.x,finish.z];
      f.root.position.set(px,ground(px,pz),pz);f.root.rotation.y=Math.atan2(tx-px,tz-pz);
      f.pose(dt,atBank&&t<lift+.05?{lift:smooth(t/lift),footing:ground}:{cheer:t*7.4+i*1.6,calm,footing:ground});
    });
  }
  function atGate(state,run,dt,calm){
    if(live)return;
    group.visible=run.phase==='rolling'&&run.left<42;
    if(!group.visible)return;
    prepare();elapsed+=dt;
    winner.root.visible=foam.visible=streamers.visible=false;
    for(const {ring} of rings)ring.visible=false;
    crowd(false,elapsed,dt,calm);
  }
  function show(on,state,accent){
    live=on;group.visible=on;
    if(!live)return;
    prepare();last=0;
    winner.wear(state.outfit);winner.still();
    winner.root.visible=true;
    for(let i=0;i<streamers.count;i++)streamers.setColorAt(i,new T.Color(accent&&i%2?accent:classStreamers[(i>>1)%4]));
    streamers.instanceColor.needsUpdate=true;
    frame(0);
  }
  function frame(t){
    const dt=t===0?.32:Math.min(.08,t-last);last=t;
    const a=winnerAt(t,launch),wet=t-impact;
    const [px,pz]=along(a.distance);
    const heading=Math.atan2(dx,dz);
    winner.root.position.set(px,level+a.y,pz);
    winner.root.rotation.y=heading-.84*(1-smooth((wet-.42)/1.2));
    winner.pose(dt,a);crowd(true,t,dt,false);
    foam.visible=wet>=0&&wet<1.4;
    if(foam.visible){
      for(let i=0;i<foam.count;i++){
        const angle=2.4*i,spread=.53+(i*17%31)/13;
        const height=wet*(3.2+(i*13%19)/6-.5*gravity*wet);
        scratch.position.set(x+Math.sin(angle)*wet*spread,level+height,z+Math.cos(angle)*wet*spread);
        scratch.scale.setScalar(height<0?0:.033+(i%7)*.009);
        scratch.scale.y*=1.55;scratch.rotation.set(0,0,0);scratch.updateMatrix();
        foam.setMatrixAt(i,scratch.matrix);
      }
      foam.instanceMatrix.needsUpdate=true;
    }
    for(const {ring,delay} of rings){
      const age=wet-delay;
      ring.visible=age>=0&&age<2.35;
      ring.scale.setScalar(Math.max(.01,.29+age*1.54));
      ring.material.opacity=.8*(1-unit(age/2.35));
    }
    streamers.visible=t<2.3;
    if(streamers.visible){
      for(let i=0;i<streamers.count;i++){
        const age=t-(i%6)*.08;
        const h=age*(3.2+i%5-.5*gravity*age);
        const [cx,cz]=along(-1.3+(i%7)*age*.42,(i%2?1:-1)*(.78+age*(.32+Math.sin(i)*.84)));
        scratch.position.set(cx,level+1.87+h,cz);
        scratch.rotation.set(i+age*7,age*5+i,age*8);
        scratch.scale.setScalar(age>0&&h>-.8?1:0);
        scratch.updateMatrix();streamers.setMatrixAt(i,scratch.matrix);
      }
      streamers.instanceMatrix.needsUpdate=true;
    }
    // The camera stays on the water side of the trees. Ease from a broad
    // view of the launch into a low, close view of the swimmer.
    const swim=smooth((wet-.07)/1.5),s=Math.min(1,camera.aspect||1);
    const [ex,ez]=along(3.8+swim*(a.distance-1.5),-(4.75-2.35*swim)/Math.sqrt(s));
    camera.position.set(ex,level+2.34-swim*1.45,ez);
    const [tx,tz]=along(a.distance*.73+.27*(1.1+swim*(a.distance-1.1)));
    camera.lookAt(tx,level+Math.max(.28,1.68+.52*(a.y-1.04))*(1-swim)+.26*swim,tz);
  }
  function dispose(){
    group.removeFromParent();
    for(const f of cheers)f.dispose();
    winner?.dispose();
    for(const mesh of [foam,streamers]){mesh?.geometry.dispose();mesh?.dispose();}
    for(const {ring} of rings||[]){ring.geometry.dispose();ring.material.dispose();}
    colours.dispose();water.dispose();
  }
  return {seconds:5.8,show,frame,atGate,dispose};
}
