import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {buildTerrain} from '../dist/terrain.js';
import {campusCollision} from '../dist/world.js';
import {createResidenceExteriors} from '../dist/residence-exteriors.js';
import {addSurveyRoof} from '../dist/survey-roof.js';
import {roomBuildingById} from '../dist/room-buildings.js';
import {entrancePortals,nearestPortal} from '../dist/room-directory.js';
import {crossesThreshold} from '../dist/walk-in.js';
import {createMungerNorthEntry,mungerNorthDoor,mungerNorthArrival,mungerNorthPoint}
  from '../dist/munger-north-entry.js';

const scene=new T.Scene(),ground=buildTerrain(scene,geo).groundHeight;
const collision=campusCollision(ground),entry=createMungerNorthEntry(ground),point=mungerNorthPoint;
const building=geo.buildings[52],record=roomBuildingById.get('munger-hall');
const portal=entrancePortals.find(p=>p.building===record);
const parts=Object.fromEntries(['bricks','trim','roofs','gothicWindows','roundWindows','plainWindows'].map(key=>[key,new Batch()]));
const survey=Array.from(building.roofSurvey.v);
assert.ok(createResidenceExteriors(geo,ground,parts)(building));
const trim=parts.trim.mesh(scene),wall=parts.bricks.mesh(scene);
scene.updateMatrixWorld(true);
const position=(s,d,y)=>{const [x,z]=point(s,d);return new T.Vector3(x,y,z);};
const north=position(0,1,0).sub(position(0,0,0)).normalize();

test('the north doorway faces the original portal and the College access metadata stays distinct',()=>{
  assert.deepEqual(portal.door,mungerNorthDoor);
  assert.deepEqual(portal.arrival,mungerNorthArrival);
  assert.equal(record.mapFeature,'munger-hall');
  assert.equal(record.mapRamp,'Wheelchair access 25');
  assert.equal(record.source,'https://www.wellesley.edu/campus-map');
  assert.deepEqual(record.center,[-28.12,-281.25]);
  assert.equal(entrancePortals.filter(p=>p.building===record).length,1);
  assert.ok(Math.hypot(portal.door[0]+46.08,portal.door[1]+301.09)<.005);
  const ray=new T.Raycaster(position(0,2.2,entry.floor+1.40),north.clone().negate(),0,2.2);
  const hits=ray.intersectObjects([trim,wall]);
  assert.equal(hits[0]?.object,trim,'the player sees the leaf before the brick wall');
  assert.ok(Math.abs(hits[0].distance-2.10)<.035);
});

test('the photographed Dutch crest is solid to its curve and the surveyed main roof is retained',()=>{
  assert.deepEqual(Array.from(building.roofSurvey.v),survey);
  const roof=new Batch();
  addSurveyRoof(roof,building.roofSurvey,'#6d7373');
  assert.deepEqual(parts.roofs.pos,roof.pos);
  const horizontal=(s,y,mesh)=>new T.Raycaster(position(s,3,y),north.clone().negate(),0,3.04).intersectObject(mesh);
  assert.ok(horizontal(0,60.44,wall).length);
  assert.equal(horizontal(2.5,60.44,wall).length,0,'shoulder falls away from the crown');
  assert.ok(horizontal(0,57.11,trim).length,'oculus faces the road');
});

test('the visible north paving continuously joins the drive and the threshold',()=>{
  for(const s of [-.71,0,.71])for(let d=.12;d<5.28;d+=.16){
    const [x,z]=point(s,d),height=collision.hAt(x,z);
    const ray=new T.Raycaster(new T.Vector3(x,height+.21,z),new T.Vector3(0,-1,0));
    const [hit]=ray.intersectObject(trim);
    assert.ok(hit&&Math.abs(hit.point.y-height)<.002,`path surface at ${s}, ${d}`);
    assert.ok(height>=ground(x,z)-.005,`clear of ground at ${s}, ${d}`);
  }
  assert.equal(nearestPortal(...point(0,1.25)),portal);
  const state=(s,d)=>{const [x,z]=point(s,d);return {x,z,move:'ground'};};
  assert.ok(crossesThreshold(portal,state(0,1.50),state(0,1.40)));
  assert.ok(!crossesThreshold(portal,state(0,1.40),state(0,1.50)));
  assert.ok(!crossesThreshold(portal,state(-.25,7.30),state(0,7.30)));
});
