import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {nearbyTupeloLane,tupeloLane} from '../dist/tupelo-lane.js';
import {contains,edgeDistance} from '../dist/landscape-kit.js';
import {hoopCourse,hoopRules,wobbleRate,createHoopRun,readBest,recordTime,clockText,hoopGate,hoopRadius} from '../dist/hoop-rolling.js';
import {rules,terrain} from './support/campus-walker.mjs';

const course=hoopCourse(geo);
const lake=geo.water.find(body=>body.name==='Lake Waban').poly;
const wet=(x,z)=>geo.water.some(body=>contains(body.poly,x,z));
const frame=1/60,walkPace=3.8,runPace=7.2,turnLimit=1.65;
const turnTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

// A walker on the real ground who aims a few metres down the lane and turns no
// faster than the look keys do. `pace(s)` is the speed wanted s metres along.
function walker(pace,from=course.start.s-4) {
  const p=course.at(from),me={x:p.x,z:p.z,y:terrain(p.x,p.z),facing:Math.atan2(p.dx,p.dz),speed:0,airborne:false};
  me.advance=()=>{
    const s=course.locate(me.x,me.z).s,aim=course.at(s+4);
    const turn=turnTo(me.facing,Math.atan2(aim.x-me.x,aim.z-me.z)),most=turnLimit*frame;
    me.facing+=Math.max(-most,Math.min(most,turn));
    me.speed=pace(s);
    me.x+=Math.sin(me.facing)*me.speed*frame;me.z+=Math.cos(me.facing)*me.speed*frame;me.y=terrain(me.x,me.z);
    return me;
  };
  return me;
}
// Rolls a hoop down the lane until the race ends or `seconds` pass.
function race(pace,{seconds=120,stopAtFall=false}={}) {
  const run=createHoopRun(course),me=walker(pace),events=[];
  assert.ok(run.take(me));
  for(let t=0;t<seconds&&run.phase!=='done';t+=frame) {
    const event=run.step(frame,run.phase==='down'?me:me.advance());
    if(event)events.push(event);
    if(event==='fall'&&stopAtFall)break;
  }
  return {run,me,events};
}

test('the race runs down the road past the Zeta Alpha and Tau Zeta Epsilon houses',()=>{
  assert.ok(course,'the lane is in the map data');
  assert.ok(course.length>200&&course.length<300,'the race is '+course.length.toFixed(0)+' m');
  const mapped=geo.paths.filter(way=>way.osmWay===9335489);
  assert.equal(mapped.length,1);
  for(const [x,z] of course.line)assert.ok(mapped.some(way=>way.points.some(p=>p[0]===x&&p[1]===z)));
  for(let s=course.start.s-6;s<=course.finish.s+2;s+=1) {
    const {x,z}=course.at(s),at=' at '+x.toFixed(1)+', '+z.toFixed(1);
    assert.ok(rules.canTraverse(x,z),'not walkable'+at);
    assert.ok(!wet(x,z),'in the water'+at);
  }
  assert.ok(course.locate(course.finish.x,course.finish.z).s>course.locate(course.start.x,course.start.z).s);
  // Both society houses stand within a short walk of the finish.
  const middle=poly=>[poly.reduce((n,p)=>n+p[0],0)/poly.length,poly.reduce((n,p)=>n+p[1],0)/poly.length];
  for(const name of ['Zeta Alpha House','Tau Zeta Epsilon (TZE) House']) {
    const [x,z]=middle(geo.buildings.find(b=>b.name===name).poly);
    assert.ok(Math.hypot(x-course.finish.x,z-course.finish.z)<90,name+' is far from the finish');
  }
});

test('Tupelo Lane is identified along the actual road, including its turning loop',()=>{
  const lane=tupeloLane(geo);
  for(const [x,z] of lane.points) {
    assert.deepEqual(nearbyTupeloLane(geo,x,z),{name:'Tupelo Lane',x,z});
  }
  const {x,z,dx,dz}=course.at(100);
  assert.equal(nearbyTupeloLane(geo,x+12*dz,z-12*dx),null);
  assert.equal(nearbyTupeloLane({paths:[]},x,z),null);
});

test('the menu sets the explorer down just short of the start, facing along the lane',()=>{
  const {x,z,yaw}=course.approach,{start}=course;
  const ahead=(start.x-x)*Math.sin(yaw)+(start.z-z)*Math.cos(yaw);
  assert.ok(ahead>4&&ahead<9,'the start is '+ahead.toFixed(1)+' m ahead');
  assert.ok(rules.canTraverse(x,z)&&!wet(x,z));
  assert.ok(createHoopRun(course).canTake({x,z,airborne:false}),'the hoop can be taken from where the menu leaves the explorer');
});

