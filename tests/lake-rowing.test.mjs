import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance} from '../dist/landscape-kit.js';
import {butlerDocks} from '../dist/butler-waterfront.js';
import {waterShoreline} from '../dist/swimming.js';
import {dayOf} from '../dist/season.js';
import {addLakeRowing,boatAt,boatFootprint,boatKinds,boatLapping,boatResting,lapsIn,oarReach,oarsAtRest,planBoat,rowingCrews,rowingFleets,rowingSession,stroke} from '../dist/lake-rowing.js';

const lake=geo.water.find(body=>body.name==='Lake Waban'),shore=waterShoreline(lake);
const fleets=Object.entries(rowingFleets);
// The length of each of a crew's sessions in seconds.
const sessions=crew=>rowingCrews[crew].hours.map(([start,end])=>(end-start)*3600);
// Metres of open water round a point: to the shore, or to the nearest dock, whichever is less.
// Negative on land or on the boards.
function room(x,z){
  if(!contains(shore,x,z))return -edgeDistance(shore,x,z);
  let best=edgeDistance(shore,x,z);
  for(const dock of butlerDocks)best=Math.min(best,contains(dock.poly,x,z)?-1:edgeDistance(dock.poly,x,z));
  return best;
}
function poseOf(plan,state){
  const moving=state.stage==='out'||state.stage==='laps'||state.stage==='home';
  return moving?stroke(state.strokes,state.rate,plan.kind):oarsAtRest(plan.kind);
}
// Every second of a session, and every half second round one lap of the loop.
function* moments(plan){
  for(const length of sessions(plan.boat.crew))for(let s=0;s<=length;s+=1){const state=boatAt(plan,s,length);if(state.stage!=='gone')yield {s,state};}
  for(let s=0;s<=plan.lap.seconds;s+=.5)yield {s:-1,state:boatLapping(plan,s)};
  yield {s:-2,state:boatResting(plan)};
}

test('the crews row in their seasons and hours, never on ice or in the dark',()=>{
  const autumn=dayOf(10,14),summer=dayOf(7,15),spring=dayOf(4,20),winter=dayOf(1,24);
  assert.deepEqual(rowingSession('class',{day:autumn,weekday:2,hour:15.5}),{start:15,end:16.75});
  assert.equal(rowingSession('class',{day:autumn,weekday:2,hour:15.5,phase:'night'}),null);
  assert.equal(rowingSession('class',{day:autumn,weekday:2,hour:15.5,iced:true}),null);
  assert.equal(rowingSession('class',{day:autumn,weekday:0,hour:15.5}),null,'not on Sunday');
  assert.equal(rowingSession('class',{day:autumn,weekday:2,hour:9}),null,'afternoons only');
  for(const day of [summer,spring,winter])assert.equal(rowingSession('class',{day,weekday:2,hour:15.5}),null,'fall term only');
  assert.deepEqual(rowingSession('team',{day:spring,weekday:6,hour:6.5}),{start:6,end:8});
  assert.deepEqual(rowingSession('team',{day:autumn,weekday:3,hour:15.5}),{start:15,end:17.5},'weekday afternoons');
  assert.equal(rowingSession('team',{day:autumn,weekday:6,hour:15.5}),null,'Saturday is a morning row only');
  assert.equal(rowingSession('team',{day:autumn,weekday:0,hour:6.5}),null,'not on Sunday');
  assert.equal(rowingSession('team',{day:autumn,weekday:3,hour:6.5,phase:'night'}),null,'not before first light');
  assert.equal(rowingSession('team',{day:winter,weekday:2,hour:6.5}),null);
  assert.equal(rowingSession('team',{day:summer,weekday:2,hour:6.5}),null);
});

test('the boats are the size of real ones',()=>{
  const {barge,eight,four}=boatKinds;
  assert.ok(eight.length>=15.5&&eight.length<=17.4,'eight within Vespoli lengths');
  assert.ok(four.length>=12&&four.length<=13,'four within Vespoli lengths');
  for(const kind of [barge,eight,four]){
    assert.ok(kind.inboard+kind.outboard>=3.67&&kind.inboard+kind.outboard<=3.78,'sweep oar length');
    assert.ok(kind.seats===8||kind.seats===4);
  }
  assert.ok(barge.beam>2*eight.beam,'a barge is broad');
});

