import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {buildTerrain} from '../dist/terrain.js';
import {cleanSurveys} from '../dist/survey-clean.js';
import {campusCollision} from '../dist/world.js';
import {makeGrounds} from '../dist/campus-grounds.js';
import {onSportGround} from '../dist/sport-ground-site.js';
import {towerPlan} from '../dist/tower-court-passages.js';
import {spoonholderLayouts} from '../dist/lakeside-sites.js';
import {roadLift,walkLift} from '../dist/path-surface.js';
import {surfaceLooks} from '../dist/path-look.js';
import {triangleFanHeight} from '../dist/walk-geometry.js';

const canvas=new Proxy({},{get:()=>()=>canvas});
globalThis.document={createElement:()=>({getContext:()=>canvas})};
const terrain=buildTerrain(new T.Scene(),geo),ground=terrain.groundHeight;
cleanSurveys(geo.buildings,ground);
const {lowerAt,rooted,paving}=campusCollision(ground);
const scene=new T.Scene();
const {surface}=makeGrounds(scene,geo,lowerAt,(x,z,r)=>rooted(x,z,r)||onSportGround(x,z),
  terrain.waterAt,terrain.bridgeHeight,paving,ground);

// Probe the whole tread, not just the road centre. A higher stripe or a
// misplaced kerb must not hide a dip in the surface supporting the player.
function profile([x,z],[u,v],offset,sample=surface.groundAt){
  const n=Math.hypot(u-x,v-z),dx=(u-x)/n,dz=(v-z)/n;
  const heights=[];
  let tilt=0,kink=0;
  for(let i=0;i<=Math.floor(4*n);i++){
    const t=i/4;
    const [left,center,right]=[-offset,0,offset].map(s=>{
      const a=x+t*dx+s*dz,b=z+t*dz-s*dx,y=sample(a,b);
      assert.ok(y!==null&&y>ground(a,b),'exposed ground at '+[a,b]);
      return y;
    });
    tilt=Math.max(tilt,Math.abs(left-right)/(2*offset));
    heights.push([left,center,right]);
    // Half a metre to either side of the midpoint, on all three tracks.
    if(i>=4)for(let k=0;k<3;k++){
      const chord=(heights[i-4][k]+heights[i][k])/2;
      kink=Math.max(kink,Math.abs(heights[i-2][k]-chord));
    }
  }
  assert.ok(tilt<.115,'cross slope '+tilt+' from '+[x,z]);
  assert.ok(kink<.05,'one-metre chord deviation '+kink+' from '+[x,z]);
}
test('the Green Hall drive and the higher Harris walk keep their own smooth treads',()=>{
  profile([67.7,5],[52.1,37.1],2.04);
  profile([59.7,5.9],[44.475,33.2],.88);
  assert.ok(surface.groundAt(52.45,18.9)-surface.groundAt(60.71,19.39)>4);
});
test('the west approach and the edge of Jewett drive stay above the bank',()=>{
  profile([12.6,48.3],[9.5,50.3],1.8);
  profile([9.5,50.3],[4.8,51.6],1.8);
  assert.ok(ground(9.5,50.3)-ground(10,54)>2.8,'preserve the basement window well');
  profile([-96.3,18.5],[-134.3,5.7],1.8);
});

// Inspect visible triangles too. The same surface must serve drawing and footing.
const tint=new T.Color(),faces=[];
for(const mesh of scene.children){
  const g=mesh.geometry;
  if(!g?.userData?.campusBatch||!mesh.material.userData.weatherSurface)continue;
  const {position:p,color:c}=g.attributes;
  for(let i=0;i<p.count;i+=3){
    const x=p.getX(i),z=p.getZ(i);
    if(!(x>15&&x<85&&z> -48&&z<77||x> -300&&x< -214&&z> -200&&z<48||x>190&&x<230&&z>185&&z<210))continue;
    const face=[i,i+1,i+2].map(j=>[p.getX(j),p.getY(j),p.getZ(j)]);
    faces.push({face,color:tint.fromBufferAttribute(c,i).getHexString()});
  }
}
function at(x,z){
  return faces.flatMap(({face,color})=>{
    const y=triangleFanHeight(x,z,face);
    return y===null||y<=ground(x,z)?[]:[{y,color}];
  }).sort((a,b)=>b.y-a.y);
}
test('one finish owns the Green forks, Harris joins and Tower Court shelter',()=>{
  for(const [x,z,color] of [[57.5,62.7,'88847d'],[58.59,-33.52,'88847d'],[33.5,11.2,'88847d'],
    [25.7,27.4,'88847d'],[-273.8,36.6,'747573'],[...towerPlan(0,-4.21),'737472']]){
    for(const shift of [-.32,.05,.38]){
      const a=x+shift,b=z+.13,over=at(a,b);
      assert.deepEqual([...new Set(over.map(h=>h.color))],[color],'at '+[a,b]);
      assert.ok(Math.abs(over[0].y-surface.groundAt(a,b))<.001);
    }
  }
});
test('the College Road stripe is clipped to asphalt at the Beebe junction',()=>{
  let sampled=0;
  for(const {face,color} of faces){
    if(color!=='aa9564')continue;
    const [x,y,z]=face[0].map((_,i)=>(face[0][i]+face[1][i]+face[2][i])/3);
    if(Math.hypot(x+235.5,z+171.3)>12)continue;
    const below=surface.groundAt(x,z);
    assert.ok(below!==null&&below>ground(x,z)&&Math.abs(y-below-.009)<.002,'stripe at '+[x,z]);
    sampled++;
  }
  assert.ok(sampled>24);
  for(let x=-235.4;x< -228;x+=.1){
    const z=-172.38-(x+235.44)*.055;
    assert.ok(surface.groundAt(x,z)>ground(x,z),'disconnected Beebe walk at '+[x,z]);
  }
});

