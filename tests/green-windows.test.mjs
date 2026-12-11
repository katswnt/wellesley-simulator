import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {addGreenHall} from '../dist/green-hall.js';
import {cleanSurveys,greenEaves} from '../dist/survey-clean.js';
import {surveyEaves} from '../dist/survey-roof.js';
import {sampleGrid} from '../dist/swimming.js';
import {Batch} from '../dist/landscape-kit.js';

const height=(x,z)=>sampleGrid(geo.dem,x,z),green=geo.buildings[49],poly=green.poly;
const measured=green.roofSurvey.v.slice();
// The game cleans every survey once before any exterior is built.
cleanSurveys(geo.buildings,height);

test('Green and Founders walls reach the eave their windows hang from',()=>{
  assert.equal(green.name,'Green Hall and Founders Hall');
  assert.equal(greenEaves.length,poly.length);
  const level=surveyEaves(green.roofSurvey);
  poly.forEach((a,i)=>{
    const b=poly[(i+1)%poly.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(let t=0;t<=length;t+=.25){
      const x=a[0]+(b[0]-a[0])*t/length,z=a[1]+(b[1]-a[1])*t/length;
      assert.ok(level(x,z)>=greenEaves[i]-.051,`edge ${i} wall top ${level(x,z).toFixed(2)} at ${t} m is below its eave ${greenEaves[i]}`);
    }
  });
  // Seating the wall tops never lifts the roof above its measured top.
  const tops=v=>Math.max(...v.filter((_,k)=>k%3===1));
  assert.ok(tops(green.roofSurvey.v)<=tops(measured));
});

test('Green and Founders casements have wall backing and the Harris stacks share stone spandrels',()=>{
  const previous=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  const scene=new T.Scene(),bricks=new Batch(),trim=new Batch(),roofs=new Batch();
  try{
    addGreenHall(scene,green,poly,height,{bricks,trim,roofs},null,geo.paths);
    const walls=[bricks.mesh(scene),trim.mesh(scene)];
    scene.updateMatrixWorld(true);
    const p=scene.getObjectByName('Green Hall limestone casements').geometry.getAttribute('position').array;
    const ray=new T.Raycaster(),bare=[];
    assert.ok(p.length/18>250,'expected the full set of casements');
    // Each casement is one quad. Brick or stone must lie directly behind both ends and the middle of its head.
    for(let i=0;i<p.length;i+=18){
      const width=Math.hypot(p[i+3]-p[i],p[i+5]-p[i+2]),ux=(p[i+3]-p[i])/width,uz=(p[i+5]-p[i+2])/width,top=p[i+7];
      for(const s of [.08,width/2,width-.08]){
        ray.set(new T.Vector3(p[i]+ux*s-uz*.02,top-.04,p[i+2]+uz*s+ux*.02),new T.Vector3(uz,0,-ux));ray.far=.45;
        if(!ray.intersectObjects(walls,false).length){bare.push([p[i]+ux*s,top,p[i+2]+uz*s].map(n=>n.toFixed(1)).join(','));break;}
      }
    }
    assert.deepEqual(bare,[],bare.length+' window heads have no wall behind them');

    const [a,b]=poly.slice(4,6),length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
    const tiers=new Map([[44.36,[]],[47.27,[]]]);
    for(let i=0;i<p.length;i+=18){
      const x=(p[i]+p[i+3])*.5-a[0],z=(p[i+2]+p[i+5])*.5-a[1];
      const t=x*ux+z*uz,depth=-x*uz+z*ux;
      if(t>0&&t<length&&Math.abs(depth-.097)<.005)tiers.get(+p[i+1].toFixed(2))?.push(t);
    }
    for(const stations of tiers.values()){
      assert.equal(stations.length,9,'the south court wall has three groups of three aligned lights');
      for(const center of [.20,.50,.80])assert.equal(stations.filter(t=>Math.abs(t-length*center)<1).length,3);
    }
    for(const center of [.20,.50,.80]){
      const t=length*center;
      // Ray between the two levels, away from the carved relief, hits the
      // projecting limestone face rather than a row of exposed bricks.
      ray.set(new T.Vector3(a[0]+t*ux-.35*uz,46.55,a[1]+t*uz+.35*ux),new T.Vector3(uz,0,-ux));
      assert.ok(ray.intersectObjects(walls,false)[0]?.distance<.30);
    }
  }finally{globalThis.document=previous;}
});
