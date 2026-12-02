// Hoop rolling, the College's spring tradition: seniors race down Tupelo Lane
// rolling a wooden hoop with a stick, and the winner goes into Lake Waban.
// The hoop wobbles on a turn, on a downhill, in the air and at a flat-out run.
import * as THREE from './vendor/three.module.min.js';

// The map data does not name Tupelo Lane. It is taken to be the road the Zeta Alpha and
// Tau Zeta Epsilon houses stand on: OpenStreetMap way 9335489, from its head near the
// Academic Quad down to where its turning loop begins between the two houses.
const tupeloWay=9335489;
// Metres from the head of the lane to the start ribbon and from the finish ribbon to the
// loop, and how far a gate post stands outside the edge of the road.
const startAfter=8,finishBefore=4,postOutside=.4;
export const hoopRadius=.45;
// Wobble runs from 0 to `limit`, where the hoop falls. `turn` is wobble per radian
// of turning at a run, `down` is wobble per metre descended beyond `free` m/s,
// `air` is wobble per second off the ground and `ease` is what a steady roll
// sheds each second. `rush` is wobble per second at a flat-out run, fading to none at
// `steady` m/s, so a sprint has to be broken up. For `grace` seconds after a pick-up
// the hoop cannot wobble, so turning back down the lane does not drop it again. A fallen hoop takes `pickup` seconds within `reach` metres.
export const hoopRules=Object.freeze({limit:1,turn:.5,down:3.1,free:.15,air:1.4,ease:.3,runPace:7.2,
  pickup:2.5,reach:2.5,recovered:.25,near:7,stray:35,lead:.6,aside:.7,rush:.42,steady:4.5,grace:2,slack:.6});

const turnTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const ease=(rate,dt)=>1-Math.exp(-rate*dt);
// The point of a polyline nearest (x,z): metres along it, and the gap to it.
function nearestOn(points,x,z) {
  let best={s:0,gap:Infinity,x:points[0][0],z:points[0][1]},along=0;
  for(let i=1;i<points.length;i++) {
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    if(!length)continue;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(length*length)));
    const px=ax+dx*t,pz=az+dz*t,gap=Math.hypot(x-px,z-pz);
    if(gap<best.gap)best={s:along+length*t,gap,x:px,z:pz};
    along+=length;
  }
  return best;
}

