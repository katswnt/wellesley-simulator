import {Color} from './vendor/three.module.min.js';
import {Batch,seeded} from './landscape-kit.js';
import {foliageAt} from './season.js';
import {davisFacade} from './davis-entry-site.js';
import {davisReturnGlass} from './davis-plaza-site.js';

// The College and Moneo photographs show a branching deciduous wall
// climber spreading across the solid pale return beyond the glazing.
export function addDavisReturnClimber(scene,ground){
  const {length,point}=davisFacade(5),root=davisReturnGlass+3.75;
  const base=ground(...point(root,.20))+.13;
  const at=(station,y,out)=>{const [x,z]=point(station,out);return [x,base+y,z];};
  const random=seeded(1993),wood=new Batch(),leaves=[new Batch(),new Batch(),new Batch()];
  function sprig(a,b,width){
    wood.quad(at(a[0]-width,a[1],.163),at(a[0]+width,a[1],.163),
      at(b[0]+width*.6,b[1],.166),at(b[0]-width*.6,b[1],.166),'#736350');
  }
  for(const [spread,height] of [[-3.0,1.48],[-2.8,3.9],[-2.2,4.8],[-.9,5.2],[.5,5.6],[1.5,4.9],[2.65,3.9],[2.85,2.8],[3.15,1.65]]){
    let previous=[root+(random()-.5)*.24,0];
    for(let i=1;i<=15;i++){
      const t=i/15;
      const center=[root+spread*t**1.5+Math.sin(i*.84)*.12,height*t];
      sprig(previous,center,.022-.014*t);
      previous=center;
      for(const side of [-1,1]){
        const tip=[Math.max(davisReturnGlass+.08,Math.min(length-.12,center[0]+side*(.23+random()*.53)*t)),center[1]+.12+random()*.28];
        sprig(center,tip,.010);
        for(let j=0;j<5;j++){
          const x=tip[0]+(random()-.5)*.42;
          if(x<davisReturnGlass+.065||x>length-.06)continue;
          const y=tip[1]+(random()-.5)*.36,r=.036+random()*.057,out=.18+random()*.04;
          const mid=at(x,y,out+.022),top=at(x+r*.24,y+r,out),bottom=at(x-r*.27,y-r,out);
          leaves[j%leaves.length].quad(mid,at(x-r,y+r*.13,out),top,at(x+r,y-r*.09,out),'#a8b888');
          leaves[j%leaves.length].tri(mid,at(x+r,y-r*.09,out),bottom,'#94a776');
          leaves[j%leaves.length].tri(mid,bottom,at(x-r,y+r*.13,out),'#a5b17d');
        }
      }
    }
  }
  wood.mesh(scene).name='Davis Museum · wall climber stems';
  const foliage=leaves.map(batch=>batch.mesh(scene));
  const green=new Color('#77964e'),autumn=new Color('#b34e36');
  return progress=>{
    const {leaf,turn}=foliageAt(progress);
    for(const [i,mesh] of foliage.entries()){
      mesh.name='Davis Museum · wall climber foliage';
      mesh.visible=leaf>.13+.26*i;
      mesh.material.color.copy(green).lerp(autumn,Math.min(1,turn*1.75));
    }
  };
}
