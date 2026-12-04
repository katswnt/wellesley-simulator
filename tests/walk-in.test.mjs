import assert from 'node:assert/strict';
import test from 'node:test';
import {entrancePortals,nearestEntrance,roomsIn} from '../dist/room-directory.js';
import {crossesThreshold} from '../dist/walk-in.js';
import {featuredRooms} from '../dist/places.js';

test('each doorway can be crossed on foot without opening while walking past or leaving',()=>{
  for(const portal of entrancePortals){
    const [x,z]=portal.door,dx=portal.arrival[0]-x,dz=portal.arrival[1]-z,len=Math.hypot(dx,dz);
    const local=(depth,side=0)=>({x:x+(depth*dx+side*dz)/len,z:z+(depth*dz-side*dx)/len,move:'ground'});
    const check=(a,b,value)=>assert.equal(crossesThreshold(portal,a,b),value,portal.building.name);
    const depth=portal.walkInDepth??1.42;
    check(local(depth+.43),local(depth-.23),!portal.exteriorOnly);
    check(local(1.05),local(1.4),false);
    check(local(1.30,-.8),local(1.30,.25),false);
    check(local(1.80,2.4),local(1.05,2.4),false);
    check(null,local(.8),false);check(local(12),local(.8),false);
    for(const move of ['swim','ride','air'])check(local(1.8),{...local(1.1),move},false);
    assert.equal(nearestEntrance(...portal.door),portal.building);
  }
});
test('the Princess Suite has its own direct visit, distinct from Tower’s ordinary three-person suite',()=>{
  const [building,id]=featuredRooms['princess-suite'];
  const suite=roomsIn(building).find(room=>room.id===id);
  assert.equal(suite.name,'Princess Suite');
  assert.match(suite.source,/wellesley\.edu\/news\//);
  assert.match(suite.description,/1917/);
  assert.equal(suite.accuracy,'illustrative');
  assert.equal(roomsIn(building).some(r=>r.id==='tower-court-three-person-suite'),true);
});