// The race: the lane's own line, a start gate near its head and a finish gate by the lake.
export function hoopCourse(geo) {
  const lane=geo.paths.find(way=>way.osmWay===tupeloWay);
  if(!lane)return null;
  // The way ends by closing a loop on itself; the race uses the stem before the loop.
  const [endX,endZ]=lane.points.at(-1),joins=lane.points.findIndex(p=>p[0]===endX&&p[1]===endZ);
  const line=lane.points.slice(0,joins+1).map(p=>[p[0],p[1]]);
  if(line.length<2)return null;
  const marks=[0];
  for(let i=1;i<line.length;i++)marks.push(marks[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
  // A point `s` metres down the lane and the direction of travel there.
  const at=s=>{
    let i=1;
    while(i<line.length-1&&marks[i]<s)i++;
    const [ax,az]=line[i-1],[bx,bz]=line[i],length=marks[i]-marks[i-1],k=(s-marks[i-1])/length;
    return {x:ax+(bx-ax)*k,z:az+(bz-az)*k,dx:(bx-ax)/length,dz:(bz-az)/length};
  };
  const gate=s=>({...at(s),s,half:(lane.width||4)/2+postOutside});
  const startS=startAfter,finishS=marks.at(-1)-finishBefore;
  const start=gate(startS),finish=gate(finishS),wait=at(startS-6);
  const lake=geo.water?.find(body=>body.name==='Lake Waban')?.poly;
  let splash=null;
  if(lake) {
    // The winner is carried to the lake: the splash lands a few metres out from the bank nearest the finish.
    const bank=nearestOn(lake.concat([lake[0]]),finish.x,finish.z),gap=bank.gap||1;
    const ox=(bank.x-finish.x)/gap,oz=(bank.z-finish.z)/gap;
    splash={x:bank.x+ox*5,z:bank.z+oz*5,bank:[bank.x,bank.z],out:[ox,oz]};
  }
  return {line,width:lane.width,at,locate:(x,z)=>nearestOn(line,x,z),start,finish,length:finishS-startS,
    approach:{x:wait.x,z:wait.z,yaw:Math.atan2(wait.dx,wait.dz)},splash};
}

// How fast the wobble grows (or, below zero, settles) for one moment of rolling.
export function wobbleRate({turnRate=0,speed=0,descent=0,airborne=false},rules=hoopRules) {
  const pace=Math.min(1,speed/rules.runPace);
  // Turning slower than `slack` radians a second is free, so small corrections cost nothing.
  const steering=rules.turn*Math.max(0,Math.abs(turnRate)-rules.slack)*(.35+.65*pace)*Math.min(1,speed);
  const hurry=rules.rush*Math.max(0,Math.min(1,(speed-rules.steady)/(rules.runPace-rules.steady)));
  return steering+hurry+(airborne?rules.air:rules.down*Math.max(0,descent-rules.free))-rules.ease;
}

// One race, advanced from the explorer's position each frame. Phases: idle (no
// hoop), ready (hoop in hand, clock not started), rolling, down (hoop fallen,
// clock still running) and done.
export function createHoopRun(course,rules=hoopRules) {
  const hoop={x:0,z:0,heading:0,spin:0,lean:0};
  const run={phase:'idle',time:0,wobble:0,falls:0,pickup:0,left:course.length,hoop};
  let last=null,descent=0,sway=0,grace=0;
  const past=(gate,p)=>(p.x-gate.x)*gate.dx+(p.z-gate.z)*gate.dz;
  const through=(gate,a,b)=>past(gate,a)<0&&past(gate,b)>=0&&Math.abs((b.x-gate.x)*gate.dz-(b.z-gate.z)*gate.dx)<gate.half+1.5;
  const fit=s=>!s.riding&&!s.swimming&&!s.wading;
  // The hoop runs a stride ahead of the explorer's right hand.
  function follow(s,dt) {
    const fx=Math.sin(s.facing),fz=Math.cos(s.facing);
    const tx=s.x+fx*rules.lead-fz*rules.aside,tz=s.z+fz*rules.lead+fx*rules.aside;
    const k=dt===null?1:ease(14,dt),mx=(tx-hoop.x)*k,mz=(tz-hoop.z)*k;
    hoop.x+=mx;hoop.z+=mz;
    if(dt===null)hoop.heading=s.facing;
    else {
      hoop.spin+=Math.hypot(mx,mz)/hoopRadius;
      hoop.heading+=turnTo(hoop.heading,s.facing)*ease(10,dt);
      sway+=dt*(2.5+7*run.wobble);
    }
    hoop.lean=Math.sin(sway)*Math.min(1,run.wobble/rules.limit)*.5;
  }
  function reset() {
    run.phase='idle';run.time=run.wobble=run.falls=run.pickup=0;run.left=course.length;
    last=null;descent=0;grace=0;
  }
  run.reset=reset;
  run.canTake=s=>run.phase==='idle'&&fit(s)&&!s.airborne&&Math.hypot(s.x-course.start.x,s.z-course.start.z)<rules.near;
  run.take=s=>{
    if(!run.canTake(s))return false;
    reset();run.phase='ready';follow(s,null);last={...s};
    return true;
  };
  // Returns what happened this frame: 'start', 'fall', 'up', 'finish', 'left' or null.
  run.step=(dt,s)=>{
    if(run.phase==='idle')return null;
    const before=last;last={x:s.x,y:s.y,z:s.z,facing:s.facing};
    if(!before||!(dt>0))return null;
    const far=course.locate(s.x,s.z);
    if(!fit(s)||Math.hypot(s.x-before.x,s.z-before.z)>12||far.gap>rules.stray){reset();return 'left';}
    run.left=Math.max(0,course.finish.s-far.s);
    if(run.phase==='down') {
      run.time+=dt;
      if(Math.hypot(s.x-hoop.x,s.z-hoop.z)>rules.reach)return null;
      run.pickup+=dt/rules.pickup;
      if(run.pickup<1)return null;
      run.phase='rolling';run.pickup=0;run.wobble=rules.recovered;grace=rules.grace;follow(s,null);
      return 'up';
    }
    follow(s,dt);
    if(run.phase==='ready') {
      if(!through(course.start,before,s))return null;
      run.phase='rolling';run.time=run.wobble=0;descent=0;
      return 'start';
    }
    if(run.phase!=='rolling')return null;
    run.time+=dt;
    descent+=((before.y-s.y)/dt-descent)*ease(4,dt);
    const rate=wobbleRate({turnRate:turnTo(before.facing,s.facing)/dt,speed:s.speed,descent,airborne:s.airborne},rules);
    grace=Math.max(0,grace-dt);
    run.wobble=Math.max(0,run.wobble+(grace>0?Math.min(0,rate):rate)*dt);
    if(run.wobble>=rules.limit) {
      run.phase='down';run.falls++;run.pickup=0;run.wobble=rules.limit;hoop.lean=Math.PI/2;
      return 'fall';
    }
    if(through(course.finish,before,s)){run.phase='done';return 'finish';}
    return null;
  };
  return run;
}

const bestKey='wellesley.hoop.best';
export function readBest(store) {
  try {
    const seconds=Number(store?.getItem(bestKey));
    return Number.isFinite(seconds)&&seconds>0?seconds:null;
  } catch {return null;}
}
// Keeps the quicker of this time and the stored one, on this device only.
export function recordTime(store,seconds) {
  const before=readBest(store),quicker=before===null||seconds<before;
  if(quicker)try{store?.setItem(bestKey,seconds.toFixed(2));}catch{}
  return {best:quicker?seconds:before,first:before===null,improved:quicker&&before!==null};
}
export function clockText(seconds) {
  const tenths=Math.round(Math.max(0,seconds)*10),rest=tenths%600;
  return Math.floor(tenths/600)+':'+(rest<100?'0':'')+(rest/10).toFixed(1);
}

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

// Seconds of the lake shot: a robed figure is in the air until `toss`, then the splash.
const cut={seconds:4.4,toss:.9};
function lakeShot(scene,course,ground,surfaceAt,trees) {
  const {x,z,bank,out}=course.splash,level=surfaceAt(x,z);
  const group=new THREE.Group();group.visible=false;scene.add(group);
  const figure=new THREE.Mesh(new THREE.CapsuleGeometry(.24,.9,3,8),paint(0x17181c));
  const water=new THREE.MeshBasicMaterial({color:0xeaf4f6,transparent:true,opacity:.9});
  const drops=[];
  let seed=7;
  const roll=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<34;i++) {
    const drop=new THREE.Mesh(new THREE.SphereGeometry(.05+roll()*.07,5,4),water),turn=roll()*Math.PI*2,spread=.4+roll()*2;
    drops.push({drop,vx:Math.sin(turn)*spread,vz:Math.cos(turn)*spread,vy:3+roll()*4.2});
    group.add(drop);
  }
  const rings=[0,.5].map(delay=>{
    const ring=new THREE.Mesh(new THREE.RingGeometry(.82,1,28),new THREE.MeshBasicMaterial({color:0xf4fafa,transparent:true,side:THREE.DoubleSide,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;ring.position.set(x,level+.04,z);group.add(ring);
    return {ring,delay};
  });
  group.add(figure);
  // Film from the bank, to whichever side stands clearest of tree trunks.
  let eye=null,room=-1;
  for(const side of [5,-5,8,-8]) {
    const ex=bank[0]-out[0]*4+out[1]*side,ez=bank[1]-out[1]*4-out[0]*side;
    const clear=Math.min(9,...trees.map(t=>Math.hypot(t[0]-ex,t[1]-ez)));
    if(clear>room){room=clear;eye=[ex,Math.max(ground(ex,ez),level)+1.7,ez];}
  }
  const from=[bank[0]-out[0]*1.5,ground(bank[0]-out[0]*1.5,bank[1]-out[1]*1.5)+1,bank[1]-out[1]*1.5];
  return {
    show(on){group.visible=on;},
    frame(t,camera) {
      const k=Math.min(1,t/cut.toss),wet=t-cut.toss;
      figure.visible=wet<.15;
      figure.position.set(from[0]+(x-from[0])*k,from[1]+(level-from[1])*k+2.6*Math.sin(Math.PI*k),from[2]+(z-from[2])*k);
      figure.rotation.set(k*5,0,k*2);
      for(const {drop,vx,vz,vy} of drops) {
        const y=level+vy*wet-4.9*wet*wet;
        drop.visible=wet>0&&y>level-.05;
        drop.position.set(x+vx*wet,y,z+vz*wet);
      }
      for(const {ring,delay} of rings) {
        const age=wet-delay;
        ring.visible=age>0;
        ring.scale.setScalar(.6+age*2.1);ring.material.opacity=Math.max(0,.75-age*.26);
      }
      camera.position.set(...eye);camera.lookAt(x,level+.9,z);
    }
  };
}

const el=(tag,name,text)=>{
  const node=document.createElement(tag);node.className=name;
  if(text)node.textContent=text;
  return node;
};
export function createHoopRolling({container,geo,game,world}) {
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
  const shot=course.splash?lakeShot(world.scene,course,ground,(x,z)=>world.waterSample?.(x,z)?.surface??ground(x,z),geo.trees||[]):null;

  const prompt=el('button','hoop-prompt'),promptText=el('span',''),promptKey=el('kbd','','Enter');
  prompt.type='button';prompt.hidden=true;prompt.append(promptText,promptKey);
  const card=el('div','hoop-card'),clock=el('b','hoop-time','0:00.0'),meter=el('div','hoop-meter'),fill=el('i',''),note=el('p','hoop-note');
  card.hidden=true;card.setAttribute('role','status');card.setAttribute('aria-label','Hoop rolling');
  meter.setAttribute('role','meter');meter.setAttribute('aria-label','Wobble');meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','100');
  meter.append(fill);card.append(el('span','hoop-name','Hoop rolling'),clock,meter,note);
  const caption=el('p','hoop-caption','By tradition, the winner goes into Lake Waban.');
  caption.hidden=true;
  const result=el('div','hoop-result'),resultTime=el('b','hoop-time'),resultBest=el('p','hoop-note'),again=el('button','primary','Roll again'),onward=el('button','paper-btn','Keep walking');
  result.hidden=true;result.setAttribute('role','dialog');result.setAttribute('aria-label','Hoop rolling result');
  again.type=onward.type='button';
  result.append(el('h2','','Down Tupelo Lane'),resultTime,resultBest,el('p','hoop-lore','By tradition, the winner goes into Lake Waban.'),again,onward);
  container.append(prompt,card,caption,result);

  let cutAt=-1,shown='',wide=-1,noteText='',label=null;
  const from=new THREE.Vector3(),to=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  function keyLabel() {
    if(cutAt>=0)return null;
    const state=game.state;
    if(!state.active)return null;
    if(run.phase==='ready')return 'Put back';
    return run.canTake(state)?'Take hoop':null;
  }
  function press() {
    const state=game.state;
    if(!state.active||cutAt>=0)return false;
    if(run.phase==='ready'){run.reset();draw(state);return true;}
    if(run.phase==='done'){dismiss();return true;}
    if(!run.take(state))return false;
    draw(state);return true;
  }
  function dismiss() {
    result.hidden=true;run.reset();draw(game.state);
  }
  function goToStart() {
    cutAt=-1;shot?.show(false);caption.hidden=true;result.hidden=true;run.reset();
    const {x,z,yaw}=course.approach;
    const went=game.teleport(x,z,yaw,.2);
    draw(game.state);
    return went;
  }
  function draw(state) {
    const {phase,hoop}=run,held=phase!=='idle';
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
    const next=keyLabel();
    if(next!==label) {
      label=next;prompt.hidden=!next;
      if(next)write(promptText,next==='Take hoop'?'Take a hoop and stick':'Put the hoop back');
    }
    const showCard=cutAt<0&&(phase==='ready'||phase==='rolling'||phase==='down');
    if(card.hidden===showCard)card.hidden=!showCard;
    if(!showCard)return;
    if(shown!==phase){shown=phase;card.dataset.phase=phase;}
    write(clock,clockText(run.time));
    const amount=Math.round((phase==='down'?run.pickup:run.wobble/hoopRules.limit)*100);
    if(amount!==wide){wide=amount;fill.style.width=amount+'%';meter.setAttribute('aria-valuenow',String(amount));}
    const best=readBest(globalThis.localStorage);
    const text=phase==='ready'?'Roll through the blue ribbon to start the clock.'+(best?' Best '+clockText(best)+'.':''):
      phase==='down'?'The hoop is down. Stand by it to pick it up.':
      Math.round(run.left)+' m to the gold ribbon. Turn gently and run in bursts.';
    if(text!==noteText){noteText=text;write(note,text);}
  }
  function finish() {
    const {best,first,improved}=recordTime(globalThis.localStorage,run.time);
    write(resultTime,clockText(run.time));
    write(resultBest,(first?'Your first time on this device.':improved?'A new best on this device.':'Best on this device '+clockText(best)+'.')+
      (run.falls?' The hoop fell '+(run.falls===1?'once.':run.falls+' times.'):' The hoop never fell.'));
    if(shot){cutAt=0;shot.show(true);caption.hidden=false;}
    else result.hidden=false;
  }
  // Called each frame after the game has moved the explorer and its camera.
  function update(dt) {
    const state=game.state;
    if(!state.active)return;
    if(cutAt>=0) {
      cutAt+=dt;
      if(cutAt<cut.seconds)shot.frame(cutAt,world.camera);
      else {
        cutAt=-1;shot.show(false);caption.hidden=true;result.hidden=false;
        game.setCamera(game.cameraMode,{persist:false});
        again.focus({preventScroll:true});
      }
    }
    const event=run.step(dt,state);
    if(event==='finish')finish();
    if(event==='left')result.hidden=true;
    draw(state);
  }
  const abort=new AbortController();
  window.addEventListener('keydown',e=>{
    if(e.code!=='Enter'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||container.hidden)return;
    if(e.target?.closest?.('button,a,summary,input,select,textarea,dialog'))return;
    if(press())e.preventDefault();
  },{signal:abort.signal});
  prompt.onclick=()=>{press();container.querySelector('#viewport')?.focus({preventScroll:true});};
  again.onclick=goToStart;onward.onclick=dismiss;
  return {course,run,update,press,keyLabel,goToStart,
    dispose(){abort.abort();props.removeFromParent();for(const node of [prompt,card,caption,result])node.remove();}};
}
