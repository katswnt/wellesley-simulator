import assert from 'node:assert/strict';
import test from 'node:test';
import {davisToLulu} from '../dist/davis-to-lulu.js';
import {davisWangWalk} from '../dist/arts-campus-walk.js';
import {drawWalkingTrail} from '../dist/walking-trail.js';

const {departure,trail}=davisToLulu;
test('Davis to Lulu departs down the stair and follows the 201-metre physical campus route',()=>{
  assert.equal(trail.points,davisWangWalk);
  assert.deepEqual(departure.arrival,trail.points[0]);assert.deepEqual(departure.target,trail.points[1]);
  assert.ok(trail.total>200 && trail.total<202);
  let last=Infinity;
  const instructions=new Set();
  for(let i=1;i<trail.points.length;i++){
    const [x,z]=trail.points[i-1],[tx,tz]=trail.points[i],length=Math.hypot(tx-x,tz-z);
    for(let f=0;f<length;f+=.9){
      const step=trail.next({x:x+(tx-x)*f/length,z:z+(tz-z)*f/length,yaw:Math.atan2(tx-x,tz-z)});
      assert.equal(step.off,false);assert.ok(step.remaining<=last+.01);last=step.remaining;
      if(!step.arrived)instructions.add(step.text);
      if(step.arrived)assert.ok(i===trail.points.length-1&&step.remaining<3.5);
      assert.ok(Number.isFinite(step.arrow)&&step.distance>=0);
    }
  }
  assert.equal(instructions.size,5);
  const [x,z]=trail.points.at(-1);assert.equal(trail.next({x,z}).arrived,true);
});

test('getting off the walk points to the nearest path and permits travel in either direction',()=>{
  const [x,z]=trail.points[0],near=trail.next({x,z,yaw:Math.atan2(-13,-4.4)});
  assert.ok(Math.abs(near.arrow)<.01);
  const away=trail.next({x:x+40,z,yaw:0});assert.ok(away.off && !away.arrived);
  assert.ok(Math.abs(away.distance-40)<.01);
  assert.ok(Math.abs(Math.sin(away.arrow)-1)<.01);
  const [tx,tz]=trail.points[9],later=trail.next({x:tx,z:tz});
  assert.ok(later.remaining<near.remaining);assert.equal(trail.next({x,z}).text,near.text);
});

test('fallback and navigation maps draw the same route, with independent start and finish marks',()=>{
  const calls=[];
  const ctx=new Proxy({},{get:(_,key)=>(...args)=>calls.push([key,...args]),set:()=>true});
  const transform=(x,z)=>[17+x*2,150-z*2];
  drawWalkingTrail(ctx,trail.points,transform);
  const coords=calls.filter(([name])=>name==='moveTo'||name==='lineTo').map(([,x,z])=>[x,z]);
  assert.deepEqual(coords,trail.points.map(p=>transform(...p)));
  assert.deepEqual(calls.filter(([name])=>name==='arc').map(a=>a.slice(1,3)),[coords[0],coords.at(-1)]);
  assert.equal(calls[0][0],'save');assert.equal(calls.at(-1)[0],'restore');
});
