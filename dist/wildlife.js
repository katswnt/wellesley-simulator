import * as T from './vendor/three.module.min.js';
import {Grid,seeded} from './landscape-kit.js';
import {placeWildlife} from './wildlife-habitat.js';
import {modeledKinds,wildlifeColouring,wildlifeGeometry,wildlifeMaterial,wildlifeModel,wildlifeSize} from './wildlife-models.js';
import {seasonOf,seasons,wildlifeActive,wildlifeKinds,wildlifeLevels} from './wildlife-rules.js';
import {addWildlifeSites} from './wildlife-site-models.js';

const TAU=Math.PI*2;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// How far each bird's feet hang below the waterline when it swims.
const draught={goose:.235,mallard:.088,swan:0};
const stride={goose:11,turkey:8,squirrel:26,robin:60,cottontail:20,mallard:24,heron:5,sparrow:70,junco:70,crow:14,jay:40,chipmunk:30,deer:3.2};
const wrap=d=>((d%TAU)+TAU*1.5)%TAU-Math.PI;

// Fireflies are one cloud of points. Each blinks on its own slow clock, in the shader.
function fireflyCloud(scene,sites){
  const count=sites.length/3,phase=new Float32Array(count),random=seeded(4421);
  for(let i=0;i<count;i++)phase[i]=random();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(sites,3));
  geometry.setAttribute('phase',new T.BufferAttribute(phase,1));
  const uniforms={clock:{value:0},scale:{value:360},still:{value:0}};
  const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute float phase;uniform float clock,scale,still;varying float glow;
    void main(){
      vec3 p=position;
      p+=(1.-still)*vec3(sin(clock*.31+phase*61.),.4*sin(clock*.23+phase*37.),cos(clock*.27+phase*83.))*1.1;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      float away=-mv.z;
      // A flash every few seconds: quick to light, slower to fade.
      float beat=fract(clock*(.16+.1*phase)+phase*7.);
      glow=smoothstep(0.,.05,beat)*(1.-smoothstep(.1,.38,beat))*(1.-smoothstep(95.,150.,away));
      gl_PointSize=clamp(.26*scale/away,2.2,11.);
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`varying float glow;
    void main(){
      float d=length(gl_PointCoord-.5);
      float a=glow*(1.-smoothstep(.12,.5,d));
      if(a<.01)discard;
      gl_FragColor=vec4(vec3(.9,1.,.4)*a*1.5,a);
    }`});
  const points=new T.Points(geometry,material);
  points.name='Fireflies';points.frustumCulled=false;points.visible=false;
  const size=new T.Vector2();
  points.onBeforeRender=renderer=>{uniforms.scale.value=renderer.getDrawingBufferSize(size).y;};
  scene.add(points);
  return {points,uniforms,count};
}

