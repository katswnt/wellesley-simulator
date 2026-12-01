import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {sampleGrid} from '../dist/swimming.js';
import {addDavisMuseum} from '../dist/davis-museum.js';
import {campusStairHeight} from '../dist/campus-stairs.js';
import {davisPassagePoint,davisSoffit,davisStair,davisStairPassage} from '../dist/arts-campus-walk.js';

const ground=(x,z)=>sampleGrid(geo.dem,x,z);
const floor=(s,v=0)=>campusStairHeight(ground,...davisPassagePoint(s,v));

test('the east court and west landing meet the observed elevations and masonry bounds',()=>{
  assert.ok(Math.abs(floor(2)-42.65)<.02);
  assert.ok(Math.abs(floor(23)-40.12)<.02);
  for(const s of [8,14,21]){
    const p=davisPassagePoint(s,0);
    assert.ok(davisStairPassage(...p,floor(s)));
    assert.equal(davisStairPassage(...p,davisSoffit),false);
    for(const side of [-1,1]){
      assert.equal(davisStairPassage(...davisPassagePoint(s,side*davisStair.width/2),floor(s)),false);
    }
  }
});

test('actual Davis geometry has open ends and a solid roof and side returns',t=>{
  const ctx={createLinearGradient:()=>({addColorStop(){}}),fillRect(){},fillText(){}};
  const document=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{if(document)globalThis.document=document;else delete globalThis.document;});
  const scene=new T.Scene(),bricks=new Batch(),trim=new Batch(),roofs=new Batch();
  assert.ok(addDavisMuseum(scene,geo.buildings.find(b=>b.name==='Davis Museum'),ground,{bricks,trim,roofs}));
  for(const batch of [bricks,trim,roofs])batch.mesh(scene);
  scene.updateMatrixWorld();
  const origin=(s,v,y)=>{const [x,z]=davisPassagePoint(s,v);return new T.Vector3(x,y,z);};
  const cast=(a,b)=>{
    const dir=b.clone().sub(a),length=dir.length();
    return new T.Raycaster(a,dir.normalize(),.001,length).intersectObjects(scene.children,true);
  };
  for(const t of [-1.5,0,1.5]){
    // Follow the descending stair at chest and head level. A closed facade
    // or an opaque slab across the corridor must fail this test.
    for(const y of [.9,1.7])for(let s=0;s<25;s+=.5){
      assert.equal(cast(origin(s,t,floor(s,t)+y),origin(s+.5,t,floor(s+.5,t)+y)).length,0,
        `obstruction at station ${s}, offset ${t}`);
    }
  }
  const eye=origin(13,0,floor(13)+1.55);
  for(const side of [-1,1])assert.ok(cast(eye,origin(13,side*4,eye.y)).length);
  const roof=cast(eye,origin(13,0,davisSoffit+4))[0];
  assert.ok(roof&&Math.abs(roof.point.y-davisSoffit)<.03);
  scene.traverse(obj=>{obj.geometry?.dispose();obj.material?.map?.dispose();obj.material?.dispose();});
});
