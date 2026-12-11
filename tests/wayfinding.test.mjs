import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {campusWays} from '../dist/campus-ways.js';
import {createRouteNetwork,findRoute,routeInstructions,walkingMinutes} from '../dist/wayfinding.js';
import {campusDestinations,destinationAt,searchDestinations} from '../dist/destinations.js';
import {createWalkingTrail} from '../dist/walking-trail.js';

// The world's own collision, as the 3D walker meets it, and the lakes and ponds.
const scene=new T.Scene(),terrain=buildTerrain(scene,geo),walk=campusCollision(terrain.groundHeight);
const dry=(x,z)=>!terrain.waterAt(x,z);
const walkable=(x,z)=>walk.canTraverse(x,z,walk.hAt(x,z))&&dry(x,z);
const network=createRouteNetwork(campusWays(geo));
const places=campusDestinations(geo).filter(d=>d.id!=='whitin-house');
const place=id=>places.find(d=>d.id===id);

function samples(a,b,spacing=.5){
  const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/spacing)),out=[];
  for(let k=0;k<=n;k++)out.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,(b[0]-a[0]),(b[1]-a[1])]);
  return out;
}
// A walk has room to pass where its centre line, or a step to one side of it, is open ground.
function roomToPass(x,z,dx,dz,sides=[0,.6,-.6,1.2,-1.2]){
  const len=Math.hypot(dx,dz)||1,ux=dx/len,uz=dz/len;
  return sides.some(side=>walkable(x-uz*side,z+ux*side));
}

test('the drawn walks form one network that reaches every part of campus',()=>{
  assert.ok(network.edges.length>4000);
  const seen=new Set([0]),stack=[0];
  while(stack.length){
    const id=stack.pop();
    for(const e of network.nodes[id].edges){const o=e.a===id?e.b:e.a;if(!seen.has(o)){seen.add(o);stack.push(o);}}
  }
  const largest=Math.max(seen.size,network.nodes.length-seen.size);
  assert.ok(largest/network.nodes.length>.97,'nearly every point on the walks joins the rest: '+largest+' of '+network.nodes.length);
});

test('every place directions can lead to stands on open, dry ground, and the list has no repeats',()=>{
  assert.ok(places.length>=70,'buildings with mapped doors, and the landmarks');
  assert.equal(new Set(places.map(d=>d.id)).size,places.length);
  for(const d of places){
    assert.ok(walkable(...d.target),d.name+' is reached at a spot the explorer can stand on');
    assert.ok(!/mapped structure/.test(d.name),'unnamed structures are not offered');
  }
  for(const id of ['lake-waban','severance-green','botanic-gardens','hazard-quadrangle','galen-stone-tower','clapp-library','campus-center','houghton-chapel'])
    assert.ok(place(id),id+' is offered');
});

test('routes exist from three corners of campus to every place, and keep to walkable ground',()=>{
  let points=0,open=0;
  for(const start of ['galen-stone-tower','campus-center','science-center']){
    const from=place(start).target;
    for(const d of places){
      const route=findRoute(network,from,d.target,{walkable,height:walk.hAt});
      assert.ok(route,'a way from '+start+' to '+d.id);
      const straight=Math.hypot(d.target[0]-from[0],d.target[1]-from[1]);
      assert.ok(route.length<=straight*2.6+150,`${start} to ${d.id} is ${Math.round(route.length)} m for ${Math.round(straight)} m as the crow flies`);
      for(let i=1;i<route.points.length;i++){
        const leg=route.legs[i-1];
        for(const [x,z,dx,dz] of samples(route.points[i-1],route.points[i])){
          points++;
          assert.ok(dry(x,z),`${start} to ${d.id} stays out of the water at ${x.toFixed(1)}, ${z.toFixed(1)}`);
          if(walkable(x,z)){open++;continue;}
          // A link onto or off the walks is a straight line across open ground: at most it brushes
          // a corner, which the walker slides past, rather than passing through anything.
          assert.ok(leg.edge?roomToPass(x,z,dx,dz):roomToPass(x,z,dx,dz,[.3,-.3]),`${start} to ${d.id} is blocked at ${x.toFixed(1)}, ${z.toFixed(1)} (${leg.kind})`);
        }
      }
    }
  }
  assert.ok(open/points>.995,'the centre line itself is open almost everywhere: '+(100*open/points).toFixed(2)+'%');
});

