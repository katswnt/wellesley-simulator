import test from 'node:test';
import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import * as T from '../dist/vendor/three.module.min.js';
import {addBotanicPlanting} from '../dist/botanic-planting.js';
import {botanicBeds,botanicCollections,mirrorPondCherry} from '../dist/botanic-beds.js';
import {nearbyBotanicCollection} from '../dist/botanic-map.js';
import {geo} from '../dist/map-data.js';
import {contains,edgeDistance,Grid,extent} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';

test('understory, flowering drifts and dwarf conifers occupy six outdoor collections and keep path centres clear',async t=>{
  const urls=[],saved=globalThis.Image;
  globalThis.Image=class{set src(url){urls.push(url);}};
  t.after(()=>{if(saved)globalThis.Image=saved;else delete globalThis.Image;});
  const paths=new Grid(12),buildings=new Grid(),scene=new T.Scene(),wet=(x,z)=>geo.water.some(w=>contains(w.poly,x,z));
  for(const b of geo.buildings)buildings.add(b,extent(b.poly));
  for(const p of geo.paths)for(let i=1;i<p.points.length;i++){
    const a=p.points[i-1],b=p.points[i],half=p.width/2;
    const [x,z,r,s]=extent([a,b]);paths.add({a,b,half},[x-half-2,z-half-2,r+half+2,s+half+2]);
  }
  const onPath=(x,z,margin)=>paths.at(x,z).some(e=>{
    const [ax,az]=e.a,[bx,bz]=e.b,dx=bx-ax,dz=bz-az;
    const q=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
    return Math.hypot(x-ax-q*dx,z-az-q*dz)<e.half+margin;
  });
  const solid=(x,z,m)=>buildings.at(x,z).some(b=>contains(b.poly,x,z)||edgeDistance(b.poly,x,z)<m);
  const update=addBotanicPlanting(scene,geo,(x,z)=>sampleGrid(geo.dem,x,z),solid,wet,onPath);
  const plants=scene.children.filter(m=>m.userData.plantCount);
  assert.equal(plants.filter(p=>p.name.startsWith('Garden planting')).length,6);
  for(const name of ['Founders Dell','Continuing Education','Houghton Chapel']){
    const approach=scene.getObjectByName('Approach planting · '+name);
    assert.ok(approach?.userData.plantCount>10,name);
  }
  const ceUV=scene.getObjectByName('Approach planting · Continuing Education').geometry.getAttribute('uv');
  const summer=ceUV.array.slice();update.setSeason(.05);
  assert.ok(ceUV.array.some((v,i)=>i%2===0&&Math.abs(v-summer[i]+.5)<.0001),'summer blooms use the leafy atlas tile in winter');
  update.setSeason(.57);
  assert.ok(ceUV.array.every((v,i)=>Math.abs(v-summer[i])<.0001),'summer blooms return');
  const cedar=scene.getObjectByName('Approach planting · Cedar Lodge');
  assert.ok(cedar?.userData.plantCount>0);
  t.diagnostic(`Cedar shrubs: ${cedar.userData.plantCount}`);
  const ridgeway=scene.getObjectByName('Approach planting · Ridgeway Apartments');
  assert.ok(ridgeway?.userData.plantCount>10&&ridgeway.userData.plantCount<100);
  const weston=scene.getObjectByName('Approach planting · Weston west');
  assert.ok(weston?.userData.plantCount>0&&weston.userData.plantCount<35);
  const waban=scene.getObjectByName('Approach planting · Waban House');
  assert.ok(waban?.userData.plantCount>0&&waban.userData.plantCount<60,'bounded Waban foundation planting');
  t.diagnostic(`Waban shrubs: ${waban.userData.plantCount}`);
  const positions=waban.geometry.getAttribute('position');
  for(let i=0;i<positions.count;i++)assert.ok(!(positions.getX(i)>232.1&&positions.getX(i)<235.1&&positions.getZ(i)>733.4&&positions.getZ(i)<738.35),'porch opening remains clear');
  assert.ok(botanicBeds.length>=40);
  update(-500,400,94);assert.equal(urls.length,0);assert.equal(plants.filter(p=>p.visible).length,0);
  assert.equal(scene.getObjectByName(mirrorPondCherry.name),undefined);
  for(const b of botanicCollections){
    update(b.x,b.z,94);
    const part=plants.find(p=>p.name.endsWith(b.id));assert.ok(part.visible&&part.userData.plantCount>10,b.id);
    assert.equal(nearbyBotanicCollection(b.x,b.z).id,b.id);
    assert.ok(part.geometry.getAttribute('position').count/3<20000,b.id);
  }
  assert.deepEqual(urls,['./assets/garden-planting.webp']);
  const bank=scene.getObjectByName('Approach planting · Tower lake bank');
  assert.ok(bank?.userData.plantCount>0&&bank.userData.plantCount<60,'bounded bank shrubs');
  bank.geometry.computeBoundingBox();
  assert.ok(bank.geometry.boundingBox.max.x< -267.5,'foliage stays outside the stair edge');
  update(-269,135,94);update.setSeason(.57);assert.equal(bank.visible,true,'leaf-on bank visible nearby');
  update.setSeason(.05);assert.equal(bank.visible,true,'bank keeps its local winter treatment');
  assert.equal(bank.material.userData.bankWinter.value,1);
  update.setBankWeather('after-snow');assert.equal(bank.material.userData.bankSnow.value,1);
  update.setBankWeather(null);assert.equal(bank.material.userData.bankSnow.value,0,'dry winter does not get a snow cap');
  update.setSeason(.57);assert.equal(bank.material.userData.bankWinter.value,0);update(-500,400,94);assert.equal(bank.visible,false,'bank culled at distance');
  update(635,272,94);assert.equal(cedar.visible,true);
  update(725,-21.5,94);assert.equal(ridgeway.visible,true);
  update(591,-147,94);assert.equal(weston.visible,true);
  update(217.5,750.8,94);assert.equal(waban.visible,true);
  update(-500,400,94);assert.equal(waban.visible,false);
  update(-500,400,94);assert.equal(ridgeway.visible,false);assert.equal(cedar.visible,false);
  assert.equal(weston.visible,false);
  const cherry=scene.getObjectByName(mirrorPondCherry.name);
  update(218.1,-267.63,94);
  assert.ok(cherry.visible&&onPath(218.1,-267.63,0));
  assert.equal(scene.children.filter(o=>o.name===mirrorPondCherry.name).length,1);
  assert.equal(wet(cherry.position.x,cherry.position.z),false);
  const shoots=cherry.getObjectByName('Weeping cherry · hanging shoots').geometry;
  shoots.computeBoundingBox();
  const box=shoots.boundingBox;
  assert.ok(box.max.y>=5.5&&box.max.y<=6.18&&box.min.y<.45,'lidar-supported height and hanging tips');
  assert.ok(box.max.x-box.min.x>10&&box.max.x-box.min.x<12,'spreading crown');
  assert.ok((shoots.index.count/3)<3600,'culled foliage triangle budget');
  assert.ok(shoots.attributes.position.array.every(Number.isFinite));
  update(-500,400,94);assert.equal(cherry.visible,false);
  const pose=[198.7,-204.4];assert.equal(onPath(...pose,0),true);assert.equal(solid(...pose,.4)||wet(...pose),false);
  assert.equal(nearbyBotanicCollection(...pose).id,'edible');
  assert.ok((await stat(new URL('../dist/assets/garden-planting.webp',import.meta.url))).size<=100000);
  assert.ok((await stat(new URL('../dist/assets/view-botanic-gardens.webp',import.meta.url))).size<=35000);
});
