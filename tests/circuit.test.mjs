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
test('finished runs are ranked on this device and the circuit never uses the network', async()=>{
  class El extends EventTarget {
    constructor(tag){super();this.tag=tag;this.style={};this.children=[];this.classList={add(){}};}
    setAttribute(){} append(...nodes){this.children.push(...nodes);} replaceChildren(...nodes){this.children=nodes;}
    remove(){} showModal(){this.open=true;} close(){if(this.open){this.open=false;this.dispatchEvent(new Event('close'));}}
    find(fn){if(fn(this))return this; for(const child of this.children){const found=child.find(fn);if(found)return found;}}
  }
  globalThis.window=new EventTarget();
  const doc={createElement:tag=>new El(tag),querySelector(){throw Error('The circuit must not look for page markers');}};
  globalThis.document=doc;
  const container=new El('section'), values=new Map();
  globalThis.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  const originalFetch=globalThis.fetch;
  let requests=0;
  globalThis.fetch=async()=>{requests++;throw Error('The circuit must not use the network');};
  const originalPerformance=globalThis.performance;
  let ms=0;
  Object.defineProperty(globalThis,'performance',{value:{now:()=>ms},configurable:true});
  const arrivals=[];
  const game={state:sample(500,400),pause(){this.state.active=false;},resume(){this.state.active=true;},
    teleport(x,z,yaw){arrivals.push([x,z]);this.state=sample(x,z,{yaw});}};
  const circuit=createCircuit({container,geo,game,world:{}});
  const lap=(pace,move={})=>{
    let last=circuit.course[0].line[0];
    for(const leg of circuit.course)for(const point of leg.line.slice(1)){
      ms+=Math.max(1,Math.hypot(point[0]-last[0],point[1]-last[1])/pace*1000);
      game.state=sample(...point,move);circuit.update(game.state);last=point;
    }
    assert.ok(circuit.state.done);return circuit.state.elapsed;
  };
  const board=()=>container.find(el=>el.className==='board');
  const listed=()=>board().find(el=>el.tag==='ol').children.map(li=>li.textContent);
  const status=()=>board().find(el=>el.tag==='p').textContent;
  const clock=t=>{const tenths=Math.floor(t/100);return Math.floor(tenths/600)+':'+String(Math.floor(tenths/10)%60).padStart(2,'0')+'.'+tenths%10;};
  try{
    circuit.open();
    assert.ok(container.find(el=>el.textContent==='Best times on this device'));
    assert.deepEqual(listed(),[]);assert.equal(status(),'No Regular times yet.');
    container.find(el=>el.textContent==='Start at Galen Stone Tower').onclick();
    assert.deepEqual(arrivals,[[-26.9,21.2]],'Start at the circuit gate independently of the atlas arrival');
    const slow=lap(4);
    assert.deepEqual(listed(),[clock(slow)]);assert.equal(status(),'');
    container.find(el=>el.textContent==='Run again').onclick();
    const fast=lap(6);
    assert.ok(fast<slow);
    assert.deepEqual(listed(),[clock(fast),clock(slow)],'Fastest first');
    assert.ok(container.find(el=>el.tag==='p'&&el.textContent.endsWith('Best on this device '+clock(fast))));
    const category=board().find(el=>el.tag==='select');
    category.value='fun';category.onchange();
    assert.deepEqual(listed(),[]);assert.equal(status(),'No Abilities times yet.');
    container.find(el=>el.textContent==='Run again').onclick();
    const ridden=lap(8,{riding:true});
    assert.equal(board().find(el=>el.tag==='select').value,'fun','A finished run opens on its own category');
    assert.deepEqual(listed(),[clock(ridden)]);
    assert.deepEqual(Object.fromEntries(values),{
      'wellesley.landmark-circuit.v1.regular':JSON.stringify([fast,slow]),
      'wellesley.landmark-circuit.v1.fun':JSON.stringify([ridden]),
    },'Only the two lists of times are stored');
    assert.equal(container.find(el=>['form','input'].includes(el.tag)),undefined,'Nothing asks for a name');
    assert.equal(requests,0);
  }finally{
    circuit.dispose();globalThis.fetch=originalFetch;
    Object.defineProperty(globalThis,'performance',{value:originalPerformance,configurable:true});
  }
});