for(const [name,fleet] of fleets)test(`the ${name} never touch the shore or the docks, from the dock round the lake and home`,()=>{
  for(const boat of fleet){
    const plan=planBoat(boat);
    for(const length of sessions(boat.crew))assert.ok(lapsIn(plan,length)>=1,`${boat.id} rows at least a lap`);
    let worst=Infinity,where=null,stages=new Set();
    for(const {s,state} of moments(plan)){
      stages.add(state.stage);
      for(const [x,z] of boatFootprint(plan,state,poseOf(plan,state))){
        const r=room(x,z);
        if(r<worst){worst=r;where=[s,state.stage,x.toFixed(1),z.toFixed(1)];}
      }
    }
    assert.ok(worst>=.3,`${boat.id} comes within ${worst.toFixed(2)} m of land or boards at ${where}`);
    for(const stage of ['docked','out','laps','home','rest'])assert.ok(stages.has(stage),`${boat.id} is ${stage} at some time`);
  }
});

for(const [name,fleet] of fleets)test(`the ${name} keep apart from one another all session`,()=>{
  const plans=fleet.map(planBoat);
  let closest=Infinity,when=null;
  for(const length of sessions(fleet[0].crew))for(let s=0;s<=length;s+=1){
    const here=plans.map(plan=>{const state=boatAt(plan,s,length);return state.stage==='gone'?null:{plan,state};}).filter(Boolean);
    for(let i=0;i<here.length;i++)for(let j=i+1;j<here.length;j++){
      const a=here[i],b=here[j];
      // Far apart is far enough; close by, measure between hulls, pins and blades.
      if(Math.hypot(a.state.x-b.state.x,a.state.z-b.state.z)>40)continue;
      const pa=boatFootprint(a.plan,a.state,poseOf(a.plan,a.state)),pb=boatFootprint(b.plan,b.state,poseOf(b.plan,b.state));
      for(const p of pa)for(const q of pb){
        const gap=Math.hypot(p[0]-q[0],p[1]-q[1]);
        if(gap<closest){closest=gap;when=[s,a.plan.boat.id,a.state.stage,b.plan.boat.id,b.state.stage];}
      }
    }
  }
  assert.ok(closest>=4,`boats within ${closest.toFixed(1)} m: ${when}`);
  // Lapping by the clock, at any time, the loops are far enough apart.
  for(let i=0;i<plans.length;i++)for(let j=i+1;j<plans.length;j++){
    const a=plans[i].loop,b=plans[j].loop;let near=Infinity;
    for(let p=0;p<a.x.length;p+=2)for(let q=0;q<b.x.length;q+=2)near=Math.min(near,Math.hypot(a.x[p]-b.x[q],a.z[p]-b.z[q]));
    assert.ok(near>2*Math.max(oarReach(plans[i].kind),oarReach(plans[j].kind))+12,`loops ${plans[i].boat.loop} and ${plans[j].boat.loop} are ${near.toFixed(0)} m apart`);
  }
});

test('the oars stroke together: in the water on the drive, feathered on the recovery',()=>{
  const kind=boatKinds.eight,atCatch=stroke(0,22,kind),mid=stroke(.15,22,kind),recovery=stroke(.6,22,kind);
  assert.ok(atCatch.sweep>.8&&mid.sweep<atCatch.sweep,'the blade travels toward the stern on the drive');
  assert.ok(mid.drive&&mid.feather===0,'square in the water');
  assert.ok(!recovery.drive&&recovery.feather>1.4,'flat on the way forward');
  const blade=pose=>kind.pinHigh-Math.sin(pose.dip)*(kind.outboard-.25);
  assert.ok(blade(mid)<0&&blade(recovery)>0,'buried on the drive, clear of the water after');
});

// A scene at a moment the visitor has fixed, on a weekday in the fall term.
function scene(options={},time='day',season=dayOf(10,14)){
  const s=new T.Scene(),rowing=addLakeRowing(s,{clock:()=>Date.parse('2026-10-14T15:30:00-04:00'),reducedMotion:false,...options});
  rowing.setTime(time,{yearProgress:(season-.5)/365,...(options.live?{hour:15.5}:{})});
  rowing.update();
  return {scene:s,rowing};
}

