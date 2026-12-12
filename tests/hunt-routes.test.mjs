import assert from 'node:assert/strict';
import test from 'node:test';
import {huntStops} from '../dist/hunt-routes.js';
import {extraordinaryGems} from '../dist/extraordinary-gems.js';
import {exteriorViews} from '../dist/exterior-views.js';
import {arrivalRadius} from '../dist/walking-trail.js';
import {isPaintshopBoardwalk,spoonholderLayouts} from '../dist/lakeside-sites.js';
import {geo} from '../dist/map-data.js';

const points=stop=>[stop.target,...(stop.spots??[])];
const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const found=(stop,point)=>points(stop).some(p=>distance(p,point)<stop.radius);

test('each Gems card is available at the arrival and subject of its photo, without overlapping another card',()=>{
  assert.deepEqual(huntStops.map(({id,name})=>[id,name]),extraordinaryGems.map(([id,name])=>[id,name]));
  for(const [i,stop] of huntStops.entries()){
    const view=exteriorViews[stop.id];
    assert.deepEqual(stop.target,view.arrival);
    // The planner folds a last segment under five centimetres into the previous point.
    assert.ok(stop.radius>=arrivalRadius+.05,stop.name);
    assert.ok(found(stop,view.target),stop.name+' misses the subject of the photo');
    for(const other of huntStops.slice(i+1)){
      for(const a of points(stop))for(const b of points(other)){
        assert.ok(distance(a,b)>stop.radius+other.radius,stop.name+' overlaps '+other.name);
      }
    }
  }
});

test('both boardwalks and all three Spoonholders count when approached without directions',()=>{
  const [wetlands,spoonholders]=huntStops;
  const boards=geo.paths.filter(isPaintshopBoardwalk),seats=spoonholderLayouts(geo.paths);
  assert.equal(boards.length,2);
  assert.equal(seats.length,3);
  for(const {points,width} of boards)for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,length=Math.hypot(dx,dz);
    for(let d=0;d<=length;d+=.1)for(const side of [-width/2,0,width/2]){
      const p=[x+(dx*d-dz*side)/length,z+(dz*d+dx*side)/length];
      assert.ok(found(wetlands,p),'boardwalk at '+p);
    }
  }
  for(const {polygon} of seats)for(const p of polygon)assert.ok(found(spoonholders,p),'pier at '+p);
});
