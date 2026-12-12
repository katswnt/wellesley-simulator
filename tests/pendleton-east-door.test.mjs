import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {cleanSurveys} from '../dist/survey-clean.js';
import {campusCollision} from '../dist/world.js';
import {createParkour} from '../dist/parkour.js';
import {sampleGrid} from '../dist/swimming.js';
import {pendletonEastLanding,pendletonEastLocal,pendletonQuadDoor} from '../dist/pendleton-site.js';

// The ground as the game carves it, under the game's own walking rules.
const paint=new Proxy({},{get:()=>()=>paint});
globalThis.document??={createElement:()=>({getContext:()=>paint})};
const land=buildTerrain(new T.Scene(),geo).groundHeight;
cleanSurveys(geo.buildings,land);
const rules=campusCollision(land);
const walker=createParkour({geo:rules.walkingGeo,groundHeight:rules.hAt,passageAt:rules.passageAt,canTraverse:rules.canTraverse});
const {door,arrival}=pendletonQuadDoor;
// The low wing's Quad wall runs from (20.1, −58.8) to (42.7, −46.1); the door is on it.
const wall=Math.hypot(42.7-20.1,-46.1+58.8),ux=(42.7-20.1)/wall,uz=(-46.1+58.8)/wall;
const out=depth=>{const dx=arrival[0]-door[0],dz=arrival[1]-door[1],l=Math.hypot(dx,dz);return [door[0]+dx/l*depth,door[1]+dz/l*depth];};

test('Pendleton East’s Quad door stands at the lawn’s level, not in the survey’s hollow',()=>{
  const {level}=pendletonEastLanding;
  // The survey held the door 1.9 m under the lawn the footway crosses.
  assert.ok(level-sampleGrid(geo.dem,...door)>1.5);
  // The door is drawn at the carved ground under it, which is the landing.
  assert.ok(Math.abs(land(...door)-level)<.02,`threshold ground ${land(...door).toFixed(2)}`);
  // The landing in front of the door is level across the doorway and 3 m out.
  for(let s=-1.2;s<=1.2;s+=.3)for(let o=.4;o<=3;o+=.3){
    const [x,z]=[door[0]+ux*s-uz*o,door[1]+uz*s+ux*o];
    assert.ok(Math.abs(rules.hAt(x,z)-level)<.03,`landing at s ${s.toFixed(1)}, o ${o.toFixed(1)}: ${rules.hAt(x,z).toFixed(2)}`);
    assert.ok(Math.abs(pendletonEastLocal(x,z)[0]-s)<1e-9&&Math.abs(pendletonEastLocal(x,z)[1]-o)<1e-9);
  }
});

test('a walker on the footway reaches Pendleton East’s door and stands at it without crossing a crest',()=>{
  const heights=[];
  let y=rules.hAt(...out(9));
  for(let depth=9;depth>=.6;depth-=.06){
    const [x,z]=out(depth);
    assert.ok(walker.canOccupy(x,z,y),`blocked ${depth.toFixed(2)} m from the door`);
    const floor=walker.support(x,z,y);
    assert.ok(Math.abs(floor-y)<.19,`a step of ${(floor-y).toFixed(2)} m at ${depth.toFixed(2)} m`);
    y=floor;heights.push(y);
  }
  // From the footway the ground only rises gently to the threshold: no hill between.
  for(let i=1;i<heights.length;i++)assert.ok(heights[i]>=heights[i-1]-.02,'the approach dips before the door');
  assert.ok(Math.abs(y-land(...door))<.03,`the walker stands at ${y.toFixed(2)}, the threshold is ${land(...door).toFixed(2)}`);
});