test('in the fall the eight and the fours are out on a weekday afternoon, and draw in two calls within budget',()=>{
  const {rowing}=scene();
  assert.equal(rowing.boats.length,3);
  assert.ok(rowing.boats.every(b=>b.showing&&b.state.stage==='laps'));
  assert.ok(rowing.mesh.visible&&rowing.wake.visible);
  const triangles=(rowing.mesh.geometry.attributes.position.count+rowing.wake.geometry.attributes.position.count)/3;
  assert.ok(triangles<2000,`${triangles} triangles`);
  for(const v of rowing.mesh.geometry.attributes.position.array)assert.ok(Number.isFinite(v));
  // Under way, each boat leaves a light wake.
  const alpha=rowing.wake.geometry.attributes.color.array;
  for(const b of rowing.boats){
    let most=0;for(let i=b.wakeRange.start;i<b.wakeRange.end;i++)most=Math.max(most,alpha[i*4+3]);
    assert.ok(most>.3&&most<.7,`${b.boat.id} wake ${most}`);
  }
  // The barges, kept for the class, go out on the same afternoons.
  assert.ok(scene({fleet:'barges'}).rowing.boats.every(b=>b.showing&&b.boat.kind==='barge'));
  const live=scene({live:true}).rowing;
  assert.ok(live.boats.every(b=>b.state.stage==='laps'),'half an hour into the class all are round their loops');
});

test('each seat has a plain rower who moves with the oar, and each boat a cox',()=>{
  const {rowing}=scene();
  for(const b of rowing.boats){
    const kind=b.plan.kind,figures=b.ranges.filter(r=>r.bone>=kind.seats);
    assert.equal(figures.length,kind.seats+1,`${b.boat.id}: ${kind.seats} rowers and a cox`);
    // Every figure stays inside its hull's width, over the boat, a little above the water.
    const position=rowing.mesh.geometry.attributes.position.array,{x,z,fx,fz}=b.state;
    for(const {start,end} of figures)for(let i=start;i<end;i++){
      const dx=position[i*3]-x,dz=position[i*3+2]-z,across=Math.abs(-fz*dx+fx*dz),along=fx*dx+fz*dz;
      assert.ok(across<.3&&Math.abs(along)<kind.length/2,`${b.boat.id} figure at ${across.toFixed(2)} m across`);
      const up=position[i*3+1]-32.9;
      assert.ok(up>-.05&&up<1.1,`${b.boat.id} figure ${up.toFixed(2)} m over the water`);
    }
  }
  // Without rowers the boats carry only their oars.
  const empty=scene({rowers:false}).rowing;
  assert.ok(empty.boats.every(b=>b.ranges.every(r=>r.bone<b.plan.kind.seats)));
  // Half a second later the stroke rower has moved along the slide with the oar.
  const at=ms=>{const s=new T.Scene(),r=addLakeRowing(s,{clock:()=>ms,reducedMotion:false});r.setTime('day',{yearProgress:(dayOf(10,14)-.5)/365});r.update();
    const eight=r.boats.find(b=>b.boat.kind==='eight'),{start}=eight.ranges.find(x=>x.bone===eight.plan.kind.seats),p=r.mesh.geometry.attributes.position.array;
    const dx=p[start*3]-eight.state.x,dz=p[start*3+2]-eight.state.z;return eight.state.fx*dx+eight.state.fz*dz;};
  const t=Date.parse('2026-10-14T15:30:00-04:00');
  assert.ok(Math.abs(at(t)-at(t+500))>.05,'the rower slides');
});

test('no boats at night, in winter, in summer, or on the ice',()=>{
  assert.ok(scene({},'night').rowing.boats.every(b=>!b.showing));
  for(const day of [dayOf(1,24),dayOf(7,16)])assert.ok(scene({},'day',day).rowing.boats.every(b=>!b.showing));
});

test('with less motion asked for, the boats rest still on the water with no wake',()=>{
  const {rowing}=scene({reducedMotion:true});
  assert.ok(rowing.boats.every(b=>b.showing&&b.state.stage==='rest'&&b.state.speed===0));
  const before=Float32Array.from(rowing.mesh.geometry.attributes.position.array);
  rowing.update();
  assert.deepEqual(Float32Array.from(rowing.mesh.geometry.attributes.position.array),before);
  assert.ok([...rowing.wake.geometry.attributes.color.array].every((v,i)=>i%4!==3||v===0));
});

test('the rowing is wired into the world and its sources are recorded',()=>{
  const world=readFileSync(new URL('../dist/world.js',import.meta.url),'utf8');
  assert.match(world,/addLakeRowing\(scene/);
  assert.match(world,/lakeRowing\.setTime\(time,conditions\)/);
  assert.match(world,/lakeRowing\.update\(/);
  const sources=readFileSync(new URL('../DATA-SOURCES.md',import.meta.url),'utf8');
  assert.match(sources,/Rowing on Lake Waban/);
  assert.match(sources,/magazine\.wellesley\.edu\/issues\/spring-2023\/history-on-the-water/);
});
