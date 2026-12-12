import * as T from './vendor/three.module.min.js';
import {Batch} from './landscape-kit.js';
import {classTrees} from './class-trees.js';

// Low bevelled granite markers, tilted toward the walk. A shared atlas
// keeps all fifteen inscriptions in one draw call even on a phone.
export function addClassTreeStones(scene,geo,ground){
  const trees=classTrees(geo);
  if(!trees.length)return;
  const canvas=document.createElement('canvas');
  const cols=4,w=256,h=128,rows=Math.ceil(trees.length/cols);
  canvas.width=w*cols;canvas.height=h*rows;
  const ctx=canvas.getContext('2d');
  const stone=new Batch(),labels=new Batch();
  for(const [i,tree] of trees.entries()){
    const {marker:[x,z],dx,dz,year,colour}=tree;
    const y=ground(x,z);
    const at=(u,rise,d)=>[x+u*dz+d*dx,y+rise,z-u*dx+d*dz];
    const rim=(a,b,lift,slope=0)=>[at(-a,lift-b*slope,b),at(a,lift-b*slope,b),at(a,lift+b*slope,-b),at(-a,lift+b*slope,-b)];
    const bottom=rim(.36,.23,-.17),edge=rim(.36,.23,.17,.49),top=rim(.33,.20,.20,.49);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      stone.quad(bottom[j],bottom[k],edge[k],edge[j],'#908778');
      stone.quad(edge[j],edge[k],top[k],top[j],'#b9af9c');
    }
    stone.quad(...top,'#c3bcad');
    const col=i%cols,row=Math.floor(i/cols);
    ctx.save();ctx.translate(col*w,row*h);
    ctx.fillStyle='#293a34';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#d9c599';ctx.lineWidth=3;ctx.strokeRect(7,7,w-14,h-14);
    ctx.fillStyle=colour.hex;ctx.fillRect(16,16,13,h-32);
    ctx.textAlign='center';ctx.fillStyle='#fff8d9';
    ctx.font='bold 25px Georgia, serif';ctx.fillText('CLASS OF',136,43);
    ctx.font='bold 78px Georgia, serif';ctx.fillText(String(year),136,109);
    ctx.restore();
    const u0=(col+.01)/cols,u1=(col+.99)/cols,v0=1-(row+.99)/rows,v1=1-(row+.01)/rows;
    labels.quad(...rim(.299,.148,.205,.49),'#ffffff',[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const base=stone.mesh(scene),plaques=labels.mesh(scene,texture);
  base.name='Class tree stones';plaques.name='Class tree inscriptions';
  plaques.material.addEventListener('dispose',()=>texture.dispose());
}
