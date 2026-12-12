import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {addGreenHall} from '../dist/green-hall.js';
import {cleanSurveys} from '../dist/survey-clean.js';
import {surveyEaves} from '../dist/survey-roof.js';
import {sampleGrid} from '../dist/swimming.js';
import {Batch} from '../dist/landscape-kit.js';
import {campusCollision} from '../dist/world.js';
import {greenOriel,greenOrielPoint,greenOrielBlock} from '../dist/green-oriel-site.js';

// The owner's photograph of 11 December 2026: the stone oriel under the tall gable at the
// Academic Quad end of Green Hall's north wing (footprint 49, edge 29).
const ground=(x,z)=>sampleGrid(geo.dem,x,z),green=geo.buildings[49],poly=green.poly;
cleanSurveys(geo.buildings,ground);
const o=greenOriel,[a,b]=[poly[o.wall],poly[o.wall+1]];
const len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
// Wall-local station: t along edge 29 from its north corner, d outward.
const local=(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,-(x-a[0])*uz+(z-a[1])*ux];

function build(){
  const previous=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  const scene=new T.Scene(),bricks=new Batch(),trim=new Batch(),roofs=new Batch();
  try{addGreenHall(scene,green,poly,ground,{bricks,trim,roofs},null,geo.paths);}
  finally{globalThis.document=previous;}
  const glass=scene.getObjectByName('Green Hall limestone casements').geometry.getAttribute('position').array;
  return {bricks,trim,glass};
}
const vertices=array=>Array.from({length:array.length/3},(_,i)=>[array[3*i],array[3*i+1],array[3*i+2]]);

test('the site module stands on edge 29 under the surveyed gable apex',()=>{
  assert.deepEqual(greenOrielPoint(0,0),a);
  const end=greenOrielPoint(len,0);
  assert.ok(Math.hypot(end[0]-b[0],end[1]-b[1])<1e-9);
  // The oriel is centred under the north gable: between its coped feet the wall top peaks within
  // half a metre of the oriel's centre and stands well over both feet.
  const level=surveyEaves(green.roofSurvey),top=t=>level(...greenOrielPoint(t,0),56);let apex=0,high=-Infinity;
  for(let t=o.gable.from;t<=o.gable.to;t+=.1)if(top(t)>high){high=top(t);apex=t;}
  assert.ok(Math.abs(apex-o.center)<.5,`gable apex at ${apex.toFixed(1)} m`);
  assert.ok(high-top(o.gable.from)>3&&high-top(o.gable.to)>1.5,'the coping runs down both rakes');
  assert.ok(o.top<high-4&&o.lancet.head<high-3,'the oriel and lancet stay under the gable');
});

test('the oriel projects its measured depth on edge 29, sits on the ground and is glazed in two storeys',()=>{
  const {trim,glass}=build();
  const stone=vertices(trim.pos).map(([x,y,z])=>[...local(x,z),y]);
  const L=o.center-o.width/2,R=o.center+o.width/2,FL=o.center-o.front/2,FR=o.center+o.front/2;
  // The stone front lies at the measured depth across the whole face.
  const front=stone.filter(([t,d])=>Math.abs(d-o.depth)<1e-6&&t>FL-1e-6&&t<FR+1e-6);
  assert.ok(front.some(([t])=>Math.abs(t-FL)<1e-6)&&front.some(([t])=>Math.abs(t-FR)<1e-6),'the front spans its full width');
  assert.ok(Math.max(...front.map(([,,y])=>y))>=o.cap-1e-6,'the front rises to the cap');
  // Nothing of the bay stands further out than its cornice, cap and sills.
  const bay=stone.filter(([t,d,y])=>t>L-.1&&t<R+.1&&d>.3&&y<o.top+.2);
  assert.ok(Math.max(...bay.map(([,d])=>d))<o.depth+.2,'no stone stands far proud of the bay');
  // Its foot is below the surveyed ground at every corner, by no more than a plinth's seat.
  const foot=Math.min(...front.map(([,,y])=>y));
  for(const [t,d] of [[L,0],[FL,o.depth],[FR,o.depth],[R,0]]){
    const g=ground(...greenOrielPoint(t,d));
    assert.ok(foot<=g-.05,`the foot clears no gap at ${t.toFixed(2)}, ${d}: ${foot.toFixed(2)} vs ground ${g.toFixed(2)}`);
    assert.ok(foot>g-1,`the foot is not buried at ${t.toFixed(2)}, ${d}`);
  }
  // Three lights across the front and one on each side, in each of two storeys, and the lancet above.
  const panes=[];
  for(let i=0;i<glass.length;i+=18){
    const [t,d]=local((glass[i]+glass[i+3])/2,(glass[i+2]+glass[i+5])/2);
    if(t>L-.2&&t<R+.2)panes.push({t,d,y:glass[i+1],w:Math.hypot(glass[i+3]-glass[i],glass[i+5]-glass[i+2])});
  }
  for(const tier of [o.lower,o.upper]){
    const row=panes.filter(p=>Math.abs(p.y-tier.sill)<1e-6);
    assert.equal(row.length,3,'front and both sides are glazed in each storey');
    assert.equal(row.filter(p=>Math.abs(p.d-o.depth-.02)<1e-6).length,1,'one glazed front, three lights wide');
  }
  const lancet=panes.filter(p=>Math.abs(p.y-o.lancet.sill)<1e-6);
  assert.equal(lancet.length,1);
  assert.ok(Math.abs(lancet[0].t-o.center)<1e-6&&lancet[0].d<.1&&lancet[0].y>o.top,'one lancet on the wall over the oriel');
  // The generic casements of that bay are gone; the photograph shows plain brick round the oriel.
  assert.ok(!panes.some(p=>p.d<.1&&p.y<o.top&&p.t>o.gable.from&&p.t<o.gable.to),'no wall casements under the gable');
});

test('the walker keeps outside the oriel and its buttresses and can stand in front of it',()=>{
  const walk=campusCollision(ground);
  for(const [t,d] of [[o.center,.3],[o.center,o.depth-.1],[o.center-o.front/2+.1,o.depth-.15],[o.center+o.buttress.offset,o.buttress.depth-.1]]){
    const [x,z]=greenOrielPoint(t,d);
    assert.equal(walk.canTraverse(x,z,walk.hAt(x,z)),false,`open inside the oriel at ${t}, ${d}`);
  }
  // The block reaches into the wall and is no deeper than the bay.
  const ds=greenOrielBlock.poly.map(([x,z])=>local(x,z)[1]);
  assert.ok(Math.min(...ds)<0&&Math.abs(Math.max(...ds)-o.depth)<1e-9);
  const [x,z]=greenOrielPoint(o.center,o.depth+1.6);
  assert.equal(walk.canTraverse(x,z,walk.hAt(x,z)),true,'the lawn before the oriel stays open');
});
