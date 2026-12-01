import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {entrancePortals,walkInRoom} from '../dist/room-directory.js';
import {addDavisMuseum} from '../dist/davis-museum.js';

function makeMuseum(){
  const scene=new T.Scene(),walls={bricks:new Batch(),trim:new Batch(),roofs:new Batch()};
  const building=geo.buildings.find(p=>p.name==='Davis Museum');
  const paint=new Proxy({},{get:()=>()=>paint}),doc=globalThis.document;
  try{
    globalThis.document={createElement:()=>({getContext:()=>paint})};
    assert.equal(addDavisMuseum(scene,building,()=>42,walls),true);
  }finally{globalThis.document=doc;}
  return {scene,walls,building};
}
test('Davis courtyard glazing sits ahead of the brick backing and five north lights follow the laser profile',()=>{
  const {scene,walls,building}=makeMuseum();
  const glazing=scene.children[0],bricks=walls.bricks.mesh(scene),roof=walls.roofs.mesh(scene);
  const [a,b]=building.volumes[0].poly,dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  const point=(u,y,v)=>new T.Vector3(a[0]+(dx*u-dz*v)/l,y,a[1]+(dz*u+dx*v)/l);
  const sight=new T.Raycaster(point(37,44,26),new T.Vector3(-dx/l,0,-dz/l));
  assert.equal(sight.intersectObjects([glazing,bricks])[0].object,glazing);
  const eye=new T.Vector3(-123.8,44.27,-42.13);
  const pos=glazing.geometry.attributes.position,uv=glazing.geometry.attributes.uv;
  const glyphBand=[];
  for(let i=0;i<uv.count;i++)if(uv.getX(i)>.5&&uv.getY(i)>.50)glyphBand.push(new T.Vector3().fromBufferAttribute(pos,i));
  assert.equal(glyphBand.length,6);
  const trim=walls.trim.mesh(scene),middle=glyphBand.reduce((v,p)=>v.add(p),new T.Vector3()).multiplyScalar(1/6);
  for(const end of glyphBand){
    // Use each actual atlas corner and move just inside the sign rectangle.
    const sample=end.clone().lerp(middle,.025),ray=new T.Raycaster(eye,sample.clone().sub(eye).normalize());
    const first=ray.intersectObjects([trim,bricks,glazing])[0];
    assert.ok(first?.object===glazing&&first.point.distanceTo(sample)<.003,'entire inscription exposed from the courtyard');
  }
  const roofHeight=v=>new T.Raycaster(point(11,88,v),new T.Vector3(0,-1,0)).intersectObject(roof)[0]?.point.y;
  for(let bay=0;bay<5;bay++){
    const v=3.9+bay*(25.53-3.9)/5;
    assert.ok(roofHeight(v+.32)>70.6);
    assert.ok(roofHeight(v+4.17)<68);
  }
});

test('Collins faces the courtyard with inset glass, a deep pier and a signed brick corner',()=>{
  const {scene,walls,building}=makeMuseum(),glass=scene.children[0],bricks=walls.bricks.mesh(scene),concrete=walls.trim.mesh(scene);
  const [a,b]=building.poly,length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
  const out=new T.Vector3(-uz,0,ux),face=t=>new T.Vector3(a[0]+t*ux,0,a[1]+t*uz);
  function hit(t,y){
    const p=face(t);p.y=y;
    return new T.Raycaster(p.addScaledVector(out,5),out.clone().negate()).intersectObjects([glass,concrete,bricks])[0];
  }
  for(const t of [4.1,7.1,10.7,14.7,length-.80]){
    const window=hit(t,43.68);
    assert.equal(window.object,glass);
    assert.ok(Math.abs(window.point.clone().sub(face(t)).dot(out)+.48)<.005,'behind the masonry face');
  }
  assert.equal(hit(1.30,43.6).object,concrete,'left pier');
  assert.equal(hit(10.7,45.1).object,concrete,'continuous canopy fascia');
  assert.equal(hit(8.3,50.7).object,bricks,'blind upper block');
  const portal=entrancePortals.find(p=>p.building.id==='collins-cinema'),[px,pz]=portal.door;
  const landing=(px-a[0])*ux+(pz-a[1])*uz;
  assert.ok(landing>length-1.49&&landing<length,'registered ramp lines up with the glazed entrance');
  assert.ok(Math.abs((px-a[0])*(-uz)+(pz-a[1])*ux)<.08,'threshold at the canopy face');
  assert.equal(walkInRoom('collins-cinema',portal),'collins-cinema-screening-room');
  const sign=hit(length-.36,52.73);
  assert.equal(sign.object,glass,'mounted sign uses the existing atlas');
  assert.ok(sign.uv.x>.5&&sign.uv.y<.49&&glass.material.alphaTest>0,'transparent sign cell leaves brick visible');
});