test('both gates stand on dry, open ground with the ribbon overhead',()=>{
  for(const gate of [course.start,course.finish]) {
    const {group,posts}=hoopGate(gate,terrain,0x0f3d8c);
    group.updateMatrixWorld(true);
    group.traverse(node=>{for(const value of node.matrixWorld.elements)assert.ok(Number.isFinite(value));});
    assert.equal(posts.length,2);
    const [a,b]=posts;
    assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[2]-b[2])-2*gate.half)<1e-6);
    // The posts are square to the lane, one on each side of its centre line.
    assert.ok(Math.abs((b[0]-a[0])*gate.dx+(b[2]-a[2])*gate.dz)<1e-6);
    for(const [x,y,z] of posts) {
      assert.ok(rules.canTraverse(x,z)&&!wet(x,z),'a post stands in water or a wall');
      assert.ok(Math.abs(y-terrain(x,z))<1e-6);
      for(const tree of geo.trees)assert.ok(Math.hypot(tree[0]-x,tree[1]-z)>1,'a post stands in a tree');
    }
    const ribbon=group.children.at(-1);
    assert.ok(ribbon.position.y-Math.max(a[1],b[1])>2,'the ribbon clears a walker');
    // The ribbon's long side runs from post to post.
    const along=[Math.cos(ribbon.rotation.y),-Math.sin(ribbon.rotation.y)];
    assert.ok(Math.abs(Math.abs(along[0]*(b[0]-a[0])+along[1]*(b[2]-a[2]))-2*gate.half)<1e-6);
  }
});

test('the splash lands in Lake Waban, off the bank nearest the finish',()=>{
  const {x,z,bank}=course.splash;
  assert.ok(contains(lake,x,z));
  assert.ok(edgeDistance(lake,x,z)>3);
  assert.ok(Math.hypot(bank[0]-course.finish.x,bank[1]-course.finish.z)<160);
});

test('the hoop wobbles more the faster the turn and the faster the run downhill',()=>{
  const steady=wobbleRate({turnRate:0,speed:walkPace,descent:0});
  assert.ok(steady<0,'a straight, level roll settles');
  assert.equal(steady,-hoopRules.ease);
  const gentle=wobbleRate({turnRate:.4,speed:walkPace}),sharp=wobbleRate({turnRate:2,speed:walkPace});
  assert.ok(sharp>gentle&&sharp>0);
  assert.ok(wobbleRate({turnRate:2,speed:runPace})>sharp,'the same turn costs more at a run');
  assert.equal(wobbleRate({turnRate:2,speed:walkPace}),wobbleRate({turnRate:-2,speed:walkPace}));
  // Downhill: descent in m/s is pace times slope.
  const slope=.12;
  const walked=wobbleRate({speed:walkPace,descent:walkPace*slope}),ran=wobbleRate({speed:runPace,descent:runPace*slope});
  assert.ok(ran>walked&&ran>0);
  assert.ok(wobbleRate({speed:walkPace,descent:-walkPace*slope})<0,'uphill is no harder than the flat');
  const rush=wobbleRate({speed:runPace});
  assert.ok(rush>0&&rush<.2,'a flat-out run on the level shakes the hoop slowly');
  assert.ok(wobbleRate({speed:5})<0,'a jog settles');
  assert.equal(wobbleRate({turnRate:hoopRules.slack*.9,speed:walkPace}),steady,'a small correction costs nothing');
  assert.ok(wobbleRate({speed:0,turnRate:6})<0,'turning on the spot does not shake a hoop that is not rolling');
  assert.ok(wobbleRate({speed:walkPace,airborne:true})>0,'a hoop cannot be jumped');
});

test('a hoop is handed out only at the start ribbon, on foot',()=>{
  const run=createHoopRun(course),{x,z}=course.at(course.start.s-3);
  const far=course.at(course.start.s+40);
  assert.equal(run.take({x:far.x,z:far.z,y:0,facing:0,speed:0}),false);
  assert.equal(run.take({x,z,y:0,facing:0,speed:0,riding:true}),false);
  assert.equal(run.take({x,z,y:0,facing:0,speed:0,swimming:true}),false);
  assert.equal(run.phase,'idle');
  assert.equal(run.take({x,z,y:0,facing:0,speed:0}),true);
  assert.equal(run.phase,'ready');
  assert.equal(run.take({x,z,y:0,facing:0,speed:0}),false,'one hoop at a time');
});

