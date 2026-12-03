import assert from 'node:assert/strict';
import test from 'node:test';
import {makeTower} from '../dist/tower.js';

test('Galen crown ornament stays bounded on all four faces and retains its finials',()=>{
  const tower=makeTower();
  const masonry=tower.getObjectByName('Brick shaft and buttresses').geometry.attributes.position;
  const carving=tower.getObjectByName('Limestone tracery, pinnacles and carillon').geometry.attributes.position;
  assert.ok(masonry.count<9000 && carving.count<80000,'crown detail remains bounded');
  for(const side of [0,1,2,3]){
    let diagonal=0,lights=0;
    const read=(p,i)=>{const x=p.getX(i),z=p.getZ(i);return side===0?[x,z]:side===1?[-z,x]:side===2?[-x,-z]:[z,-x];};
    for(let i=0;i<masonry.count;i+=3){
      const q=[0,1,2].map(j=>[...read(masonry,i+j),masonry.getY(i+j)]);
      if(q.every(([x,z,y])=>Math.abs(x)<4.1&&Math.abs(z-4.425)<.001&&y>46.7&&y<49.5)
        && Math.abs(q[0][2]-q[1][2])>.1)diagonal++;
    }
    for(let i=0;i<carving.count;i++){
      const [x,z]=read(carving,i),y=carving.getY(i);
      if(Math.abs(x)<4.1&&z>4.43&&z<4.5&&y>47&&y<49.1)lights++;
    }
    assert.ok(diagonal>20,`face ${side} has diaper brick`);
    assert.ok(lights>100,`face ${side} has blind stone lights`);
  }
  let top=-Infinity; for(let i=0;i<carving.count;i++)top=Math.max(top,carving.getY(i));
  assert.ok(Math.abs(top-55.49)<.001,'corner finials retain their height');
});
