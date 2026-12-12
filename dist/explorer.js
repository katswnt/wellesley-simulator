import * as THREE from './vendor/three.module.min.js';
import {cleanOutfit,loadOutfit} from './explorer-outfit.js';
import {createCycle,cycleFit} from './explorer-bike.js';
import {paceIndex,paces} from './pace.js';

// The campus explorer: a walker in a long coat, scarf and bobble hat with a canvas
// satchel-backpack, jointed from rigid prisms. Forward is +Z; +X is the left side.
const clamp=THREE.MathUtils.clamp;
const ease=(rate,dt)=>dt>0?1-Math.exp(-rate*dt):1;
const thigh=.43,shin=.47,upperArm=.27,foreArm=.3,hipHeight=.9,hipWide=.095,shoulderWide=.235,shoulderHigh=.49,chest=1.05;
const tau=Math.PI*2;
// The stride turns from a walk into a full run by the Run pace, and leans into a sprint above it.
const [walkSpeed,runSpeed,sprintSpeed]=['walk','run','sprint'].map(id=>paces[paceIndex(id)].foot);
const running=speed=>clamp((speed-walkSpeed)/(runSpeed-walkSpeed),0,1);
const sprinting=speed=>clamp((speed-runSpeed)/(sprintSpeed-runSpeed),0,1);
const shoeY=-.418,shoeZ=.04,shoeRadius=.052,shoeLength=.11;
const shoeReach=Math.hypot(shoeY,shoeZ),shoeAngle=Math.atan2(-shoeZ,-shoeY);