test('a walk takes the steps, and a bicycle finds a way round them',()=>{
  const stairs=network.edges.filter(e=>e.steps&&e.length>4);
  assert.ok(stairs.length>0);
  let climbed=0;
  for(const e of stairs){
    const a=network.nodes[e.a],b=network.nodes[e.b];
    const route=findRoute(network,[a.x,a.z],[b.x,b.z],{walkable});
    if(route?.legs.some(l=>l.steps))climbed++;
    const ride=findRoute(network,[a.x,a.z],[b.x,b.z],{bike:true});
    if(ride)assert.ok(!ride.legs.some(l=>l.steps),'the bicycle route avoids the steps');
  }
  assert.ok(climbed>=stairs.length/2,'walking between the top and bottom of a flight usually takes it');
});

test('directions name the turns, the steps and the arrival, at points along the route',()=>{
  const route=findRoute(network,place('houghton-chapel').target,place('lake-waban').target,{walkable});
  const steps=routeInstructions(route,{name:'Lake Waban',height:walk.hAt,placeNear:()=>'Billings Hall'});
  assert.equal(steps.at(-1).text,'Arrive at Lake Waban');
  assert.deepEqual(steps.at(-1).to,route.points.at(-1));
  for(const s of steps.slice(0,-1)){
    assert.match(s.text,/^(Turn (left|right)|Bear (left|right)|Continue|Take the steps( up| down)?)( onto [^·]+?)?( by Billings Hall)?$/);
    assert.ok(route.points.some(p=>p[0]===s.to[0]&&p[1]===s.to[1]),'each direction is given at a point on the route');
  }
  const trail=createWalkingTrail(route.points,steps,{title:'Lake Waban',arrival:'You’ve reached Lake Waban.',minutes:walkingMinutes});
  const [ex,ez]=route.points.at(-1);
  assert.equal(trail.next({x:ex,z:ez,yaw:0}).text,'You’ve reached Lake Waban.');
  const [sx,sz]=route.points[0],first=trail.next({x:sx,z:sz,yaw:0});
  assert.equal(first.arrived,false);assert.equal(first.text,steps[0].text);
  assert.ok(Math.abs(first.remaining-route.length)<1);
  assert.equal(walkingMinutes(81),1);assert.equal(walkingMinutes(810),10);
});

test('a visitor finds a place by its name or by what people call it',()=>{
  const first=q=>searchDestinations(places,q)[0]?.id;
  assert.equal(first('lulu'),'campus-center');
  assert.equal(first('Clapp'),'clapp-library');
  assert.equal(first('library'),'clapp-library');
  assert.equal(first('chapel'),'houghton-chapel');
  assert.equal(first('carillon'),'galen-stone-tower');
  assert.equal(first('tower court'),'tower-court');
  assert.equal(first('  MUNGER '),'munger-hall');
  assert.deepEqual(searchDestinations(places,'xyzzy'),[]);
  assert.equal(searchDestinations(places,'').length,places.length,'an empty search lists every place');
  // Among equal matches the nearer comes first.
  assert.equal(searchDestinations(places,'pendleton',place('pendleton-west').target)[0].id,'pendleton-west');
  assert.equal(searchDestinations(places,'pendleton',place('pendleton-east').target)[0].id,'pendleton-east');
});

test('a tap on the map means the building under it, or a place close by',()=>{
  const clapp=place('clapp-library');
  assert.equal(destinationAt(places,...clapp.center)?.id,'clapp-library');
  assert.equal(destinationAt(places,clapp.door[0]+3,clapp.door[1]+3)?.id,'clapp-library');
  assert.equal(destinationAt(places,-900,1100),null,'nowhere near a place');
});
