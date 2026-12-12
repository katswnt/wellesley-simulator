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
function profile([x,z],[u,v],offset){
  const n=Math.hypot(u-x,v-z),dx=(u-x)/n,dz=(v-z)/n;
  const heights=[];
  let tilt=0,kink=0;
  for(let i=0;i<=Math.floor(4*n);i++){
    const t=i/4;
    const [left,center,right]=[-offset,0,offset].map(s=>{
      const a=x+t*dx+s*dz,b=z+t*dz-s*dx,y=surface.groundAt(a,b);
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
    if(!(x>15&&x<85&&z> -48&&z<77||x> -300&&x< -214&&z> -200&&z<48))continue;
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
