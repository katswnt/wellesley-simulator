import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {campusWays} from '../dist/campus-ways.js';
import {campusDestinations} from '../dist/destinations.js';
import {Batch,foot} from '../dist/landscape-kit.js';
import {lanternSites} from '../dist/lantern-sites.js';
import {westLobbyEntrance} from '../dist/pendleton-front-site.js';
import {pendletonChemistryArch} from '../dist/pendleton-site.js';
import {addPendletonWestLobby} from '../dist/pendleton-quad-front.js';
import {nearestPortal,roomEntrance} from '../dist/room-directory.js';
import {roomBuildingById} from '../dist/room-buildings.js';
import {createRouteNetwork,findRoute} from '../dist/wayfinding.js';
import {crossesThreshold} from '../dist/walk-in.js';
import {rules,walk} from './support/campus-walker.mjs';

const {arrival,door}=westLobbyEntrance;
const ways=campusWays(geo);
const depth=d=>[door[0],door[1]+d];

test('the west lobby is a distinct at-grade doorway under the flat roof',()=>{
  const [a,b]=geo.buildings[48].poly.slice(7,9);
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  const v=(t,y,d=0)=>[a[0]+t*dx-d*dz,y,a[1]+t*dz+d*dx];
  const parts={trim:new Batch(),plainWindows:new Batch(),doors:new Batch()};
  addPendletonWestLobby(parts,v,t=>{const [x,,z]=v(t,0);return rules.hAt(x,z);});
  const p=parts.doors.pos;
  assert.equal(p.length,18);
  assert.ok(Math.hypot(door[0]-(p[0]+p[3])/2,door[1]-(p[2]+p[5])/2)<.01);
  assert.ok(Math.abs(p[1]-rules.hAt(...door))<.04);
  assert.ok(door[0]<-58&&door[0]>-61&&door[1]<-76);
  assert.ok(Math.abs(door[0]-pendletonChemistryArch[0])>19);
  const id='pendleton-west',portal=nearestPortal(...arrival);
  assert.deepEqual(portal.door,door);
  assert.equal(portal.building.id,id);
  assert.equal(portal.roomId,undefined);
  assert.deepEqual(roomBuildingById.get(id).door,[-68.84,-82.62]);
  assert.deepEqual(roomEntrance(id,'pendleton-west-rehearsal-hall').door,[-72.95,-95.06]);
  const state=([x,z])=>({x,z,move:'ground'});
  assert.ok(crossesThreshold(portal,state(depth(1.5)),state(depth(1.3))));
  assert.ok(!crossesThreshold(portal,state(depth(1.3)),state(depth(1.5))));
  assert.equal(walk([arrival,depth(.55),arrival]).open,true);
  assert.equal(rules.canTraverse(...depth(-.25),rules.hAt(...arrival)),false);
});

test('the Quad paths join the lobby from Jewett and the middle bay without a dead end or lamp in the way',()=>{
  const raw=geo.paths.find(p=>p.osmWay===543827743),spur=ways.find(p=>p.osmWay===543827743);
  assert.deepEqual(raw.points[0],[-50.6,-76.3],'keep the original OSM observation');
  assert.deepEqual(spur.points,[door,arrival]);
  assert.ok(!ways.some(p=>p.points.some(([x,z])=>x===-50.6&&z===-76.3)));
  const cross=ways.find(p=>p.points[1]===arrival&&p!==spur);
  assert.ok(cross);
  const dest=campusDestinations(geo).find(p=>p.id==='pendleton-west');
  assert.deepEqual(dest.target,arrival);
  assert.deepEqual(dest.door,door);
  const net=createRouteNetwork(ways),walkable=(x,z)=>rules.canTraverse(x,z,rules.hAt(x,z));
  for(const start of [[-67.6,-72.3],[-16,-62.3]]){
    const route=findRoute(net,start,arrival,{walkable,height:rules.hAt});
    assert.ok(route);
    assert.ok(walk([...route.points,depth(.55)]).open);
    assert.ok(walk([depth(.55),...route.points.slice().reverse()]).open);
  }
  for(const p of [spur,cross])for(let i=1;i<p.points.length;i++)for(const [x,z] of lanternSites){
    const [u,v]=foot(x,z,p.points[i-1],p.points[i]);
    assert.ok(Math.hypot(x-u,z-v)>p.width/2+.35,'lamp intrudes on paving at '+[x,z]);
  }
});
