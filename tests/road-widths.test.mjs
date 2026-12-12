import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance} from '../dist/landscape-kit.js';
import {roadProfile,roadOutline} from '../dist/road-widths.js';
import {pathLook} from '../dist/path-look.js';
import {lanternSites} from '../dist/lantern-sites.js';

const ids=[65,66,73,217,462,463];
const outlines=new Map(ids.map(i=>[i,roadOutline(geo.paths[i])]));

test('reviewed road widths follow the way, keep the source untouched and retain the material and prop class',()=>{
  assert.deepEqual(geo.paths.flatMap((p,i)=>roadProfile(p)?[i]:[]),ids);
  for(const [i,width,raw] of [[65,12,18.3],[66,12.5,18.3],[73,6.6,4.5],[217,13.3,18.3],[462,7,10.7],[463,9.6,15.2]]){
    const p=geo.paths[i],look=pathLook(p),profile=look.profile;
    assert.equal(p.width,raw);
    assert.equal(look.width,width);
    const moved={...p,points:[[0,0],...p.points.slice(1)]};
    const original=pathLook(moved);
    assert.equal(roadProfile(moved),null);
    assert.equal(roadProfile({...p,name:'Another road'}),null);
    assert.equal(original.width,raw);
    for(const key of ['color','edge','carriage'])assert.equal(look[key],original[key]);
    const run=p.points.slice(1).reduce((s,[x,z],k)=>s+Math.hypot(x-p.points[k][0],z-p.points[k][1]),0);
    assert.deepEqual(profile.at(0),{half:width/2,offset:i===66?1.1:0});
    assert.deepEqual(profile.at(run),{half:width/2,offset:0});
    for(let s=0;s<run;s+=.5){
      const {half,offset}=profile.at(s);
      assert.ok(half>2.5&&Math.abs(offset)<half);
      assert.ok(half+Math.abs(offset)<=profile.reach+1e-6);
    }
  }
});

test('the parallel sidewalk centrelines stay clear of the actual sampled edges at quarter metre intervals',()=>{
  // The turns across side streets remain road. Only the long parallel roads
  // should never consume the walker. Check both sides of Washington Street.
  for(const [i,j] of [[66,122],[217,122],[462,452],[65,444],[65,446],[65,448],[65,450],[65,452],[463,452]]){
    const points=geo.paths[j].points;
    for(let k=1;k<points.length;k++){
      const [x,z]=points[k-1],[u,v]=points[k],n=Math.ceil(Math.hypot(u-x,v-z)*4);
      for(let s=0;s<=n;s++){
        const px=x+(u-x)*s/n,pz=z+(v-z)*s/n;
        assert.ok(!contains(outlines.get(i),px,pz),'road '+i+' over walk '+j+' at '+[px,pz]);
      }
    }
  }
});

test('the revised edges leave the inventoried stems and the whole lamp plinth on the verge',()=>{
  for(const poly of outlines.values()){
    for(const id of Object.keys(geo.treeInventory)){
      const [x,z]=geo.trees[id];
      assert.ok(!contains(poly,x,z),'inventoried tree '+id);
    }
    // Plinth corner radius 0.263 * sqrt(2), plus 0.26 m of kerb.
    for(const [x,z] of lanternSites)assert.ok(!contains(poly,x,z)&&edgeDistance(poly,x,z)>.635,'lamp at '+[x,z]);
  }
});
