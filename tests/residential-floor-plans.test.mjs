import test from 'node:test';
import assert from 'node:assert/strict';
import {residentialFloorPlans} from '../dist/residential-floor-plans.js';
import {roomsIn} from '../dist/room-directory.js';

function onEdge(points,[x,z],[u,v]){
  const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
  return points.every(([a,b])=>{
    const projection=((a-x)*dx+(b-z)*dz)/len;
    return projection>=-.003&&projection<=len+.003&&Math.abs((a-x)*dz-(b-z)*dx)/len<.003;
  });
}
const onOutline=(points,poly)=>poly.some((a,i)=>onEdge(points,a,poly[(i+1)%poly.length]));
const length=([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1]);

test('each independent room study has a working doorway onto its illustrative approach',()=>{
  const seen=new Set();
  for(const plan of residentialFloorPlans){
    assert.ok(plan.illustrative);assert.equal(plan.rooms.length,1);assert.equal(plan.halls.length,1);assert.ok(!plan.links?.length);
    for(const room of plan.rooms){
      assert.ok(!seen.has(room.id));seen.add(room.id);
      assert.ok(roomsIn(plan.buildingId).some(catalog=>catalog.id===room.id),room.id);
      assert.ok(onOutline(room.door,room.outline)&&plan.halls.some(h=>onOutline(room.door,h)),room.id);
      assert.ok(length(room.door)>.8,room.id);
      for(const window of room.windows||[])assert.ok(onOutline(window,room.outline)&&length(window)>.4,room.id);
    }
  }
  assert.ok(seen.has('beebe-hall-bedroom-and-hall'));
  assert.equal(seen.size,8);
});
test('Beebe room 110 retains its closet-shaped corner',()=>{
  const room=residentialFloorPlans.flatMap(p=>p.rooms).find(r=>r.id==='beebe-hall-2018-110');
  assert.equal(room.outline.length,6);
});