// A boot's corners with repeats left out, once per shape. The capsule repeats its tip eleven times at
// each end and its seam once per ring: 198 corners, 184 of them different.
const cornersOf=new WeakMap();
export function distinctCorners(geometry){
  let list=cornersOf.get(geometry);
  if(!list){
    const p=geometry.attributes.position,seen=new Set();list=[];
    for(let i=0;i<p.count;i++){
      const key=p.getX(i).toFixed(6)+' '+p.getY(i).toFixed(6)+' '+p.getZ(i).toFixed(6);
      if(!seen.has(key)){seen.add(key);list.push(i);}
    }
    cornersOf.set(geometry,list);
  }
  return list;
}
function paint(colour){return new THREE.MeshLambertMaterial({color:colour});}
// Rounded parts: a tapered tube, a ball, and a shape turned from [radius, height] points.
function tube(top,bottom,height){return new THREE.CylinderGeometry(top,bottom,height,12,1);}
function ball(radius,around=14,up=10){return new THREE.SphereGeometry(radius,around,up);}
function turned(points){return new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),16);}
function block(w,h,d){return new THREE.BoxGeometry(w,h,d);}
// Swept hair tapers from a high forehead to the nape. Fold the last row into
// the head so the hairline has an edge from both profile views.
function sweptHair(){
  const around=48,rows=10,vertices=[0,.292,0],indices=[];
  for(let row=1;row<=rows+1;row++){
    const t=Math.min(row/rows,1);
    for(let column=0;column<around;column++){
      const angle=column*tau/around,front=Math.cos(angle),side=Math.sin(angle);
      const hairline=1.79-.78*front+.13*Math.sin(2*angle)-.09*Math.cos(3*angle);
      const down=t*hairline,span=Math.sin(down);
      const wave=.004*span*Math.cos(8*angle+3.4*t+.55*front);
      const rim=row>rows?-.016:0;
      vertices.push((.140+wave+rim)*span*side,.14+(.152+wave+rim)*Math.cos(down),(.145+wave+rim)*span*front);
      const here=1+(row-1)*around+column,next=1+(row-1)*around+(column+1)%around;
      if(row===1)indices.push(0,here,next);
      else indices.push(here-around,here,next,next,next-around,here-around);
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  shape.setIndex(indices);shape.computeVertexNormals();
  return shape;
}
// A single lock wraps over the oval knot, with both tips tucked inside it.
function bunCoil(){
  const points=[];
  for(let i=0;i<=40;i++){
    const t=i/40,down=.05+2.08*t,turn=-.35+tau*1.55*t;
    const tuck=Math.min(1,.78+t*3,.78+(1-t)*3);
    points.push(new THREE.Vector3(.085*tuck*Math.sin(down)*Math.cos(turn),
      .064*tuck*Math.sin(down)*Math.sin(turn),-.070*tuck*Math.cos(down)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),42,.012,7,false);
}
function joint(parent,x=0,y=0,z=0){const node=new THREE.Group();node.position.set(x,y,z);parent.add(node);return node;}
function add(parent,geometry,material,x=0,y=0,z=0){
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;
}
// Two-segment reach in the body's side plane. Returns the upper angle and the bend
// for a target dy below and dz ahead of the joint; knees fold back, elbows forward.
function reach(first,second,dy,dz,elbow=false){
  const far=clamp(Math.hypot(dy,dz),Math.abs(first-second)+.01,first+second-.004);
  const line=Math.atan2(-dz,-dy);
  const inner=Math.acos(clamp((first*first+far*far-second*second)/(2*first*far),-1,1));
  const fold=Math.PI-Math.acos(clamp((first*first+second*second-far*far)/(2*first*second),-1,1));
  return elbow?[line+inner,-fold]:[line-inner,fold];
}

const rest={hipL:0,hipR:0,splayL:0,splayR:0,kneeL:.04,kneeR:.04,armL:.04,armR:.04,outL:.07,outR:.07,elbowL:-.1,elbowR:-.1,
  bend:0,twist:0,nod:0,look:0,pitch:0,bank:0,drop:0,shift:0,float:0};
const poseKeys=Object.keys(rest);

export function createFigure(initial){
  let outfit=cleanOutfit(initial);
  const root=new THREE.Group();root.name='Explorer';root.rotation.order='YXZ';
  const coat=paint(outfit.coat),knit=paint(outfit.hat),hair=paint(outfit.hair),skin=paint(outfit.skin);
  const cloth=paint(outfit.legs),boot=paint(outfit.shoes),canvas=paint(outfit.bag),strap=paint('#6d4a2a'),wool=paint('#f1e9d2'),ink=paint('#23272d');
  const materials=[coat,knit,hair,skin,cloth,boot,canvas,strap,wool,ink];
  // The coat is turned like a pot and seen from inside at the hem, so it is drawn on both faces.
  coat.side=THREE.DoubleSide;
  // The joints never change. What hangs on them is put on again by dress() whenever the
  // build, the season's clothes or the hair style changes.
  const lean=joint(root,0,chest,0),frame=joint(lean,0,-chest,0),pelvis=joint(frame,0,hipHeight,0);
  const hem=joint(pelvis,0,.03,0),trunk=joint(pelvis,0,.02,0),pack=joint(trunk,0,.29,-.2),neck=joint(trunk,0,.58,0);
  const limbs={},shoes={};
  for(const [side,s] of [['L',1],['R',-1]]){
    const hip=joint(pelvis,s*hipWide,0,0),knee=joint(hip,0,-thigh,0);
    const arm=joint(trunk,s*shoulderWide,shoulderHigh,0),elbow=joint(arm,0,-upperArm,0);
    Object.assign(limbs,{['hip'+side]:hip,['knee'+side]:knee,['arm'+side]:arm,['elbow'+side]:elbow});
  }
  let parts=[],longCoat=true;
  const put=(...args)=>{const mesh=add(...args);parts.push(mesh);return mesh;};
  function dress(){
    for(const mesh of parts){mesh.removeFromParent();mesh.geometry.dispose();}
    parts=[];
    const cold=outfit.season==='cold',broad=outfit.build==='masculine';
    longCoat=cold&&!broad;
    // A broader build squares the shoulders and straightens the waist.
    const wide=broad?.257:shoulderWide;
    limbs.armL.position.x=wide;limbs.armR.position.x=-wide;
    put(trunk,turned(broad?[[.206,-.02],[.2,.12],[.205,.28],[.226,.41],[.238,.475],[.216,.52],[.135,.565],[.075,.59]]
      :[[.216,-.02],[.206,.12],[.196,.28],[.208,.4],[.216,.47],[.2,.515],[.13,.56],[.07,.59]]),coat).scale.z=.72;
    // Seat of the trousers or shorts, then whatever the top does below the waist:
    // a long coat's skirt, a short jacket's hem, or the edge of a T-shirt.
    put(pelvis,turned([[0,-.1],[.16,-.095],[.198,-.01],[.2,.09]]),cloth).scale.z=.7;
    put(hem,turned(longCoat?[[0,-.35],[.285,-.35],[.262,-.2],[.228,-.05],[.214,.06]]
      :cold?[[.226,-.13],[.218,-.04],[.208,.06]]:[[broad?.212:.22,-.07],[broad?.207:.215,.06]]),coat).scale.z=.72;
    if(cold){
      for(const y of [.14,.25,.36])put(trunk,ball(.017,8,6),wool,0,y,broad?.15:.146);
      const scarf=put(trunk,new THREE.TorusGeometry(.098,.046,8,16),knit,0,.565,0);scarf.rotation.x=Math.PI/2;scarf.scale.y=.86;
      put(trunk,block(.08,.25,.036),knit,.072,.42,broad?.147:.14).rotation.z=-.07;
    }
    put(pack,block(.26,.28,.12),canvas);put(pack,tube(.06,.06,.26),canvas,0,.14,0).rotation.z=Math.PI/2;
    put(pack,block(.27,.1,.13),strap,0,.1,-.004);put(pack,block(.16,.1,.03),strap,0,-.06,-.07);
    // Head, hair and hat turn together on the neck.
    put(neck,tube(.05,.058,.08),skin,0,.02,0);
    put(neck,ball(.135),skin,0,.14,0).scale.set(.96,1.05,1);
    for(const x of [-.048,.048])put(neck,ball(.016,8,6),ink,x,.15,.121);
    if(outfit.hairStyle==='bun'){
      put(neck,sweptHair(),hair);
      put(neck,ball(1,20,14),hair,0,.096,-.157).scale.set(.085,.064,.070);
      put(neck,bunCoil(),hair,0,.096,-.157);
    }else{
      put(neck,ball(.146),hair,0,.165,-.02);
      if(outfit.hairStyle!=='short')put(neck,ball(.125),hair,0,.06,-.055).scale.set(1.12,1,.8);
      if(outfit.hairStyle==='long')put(neck,ball(.115),hair,0,-.1,-.085).scale.set(1.18,1.9,.55);
    }
    if(cold){
      put(neck,new THREE.SphereGeometry(.158,14,8,0,tau,0,Math.PI/2),knit,0,.2,-.03);
      put(neck,tube(.163,.163,.05),knit,0,.2,-.03);
      put(neck,ball(.05,10,8),wool,0,.38,-.03);
    }
    for(const side of ['L','R']){
      const hip=limbs['hip'+side],knee=limbs['knee'+side],arm=limbs['arm'+side],elbow=limbs['elbow'+side];
      const shoe=put(knee,new THREE.CapsuleGeometry(shoeRadius,shoeLength,4,10),boot,0,shoeY,shoeZ);
      shoe.rotation.x=Math.PI/2;shoe.scale.x=1.12;shoes[side]=shoe;
      put(arm,ball(.06,10,8),coat);
      if(cold){
        // Trousers, boots, sleeves and mittens.
        put(hip,tube(.078,.062,thigh),cloth,0,-thigh/2,0);
        put(knee,ball(.062,10,8),cloth);put(knee,tube(.06,.05,.37),cloth,0,-.185,0);
        put(knee,tube(.056,.062,.12),boot,0,-.36,0);
        put(arm,tube(.06,.053,upperArm),coat,0,-upperArm/2,0);
        put(elbow,ball(.053,10,8),coat);put(elbow,tube(.052,.046,.23),coat,0,-.115,0);
        put(elbow,tube(.051,.051,.03),wool,0,-.225,0);put(elbow,ball(.056,10,8),knit,0,-.27,0).scale.set(1,1.2,1.05);
      }else{
        // Shorts, socks, bare arms and short sleeves.
        put(hip,tube(.086,.08,.27),cloth,0,-.135,0);put(hip,tube(.07,.058,thigh),skin,0,-thigh/2,0);
        put(knee,ball(.058,10,8),skin);put(knee,tube(.056,.046,.37),skin,0,-.185,0);
        put(knee,tube(.05,.054,.07),wool,0,-.345,0);
        put(arm,tube(.066,.062,.13),coat,0,-.065,0);put(arm,tube(.05,.046,upperArm),skin,0,-upperArm/2,0);
        put(elbow,ball(.046,10,8),skin);put(elbow,tube(.045,.038,.23),skin,0,-.115,0);
        put(elbow,ball(.046,10,8),skin,0,-.262,0).scale.set(1,1.25,.85);
      }
    }
  }
  dress();

  const now={...rest},want={...rest};
  let clock=0,stride=0,stroke=0,crawl=0;
  function wear(next){
    const before=outfit;
    outfit=cleanOutfit(next,outfit);
    coat.color.set(outfit.coat);knit.color.set(outfit.hat);hair.color.set(outfit.hair);skin.color.set(outfit.skin);
    cloth.color.set(outfit.legs);boot.color.set(outfit.shoes);canvas.color.set(outfit.bag);pack.visible=outfit.pack;
    if(['build','season','hairStyle'].some(key=>before[key]!==outfit[key]))dress();
    return outfit;
  }
  wear(outfit);
  function step(speed,lift=0){
    // A sprint drives the arms and knees harder and leans the trunk further forward.
    const run=running(speed),drive=sprinting(speed),go=clamp(speed/1.1,0,1),a=(.5+.42*run+.18*drive)*go;
    const s=Math.sin(stride),c=Math.cos(stride),fold=.75+.75*run+.35*drive+lift;
    want.hipL=-a*s-.1*run-lift*.35*Math.max(0,c);want.hipR=a*s-.1*run-lift*.35*Math.max(0,-c);
    want.kneeL=.1*go+fold*go*Math.max(0,c);want.kneeR=.1*go+fold*go*Math.max(0,-c);
    want.armL=(.85+.25*drive)*a*s;want.armR=-(.85+.25*drive)*a*s;
    want.elbowL=want.elbowR=-.12-(.2+1.15*run+.2*drive)*go;
    want.bend=.05*go+.17*run+.13*drive;want.twist=.16*a*s;want.drop=-.05*go*Math.abs(s);
  }
  // Breathing and a slow look around while standing.
  function idle(){
    want.bend=.015*Math.sin(clock*1.7);want.look=.16*Math.sin(clock*.43);
    want.armL=.04+.02*Math.sin(clock*1.7);want.armR=.04-.02*Math.sin(clock*1.7);
  }
  const contact=new THREE.Vector3(),shoeTarget=new THREE.Vector3();
  function plantShoes(footing){
    for(const side of ['L','R']){
      const shoe=shoes[side],hip=limbs['hip'+side],knee=limbs['knee'+side];
      // Keep the stride’s horizontal reach. Bend the leg where its heel or
      // toe would pass below the paving, including when it straddles a curb.
      // Every corner of the boot can catch a step, the top of the toe included, so none is skipped;
      // only repeated corners are, which ask the ground the same question twice.
      const vertices=shoe.geometry.attributes.position,corners=distinctCorners(shoe.geometry);
      let remaining=.68;
      for(let pass=0;pass<4&&remaining>.005;pass++){
        let lift=0;
        for(const i of corners){
          contact.fromBufferAttribute(vertices,i).applyMatrix4(shoe.matrixWorld);
          const height=footing(contact.x,contact.z,root.position.y);
          if(height<=root.position.y+.85)lift=Math.max(lift,height-contact.y);
        }
        if(lift<=.006)break;
        const correction=Math.min(remaining,lift+.003);
        remaining-=correction;
        shoe.getWorldPosition(shoeTarget);
        shoeTarget.y+=correction;
        hip.parent.worldToLocal(shoeTarget).sub(hip.position);
        const [upper,bend]=reach(thigh,shoeReach,shoeTarget.y,shoeTarget.z);
        hip.rotation.x=upper;knee.rotation.x=bend-shoeAngle;
        hip.updateWorldMatrix(false,true);
      }
    }
  }
  // s.calm is the visitor's reduced-motion setting. It stills what moves with nobody steering: the standing
  // sway, the treading of water and the swing on a ledge. Strides, strokes and climbs still follow the controls.
  function pose(dt,s={}){
    clock+=dt;
    const speed=s.speed||0,alive=s.calm?0:1;
    Object.assign(want,rest);
    let quick=14;
    if(s.riding){
      // Feet follow the pedals and mittens stay on the grips.
      const {seat,bracket,crank,grip}=cycleFit,turn=s.crank||0,tip=.2+clamp(speed,0,10)*.012;
      want.bend=tip;want.nod=-tip*.7;want.drop=seat.y-hipHeight;want.shift=seat.z;
      for(const [side,sg] of [['L',1],['R',-1]]){
        const pedalY=bracket.y+.03+sg*crank*Math.cos(turn),pedalZ=bracket.z+sg*crank*Math.sin(turn);
        const [hip,knee]=reach(thigh,shin,pedalY-seat.y,pedalZ-seat.z);
        want['hip'+side]=hip;want['knee'+side]=knee;want['splay'+side]=.05;
        const shoulderY=seat.y+.02+shoulderHigh*Math.cos(tip),shoulderZ=seat.z+shoulderHigh*Math.sin(tip);
        const [arm,elbow]=reach(upperArm,foreArm,grip.y-shoulderY,grip.z-shoulderZ,true);
        want['arm'+side]=arm-tip;want['elbow'+side]=elbow;want['out'+side]=.06;
      }
      quick=40;
    }else if(s.toss!==undefined){
      // Float in a shallow seated tuck, then straighten for the splash.
      const tuck=Math.sin(Math.PI*(.23+.77*s.toss));
      want.hipL=-1.32*tuck;want.hipR=-1.05*tuck;
      want.kneeL=.95*tuck;want.kneeR=1.16*tuck;
      want.outL=1.25+.94*tuck;want.outR=1.14+.91*tuck;
      want.armL=want.armR=-.28;want.elbowL=want.elbowR=-.45;
      want.bend=.26*tuck;want.nod=-.18*tuck;want.pitch=-.56*tuck;
      quick=24;
    }else if(s.lift!==undefined){
      // Reach in together, straighten the knees, then follow the lift.
      const dip=.16*(1-s.lift);
      want.drop=-dip;want.kneeL=want.kneeR=dip*6.2;
      want.hipL=want.hipR=-want.kneeL*.5;
      const [arm,elbow]=reach(upperArm,foreArm,.18+s.lift*.32,.47-.19*s.lift,true);
      want.armL=want.armR=arm;want.elbowL=want.elbowR=elbow;
      want.nod=-.3;quick=30;
    }else if(s.cheer!==undefined){
      const beat=s.calm?0:Math.sin(s.cheer);
      want.outL=2.38+.24*beat;want.outR=2.35-.28*beat;
      want.elbowL=want.elbowR=-.3;want.nod=-.17;
      want.drop=-.032*(1+beat);want.kneeL=want.kneeR=.22*(1+beat);
      want.hipL=want.hipR=-want.kneeL/2;
    }else if(s.swimming){
      // Sculling and an eggbeater kick while still; a crawl once under way.
      crawl+=(clamp((speed-.3)/.9,0,1)-crawl)*ease(3.5,dt);
      stroke+=dt*(2.2+speed*2.2);
      const mix=(still,moving)=>still+(moving-still)*crawl,a=Math.sin(stroke),b=Math.cos(stroke);
      const beat=alive*Math.sin(clock*4.2),scull=alive*Math.cos(clock*4.2),kick=Math.sin(stroke*2.6);
      want.pitch=mix(.1,1.3);want.float=mix(-.13,.12);want.nod=mix(-.05,-.8);want.bank=.14*a*crawl;
      want.armL=mix(-.85+.2*beat,-1.7+1.3*a);want.armR=mix(-.85-.2*beat,-1.7-1.3*a);
      want.outL=mix(.85+.25*scull,.12+.4*Math.max(0,-b));want.outR=mix(.85-.25*scull,.12+.4*Math.max(0,b));
      want.elbowL=mix(-.7,-.25-.5*Math.max(0,-b));want.elbowR=mix(-.7,-.25-.5*Math.max(0,b));
      want.hipL=mix(-.5+.35*beat,.24*kick);want.hipR=mix(-.5-.35*beat,-.24*kick);
      want.splayL=mix(.24,.03);want.splayR=mix(.24,.03);
      want.kneeL=mix(1-.35*beat,.2+.22*Math.max(0,kick));want.kneeR=mix(1+.35*beat,.2+.22*Math.max(0,-kick));
    }else if(s.seated){
      // The bottom of the trousers is 10 cm below the hip joint. Settle
      // onto the actual slab, fold the knees and rest both hands on the lap.
      want.drop=(s.seatHeight??.55)+.096-hipHeight;
      want.hipL=-1.48;want.hipR=-1.51;
      want.kneeL=1.32;want.kneeR=1.57;
      want.splayL=want.splayR=.065;
      want.bend=.12+.014*alive*Math.sin(clock*1.55);
      want.nod=s.reading?.48:-.1;
      want.look=(s.reading?.055:.26)*alive*Math.sin(clock*.37);
      want.armL=want.armR=s.table?-.31:.02;
      want.elbowL=want.elbowR=s.table?-1.63:-1.22;
      want.outL=want.outR=-.11;
      quick=10;
    }else if(s.hold==='ledge'||s.hold==='climb'){
      // Hanging by both mittens, then one knee comes up as the arms push down.
      const over=s.hold==='climb'?clamp(s.amount||0,0,1):0,heave=Math.sin(Math.PI*over),sway=s.hold==='ledge'?.05*alive*Math.sin(clock*1.6):0;
      want.armL=want.armR=-3+2.4*over;want.elbowL=want.elbowR=-.12-1.25*heave;want.outL=want.outR=.1;
      want.hipL=sway-1.35*heave;want.kneeL=.3+1.4*heave;want.hipR=-sway+.12*heave;want.kneeR=.3+.35*heave;
      want.bend=.3*heave;want.nod=-.38*(1-over);
    }else if(s.airborne){
      const up=clamp((s.vy||0)/6,-1,1),rising=Math.max(0,up),falling=Math.max(0,-up);
      want.hipL=-.75*rising-.3*falling;want.kneeL=1.2*rising+.55*falling;
      want.hipR=.2*rising-.05*falling;want.kneeR=.45*rising+.3*falling;
      want.armL=want.armR=-.45-1.5*falling;want.outL=want.outR=.5+.35*falling;
      want.elbowL=want.elbowR=-.45;want.bend=.1*rising;
    }else{
      const deep=s.wading?clamp((s.depth??.5)/1.1,0,1):0;
      // Metres to a full stride: longer at a run and longer again at a sprint.
      stride=(stride+dt*speed/(2.2+1.2*running(speed)+sprinting(speed))*tau)%tau;
      step(speed,.7*deep);
      if(deep){want.outL=want.outR=.07+.4*deep;want.elbowL=want.elbowR=-.5;}
      if(speed<.2&&alive)idle();
      if(s.talking&&alive){
        want.elbowL-=1.13*s.talking;
        want.outL+=.25*s.talking;want.bend+=.075*s.talking;
        want.nod=.09*Math.sin(clock*4.4)*s.talking;
      }
    }
    if(!s.swimming)crawl=0;
    // A wave to another visitor: s.wave runs from 0 to 1 over its two seconds. The right arm goes up
    // beside the head and swings side to side; under reduced motion it is only held up. On the
    // bicycle the left mitten stays on the handlebar. A swimmer, a climber or a jumper does not wave.
    if(s.wave>=0&&s.wave<1&&!s.swimming&&s.hold!=='ledge'&&s.hold!=='climb'&&!s.airborne){
      const swing=s.calm?0:Math.sin(s.wave*tau*4);
      want.armR=s.riding?-.35:-.15;want.outR=2.45+.32*swing;want.elbowR=-.45;
    }
    const k=s.calm&&s.seated?1:ease(quick,dt);
    for(const key of poseKeys)now[key]+=(want[key]-now[key])*k;
    const {hipL,hipR,kneeL,kneeR,armL,armR,elbowL,elbowR}=limbs;
    hipL.rotation.set(now.hipL,0,now.splayL);hipR.rotation.set(now.hipR,0,-now.splayR);
    kneeL.rotation.x=now.kneeL;kneeR.rotation.x=now.kneeR;
    armL.rotation.set(now.armL,0,now.outL);armR.rotation.set(now.armR,0,-now.outR);
    elbowL.rotation.x=now.elbowL;elbowR.rotation.x=now.elbowR;
    trunk.rotation.set(now.bend,now.twist,0);neck.rotation.set(now.nod,now.look,0);
    // The coat's skirt follows whichever thigh is further forward.
    hem.rotation.x=Math.min(now.hipL,now.hipR)*.55+now.bend*.4;
    // On the saddle the skirt gathers up clear of it, and a swimmer leaves the backpack on the bank.
    hem.scale.y+=((s.seated&&longCoat?.32:s.riding&&longCoat?.42:1)-hem.scale.y)*k;
    pack.visible=outfit.pack&&!s.swimming;
    lean.rotation.set(now.pitch,0,now.bank);lean.position.y=chest+now.float;pelvis.position.set(0,hipHeight+now.drop,now.shift);
    root.updateMatrixWorld(true);
    if(s.footing&&!s.airborne&&!s.wading&&!s.swimming&&!s.riding)plantShoes(s.footing);
  }
  return {
    root,wear,pose,
    get outfit(){return {...outfit};},
    get meshes(){const list=[];root.traverse(node=>{if(node.isMesh&&node.visible&&node.parent.visible)list.push(node);});return list;},
    // World position of the right mitten.
    grip(out){return limbs.elbowR.localToWorld(out.set(0,-.27,0));},
    still(){Object.assign(now,rest);clock=stride=stroke=crawl=0;},
    dispose(){
      root.removeFromParent();
      root.traverse(node=>node.geometry?.dispose());
      for(const material of materials)material.dispose();
    }
  };
}

export function createExplorer({scene,ground=()=>0,footing=ground,spotFree=()=>true,outfit=loadOutfit()}={}){
  const figure=createFigure(outfit),cycle=createCycle({ground,spotFree});
  scene.add(figure.root,cycle.root);
  let riding=false,shown=true;
  const at=new THREE.Vector3();
  return {
    figure:figure.root,cycle:cycle.root,
    get outfit(){return figure.outfit;},
    get riding(){return riding;},get speed(){return cycle.speed;},get heading(){return cycle.heading;},
    wear(next){return figure.wear(next);},
    show(walker,bicycle){figure.root.visible=walker;shown=bicycle;cycle.root.visible=bicycle&&cycle.used;},
    // Stand the walker at pos; the bicycle is put away until it is next asked for.
    place(pos,facing){
      riding=false;cycle.stow();figure.still();
      figure.root.position.copy(pos);figure.root.rotation.set(0,facing,0);figure.pose(0,{footing});
    },
    mount(pos,facing){
      if(riding)return false;
      riding=true;cycle.wheelOut(pos,facing);cycle.root.visible=shown;return true;
    },
    dismount(pos){
      if(!riding)return false;
      riding=false;cycle.park(pos??cycle.root.position);return true;
    },
    pedal(dt,pos,controls){if(riding)cycle.roll(dt,pos,controls);},
    hop(){return riding&&cycle.hop();},
    animate(dt,state){
      const {pos,facing=0}=state;
      if(riding){
        cycle.root.position.copy(pos);figure.root.position.copy(pos);figure.root.rotation.copy(cycle.root.rotation);
        figure.pose(dt,{riding:true,speed:Math.abs(cycle.speed),crank:cycle.crank,wave:state.wave,calm:state.calm});
      }else{
        figure.root.position.copy(pos);figure.root.rotation.set(0,facing,0);
        figure.pose(dt,{...state,footing});
      }
    },
    grip(out=at){return figure.grip(out);},
    dispose(){figure.dispose();cycle.dispose();}
  };
}
