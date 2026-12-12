import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {createNavigation} from '../dist/navigation.js';

// Exercise the routing entry points used by the map, the place finder, and shared links.
// The real network runs here. Browser checks cover the selector, HUD, and history changes.
function setup(from=[-37.75,32.74]){
  const inert={addEventListener(){}};
  const dialog={...inert,querySelector:()=>inert};
  const state={x:from[0],z:from[1],riding:false};
  let trail=null,arrival=null,destination=null;
  const minimap={
    startWalk(next){trail=next;},
    showArrival(step){trail=null;arrival=step;navigation.ended();}
  };
  const navigation=createNavigation({geo,game:{state},world:{canWalk:()=>true},minimap,dialog,
    onChange:place=>{destination=place?.id??null;}});
  return {navigation,state,get trail(){return trail;},get arrival(){return arrival;},get destination(){return destination;}};
}

test('a selected landmark keeps its ID and target even when a different wing shares its footprint',()=>{
  const session=setup([180,50]);
  assert.equal(geo.landmarks.length,13);
  for(const {id,name,x,z} of geo.landmarks){
    assert.equal(session.navigation.startAt({id,name,x,z}),true,id);
    assert.equal(session.destination,id,name);
    const selected=session.navigation.places.find(p=>p.id===id);
    const [tx,tz]=selected.target,[xEnd,zEnd]=session.trail.points.at(-1);
    assert.ok(Math.hypot(xEnd-tx,zEnd-tz)<.05,name); // findRoute merges vertices within 5 cm.
  }
  // A pin without a landmark ID still uses the building under it.
  const clapp=session.navigation.places.find(p=>p.id==='clapp-library');
  const [x,z]=clapp.center;
  assert.ok(session.navigation.startAt({x,z}));
  assert.equal(session.destination,'clapp-library');
});

test('shared directions at the destination acknowledge arrival and end any previous walk',()=>{
  for(const id of ['galen-stone-tower','lake-waban','hazard-quadrangle']){
    const {arrival,name}=geo.landmarks.find(l=>l.id===id);
    const session=setup(arrival);
    assert.ok(session.navigation.startById('clapp-library'));
    assert.ok(session.navigation.startById(id));
    assert.equal(session.arrival.arrived,true);
    assert.equal(session.arrival.text,'You’ve reached '+name+'.');
    assert.equal(session.destination,null);
    assert.equal(session.navigation.current,null);
    assert.equal(session.trail,null);
  }
});

test('a recalculation landing at its destination returns an arrival without a degenerate trail',t=>{
  let time=0;
  t.mock.method(performance,'now',()=>time);
  const session=setup();
  assert.ok(session.navigation.startById('clapp-library'));
  const away={x:100,z:-160};
  assert.ok(session.trail.next(away).off);
  // Change only the goal of the replan, leaving the displayed line far away.
  session.navigation.current.target=[away.x,away.z];
  time=2600;
  const step=session.trail.next(away);
  assert.ok(step.arrived);
  assert.equal(step.text,'You’ve reached Clapp Library.');
});

test('a rider stops on the Slater patio and gets a dismount cue',()=>{
  const id='slater-international-center',session=setup([-135.6,278.2]);
  session.state.riding=true;
  const {bikeTarget}=session.navigation.places.find(p=>p.id===id);
  assert.ok(session.navigation.startById(id));
  assert.deepEqual(session.trail.points.at(-1),bikeTarget);
  const step=session.trail.next({x:bikeTarget[0],z:bikeTarget[1],riding:true});
  assert.ok(step.arrived);
  assert.match(step.text,/Dismount at the steps/);
});

test('walking directions wait for the landing even at a short final stair',()=>{
  for(const id of ['slater-international-center','acorns-house','stone-davis-hall']){
    const session=setup(),place=session.navigation.places.find(p=>p.id===id);
    Object.assign(session.state,{x:place.bikeTarget[0],z:place.bikeTarget[1]});
    assert.ok(session.navigation.startById(id));
    assert.equal(session.arrival,null);
    const bottom=session.trail.next(session.state);
    assert.ok(!bottom.arrived&&bottom.text.includes('steps'),bottom.text);
    const top=session.trail.next({x:place.target[0],z:place.target[1]});
    assert.ok(top.arrived);
  }
});