test('the clock starts at the start ribbon and stops at the finish ribbon',()=>{
  const run=createHoopRun(course),me=walker(()=>walkPace),events=[];
  assert.ok(run.take(me));
  let startedAt=null,seconds=0;
  while(run.phase!=='done'&&seconds<120) {
    const event=run.step(frame,me.advance());seconds+=frame;
    if(run.phase==='ready')assert.equal(run.time,0,'the clock waits for the ribbon');
    if(event==='start'){startedAt=seconds;assert.ok(Math.abs(course.locate(me.x,me.z).s-course.start.s)<.2);}
    if(event)events.push(event);
    if(run.phase==='rolling'||run.phase==='ready') {
      // The hoop rolls beside the explorer, on the right.
      const dx=run.hoop.x-me.x,dz=run.hoop.z-me.z;
      assert.ok(Math.hypot(dx,dz)<1.6,'the hoop is '+Math.hypot(dx,dz).toFixed(2)+' m away');
      assert.ok(dx*-Math.cos(me.facing)+dz*Math.sin(me.facing)>.2,'the hoop is on the left');
    }
  }
  assert.deepEqual(events,['start','finish'],'a steady walk keeps the hoop up all the way');
  assert.ok(Math.abs(course.locate(me.x,me.z).s-course.finish.s)<.2,'the clock stops at the finish');
  assert.ok(Math.abs(run.time-(seconds-startedAt))<1e-6);
  // Walking pace over the measured lane, give or take the corners cut.
  assert.ok(Math.abs(run.time-course.length/walkPace)<3,run.time.toFixed(1)+' s');
  assert.equal(run.falls,0);
  assert.ok(run.hoop.spin>course.length/hoopRadius*.9,'the hoop turned all the way down the lane');
  const time=run.time;
  run.step(frame,me.advance());
  assert.equal(run.time,time,'a finished time does not move');
});

test('sprinting the whole lane drops the hoop, and pacing it beats walking',()=>{
  const sprint=race(()=>runPace,{stopAtFall:true});
  assert.equal(sprint.events.at(-1),'fall','a flat-out run loses the hoop');
  assert.equal(sprint.run.phase,'down');
  // Run in bursts: 26 m at a run, then 14 m at a walk to let the hoop settle.
  const paced=race(s=>(s-course.start.s+400)%40<26?runPace:walkPace);
  assert.deepEqual(paced.events,['start','finish']);
  assert.ok(paced.run.time<course.length/walkPace-5,'pacing took '+paced.run.time.toFixed(1)+' s');
});

test('a fallen hoop costs the seconds it takes to pick up, on a running clock',()=>{
  const {run,me}=race(()=>runPace,{stopAtFall:true});
  assert.equal(run.falls,1);
  assert.ok(Math.abs(run.hoop.lean)>1.5,'the hoop lies flat');
  const fellAt=run.time,spot=[run.hoop.x,run.hoop.z];
  // Walking on leaves the hoop where it fell, and the finish does not count without it.
  const on={...me};
  for(let t=0;t<70;t+=frame) {
    const s=course.locate(on.x,on.z).s,p=course.at(Math.min(s+walkPace*frame,course.finish.s+6));
    Object.assign(on,{x:p.x,z:p.z,y:terrain(p.x,p.z),facing:Math.atan2(p.dx,p.dz),speed:walkPace});
    assert.equal(run.step(frame,on),null);
  }
  assert.ok(course.locate(on.x,on.z).s>course.finish.s,'the walker went past the finish');
  assert.equal(run.phase,'down');
  assert.deepEqual([run.hoop.x,run.hoop.z],spot);
  // Only the moments spent within reach of it counted toward picking it up.
  const begun=run.pickup;
  assert.ok(begun<.5,'pick-up ran on while walking away');
  assert.ok(Math.abs(run.time-fellAt-70)<.1,'the clock ran on');
  // Walking back and standing by the hoop picks it up after the set time.
  while(Math.hypot(on.x-spot[0],on.z-spot[1])>hoopRules.reach+.5) {
    const p=course.at(course.locate(on.x,on.z).s-walkPace*frame);
    Object.assign(on,{x:p.x,z:p.z,y:terrain(p.x,p.z),facing:Math.atan2(-p.dx,-p.dz)});
    assert.equal(run.step(frame,on),null);
  }
  assert.equal(run.pickup,begun);
  const by={...on,speed:0};
  let waited=0,event=null;
  while(Math.hypot(by.x-spot[0],by.z-spot[1])>1){by.x+=(spot[0]-by.x)*.05;by.z+=(spot[1]-by.z)*.05;event=run.step(frame,by);waited+=frame;}
  while(!event&&waited<10){event=run.step(frame,by);waited+=frame;}
  assert.equal(event,'up');
  assert.ok(waited>hoopRules.pickup*(1-begun)-.05&&waited<hoopRules.pickup*(1-begun)+.6,'pick-up took '+waited.toFixed(2)+' s');
  assert.equal(run.phase,'rolling');
  assert.ok(run.wobble<hoopRules.limit/2,'the hoop is steadied');
  assert.ok(Math.hypot(run.hoop.x-by.x,run.hoop.z-by.z)<1.2);
  // Turning right round at a run just after the pick-up does not drop it again.
  const back={...by,speed:runPace};
  for(let t=0;t<hoopRules.grace-.2;t+=frame){back.facing+=4*frame;assert.equal(run.step(frame,back),null,'the hoop fell during the grace');}
  for(let t=0;t<3&&run.phase==='rolling';t+=frame){back.facing+=4*frame;run.step(frame,back);}
  assert.equal(run.phase,'down','after the grace the same turn drops it');
});

