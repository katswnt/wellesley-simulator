import test from 'node:test';
import assert from 'node:assert/strict';
import {geo} from '../dist/map-data.js';
import {Batch} from '../dist/landscape-kit.js';
import {createFacultyHouseExteriors} from '../dist/faculty-house-exteriors.js';

test('West Lodge gable has an elevated projecting oriel over its stone wall',()=>{
  const b=geo.buildings[295],trim=new Batch(),stone=new Batch(),roofs=new Batch();
  assert.equal(createFacultyHouseExteriors(geo,()=>50,{trim,stone,roofs,bricks:new Batch()})(b),true);
  const [a,c]=b.poly,dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
  const sign=Math.sign(b.poly.reduce((s,p,i)=>{const q=b.poly[(i+1)%b.poly.length];return s+p[0]*q[1]-p[1]*q[0];},0));
  const projected=[];
  for(let i=0;i<trim.pos.length;i+=3){
    const x=trim.pos[i]-a[0],z=trim.pos[i+2]-a[1],along=(x*dx+z*dz)/len,depth=(x*dz-z*dx)*sign/len;
    if(along>len/2-1.3&&along<len/2+1.3&&depth>.8)projected.push(trim.pos[i+1]);
  }
  assert.ok(projected.length>20);
  assert.ok(Math.min(...projected)>=53.2,'oriel does not start at ground level');
  assert.ok(Math.max(...projected)>55.3);
  assert.ok(stone.pos.length>0,'stone facade remains');
});