export function addWildlife(scene,env){
  // Choose habitat on the landscape. Animals crossing a paved walk stand
  // on the same lower surface as a walker, including beneath a bridge.
  const {footing:ground=env.ground,water}=env,random=seeded(env.seed??90210);
  const placed=placeWildlife(env),{habitat}=placed;
  const sites=env.sites===false?null:addWildlifeSites(scene,env,habitat);
  let season=seasons.includes(env.season)?env.season:seasonOf(),phase='day',conditions={};
  const motionQuery=env.reducedMotion===undefined?globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'):null;
  const stillness=()=>typeof env.reducedMotion==='function'?env.reducedMotion():env.reducedMotion??Boolean(motionQuery?.matches);

  // One record per animal. Home is where it lives; x, y, z is where it is now.
  // The hawk is drawn about a third over life size: a true one at that height is a few pixels.
  const animals=[],groups=placed.groups,cells=new Grid(96);
  const creature=(g,m,i)=>({kind:g.kind,group:g,ox:m.x,oz:m.z,hx:m.x,hz:m.z,x:m.x,z:m.z,y:0,turn:m.turn??0,heading:0,state:'idle',timer:random()*5,
    neck:0,flap:0,gait:0,spread:0,wake:0,pitch:0,roll:0,speed:0,travelled:0,beat:random()*TAU,moving:false,tx:m.x,tz:m.z,
    variant:m.variant??wildlifeColouring(g.kind),upright:Boolean(m.upright),size:(.93+random()*.14)*wildlifeSize(g.kind),luck:random(),sentinel:i===0,height:0,side:0,perch:0,
    slot:m.slot??0,hidden:false,urge:4+random()*14});
  for(const g of groups){
    g.animals=g.members.map((m,i)=>{const a=creature(g,m,i);animals.push(a);return a;});
    g.quiet=99;g.near=Infinity;g.last=0;g.honked=-99;g.call=4+random()*20;g.flush=0;g.active=false;
    cells.add(g,[g.x-1,g.z-1,g.x+1,g.z+1]);
    for(const a of g.animals)settle(a);
  }
  // A few more go wherever the visitor goes, so there is always something alive close by:
  // a squirrel or two, robins or sparrows (juncos in winter), a crow, a chipmunk in the warm
  // months. They are ordinary animals with the same wariness; only where they live moves.
  const company=[['squirrel',1],['robin',2],['sparrow',3],['junco',3],['crow',1],['squirrel',1],['chipmunk',1]].map(([kind,n],rank)=>{
    const g={kind,x:0,z:0,rank,company:true,placed:false,unseen:0,tree:null,hole:[0,0],quiet:99,near:Infinity,last:0,call:99,flush:0,active:false};
    g.animals=Array.from({length:n},(_,i)=>Object.assign(creature(g,{x:0,z:0},i),{hidden:true}));
    return g;
  });
  function surfaceAt(x,z){return water.waterBody(x,z)?.surface??null;}
  // Put an animal back where it lives, doing what it does when nobody is near.
  function settle(a){
    const g=a.group;
    a.hx=a.ox;a.hz=a.oz;a.x=a.hx;a.z=a.hz;a.heading=a.turn;a.state='idle';a.moving=false;a.speed=0;a.spread=0;a.flap=0;a.pitch=0;a.roll=0;a.wake=0;a.height=0;a.perch=0;
    // A passing skein is out of sight until it next flies over.
    a.hidden=a.kind==='skein';
    if(a.hidden){g.flying=false;a.y=0;return;}
    if(a.kind==='hawk'){a.y=g.height;a.spread=1;a.flap=.16;return;}
    const level=surfaceAt(a.x,a.z);
    a.y=level===null?ground(a.x,a.z):a.kind==='heron'?Math.max(ground(a.x,a.z),level-.38):level-(draught[a.kind]??0);
    // Most of a flock has its head down; one bird keeps watch, and a goose on the paving stands tall.
    const feeding=!a.sentinel&&!a.upright&&(a.kind==='goose'||a.kind==='turkey'||a.kind==='deer');
    a.neck=feeding?a.kind==='goose'?2.05:a.kind==='deer'?2.2:1.75:0;a.pitch=feeding&&a.kind==='goose'?.2:0;
  }

  const material=wildlifeMaterial(),pools=new Map(),dummy=new T.Object3D();
  dummy.rotation.order='YXZ';
  // One instanced mesh for each model: a junco is drawn in the sparrow's, a jay in the crow's.
  for(const kind of modeledKinds){
    const capacity=animals.filter(a=>wildlifeModel(a.kind)===kind).length+company.reduce((n,g)=>n+(wildlifeModel(g.kind)===kind?g.animals.length:0),0);
    if(!capacity)continue;
    const mesh=new T.InstancedMesh(wildlifeGeometry(kind),material,capacity);
    const pose=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4),aux=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2);
    pose.setUsage(T.DynamicDrawUsage);aux.setUsage(T.DynamicDrawUsage);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.geometry.setAttribute('pose',pose);mesh.geometry.setAttribute('aux',aux);
    // The pool is refilled with the animals in view each frame, so there is no fixed bound to test.
    mesh.name=wildlifeKinds[kind].name;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;
    scene.add(mesh);pools.set(kind,{mesh,pose,aux});
  }
  const fireflies=placed.fireflies.length?fireflyCloud(scene,placed.fireflies):null;

  const api={groups,animals,company,habitat,sites,onVoice:env.onVoice??null,setTime,setSeason,update,
    get season(){return season;},active:kind=>wildlifeActive(kind,{season,phase,...conditions})};
  const voice=(kind,x,z)=>api.onVoice?.(kind,x,z);
  let out=new Set(),stale=true;
  function refresh(){
    out=new Set(Object.keys(wildlifeKinds).filter(api.active));stale=true;
    if(fireflies)fireflies.points.visible=out.has('firefly');
  }
  function setTime(time='day',next={}){
    phase=time;conditions={hour:next.hour,weather:next.weather??null};
    material.userData.lift.value=time==='day'?.2:time==='dusk'?.12:.04;
    material.userData.rim.value.setRGB(...(time==='day'?[.1,.1,.09]:time==='dusk'?[.24,.19,.13]:[.04,.04,.05]));
    refresh();
  }
  function setSeason(next){if(seasons.includes(next)&&next!==season){season=next;refresh();}}
  refresh();

  // ---- how they move ----
  let now=0,calm=false;
  const walker={x:Infinity,z:Infinity,speed:0,vx:0,vz:0};
  const passable=(x,z)=>habitat.inBounds(x,z)&&!env.blocked(x,z,.4);
  const dry=(x,z)=>passable(x,z)&&!water.waterBody(x,z);
  function turnTo(a,target,rate,dt){
    const d=((target-a.heading)%TAU+TAU*1.5)%TAU-Math.PI;
    a.heading+=Math.sign(d)*Math.min(Math.abs(d),rate*dt);
  }
  const ease=(a,key,goal,dt,rate=6)=>{a[key]+=(goal-a[key])*Math.min(1,dt*rate);};
  const away=(a,from=walker)=>Math.atan2(a.x-from.x,a.z-from.z);
  // One stride forward on land, if the ground ahead is free.
  function tread(a,speed,dt,test=dry){
    const step=speed*dt,x=a.x+Math.sin(a.heading)*step,z=a.z+Math.cos(a.heading)*step;
    if(!test(x,z)){a.speed=0;return false;}
    a.x=x;a.z=z;a.y=ground(x,z);a.speed=speed;a.travelled+=step;
    a.gait=Math.sin(a.travelled*stride[a.kind])*.5;
    return true;
  }
  // Wander between pauses, staying near home. A displaced animal makes its own way back.
  function roam(a,dt,speed,pause,radius,test=habitat.lawn){
    if(a.moving){
      const dx=a.tx-a.x,dz=a.tz-a.z,far=Math.hypot(dx,dz);
      // At full speed a nearby target can lie inside the animal's turning
      // circle forever. Keep the turn radius below half the distance left.
      const turnRate=5,pace=Math.min(far>9?speed*2:speed,far*turnRate/2);
      turnTo(a,Math.atan2(dx,dz),turnRate,dt);
      if(far<Math.max(.12,pace*dt)||!tread(a,pace,dt)){a.moving=false;a.speed=0;a.gait=0;a.timer=pause[0]+random()*(pause[1]-pause[0]);}
      return;
    }
    a.timer-=dt;
    if(a.timer>0)return;
    const t=random()*TAU,r=Math.sqrt(random())*radius,x=a.hx+Math.cos(t)*r,z=a.hz+Math.sin(t)*r;
    if(test(x,z)){a.tx=x;a.tz=z;a.moving=true;}else a.timer=.4;
  }
  // Paddle towards a point, turning along the bank instead of climbing it.
  function paddle(a,dt,x,z,speed){
    const level=surfaceAt(a.x,a.z)??a.y+(draught[a.kind]??0);
    turnTo(a,Math.atan2(x-a.x,z-a.z),2.2,dt);
    const step=speed*dt,nx=a.x+Math.sin(a.heading)*step,nz=a.z+Math.cos(a.heading)*step;
    // Close under the bank the only way open is outwards.
    const open=habitat.afloat(nx,nz,1)||habitat.afloat(nx,nz,0)&&water.shoreAt(nx,nz).distance>water.shoreAt(a.x,a.z).distance;
    if(open){a.x=nx;a.z=nz;a.speed=speed;}else{a.heading+=1.9*dt;a.speed=0;}
    a.y=level-(draught[a.kind]??0)+Math.sin(now*1.7+a.beat)*.012;
    ease(a,'wake',clamp(a.speed*1.1,0,1),dt,2.5);a.gait=0;
    return Math.hypot(x-a.x,z-a.z);
  }
  function takeOff(a){a.state='fly';a.moving=false;a.pitch=0;a.wake=0;a.speed=Math.max(a.speed,2);}
  // Fly to a point and come down on it. Returns true on landing.
  function flyTo(a,dt,x,z,landing,cruise,top,beats){
    const dx=x-a.x,dz=z-a.z,far=Math.hypot(dx,dz);
    turnTo(a,Math.atan2(dx,dz),3.6,dt);
    a.speed=Math.min(top,a.speed+top*dt*.9);
    const step=Math.min(far,a.speed*dt);
    a.x+=Math.sin(a.heading)*step;a.z+=Math.cos(a.heading)*step;
    const want=Math.max(landing,far>12?ground(a.x,a.z):landing)+Math.min(cruise,far*.3);
    a.y+=clamp(want-a.y,-4.5*dt,3.4*dt);
    a.spread=Math.min(1,a.spread+dt*5);a.beat+=dt*beats*TAU;a.flap=Math.sin(a.beat)*.8;a.gait=0;
    if(far>Math.max(.7,step*1.5))return false;
    a.x=x;a.z=z;a.y=landing;a.spread=0;a.flap=0;a.speed=0;
    return true;
  }
  const afloatSpot=(a,[x,z])=>[x+(a.hx-a.group.x)*.7,z+(a.hz-a.group.z)*.7];
  const paving=(x,z)=>habitat.nearPath(x,z,-.3)&&dry(x,z);
  // A goose with no water to run to steps off the walker's line of travel, on the side it
  // already stands, to about 5.5 m from it; square to the walker if they are standing still.
  function stepAside(a){
    let hx=walker.vx,hz=walker.vz,h=Math.hypot(hx,hz);
    if(h<.3){hx=a.x-walker.x;hz=a.z-walker.z;h=Math.hypot(hx,hz)||1;}
    hx/=h;hz/=h;
    const across=(a.x-walker.x)*hz-(a.z-walker.z)*hx,side=Math.sign(across)||(a.luck<.5?-1:1),off=Math.abs(across);
    for(const [s,reach] of [[side,Math.max(1.5,5.5-off)],[side,Math.max(1,3.5-off)],[-side,5.5+off]]){
      const x=a.x+hz*s*reach+hx*.6,z=a.z-hx*s*reach+hz*.6;
      if(dry(x,z)&&dry((a.x+x)/2,(a.z+z)/2)){a.tx=x;a.tz=z;a.state='aside';return;}
    }
    a.state='wary';
  }
  // Back to grazing, and back to where it stood.
  function goHome(a){a.state='idle';a.timer=random()*3;a.moving=true;a.tx=a.hx;a.tz=a.hz;}

  // Hop, stop and peck; flit off over open grass when someone comes close, never across a roof.
  // Now and then, with nobody close, a short flight to another patch of the same lawn:
  // a bird coming down is the movement that catches the eye from across the grass.
  function flit(a,dt,d,rule,radius){
    if(a.moving||(a.urge-=dt)>0||d<rule.flush+2)return;
    a.urge=8+random()*16;
    for(let i=0;i<4;i++){
      const t=random()*TAU,r=Math.sqrt(random())*radius,x=a.hx+Math.cos(t)*r,z=a.hz+Math.sin(t)*r;
      if(Math.hypot(x-a.x,z-a.z)<2.5||!habitat.lawn(x,z,1)||!habitat.clearLine(a.x,a.z,x,z))continue;
      a.tx=x;a.tz=z;a.neck=0;a.heading=Math.atan2(x-a.x,z-a.z);takeOff(a);return;
    }
  }
  function hopAbout(a,dt,d,rule,hop,pause,radius,[near,farther],cruise,top,beats){
    if(a.state==='fly'){
      if(flyTo(a,dt,a.tx,a.tz,ground(a.tx,a.tz),cruise,top,beats)){a.state='idle';a.timer=1+random()*2;a.pitch=0;}
      return;
    }
    if(calm)return;
    roam(a,dt,hop,pause,radius);
    ease(a,'neck',!a.moving&&a.timer>.3&&a.timer<.65?1.15:0,dt,14);
    if(d>=rule.flush){flit(a,dt,d,rule,radius+4);return;}
    for(let i=0;i<6;i++){
      const t=away(a)+(random()-.5)*1.5,r=near+random()*(farther-near),x=a.x+Math.sin(t)*r,z=a.z+Math.cos(t)*r;
      if(!habitat.lawn(x,z,1)||!habitat.clearLine(a.x,a.z,x,z))continue;
      a.tx=a.hx=x;a.tz=a.hz=z;a.neck=0;a.heading=Math.atan2(x-a.x,z-a.z);takeOff(a);return;
    }
  }
  const behave={
    goose(a,g,dt,d){
      const rule=wildlifeKinds.goose;
      if(a.state==='idle'){
        if(calm)return;
        if(g.near<rule.alarm){
          a.state='alert';a.moving=false;a.gait=0;
          // The green's sentinel honks at every approach, not only when the lake birds' call is due.
          if(a.sentinel&&(g.landlocked?now-g.honked>8:g.call>3)){voice('goose',a.x,a.z);g.call=8+random()*20;g.honked=now;}
          return;
        }
        // A goose on the paving keeps to it.
        if(a.upright)roam(a,dt,.34,[3,10],2,paving);else roam(a,dt,.34,[3,10],6);
        const watching=a.sentinel||a.upright;
        ease(a,'neck',a.moving?.5:watching?0:2.05+Math.sin(now*2.6+a.beat)*.07,dt,4);
        ease(a,'pitch',a.moving||watching?0:.2,dt,4);
      }else if(a.state==='alert'){
        ease(a,'neck',0,dt,8);ease(a,'pitch',0,dt,8);
        if(g.near>rule.alarm+5){if(g.landlocked)goHome(a);else{a.state='idle';a.timer=random()*3;}}
        // Someone running at them gets barely a moment's stand.
        else if(g.landlocked){if(d<rule.flee){a.state='hold';a.timer=walker.speed>3?.25:.8+a.luck*1.2;}}
        else if(d<rule.flee||g.near<rule.flee-4)a.state='walk';
      }else if(a.state==='hold'){
        // Stand its ground a moment, facing the walker, then waddle aside.
        turnTo(a,away(a)+Math.PI,4,dt);ease(a,'neck',0,dt,8);ease(a,'pitch',0,dt,8);a.speed=0;a.gait=0;
        if(d>rule.flee+4)a.state='alert';
        else if((a.timer-=dt)<=0)stepAside(a);
      }else if(a.state==='aside'){
        const dx=a.tx-a.x,dz=a.tz-a.z,left=Math.hypot(dx,dz);
        turnTo(a,Math.atan2(dx,dz),5,dt);ease(a,'neck',.3,dt,6);
        if(left<.25||!tread(a,d<5?1.6:1.2,dt)){a.state='wary';a.speed=0;a.gait=0;}
      }else if(a.state==='wary'){
        // Aside, it watches the walker by; only a step closer moves it again.
        turnTo(a,away(a)+Math.PI,3,dt);ease(a,'neck',0,dt,6);a.speed=0;
        if(g.near>rule.alarm+5)goHome(a);
        else if(d<4){a.state='hold';a.timer=.3;}
      }else if(a.state==='walk'){
        // Away from the walker, bending towards the water.
        const lake=Math.atan2(g.shore[0]-a.x,g.shore[1]-a.z),flee=away(a);
        const bend=((lake-flee)%TAU+TAU*1.5)%TAU-Math.PI;
        turnTo(a,flee+clamp(bend,-1.1,1.1),4,dt);
        ease(a,'neck',.12,dt,8);
        if(!tread(a,d<7?1.9:1.25,dt,passable))a.heading+=2.5*dt;
        if(surfaceAt(a.x,a.z)!==null&&habitat.afloat(a.x,a.z,.5)){a.state='swim';a.gait=0;}
        else if(d<rule.flush||(walker.speed>4.3&&d<rule.flee)){if(!g.flush||now-g.flush>20){g.flush=now;voice('goose',a.x,a.z);}}
        else if(d>rule.alarm+7){a.state='alert';a.gait=0;}
        if(g.flush&&now-g.flush<6&&now-g.flush>a.luck*.7&&a.state==='walk')takeOff(a);
      }else if(a.state==='fly'){
        const [x,z]=afloatSpot(a,g.refuge),level=surfaceAt(x,z)??a.y;
        ease(a,'neck',1.42,dt,5);
        if(flyTo(a,dt,x,z,level-draught.goose,8,11,3.3)){a.state='float';a.wake=1;}
      }else if(a.state==='swim'){
        const [x,z]=afloatSpot(a,g.wade);
        ease(a,'neck',.1,dt,5);
        if(paddle(a,dt,x,z,d<rule.flee?1.3:.8)<1.5)a.state='float';
      }else if(a.state==='float'){
        ease(a,'neck',.2,dt,3);ease(a,'wake',0,dt,1.5);a.speed=0;
        a.y=(surfaceAt(a.x,a.z)??a.y+draught.goose)-draught.goose+Math.sin(now*1.7+a.beat)*.012;
        if(!calm&&d<rule.flee){const [x,z]=afloatSpot(a,g.refuge);paddle(a,dt,x,z,1.2);}
        else if(g.quiet>18+a.luck*8)a.state='ashore';
      }else if(a.state==='ashore'){
        ease(a,'neck',.15,dt,5);
        const left=paddle(a,dt,g.shore[0],g.shore[1],.9);
        if(!calm&&g.near<rule.flee)a.state='float';
        // Close in, wade out: from here the bird walks home.
        else if(left<4||a.speed===0&&water.shoreAt(a.x,a.z).distance<2.5){
          a.heading=Math.atan2(a.hx-a.x,a.hz-a.z);a.state='land';a.wake=0;
        }
      }else if(a.state==='land'){
        const x=a.x+Math.sin(a.heading)*1.1*dt,z=a.z+Math.cos(a.heading)*1.1*dt,level=surfaceAt(x,z);
        if(passable(x,z)){a.x=x;a.z=z;}else a.heading+=1.5*dt;
        a.y=level===null?ground(a.x,a.z):Math.max(ground(a.x,a.z),level-draught.goose);
        if(level===null){a.state='idle';a.moving=true;a.tx=a.hx;a.tz=a.hz;}
      }
    },
    turkey(a,g,dt,d){
      const rule=wildlifeKinds.turkey;
      if(a.state==='idle'){
        if(calm)return;
        if(g.near<rule.alarm){a.state='alert';a.moving=false;a.gait=0;return;}
        roam(a,dt,.4,[2,7],6);
        ease(a,'neck',a.moving?.35:a.sentinel?0:1.75+Math.sin(now*3.1+a.beat)*.1,dt,4);
      }else if(a.state==='alert'){
        ease(a,'neck',0,dt,8);
        if(g.near>rule.alarm+5){a.state='idle';a.timer=random()*3;}
        else if(d<rule.flee)a.state='walk';
      }else{
        // Turkeys run for the trees and do not fly here.
        const flee=away(a),hide=Math.atan2(g.cover[0]-a.x,g.cover[1]-a.z),bend=((hide-flee)%TAU+TAU*1.5)%TAU-Math.PI;
        turnTo(a,flee+clamp(bend,-.8,.8),4,dt);ease(a,'neck',.2,dt,8);
        if(!tread(a,d<6?3.4:2.2,dt))a.heading+=2.5*dt;
        if(d>rule.alarm+8){a.state='alert';a.gait=0;}
      }
    },
    swan(a,g,dt,d){behave.afloat(a,g,dt,d,wildlifeKinds.swan,.3,1.3);},
    mallard(a,g,dt,d){
      const rule=wildlifeKinds.mallard;
      if(a.state==='fly'){
        const [x,z]=afloatSpot(a,g.refuge),level=surfaceAt(x,z)??a.y;
        if(flyTo(a,dt,x,z,level-draught.mallard,6,12,6.5)){a.state='idle';a.wake=1;a.moving=false;a.rest=now+25+a.luck*20;}
        return;
      }
      if(!calm&&a.state==='flee'&&d<rule.flush&&Math.hypot(g.refuge[0]-a.x,g.refuge[1]-a.z)>25){voice('mallard',a.x,a.z);takeOff(a);return;}
      behave.afloat(a,g,dt,d,rule,.28,1.1);
    },
    // Dabbling about on the water, and paddling off when someone comes close.
    afloat(a,g,dt,d,rule,cruise,sprint){
      if(a.state==='flee'){
        ease(a,'neck',0,dt,6);
        const t=away(a);
        paddle(a,dt,a.x+Math.sin(t)*20,a.z+Math.cos(t)*20,sprint);
        if(calm||d>rule.alarm+6){a.state='idle';a.moving=false;a.timer=1+random()*3;}
        return;
      }
      if(!calm&&d<rule.flee){a.state='flee';return;}
      // After a flight the bird stays out on the water for a while before drifting home.
      const home=a.rest>now?[a.x,a.z]:[a.hx,a.hz];
      if(a.moving){
        if(paddle(a,dt,a.tx,a.tz,cruise)<.6||a.speed===0&&(a.timer-=dt)<-3){a.moving=false;a.timer=4+random()*14;}
        ease(a,'neck',0,dt,4);
      }else{
        a.speed=0;ease(a,'wake',0,dt,1.2);
        a.y=(surfaceAt(a.x,a.z)??a.y+(draught[a.kind]??0))-(draught[a.kind]??0)+Math.sin(now*1.7+a.beat)*.012;
        // Now and then a head goes under to feed.
        ease(a,'neck',!calm&&a.timer>2&&a.timer<4.5&&a.luck>.35?(a.kind==='swan'?2.25:1.5):0,dt,3);
        if((a.timer-=dt)>0)return;
        const t=random()*TAU,r=Math.sqrt(random())*g.range,x=home[0]+Math.cos(t)*r,z=home[1]+Math.sin(t)*r;
        if(habitat.afloat(x,z,a.kind==='swan'?6:1.5)&&Math.hypot(x-walker.x,z-walker.z)>rule.alarm+3){a.tx=x;a.tz=z;a.moving=true;a.timer=0;}
        else a.timer=.5;
      }
    },
    heron(a,g,dt,d){
      const rule=wildlifeKinds.heron;
      if(a.state==='fly'){
        const p=g.perches[a.perch],level=surfaceAt(p.x,p.z)??a.y;
        ease(a,'neck',-1.1,dt,4);ease(a,'pitch',.55,dt,3);
        if(flyTo(a,dt,p.x,p.z,Math.max(ground(p.x,p.z),level-.38),7,9.5,2.3)){a.state='idle';a.pitch=0;a.neck=0;a.heading=p.turn;}
        return;
      }
      if(calm)return;
      // Mostly it waits; sometimes it leans to strike.
      a.timer-=dt;if(a.timer<-1.2)a.timer=9+random()*20;
      ease(a,'neck',a.timer<0?.7:0,dt,a.timer<0?9:2);
      if(d>=rule.flush)return;
      // Lift off for whichever other shore is furthest from the visitor.
      let best=a.perch,reach=-1;
      g.perches.forEach((p,i)=>{const r=Math.hypot(p.x-walker.x,p.z-walker.z);if(i!==a.perch&&r>reach){reach=r;best=i;}});
      a.perch=best;voice('heron',a.x,a.z);takeOff(a);
    },
    squirrel(a,g,dt,d){
      const rule=wildlifeKinds.squirrel,tree=g.tree,reach=tree.radius+.05;
      if(a.state==='idle'){
        if(calm)return;
        // A blocked dash can end on paving. Head back to the forage spot
        // without waiting out another feeding pause in the middle of a path.
        if(!a.moving&&habitat.nearPath(a.x,a.z,0)){
          a.tx=a.hx;a.tz=a.hz;a.moving=true;
        }
        roam(a,dt,2.6,[.8,4.5],6.5);
        // The tail flicks while it sits.
        ease(a,'flap',a.moving?-.5:Math.max(0,Math.sin(now*9+a.beat))*(a.timer%2.4<.5?.5:0),dt,12);
        if(d<rule.flee||(d<rule.alarm&&walker.speed>4)){a.state='run';a.moving=false;a.playful=false;}
        // Now and then, for no reason, a dash to the trunk and a scamper up it.
        else if(!a.moving&&(a.urge-=dt)<0&&d>rule.flee+1){a.urge=14+random()*24;a.state='run';a.playful=true;}
      }else if(a.state==='run'){
        const dx=tree.x-a.x,dz=tree.z-a.z,far=Math.hypot(dx,dz);
        turnTo(a,Math.atan2(dx,dz),9,dt);ease(a,'flap',-.6,dt,10);
        if(far>reach+.25&&!tread(a,5.4,dt,passable))a.heading+=3*dt;
        if(far<=reach+.3){a.state='climb';a.side=Math.atan2(a.x-tree.x,a.z-tree.z);a.height=0;a.top=Math.max(1.2,Math.min(tree.base-.5,2.6+a.luck*1.6));}
      }else{
        // On the trunk: up and round to the far side, then down head first when it is quiet.
        const hide=away(tree),turn=((hide-a.side)%TAU+TAU*1.5)%TAU-Math.PI;
        if(a.state==='climb'){
          a.side+=clamp(turn,-2.4*dt,2.4*dt);a.height=Math.min(a.top,a.height+2.7*dt);
          a.travelled+=2.7*dt;a.gait=Math.sin(a.travelled*stride.squirrel)*.5;
          if(a.height>=a.top){a.state='cling';a.timer=a.playful?1.2+random()*2.5:5+random()*6;a.gait=0;}
        }else if(a.state==='cling'){
          a.side+=clamp(turn,-1.2*dt,1.2*dt);
          if(a.playful||d>rule.alarm+4)a.timer-=dt;
          if(a.timer<=0)a.state='descend';
        }else{
          a.height-=2.2*dt;a.travelled+=2.2*dt;a.gait=Math.sin(a.travelled*stride.squirrel)*.5;
          if(d<rule.flee&&a.height>.8){a.state='climb';a.playful=false;}
          else if(a.height<=0){a.state='idle';a.pitch=0;a.height=0;a.y=ground(a.x,a.z);a.heading=a.side;a.timer=.4;return;}
        }
        const r=reach*(1-.25*a.height/tree.base),down=a.state==='descend';
        a.x=tree.x+Math.sin(a.side)*r;a.z=tree.z+Math.cos(a.side)*r;a.y=ground(tree.x,tree.z)+a.height;
        a.pitch=down?Math.PI/2:-Math.PI/2;a.heading=down?a.side:a.side+Math.PI;
        ease(a,'flap',down?.5:-.9,dt,8);
      }
    },
    robin(a,g,dt,d){
      const rule=wildlifeKinds.robin;
      if(a.state==='fly'){
        if(flyTo(a,dt,a.tx,a.tz,ground(a.tx,a.tz),1.9,7.5,9)){a.state='idle';a.timer=1+random()*2;a.pitch=0;}
        return;
      }
      if(calm)return;
      // Run a few steps, stop upright, peck.
      roam(a,dt,1.3,[.7,3.2],1.6+a.luck*4);
      ease(a,'neck',!a.moving&&a.timer>.3&&a.timer<.65?1.15:0,dt,14);
      if(d>=rule.flush){flit(a,dt,d,rule,6+a.luck*4);return;}
      // Flit to open grass well away from the visitor.
      for(let i=0;i<5;i++){
        const t=away(a)+(random()-.5)*1.5,r=14+random()*11,x=a.x+Math.sin(t)*r,z=a.z+Math.cos(t)*r;
        if(!habitat.lawn(x,z,1)||!habitat.clearLine(a.x,a.z,x,z))continue;
        a.tx=a.hx=x;a.tz=a.hz=z;a.neck=0;a.heading=Math.atan2(x-a.x,z-a.z);takeOff(a);return;
      }
    },
    sparrow(a,g,dt,d){hopAbout(a,dt,d,wildlifeKinds.sparrow,1,[.5,2.6],2.5,[7,15],1.4,7,10);},
    junco(a,g,dt,d){hopAbout(a,dt,d,wildlifeKinds.junco,1,[.5,2.6],2.5,[7,15],1.4,7,10);},
    crow(a,g,dt,d){hopAbout(a,dt,d,wildlifeKinds.crow,.8,[1,4.5],5,[26,46],4,9,4);},
    jay(a,g,dt,d){hopAbout(a,dt,d,wildlifeKinds.jay,1.2,[.8,3.2],4,[14,30],3,8.5,6);},
    chipmunk(a,g,dt,d){
      const rule=wildlifeKinds.chipmunk;
      if(a.state==='idle'){
        if(calm)return;
        roam(a,dt,2.3,[.6,3.6],3.5);
        ease(a,'flap',a.moving?-.7:Math.max(0,Math.sin(now*11+a.beat))*(a.timer%2<.4?.5:0),dt,12);
        if(d<rule.flee||(d<rule.alarm&&walker.speed>3.5)){
          // Into its hole, unless the hole lies past the walker: then under the nearest leaves.
          const [hx,hz]=g.hole,t=away(a);
          [a.tx,a.tz]=Math.hypot(hx-walker.x,hz-walker.z)>d?[hx,hz]:[a.x+Math.sin(t)*3,a.z+Math.cos(t)*3];
          a.state='dash';a.moving=false;
        }
      }else if(a.state==='dash'){
        const dx=a.tx-a.x,dz=a.tz-a.z;
        turnTo(a,Math.atan2(dx,dz),12,dt);ease(a,'flap',-.6,dt,10);
        if(Math.hypot(dx,dz)<.4||!tread(a,4.4,dt,passable)){a.state='hide';a.hidden=true;a.timer=6+random()*10;a.speed=0;a.gait=0;}
      }else if(a.state==='hide'){
        if(d>rule.alarm+6)a.timer-=dt;
        // Back out at its usual place once nobody is near.
        if(a.timer<=0){settle(a);a.timer=1+random()*2;}
      }
    },
    deer(a,g,dt,d){
      const rule=wildlifeKinds.deer;
      if(a.state==='idle'){
        if(calm)return;
        if(g.near<rule.alarm){a.state='alert';a.moving=false;a.gait=0;a.timer=2+a.luck*4;return;}
        roam(a,dt,.45,[4,12],5,(x,z)=>habitat.lawn(x,z,1.5));
        ease(a,'neck',a.moving?.4:a.sentinel&&Math.sin(now*.3+a.beat)>.2?0:2.2,dt,2.5);ease(a,'flap',0,dt,4);
      }else if(a.state==='alert'){
        // Head up, facing the walker, the tail flicking.
        turnTo(a,away(a)+Math.PI,2,dt);ease(a,'neck',0,dt,5);a.speed=0;a.gait=0;
        ease(a,'flap',Math.sin(now*5+a.beat)>.7?.6:0,dt,10);
        if(g.near>rule.alarm+8){a.state='idle';a.timer=random()*4;}
        else if(d<rule.flee||walker.speed>4&&d<rule.alarm||(a.timer-=dt)<0&&g.near<rule.flee+8)a.state='bound';
      }else if(a.state==='bound'){
        // Off for the trees with the white flag up, and gone into them.
        const flee=away(a),hide=Math.atan2(g.cover[0]-a.x,g.cover[1]-a.z);
        turnTo(a,flee+clamp(wrap(hide-flee),-1.2,1.2),3,dt);ease(a,'neck',.15,dt,6);ease(a,'flap',1.8,dt,8);
        if(!tread(a,6.5,dt,passable))a.heading+=2.5*dt;
        if((habitat.wooded(a.x,a.z)||habitat.cover(a.x,a.z,10)>=6)&&Math.hypot(a.x-a.ox,a.z-a.oz)>12||d>rule.alarm+40){a.state='gone';a.hidden=true;a.timer=40+random()*40;a.speed=0;a.gait=0;}
      }else if(a.state==='gone'){
        if(g.quiet>30)a.timer-=dt;
        if(a.timer<=0)settle(a);
      }
    },
    beaver(a,g,dt,d){behave.swimmer(a,g,dt,d,wildlifeKinds.beaver,.5);},
    muskrat(a,g,dt,d){behave.swimmer(a,g,dt,d,wildlifeKinds.muskrat,.42);},
    // A slow V across the water and back along its beat; close up, a slap and a dive.
    swimmer(a,g,dt,d,rule,speed){
      if(a.state==='under'){
        if(g.quiet>10)a.timer-=dt;
        if(a.timer<=0)settle(a);
        return;
      }
      if(calm)return;
      if(d<rule.flee){a.state='under';a.hidden=true;a.timer=14+random()*14;a.speed=0;a.wake=0;return;}
      const [p,q]=g.beat,goal=a.leg?q:p;
      if(paddle(a,dt,goal[0],goal[1],d<rule.alarm?speed*1.6:speed)<2.5)a.leg=!a.leg;
    },
    skein(a,g,dt){
      if(a.slot===0){
        if(calm)g.flying=false;
        else if(!g.flying){
          g.wait=(g.wait??20+random()*40)-dt;
          // Over the walker's part of the campus, high above every roof, on a line that clears them.
          if(g.wait<=0){
            const h=random()*TAU,ux=Math.sin(h),uz=Math.cos(h),off=(random()-.5)*120;
            g.u=[ux,uz];g.start=[walker.x-ux*420+uz*off,walker.z-uz*420-ux*off];g.length=840;g.t=0;g.speed=13+random()*3;
            g.alt=ground(walker.x,walker.z)+72+random()*24;g.flying=true;g.honked=false;
          }
        }else if((g.t+=dt)*g.speed>g.length){g.flying=false;g.wait=60+random()*100;}
        if(g.flying&&!g.honked&&g.t*g.speed>380){g.honked=true;voice('goose',walker.x,walker.z);}
      }
      if(!g.flying){a.hidden=true;return;}
      // A V: the leader at the point, the others back along both arms.
      const row=Math.ceil(a.slot/2),side=a.slot%2?1:-1,[ux,uz]=g.u,s=g.t*g.speed-row*3.4,across=side*row*2.7;
      a.hidden=false;a.x=g.start[0]+ux*s+uz*across;a.z=g.start[1]+uz*s-ux*across;
      a.y=g.alt+row*.4+Math.sin(now*.7+a.slot)*.4;a.heading=Math.atan2(ux,uz);
      a.beat+=dt*2.8*TAU;a.flap=Math.sin(a.beat)*.75;a.spread=1;a.neck=1.42;a.gait=0;a.pitch=0;
    },
    cottontail(a,g,dt,d){
      const rule=wildlifeKinds.cottontail;
      if(a.state==='idle'){
        if(calm)return;
        if(d<rule.flee){a.state='bolt';a.moving=false;a.timer=0;a.left=17+random()*8;return;}
        // Sit still while watched, feed and hop a little otherwise.
        if(d<rule.alarm){ease(a,'neck',-.25,dt,10);a.moving=false;a.gait=0;return;}
        roam(a,dt,1.1,[2,9],3.5);
        ease(a,'neck',a.moving?0:.45+Math.sin(now*7+a.beat)*.12,dt,6);
      }else{
        // Bolt for cover, jinking as it goes.
        if((a.timer-=dt)<=0){
          const flee=away(a),hide=Math.atan2(g.cover[0]-a.x,g.cover[1]-a.z),bend=((hide-flee)%TAU+TAU*1.5)%TAU-Math.PI;
          a.aim=flee+clamp(bend,-.7,.7)+(random()-.5);a.timer=.25+random()*.3;
          // The first spring is straight away, whichever way it was facing.
          if(a.speed===0)a.heading=a.aim;
        }
        turnTo(a,a.aim,9,dt);ease(a,'neck',0,dt,10);
        if(!tread(a,6.6,dt))a.aim+=1.2;
        a.left-=6.6*dt;
        if(a.left<=0&&d>rule.alarm){a.state='idle';a.gait=0;a.timer=6+random()*8;if(habitat.lawn(a.x,a.z,.5)){a.hx=a.x;a.hz=a.z;}}
      }
    },
    hawk(a,g,dt){
      // Wide slow circles on set wings, with a few beats now and then.
      const speed=10.5,turn=speed/g.radius;
      a.side+=turn*dt;
      a.x=g.x+Math.sin(a.side)*g.radius;a.z=g.z+Math.cos(a.side)*g.radius;
      a.y=g.height+Math.sin(a.side*.37)*7;a.heading=a.side+Math.PI/2;a.roll=-.24;a.spread=1;
      a.timer-=dt;if(a.timer<-1.6)a.timer=7+random()*16;
      a.flap=a.timer<0&&!calm?.16+Math.sin(-a.timer*TAU*2.5)*.45:.16;
    }
  };

  // Frogs and idle birds call when there is someone near enough to hear.
  function calls(g,dt){
    if((g.call-=dt)>0)return;
    const far=Math.hypot(g.x-walker.x,g.z-walker.z);
    if(g.kind==='frog'){g.call=3+random()*9;if(far<110)voice('frog',g.x,g.z);}
    else if(g.kind==='goose'){g.call=14+random()*40;if(far<120){const a=g.animals[0];voice('goose',a.x,a.z);}}
    else if(g.kind==='hawk'){g.call=30+random()*45;if(far<380){const a=g.animals[0];voice('hawk',a.x,a.z);}}
    else g.call=60;
  }

  let roster=[],cursor=0,lastX=Infinity,lastZ=Infinity,level=wildlifeLevels.auto;
  // The groups worth moving: in season, kept at this graphics level, and near enough to see.
  function muster(x,z){
    lastX=x;lastZ=z;stale=false;
    const next=[];
    for(const g of groups){
      const rule=wildlifeKinds[g.kind],reach=(rule.view||110)*level.reach+40;
      // A group may keep to fewer seasons than its kind: some squirrels stay in the drey all winter.
      const on=out.has(g.kind)&&(!g.seasons||g.seasons.includes(season))&&g.rank<level.share&&(g.roams||(g.x-x)**2+(g.z-z)**2<reach*reach);
      if(on)next.push(g);
      else if(g.active)for(const a of g.animals)settle(a);
      if(on&&!g.active)g.last=now;
      g.active=on;
    }
    roster=next;cursor=0;
  }
  const frustum=new T.Frustum(),sight=new T.Matrix4(),ball=new T.Sphere(new T.Vector3(),2.6),facing=new T.Vector3();
  const seen=(x,y,z,r=1)=>frustum.intersectsSphere(ball.set(ball.center.set(x,y,z),r));
  const flies=kind=>kind!=='squirrel'&&kind!=='chipmunk';

  // ---- the company: the few that keep near the visitor ----
  // A place 6 to 18 m off in the half of the campus the camera faces, out of reach of the
  // animal's alarm, on open grass the walker can see: a squirrel by a climbable trunk.
  function spotFor(g,look){
    const rule=wildlifeKinds[g.kind],near=Math.max(6,(rule.flush??rule.flee)+1.5),farther=g.kind==='crow'?19:Math.min(18,near+9);
    for(let i=0;i<20;i++){
      // Nearer places more often than further ones: close is the point.
      const t=look+(random()-.5)*Math.PI*.9,r=near+random()**1.7*(farther-near);
      let x=walker.x+Math.sin(t)*r,z=walker.z+Math.cos(t)*r,tree=null;
      if(g.kind==='squirrel'){
        tree=habitat.nearestTrunk(x,z,10);
        if(!tree||tree.base<1.8||tree.height<6)continue;
        const side=Math.atan2(walker.x-tree.x,walker.z-tree.z)+(random()-.5)*2.4,off=tree.radius+1+random()*2.5;
        x=tree.x+Math.sin(side)*off;z=tree.z+Math.cos(side)*off;
        const d=Math.hypot(x-walker.x,z-walker.z);
        if(d<near||d>farther)continue;
      }
      if(!habitat.lawn(x,z,1)||!habitat.clearLine(walker.x,walker.z,x,z))continue;
      if(company.some(o=>o!==g&&o.placed&&Math.hypot(o.x-x,o.z-z)<4))continue;
      return {x,z,tree};
    }
    return null;
  }
  // Where it comes on from, out of the picture, so that nothing appears in plain view:
  // a bird from the sky behind the camera, a squirrel or chipmunk from beyond the edge of the view.
  function entryFor(g,x,z,eye,fx,fz){
    if(flies(g.kind)){
      for(let i=0;i<6;i++){
        const back=3+random()*4,s=(random()<.5?-1:1)*(2+random()*8),ex=eye.x-fx*back+fz*s,ez=eye.z-fz*back-fx*s;
        const ey=Math.max(ground(ex,ez),eye.y)+5+random()*4;
        if(!seen(ex,ey,ez,1.5)&&habitat.inBounds(ex,ez)&&!habitat.underRoof(ex,ez)&&habitat.clearLine(ex,ez,x,z))return [ex,ey,ez];
      }
      return null;
    }
    const side=Math.sign((x-eye.x)*fz-(z-eye.z)*fx)||1;
    for(const s of [side,-side])for(let k=2;k<=17;k+=1.5){
      const ex=x+fz*s*k,ez=z-fx*s*k;
      if(!dry(ex,ez)||habitat.underRoof(ex,ez)||habitat.nearPath(ex,ez,-.2)&&k<4)break;
      if(!seen(ex,ground(ex,ez)+.3,ez,1))return [ex,ground(ex,ez),ez];
    }
    return null;
  }
  function place(g,look,eye,fx,fz,direct){
    const spot=spotFor(g,look);
    if(!spot)return false;
    const {x,z}=spot;
    let from=null;
    // Straight onto its place only where the camera is not looking, or when the whole view is new.
    if(!direct&&seen(x,ground(x,z)+.3,z,1.5)){
      if(calm)return false;
      from=entryFor(g,x,z,eye,fx,fz);
      if(!from)return false;
    }
    g.x=x;g.z=z;g.tree=spot.tree;g.placed=true;g.unseen=0;g.quiet=99;g.last=now;
    const beyond=Math.atan2(x-walker.x,z-walker.z);
    g.hole=from&&!flies(g.kind)?[from[0],from[2]]:[x+Math.sin(beyond)*3,z+Math.cos(beyond)*3];
    g.animals.forEach((a,i)=>{
      let ox=x,oz=z;
      for(let k=0;i&&k<6;k++){
        const t=random()*TAU,r=1+random()*2,u=x+Math.sin(t)*r,v=z+Math.cos(t)*r;
        if(habitat.lawn(u,v,.8)){ox=u;oz=v;break;}
      }
      a.ox=ox;a.oz=oz;a.turn=random()*TAU;settle(a);a.urge=3+random()*10;a.timer=random()*2;a.stuck=0;
      if(!from)return;
      if(flies(a.kind)){
        // A little apart in the air, but each on a line clear of every roof.
        a.x=from[0]+(random()-.5)*2;a.z=from[2]+(random()-.5)*2;a.y=from[1]+random();
        if(habitat.underRoof(a.x,a.z)||!habitat.clearLine(a.x,a.z,ox,oz)){a.x=from[0];a.z=from[2];}
        if(!habitat.clearLine(a.x,a.z,ox,oz)){a.ox=a.hx=ox=x;a.oz=a.hz=oz=z;}
        a.tx=ox;a.tz=oz;a.heading=Math.atan2(ox-a.x,oz-a.z);takeOff(a);a.speed=4;
      }else{
        a.x=from[0];a.z=from[2];a.y=ground(a.x,a.z);a.state='arrive';a.heading=Math.atan2(ox-a.x,oz-a.z);
      }
    });
    // A last look: if any one of them would be in the picture already, it waits for another place.
    if(!direct&&g.animals.some(a=>seen(a.x,a.y+.2,a.z,.8))){g.placed=false;for(const a of g.animals)a.hidden=true;return false;}
    return true;
  }
  // A run in from the edge of the view to its place on the grass.
  function arrive(a,dt){
    const dx=a.ox-a.x,dz=a.oz-a.z,far=Math.hypot(dx,dz);
    turnTo(a,Math.atan2(dx,dz),8,dt);ease(a,'flap',-.6,dt,10);
    const ran=far>.3&&tread(a,a.kind==='chipmunk'?3.8:4.4,dt,passable);
    if(!ran)a.stuck+=dt;
    if(far<=.3||a.stuck>1.5){a.state='idle';a.moving=false;a.speed=0;a.gait=0;a.timer=.5+random();}
  }
  let nextArrival=0;
  function escort(dt,eye,jumped){
    camera.getWorldDirection(facing);
    let fx=facing.x,fz=facing.z;const flat=Math.hypot(fx,fz)||1;fx/=flat;fz/=flat;
    const look=Math.atan2(fx,fz),allowed=level.share<.6?4:company.length;
    for(const g of company){
      const on=out.has(g.kind)&&g.rank<allowed;
      if(!on||jumped){if(g.placed){g.placed=false;for(const a of g.animals)a.hidden=true;}}
      g.active=on;
      if(!on)continue;
      if(g.placed){
        let view=false,near=Infinity,coming=false;
        for(const a of g.animals){
          near=Math.min(near,Math.hypot(a.x-walker.x,a.z-walker.z));
          coming||=a.state==='arrive'||a.state==='fly'&&!a.hidden;
          if(!a.hidden&&seen(a.x,a.y+.2,a.z,.8))view=true;
        }
        g.unseen=view||coming?0:g.unseen+dt;
        // Out of sight and left behind, or gone to ground: free to come on again somewhere ahead.
        if(!view&&!coming&&(near>26||g.unseen>(g.animals.every(a=>a.hidden)?2:4.5))){g.placed=false;for(const a of g.animals)a.hidden=true;}
      }
      if(!g.placed&&(jumped||now>=nextArrival&&now>=(g.retry??0))){
        if(place(g,look,eye,fx,fz,jumped)){if(!jumped)nextArrival=now+1+random()*1.8;}
        else g.retry=now+.6+random()*.6;
      }
      if(!g.placed||dt<=0)continue;
      const elapsed=Math.min(.25,dt);
      let near=Infinity;
      for(const a of g.animals)near=Math.min(near,Math.hypot(a.x-walker.x,a.z-walker.z));
      g.near=near;g.quiet=near>(wildlifeKinds[g.kind].alarm??0)+12?g.quiet+elapsed:0;g.last=now;
      for(const a of g.animals){
        if(a.state==='arrive'){if(!calm)arrive(a,elapsed);}
        else if(a.state!=='hide')behave[g.kind](a,g,elapsed,Math.hypot(a.x-walker.x,a.z-walker.z));
      }
    }
  }
  let camera=null;
  function update(dt,t,view,at=view.position,grade='auto'){
    camera=view;
    const next=wildlifeLevels[grade]??wildlifeLevels.auto;
    if(next!==level){level=next;stale=true;}
    let jumped=walker.x===Infinity;
    if(dt>0){
      const moved=Math.hypot(at.x-walker.x,at.z-walker.z);
      jumped||=!(moved<20);
      walker.speed=moved<20?walker.speed*.8+moved/dt*.2:0;
      walker.vx=moved<20?walker.vx*.8+(at.x-walker.x)/dt*.2:0;walker.vz=moved<20?walker.vz*.8+(at.z-walker.z)/dt*.2:0;
      walker.x=at.x;walker.z=at.z;
    }else if(walker.x===Infinity){walker.x=at.x;walker.z=at.z;}
    now=t;
    // Reduced motion: every animal goes back to its place and stays, with no flocking, fleeing or darting.
    const still=stillness();
    if(still&&!calm)for(const g of [...roster,...company])if(!g.company||g.placed)for(const a of g.animals)if(a.state!=='idle'&&a.state!=='hide')settle(a);
    calm=still;
    if(stale||(at.x-lastX)**2+(at.z-lastZ)**2>144)muster(at.x,at.z);
    if(fireflies&&fireflies.points.visible){
      fireflies.uniforms.clock.value=calm?t*.5:t;fireflies.uniforms.still.value=calm?1:0;
      fireflies.points.geometry.setDrawRange(0,Math.round(fireflies.count*level.fireflies));
    }
    function move(g){
      const elapsed=Math.min(.25,t-g.last);
      g.last=t;
      if(elapsed<=0)return 0;
      let near=Infinity;
      for(const a of g.animals)near=Math.min(near,Math.hypot(a.x-walker.x,a.z-walker.z));
      // Quiet means nobody near the animals or near the place they want to come back to.
      g.near=near;g.quiet=Math.min(near,Math.hypot(g.x-walker.x,g.z-walker.z))>(wildlifeKinds[g.kind].alarm??0)+12?g.quiet+elapsed:0;
      calls(g,elapsed);
      const step=behave[g.kind];
      if(step)for(const a of g.animals)step(a,g,elapsed,Math.hypot(a.x-walker.x,a.z-walker.z));
      return step?g.animals.length:0;
    }
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(sight.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix));
    escort(dt,camera.position,jumped);
    // Birds crossing the sky move every frame; the rest share a budget and catch up on a later one.
    if(dt>0)for(const g of roster)if(g.roams)move(g);
    if(dt>0)for(let spent=0,seen=0;seen<roster.length&&spent<level.steps;seen++){
      const g=roster[cursor++%roster.length];
      if(!g.roams)spent+=move(g);
    }
    // Draw the ones the camera can see and near enough to make out. The view was worked out
    // above from where the camera is now, so a quick turn of the head shows them at once.
    const eye=camera.position;
    for(const pool of pools.values())pool.mesh.count=0;
    const winterCoat=season==='autumn'||season==='winter'?1:0;
    for(const g of [...roster,...company]){
      if(g.company&&!g.placed)continue;
      const pool=pools.get(wildlifeModel(g.kind));
      if(!pool)continue;
      const reach=wildlifeKinds[g.kind].view*level.reach,{mesh,pose,aux}=pool;
      for(const a of g.animals){
        if(a.hidden)continue;
        const dx=a.x-eye.x,dz=a.z-eye.z;
        if(dx*dx+dz*dz>reach*reach||!frustum.intersectsSphere(ball.set(ball.center.set(a.x,a.y+.4,a.z),2.6)))continue;
        const i=mesh.count++;
        dummy.position.set(a.x,a.y,a.z);dummy.rotation.set(a.pitch,a.heading,a.roll);dummy.scale.setScalar(a.size);dummy.updateMatrix();
        mesh.setMatrixAt(i,dummy.matrix);
        pose.setXYZW(i,a.neck,a.flap,a.gait,a.spread);aux.setXY(i,a.wake,a.kind==='deer'?winterCoat:a.variant);
      }
    }
    for(const {mesh,pose,aux} of pools.values()){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=pose.needsUpdate=aux.needsUpdate=true;
    }
  }
  return api;
}
