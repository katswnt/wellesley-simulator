import assert from 'node:assert/strict';
import test from 'node:test';
import {createCourse,createRace,createCircuit} from '../dist/circuit.js';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance,extent,Grid} from '../dist/landscape-kit.js';

const course=createCourse(geo);
const sample=(x,z,extra={})=>({x,z,active:true,yaw:0,vy:0,airborne:false,...extra});
test('all five centreline legs connect the landmark arrivals over clear ground',()=>{
  assert.deepEqual(course.map(leg=>Math.round(leg.length)),[169,438,185,118,169]);
  const obstacles=new Grid(24);
  for(const f of [...geo.buildings,...geo.water]){
    const [x,z,r,b]=extent(f.poly);obstacles.add(f,[x-.4,z-.4,r+.4,b+.4]);
  }
  for(const leg of course){
    const end=leg.line.at(-1);
    assert.ok(Math.hypot(end[0]-leg.place.x,end[1]-leg.place.z)<60,leg.place.name);
    for(let i=1;i<leg.line.length;i++){
      const [ax,az]=leg.line[i-1],[bx,bz]=leg.line[i],steps=Math.ceil(Math.hypot(ax-bx,az-bz));
      for(let k=0;k<=steps;k++){
        const t=k/steps,x=ax+t*(bx-ax),z=az+t*(bz-az);
        const blocked=obstacles.at(x,z).some(f=>(contains(f.poly,x,z)||f.height&&edgeDistance(f.poly,x,z)<.35)&&!f.holes?.some(h=>contains(h,x,z)));
        assert.equal(blocked,false,'Obstruction on the route to '+leg.place.name);
      }
    }
  }
});
test('circuit advances in order and has distinct Regular and Abilities results',()=>{
  let clock=0;
  const race=createRace(course,()=>clock);
  assert.equal(race.start(sample(...course[2].line[0])),false);
  for(const move of [{},{riding:true},{swinging:true},{gliding:true}]){
    assert.ok(race.start(sample(...course[0].line[0])));
    let last=course[0].line[0];
    for(const leg of course)for(const point of leg.line.slice(1)){
      clock+=Math.max(1,Math.hypot(point[0]-last[0],point[1]-last[1])/4*1000);
      race.update(sample(...point,move));last=point;
    }
    assert.equal(race.state.done,true);
    assert.equal(race.state.splits.length,5);
    assert.equal(race.state.mode,Object.keys(move).length?'fun':'regular');
  }
  race.start(sample(...course[0].line[0]));
  race.update(sample(...course[0].line[0],{airborne:true,vy:1}));
  race.update(sample(...course[0].line[0],{airborne:true,vy:6}));
  assert.equal(race.state.mode,'fun');
  race.update(sample(300,250));assert.equal(race.state,null,'Teleport cancels a run');
});
test('local result survives a failed leaderboard request and publishing requires a name', async()=>{
  class El extends EventTarget {
    constructor(tag){super();this.tag=tag;this.style={};this.children=[];this.classList={add(){}};}
    setAttribute(){} append(...nodes){this.children.push(...nodes);} replaceChildren(...nodes){this.children=nodes;}
    remove(){} showModal(){this.open=true;} close(){if(this.open){this.open=false;this.dispatchEvent(new Event('close'));}}
    find(fn){if(fn(this))return this; for(const child of this.children){const found=child.find(fn);if(found)return found;}}
  }
  globalThis.window=new EventTarget();
  let hosted=false;
  const doc={createElement:tag=>new El(tag),querySelector:()=>hosted};
  globalThis.document=doc;
  const container=new El('section'), values=new Map(), requests=[];
  globalThis.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  let connection=false;
  globalThis.fetch=async(url,options)=>{
    requests.push({url,options});
    if(!connection)throw Error('Offline');
    return new Response(JSON.stringify({times:[]}),{headers:{'content-type':'application/json'}});
  };
  const originalPerformance=globalThis.performance;
  let ms=0;
  Object.defineProperty(globalThis,'performance',{value:{now:()=>ms},configurable:true});
  const start=course[0].line[0];
  const arrivals=[];
  const game={state:sample(500,400),pause(){this.state.active=false;},resume(){this.state.active=true;},
    teleport(x,z,yaw){arrivals.push([x,z]);this.state=sample(x,z,{yaw});}};
  const circuit=createCircuit({container,geo,game,world:{}});
  try{
    circuit.open(); await new Promise(r=>setImmediate(r));
    const startButton=container.find(el=>el.textContent==='Start at Galen Stone Tower');
    assert.equal(requests.length,0,'Static mode skips the shared leaderboard');
    hosted=true;assert.ok(startButton);startButton.onclick();
    assert.deepEqual(arrivals,[[-26.9,21.2]],'Start at the circuit gate independently of the atlas arrival');
    let last=start;
    for(const leg of circuit.course)for(const point of leg.line.slice(1)){
      ms+=Math.max(1,Math.hypot(point[0]-last[0],point[1]-last[1])/4*1000);
      game.state=sample(...point);circuit.update(game.state);last=point;
    }
    await new Promise(r=>setImmediate(r));
    assert.ok(circuit.state.done);
    assert.ok([...values.keys()].some(key=>key.endsWith('.regular')));
    assert.ok(container.find(el=>el.textContent==='Campus leaderboard is offline.'));
    assert.equal(requests.some(r=>r.options.method==='POST'),false);
    container.find(el=>el.textContent==='Close').onclick();
    connection=true;circuit.open(); await new Promise(r=>setImmediate(r));
    const form=container.find(el=>el.tag==='form');assert.equal(form.hidden,false);
    const name=form.find(el=>el.tag==='input');name.value='Campus walker';
    await form.onsubmit({preventDefault(){}});
    const req=requests.find(r=>r.options.method==='POST');
    assert.equal(req.url,'/api/hop?mode=regular');
    const data=JSON.parse(req.options.body);
    assert.equal(data.name,'Campus walker');assert.equal(data.ms,circuit.state.elapsed);assert.match(data.dev,/^[0-9a-f]{32}$/);
  }finally{
    circuit.dispose();Object.defineProperty(globalThis,'performance',{value:originalPerformance,configurable:true});
  }
});