test('Alumnae Valley and both lake paths stay above the dry bank',()=>{
  profile([-370.2,-20.1],[-354.6,-27.1],.88);
  profile([-373.5,118.9],[-385.4,107.7],.72);
  profile([-385.7,91.4],[-385.4,102.5],.72);
  profile([-341,145.2],[-322.8,148.4],.48);
});
test('Stone-Davis and Whitin keep both shoulders through the bends',()=>{
  profile([176.3,280.1],[197,265.8],.72);
  profile([202.6,263.4],[210.1,262.3],.72);
  profile([225.4,-245.5],[201.2,-236.1],.84);
});
test('the Bates, arts, Keohane and Simpson drives support the full lane',()=>{
  profile([443,117.7],[447.3,122.5],1.8);
  profile([-194.9,-51.1],[-214.8,-52.3],1.8);
  profile([-440.4,-295.7],[-465.9,-294.2],1.8);
  profile([321.6,54.5],[312.4,51.4],1.8);
});
test('Weston and Washington approaches stay above grade, with separate bridge decks at Weston',()=>{
  // At the shared diagonal each tyre crosses the abutment at a
  // different station. Include the deck where the approach ends.
  profile([512.9,-333.2],[521.6,-320],3.2,(x,z)=>surface.deckAt(x,z)??surface.groundAt(x,z));
  profile([393.2,437],[434.4,391.4],3.8);
  for(const [id,lift] of [[9335328,roadLift],[851927578,walkLift+surfaceLooks.concrete.lift]]){
    const {points:[[x,z],[u,v]],deckElevation}=geo.paths.find(p=>p.osmWay===id&&p.bridge);
    for(let i=0;i<=100;i++){
      const a=x+(u-x)*i/100,b=z+(v-z)*i/100;
      assert.ok(Math.abs(surface.deckAt(a,b)-deckElevation-lift)<.001,'deck at '+[a,b]);
    }
    assert.ok(ground((x+u)/2,(z+v)/2)<deckElevation-1,'preserve rail cut');
  }
});

test('all three lake landings meet the first plank across their full width',()=>{
  const decks=spoonholderLayouts(geo.paths);
  assert.equal(decks.length,3);
  for(const {a,half,point} of decks){
    const level=lowerAt(...a)+walkLift;
    for(let i=-9;i<=9;i++){
      for(const d of [-.01,.01,.20]){
        const [x,z]=point(d,half*i/10);
        assert.ok(Math.abs(surface.groundAt(x,z)-level)<.01,'plank at '+[x,z]);
      }
    }
  }
});
test('the two blunt service road ends close against the bank',()=>{
  for(const [x,z,dx,dz] of [[424.7,335.4,.894,-.447],[-465.9,-294.2,-.998,.059]]){
    const center=surface.groundAt(x,z);
    assert.ok(Math.abs(center-ground(x,z)-roadLift)<.01);
    const lip=surface.groundAt(x+dx*.1,z+dz*.1);
    assert.ok(lip!=null&&lip<center&&center-lip<.1);
  }
});

test('the Stone-Davis parking edge never runs down the middle of the lane',()=>{
  for(let z=201;z<=203;z+=.25){
    const top=surface.groundAt(216,z);
    assert.ok(top>ground(216,z)&&top-ground(216,z)<.2,'ridge at '+z);
  }
  for(let x=214.9;x<218.2;x+=.1){
    const cover=at(x,198);
    assert.ok(cover.length);
    assert.deepEqual([...new Set(cover.map(h=>h.color))],['868b98'],'parking seam at '+x);
  }
});

test('paths cover the sloping approaches and meet the clipped edges of the stairs',()=>{
  // Probe the shared walking surface on the sloping shoulders and down the middle.
  for(const [x,z] of [[-74.858,-77.154],[344.008,217.303],[-235.923,94.493],
    [54.849,2.031],[-44.642,-259.712],[-73.826,-22.006],[20.92,80.872],[-149.807,-213.425],
    [-885.969,197.926],[-344.008,130.006],[296.074,63.644],[-212.877,-126.712]]){
    const y=surface.groundAt(x,z);
    assert.ok(y!==null&&y>ground(x,z)+.01,'exposed lawn at '+[x,z]);
  }
});

test('the walk meets the landings at Founders, Munger and Tower Court without a curb',()=>{
  for(const [[x,z],[u,v]] of [[[-4,104.37],[-.86,105.55]],[[-42.5,-277],[-43.9,-273]],
    [[-252,141.9],[-249,142.8]],[[-267.5,115],[-267.5,118]]]){
    const n=Math.ceil(Math.hypot(u-x,v-z)/.1);
    let previous;
    for(let i=0;i<=n;i++){
      const a=x+(u-x)*i/n,b=z+(v-z)*i/n;
      const y=Math.max(lowerAt(a,b),surface.groundAt(a,b)??-Infinity);
      if(i)assert.ok(Math.abs(y-previous)<.065,'abrupt change at '+[a,b]);
      previous=y;
    }
  }
});
