import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {createGreenDrive,greenDriveAprons} from '../dist/green-drive.js';
import {addGreenHall} from '../dist/green-hall.js';
import {sampleGrid} from '../dist/swimming.js';
import {lanternSites} from '../dist/lantern-sites.js';
import {Batch,contains,edgeDistance} from '../dist/landscape-kit.js';

const height=(x,z)=>sampleGrid(geo.dem,x,z),drive=createGreenDrive(geo.paths,height);
const green=geo.buildings.find(b=>b.name==='Green Hall and Founders Hall');
const byWay=new Map(geo.paths.filter(p=>p.osmWay).map(p=>[p.osmWay,p]));
const approaches=[9335489,9335491,43317004,1094391474,1232826379,1232826380,1232826381,
  1232826382,1232826383,1232826384,1232826385];

test('the connected Green Hall drive remains open through both wings, with the separate bent footway',()=>{
  assert.equal(drive.routes.length,4);
  assert.deepEqual(drive.routes.map(r=>r.stations.length).sort(),[2,2,2,4]);
  for(const id of approaches){
    const path=byWay.get(id);assert.ok(path?.osmVersion,id);
    for(let i=1;i<path.points.length;i++){
      const [x,z]=path.points[i-1],[tx,tz]=path.points[i],length=Math.hypot(tx-x,tz-z);
      for(let step=0;step<=Math.ceil(length/.25);step++){
        const t=Math.min(1,step*.25/length),px=x+(tx-x)*t,pz=z+(tz-z)*t;
        if(contains(green.poly,px,pz)||edgeDistance(green.poly,px,pz)<.35){
          assert.equal(drive.canPass(px,pz,height(px,pz)),true,'Road blocked on way '+id);
          assert.equal(drive.canPass(px,pz),true,'Walking map blocked on way '+id);
        }
      }
    }
  }
  for(const route of drive.routes){
    for(const {a,b,dx,dz} of route.segments){
      const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
      assert.equal(drive.canPass(x,z,height(x,z)+4.5),false);
      if(route.segments.length===1)assert.equal(drive.canPass(x+dz*(route.half+.50),z-dx*(route.half+.50)),false);
    }
  }
  assert.ok(greenDriveAprons.some(p=>contains(p,51.2,-33.2)));
  assert.ok(greenDriveAprons.some(p=>contains(p,73,59)));
  assert.ok(greenDriveAprons.every(p=>!contains(p,45,17)));
  assert.ok(lanternSites.every(([x,z])=>!drive.canPass(x,z)&&greenDriveAprons.every(p=>!contains(p,x,z))));
});

test('the actual eight facade mouths admit an eye-level ray, with intact masonry beside them',()=>{
  const previous=globalThis.document,paint=new Proxy({},{get:()=>()=>paint});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  const scene=new T.Scene(),bricks=new Batch(),trim=new Batch(),roofs=new Batch();
  try{
    addGreenHall(scene,green,green.poly,height,{bricks,trim,roofs},null,geo.paths);
    for(const b of [bricks,trim,roofs])b.mesh(scene);
    scene.updateMatrixWorld(true);
    const ray=new T.Raycaster();
    for(const r of drive.routes){
      for(const end of [0,1]){
        const segment=r.segments[end?r.segments.length-1:0],p=end?segment.b:segment.a;
        const dx=segment.dx*(end?-1:1),dz=segment.dz*(end?-1:1);
        const trace=(side,y)=>{
          ray.set(new T.Vector3(p.x-dx*1.5+dz*side,y,p.z-dz*1.5-dx*side),new T.Vector3(dx,0,dz));
          ray.far=2.1;return ray.intersectObjects(scene.children,false).length;
        };
        assert.equal(trace(0,p.base+1.55),0,'An exposed entrance still has a solid facade');
        assert.ok(trace(0,p.base+r.clearance(0)+.65)>0,'Opening removed the wall above');
        assert.ok(trace(r.half+.045,p.base+1.55)>0 && trace(-r.half-.045,p.base+1.55)>0,'Opening removed the jamb at '+[p.x,p.z]);
      }
    }
  }finally{globalThis.document=previous;}
});
