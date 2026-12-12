// Hoop rolling, the College's spring tradition: seniors race down Tupelo Lane
// rolling a wooden hoop with a stick, and the winner goes into Lake Waban.
// The hoop wobbles on a turn, on a downhill, in the air and at a flat-out run.


import {currentClass} from './class-colours.js';
import {nearestOn,tupeloLane} from './tupelo-lane.js';

// Gameplay estimates. Metres from the head of the lane to the start ribbon and from the finish ribbon to the
// loop, and how far a gate post stands outside the edge of the road.
const startAfter=8,finishBefore=4,postOutside=.4;
export const hoopRadius=.45;
// Wobble runs from 0 to `limit`, where the hoop falls. `turn` is wobble per radian
// of turning at a run, `down` is wobble per metre descended beyond `free` m/s,
// `air` is wobble per second off the ground and `ease` is what a steady roll
// sheds each second. `rush` is wobble per second at a flat-out run (`runPace`, Jog or Walk with Shift), fading to none at
// `steady` m/s, so a sprint has to be broken up. For `grace` seconds after a pick-up
// the hoop cannot wobble, so turning back down the lane does not drop it again. A fallen hoop takes `pickup` seconds within `reach` metres.
export const hoopRules=Object.freeze({limit:1,turn:.5,down:3.1,free:.15,air:1.4,ease:.3,runPace:6.5,
  pickup:2.5,reach:2.5,recovered:.25,near:7,stray:35,lead:.6,aside:.7,rush:.42,steady:4.5,grace:2,slack:.6});

const turnTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const ease=(rate,dt)=>1-Math.exp(-rate*dt);
// The race: the lane's own line, a start gate near its head and a finish gate by the lake.
export function hoopCourse(geo) {
  const lane=tupeloLane(geo);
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
  const fit=s=>!s.seated&&!s.riding&&!s.swimming&&!s.wading;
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
    if(run.phase==='idle'||run.phase==='done')return null;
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

const el=(tag,name,text)=>{
  const node=document.createElement(tag);node.className=name;
  if(text)node.textContent=text;
  return node;
};
// promptHost, if given, takes the Take-a-hoop prompt and the lake caption, so the page can stack them with its other notes.
export function createHoopActivity({container,promptHost=container,course,run,game,onStart,visuals,readState=()=>game.state}) {
  const prompt=el('button','hoop-prompt'),promptText=el('span',''),promptKey=el('kbd','','Enter');
  prompt.type='button';prompt.hidden=true;prompt.append(promptText,promptKey);
  const card=el('div','hoop-card'),clock=el('b','hoop-time','0:00.0'),meter=el('div','hoop-meter'),fill=el('i',''),note=el('p','hoop-note');
  card.hidden=true;card.setAttribute('role','group');card.setAttribute('aria-label','Hoop rolling');
  // Only announce changes of phase. The running clock and distances update every frame.
  const announcement=el('span','visually-hidden');
  announcement.setAttribute('role','status');
  meter.setAttribute('role','meter');meter.setAttribute('aria-label','Wobble');meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','100');
  meter.append(fill);card.append(el('span','hoop-name','Hoop rolling'),clock,meter,note);
  const calm=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const caption=el('div','hoop-caption'),skip=el('button','paper-btn','Skip');
  skip.type='button';skip.setAttribute('aria-label','Skip the lake celebration');
  caption.append(el('span','','By tradition, the winner goes into Lake Waban.'),skip);
  caption.hidden=true;
  const result=el('div','hoop-result'),resultTime=el('b','hoop-time'),resultBest=el('p','hoop-note'),again=el('button','primary','Roll again'),onward=el('button','paper-btn','Keep walking');
  result.hidden=true;result.setAttribute('role','dialog');result.setAttribute('aria-label','Hoop rolling result');
  again.type=onward.type='button';
  const title=el('h2','','Down Tupelo Lane');
  const lore=el('p','hoop-lore','By tradition, the winner goes into Lake Waban.');
  const replay=el('button','hoop-replay','Replay the lake celebration');
  replay.type='button';replay.hidden=!visuals.shot;
  result.append(title,resultTime,resultBest,lore,again,onward,replay);
  promptHost.append(prompt,caption);container.append(card,result,announcement);

  let cutAt=-1,shown='',wide=-1,noteText='',label=null;
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  function keyLabel() {
    if(cutAt>=0)return null;
    const state=readState();
    if(!state.active)return null;
    if(run.phase==='ready')return 'Put back';
    return run.canTake(state)?'Take hoop':null;
  }
  function press() {
    const state=readState();
    if(!state.active||cutAt>=0)return false;
    if(run.phase==='ready'){run.reset();draw(state);return true;}
    if(run.phase==='done'){dismiss();return true;}
    if(!run.take(state))return false;
    onStart?.();
    draw(state);return true;
  }
  function endShot(){
    if(cutAt<0)return;
    cutAt=-1;visuals.shot.show(false);caption.hidden=true;
    container.classList?.remove('lake-celebration');
    visuals.restoreCamera?.();
  }
  function showResult(){
    endShot();
    replay.hidden=!visuals.shot||Boolean(calm?.matches);
    container.classList?.add('hoop-finished');
    result.hidden=false;again.focus({preventScroll:true});
  }
  function reset(){
    endShot();
    if(run.phase==='done')game.setCelebrating?.(false);
    container.classList?.remove('hoop-finished');
    result.hidden=true;run.reset();draw(readState());
  }
  function dismiss() {
    reset();container.querySelector?.('#viewport')?.focus({preventScroll:true});
  }
  function goToStart() {
    onStart?.();
    reset();
    const {x,z,yaw}=course.approach;
    const went=visuals.toStart(x,z,yaw);
    draw(game.state);
    return went;
  }
  function draw(state,dt=0) {
    const {phase}=run;
    visuals.draw(state,dt,Boolean(calm?.matches));
    const next=keyLabel();
    if(next!==label) {
      label=next;
      if(next)write(promptText,next==='Take hoop'?'Take a hoop and stick':'Put the hoop back');
    }
    // On a touch screen the key beside the pad says the same, so it is not shown twice.
    const hidePrompt=!next||Boolean(state?.touchInput);
    if(prompt.hidden!==hidePrompt)prompt.hidden=hidePrompt;
    const showCard=cutAt<0&&(phase==='ready'||phase==='rolling'||phase==='down');
    if(card.hidden===showCard)card.hidden=!showCard;
    if(!showCard){shown='';return;}
    if(shown!==phase){
      const old=shown;
      shown=phase;card.dataset.phase=phase;
      write(announcement,phase==='down'?'The hoop is down. Stand by it to pick it up.':
        phase==='ready'?'Roll through the blue ribbon to start the clock.':
        old==='down'?'Hoop picked up.':'Race started. Roll to the gold ribbon.');
    }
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
    write(announcement,'Race finished in '+clockText(run.time)+'.');
    write(resultBest,(first?'Your first time on this device.':improved?'A new best on this device.':'Best on this device '+clockText(best)+'.')+
      (run.falls?' The hoop fell '+(run.falls===1?'once.':run.falls+' times.'):' The hoop never fell.'));
    const selected=currentClass();
    write(title,selected?'Class of '+selected.year+' finishes!':'Across the finish line!');
    write(lore,(selected?selected.name+' on Tupelo Lane. ':'')+'By tradition, the winner goes into Lake Waban.');
    result.style.setProperty?.('--class-accent',selected?.hex||'#0f3d8c');
    game.setCelebrating?.(true);
    if(visuals.shot&&!calm?.matches)celebrate();
    else showResult();
  }
  function celebrate(){
    result.hidden=true;
    cutAt=0;
    visuals.shot.show(true,readState(),currentClass()?.hex);
    container.classList?.add('lake-celebration');
    caption.hidden=false;skip.focus({preventScroll:true});
  }
  // Called each frame after the game has moved the explorer and its camera.
  function update(dt) {
    const state=readState();
    if(!state.active)return;
    if(cutAt>=0) {
      cutAt+=dt;
      if(cutAt<visuals.shot.seconds&&!calm?.matches)visuals.shot.frame(cutAt);
      else showResult();
      return;
    }
    const event=run.step(dt,state);
    if(event==='finish')finish();
    if(event==='left')result.hidden=true;
    draw(state,dt);
  }
  const abort=new AbortController();
  skip.onclick=showResult;
  replay.onclick=celebrate;
  window.addEventListener('keydown',e=>{
    if(run.phase!=='done'||container.hidden)return;
    if(e.code==='Escape'){
      e.preventDefault();e.stopImmediatePropagation?.();
      if(cutAt>=0)showResult();else dismiss();
    }else if(e.code==='Tab'){
      const buttons=cutAt>=0?[skip]:replay.hidden?[again,onward]:[again,onward,replay];
      const n=buttons.length;
      e.preventDefault();
      buttons[(buttons.indexOf(document.activeElement)+n+(e.shiftKey?-1:1))%n].focus({preventScroll:true});
    }
  },{capture:true,signal:abort.signal});
  window.addEventListener('keydown',e=>{
    if(e.code!=='Enter'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||container.hidden)return;
    if(e.target?.closest?.('button,a,summary,input,select,textarea,dialog'))return;
    if(press())e.preventDefault();
  },{signal:abort.signal});
  prompt.onclick=()=>{press();container.querySelector('#viewport')?.focus({preventScroll:true});};
  again.onclick=goToStart;onward.onclick=dismiss;
  return {course,run,update,press,keyLabel,goToStart,reset,get active(){return run.phase!=='idle';},
    dispose(){reset();abort.abort();visuals.dispose();for(const node of [prompt,card,caption,result,announcement])node.remove();}};
}
