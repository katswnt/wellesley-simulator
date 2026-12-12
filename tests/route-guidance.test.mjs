import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {campusDestinations,searchDestinations} from '../dist/destinations.js';
import {davisToLulu} from '../dist/davis-to-lulu.js';
import {hoopCourse} from '../dist/hoop-activity.js';
import {campusWays,routingWays,stairIntervals} from '../dist/campus-ways.js';
import {clearLine,createRouteNetwork,findRoute,routeInstructions} from '../dist/wayfinding.js';
import {createWalkingTrail,createWalkDirections} from '../dist/walking-trail.js';
import {createNavigation} from '../dist/navigation.js';

const route=(ways,a,b,options)=>findRoute(createRouteNetwork(ways.map(points=>({kind:'footway',points}))),a,b,options);

test('the drawn lane is a connected path, not alternating offsets on opposite sides of a wall',()=>{
  const a=[100,100],b=[120,100],walkable=(x,z)=>x<105||x>115||Math.abs(z-100)>.45;
  const path=route([[a,b]],a,b,{walkable});
  assert.ok(path.points.length>2);
  assert.ok(path.points.some(p=>Math.abs(p[1]-100)>.45));
  for(let i=1;i<path.points.length;i++)assert.ok(clearLine(path.points[i-1],path.points[i],walkable,.05));
  const wall=(x,z)=>x<105||x>115||(x<110?z>100.25:z<99.75);
  assert.equal(route([[a,b]],a,b,{walkable:wall}),null);
});

test('both ends and direct links avoid a bank hidden by level endpoints',()=>{
  const a=[100,100],b=[118,100],walkable=()=>true;
  const height=(x,z)=>z<102&&x>103&&x<107?4:0;
  const ways=[[[109,100],b],[a,[100,104],[118,104],b]];
  for(const [from,to] of [[a,b],[b,a]]){
    const path=route(ways,from,to,{walkable,height});
    assert.ok(path.points.some(([,z])=>z===104));
    assert.ok(!path.steep);
  }
  const one=route([ways[0]],a,b,{walkable,height});
  assert.ok(one.steep,'retain and flag an isolated approach');
});

test('directions across a lawn still warn on a steep bank and announce close turns',()=>{
  const points=[[0,0],[20,0],[20,10],[40,10],[60,10]];
  const network=createRouteNetwork([
    {kind:'footway',points:points.slice(0,2)},
    {kind:'link',points:points.slice(1,4)},
    {kind:'footway',points:points.slice(3)}
  ]);
  const height=(x,z)=>Math.max(0,2-Math.abs(z-5));
  const path=findRoute(network,points[0],points.at(-1),{height,reach:3});
  assert.ok(path.steep);
  const cues=routeInstructions(path,{height});
  assert.equal(cues[0].text,'Turn right across the grass');
  assert.equal(cues[1].text,'Turn left');
});

test('the same map coordinate can be a stair or a clear bridge overhead',()=>{
  const a=[-262.41,126.2],b=[-262.41,138.8],walkable=()=>true;
  const height=(_x,z)=>47.4-(z-126.6)*4.09/11.3;
  assert.equal(stairIntervals(a,b,height).length,1);
  assert.deepEqual(stairIntervals(a,b,()=>55),[]);
  assert.equal(route([[a,b]],a,b,{walkable,height,bike:true}),null);
  assert.ok(route([[a,b]],a,b,{walkable,height:()=>55,bike:true}));
  const steps=route([[a,b]],a,b,{walkable,height});
  const cues=routeInstructions(steps,{height});
  assert.equal(cues[0].text,'Take the steps down');
  assert.equal(createWalkingTrail(steps.points,cues).next({x:a[0],z:a[1]}).text,cues[0].text);
});

test('Harris upper garden, covered flight and south approach are walking routes',()=>{
  const source=campusWays(geo),original=source.find(w=>w.osmWay===1232826379);
  const ways=routingWays(source);
  assert.equal(original.kind,'footway');
  assert.ok(ways.some(w=>w.kind==='steps'&&w.osmWay===1232826379));
  for(const [a,b] of [[[42.3,37.1],[45,38.4]],[[45,38.4],[43.3,41.8]],[[40.8,50.6],[47.8,54.4]]]){
    assert.ok(stairIntervals(a,b).length);
    assert.ok(ways.some(w=>w.kind==='steps'&&w.points.some(([x,z])=>x===a[0]&&z===a[1])));
  }
});

