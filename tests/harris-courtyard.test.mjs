import assert from 'node:assert/strict';
import test from 'node:test';
import {geo} from '../dist/map-data.js';
import {exteriorViews} from '../dist/exterior-views.js';
import {createGreenDrive} from '../dist/green-drive.js';
import {harrisCourtyardWalk,harrisPlanting,harrisStoneSeat} from '../dist/harris-courtyard.js';
import {contains,foot} from '../dist/landscape-kit.js';

const gardenWalks=geo.paths.filter(harrisCourtyardWalk);
const building=geo.buildings.find(b=>b.name==='Green Hall and Founders Hall');

function pavementGap(x,z,paths){
  let nearest=Infinity;
  for(const path of paths)for(let i=1;i<path.points.length;i++){
    const [px,pz]=foot(x,z,path.points[i-1],path.points[i]);
    nearest=Math.min(nearest,Math.hypot(px-x,pz-z)-(path.width??2.3)/2);
  }
  return nearest;
}

test('courtyard finishes use the mapped walks and leave the drive and passage continuous',()=>{
  assert.equal(gardenWalks.length,2);
  const joins=gardenWalks[0].points.filter(([x,z])=>gardenWalks[1].points.some(([px,pz])=>x===px&&z===pz));
  assert.deepEqual(joins,[[42.3,37.1]]);
  const byWay=id=>geo.paths.find(p=>p.osmWay===id);
  assert.deepEqual(gardenWalks[1].points.at(-1),byWay(1232826379).points[0]);
  assert.equal(harrisCourtyardWalk(byWay(1232826379)),false);
  assert.equal(harrisCourtyardWalk(byWay(1232826380)),false);

  const drive=createGreenDrive(geo.paths);
  const {arrival,target}=exteriorViews['harris-courtyard-arch'];
  assert.ok(pavementGap(...arrival,[byWay(43317004)])<0);
  const underArch=[arrival[0]+.25*(target[0]-arrival[0]),arrival[1]+.25*(target[1]-arrival[1])];
  assert.ok(contains(building.poly,...underArch));
  assert.ok(drive.canPass(...underArch));
  assert.ok(pavementGap(...exteriorViews['harris-courtyard'].arrival,gardenWalks)<0);
});

test('the seat and planting fit beside the walks, away from the drive',()=>{
  const {x,z,length,depth,angle}=harrisStoneSeat;
  for(const end of [-length/2,length/2])for(const side of [-depth/2,depth/2]){
    const px=x+end*Math.cos(angle)+side*Math.sin(angle);
    const pz=z-end*Math.sin(angle)+side*Math.cos(angle);
    assert.ok(pavementGap(px,pz,geo.paths)>.4);
    assert.equal(contains(building.poly,px,pz),false);
  }
  for(const [x,z,rx,rz] of harrisPlanting){
    assert.ok(pavementGap(x,z,geo.paths)>Math.max(rx,rz));
    assert.equal(contains(building.poly,x,z),false);
  }
});