test('a snatched turn or a jump drops the hoop',()=>{
  for(const upset of ['turn','jump']) {
    const run=createHoopRun(course);
    // Start the clock, then roll on straight and level before the upset.
    const start=walker(()=>walkPace);
    assert.ok(run.take(start));
    let event=null;
    for(let t=0;t<4&&event!=='start';t+=frame)event=run.step(frame,start.advance());
    assert.equal(event,'start');
    const level={...start,airborne:false};
    for(let t=0;t<1;t+=frame){level.x+=Math.sin(level.facing)*walkPace*frame;level.z+=Math.cos(level.facing)*walkPace*frame;run.step(frame,level);}
    assert.equal(run.phase,'rolling');
    event=null;
    for(let t=0;t<1.2&&!event;t+=frame) {
      if(upset==='turn')level.facing+=Math.PI*frame/.25;else level.airborne=true;
      level.speed=runPace;
      event=run.step(frame,level);
    }
    assert.equal(event,'fall',upset);
  }
});

test('riding off, swimming or leaving the lane puts the hoop back',()=>{
  for(const [name,change] of [['riding',s=>({...s,riding:true})],['swimming',s=>({...s,swimming:true})],
    ['teleport',s=>({...s,x:s.x+60})],['stray',null]]) {
    const run=createHoopRun(course),me=walker(()=>walkPace);
    assert.ok(run.take(me));
    for(let t=0;t<3;t+=frame)run.step(frame,me.advance());
    assert.equal(run.phase,'rolling',name);
    let event=null;
    if(change)event=run.step(frame,change(me));
    else for(let t=0;t<30&&!event;t+=frame){me.x-=walkPace*frame;me.speed=walkPace;event=run.step(frame,{...me,facing:-Math.PI/2+.0001*t});}
    assert.equal(event,name==='stray'&&event==='fall'?'fall':'left',name);
    if(event==='fall')continue;
    assert.equal(run.phase,'idle');
    assert.equal(run.time,0);
  }
});

test('the best time is kept on the device and only a quicker time replaces it',()=>{
  const kept=new Map(),store={getItem:key=>kept.get(key)??null,setItem:(key,value)=>kept.set(key,String(value))};
  assert.equal(readBest(store),null);
  assert.deepEqual(recordTime(store,41.26),{best:41.26,first:true,improved:false});
  assert.equal(readBest(store),41.26);
  assert.deepEqual(recordTime(store,44),{best:41.26,first:false,improved:false});
  assert.deepEqual(recordTime(store,39.5),{best:39.5,first:false,improved:true});
  assert.equal(readBest(store),39.5);
  assert.equal(kept.size,1);
  kept.set([...kept.keys()][0],'not a time');
  assert.equal(readBest(store),null);
  // A browser that refuses storage still reports the time just rolled.
  const locked={getItem(){throw new Error('denied');},setItem(){throw new Error('denied');}};
  assert.deepEqual(recordTime(locked,50),{best:50,first:true,improved:false});
  assert.equal(readBest(undefined),null);
});

test('times read as minutes, seconds and tenths',()=>{
  assert.equal(clockText(0),'0:00.0');
  assert.equal(clockText(9.94),'0:09.9');
  assert.equal(clockText(41.26),'0:41.3');
  assert.equal(clockText(59.96),'1:00.0');
  assert.equal(clockText(75.5),'1:15.5');
});