test('the activity starts at the real gate and café aliases do not match McAfee',()=>{
  const all=campusDestinations(geo,{activities:true});
  for(const [q,id] of [['hoop','tupelo-start'],['tupelo','tupelo-start'],['WZLY','billings-hall'],
    ['student center','campus-center'],['TZE','tau-zeta-epsilon'],['boat house','butler-boathouse'],['art library','jewett-arts-center']])
    assert.equal(searchDestinations(all,q)[0].id,id);
  const {x,z}=hoopCourse(geo).start;
  assert.deepEqual(searchDestinations(all,'hoop')[0].target,[x,z]);
  assert.deepEqual(searchDestinations(all,'cafe').map(p=>p.id).sort(),['collins-cinema','founders-hall']);
});

function session(from){
  const state={x:from[0],z:from[1],pace:'walk',riding:false};
  const search=new EventTarget(),dialog={addEventListener(){},querySelector:()=>search};
  const minimap={startWalk(trail){this.trail=trail;}};
  const nav=createNavigation({geo,game:{state},world:{canWalk:()=>true},minimap,dialog});
  return {nav,state,minimap,search};
}

test('mount and dismount immediately refresh the route and in-game speed estimate',()=>{
  const {nav,state,minimap}=session([-260.1,119.7]);
  assert.ok(nav.startById('lake-waban'));
  const trail=minimap.trail;
  const walk=trail.next(state),line=trail.points;
  assert.match(walk.text,/steps/);
  assert.ok(Math.abs(walk.seconds-walk.remaining/3.8)<.01);
  state.riding=true;
  const bike=trail.next(state);
  assert.ok(bike.rerouted);
  assert.notDeepEqual(line,trail.points);
  assert.ok(Math.abs(bike.seconds-bike.remaining/7)<.01);
  assert.ok(!trail.next(state).rerouted);
  state.riding=false;
  assert.ok(trail.next(state).rerouted);
  assert.deepEqual(line,trail.points);
  state.pace='sprint';
  assert.ok(trail.next(state).seconds<walk.seconds/3);
});

test('a rider already on the flight receives a dismount prompt and can continue',()=>{
  const {nav,state,minimap}=session([-262.41,131]);
  state.riding=true;
  assert.ok(nav.startById('lake-waban'));
  assert.match(minimap.trail.next(state).text,/Dismount/);
  state.riding=false;
  assert.doesNotMatch(minimap.trail.next(state).text,/Dismount/);
});

test('distance changes stay out of the live instruction, and final approach is worded as guidance',t=>{
  class Element {
    children=[];textContent='';
    append(...children){this.children.push(...children);}
    setAttribute(key,value){this[key]=value;}
    style={};
  }
  const old=globalThis.document;
  globalThis.document={createElement:()=>new Element()};
  t.after(()=>old?globalThis.document=old:delete globalThis.document);
  const container=new Element(),card=createWalkDirections(container,()=>{});
  const points=[[0,0],[0,149]],title='Clapp Library';
  const trail=createWalkingTrail(points,[{to:points[1],text:'Arrive at '+title}],{title});
  card.describe(trail);
  const panel=container.children[0],body=panel.children[1],live=body.children.find(c=>c.role==='status');
  for(const z of [0,1,2,3]){
    card.show({...trail.next({x:0,z}),seconds:39});
    assert.equal(live.textContent,'Follow the path to Clapp Library');
    assert.equal(body.children[2].textContent,'');
    assert.equal(body.children[0].children[1].textContent,' · '+(149-z)+' m · ~39 sec');
  }
});

test('empty Enter does not silently select the first place, but searching still accepts Enter',t=>{
  const old=globalThis.document;
  globalThis.document={createElement:()=>({dataset:{},append(){}})};
  t.after(()=>old?globalThis.document=old:delete globalThis.document);
  const field=new EventTarget(),list=new EventTarget();
  list.replaceChildren=()=>{};
  const dialog={querySelector:q=>q==='ul'?list:field,addEventListener(){},close(){}};
  const nav=createNavigation({geo,game:{state:{x:-37.75,z:32.74}},world:{canWalk:()=>true},
    minimap:{startWalk(){}},dialog});
  function enter(q){
    field.value=q;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(Object.assign(new Event('keydown'),{key:'Enter'}));
  }
  enter('   ');assert.equal(nav.current,null);
  enter('WZLY');assert.equal(nav.current.id,'billings-hall');
});

test('the fixed Davis tour asks a mounted visitor to walk its stair section',()=>{
  const {trail}=davisToLulu,[x,z]=trail.points[0];
  assert.match(trail.next({x,z,riding:true}).text,/Dismount/);
  assert.match(trail.next({x,z,riding:false}).text,/Descend/);
  const [east,south]=trail.points.at(-3);
  assert.doesNotMatch(trail.next({x:east,z:south,riding:true}).text,/Dismount/);
});
