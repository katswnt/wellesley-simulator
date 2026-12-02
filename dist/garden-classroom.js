import {Batch,seeded} from './landscape-kit.js';
import {classroomStones,oldLabyrinth,timberRows} from './garden-classroom-plan.js';

export function addGardenClassroom(scene,ground){
  const b=new Batch(),colors=['#99938c','#a8a29c','#87857f','#aba59e','#97958d','#a39c93'];
  for(const [i,stone] of classroomStones.entries()){
    const heights=stone.map(([x,z])=>ground(x,z)),seat=Math.max(...heights)+.29;
    const [cx,cz]=stone.reduce(([u,v],[x,z])=>[u+x/stone.length,v+z/stone.length],[0,0]);
    const top=stone.map(([x,z],j)=>[cx+(x-cx)*.91,seat+(j%3)*.014,cz+(z-cz)*.91]);
    const lip=stone.map(([x,z],j)=>[x,top[j][1]-.055-(j%2)*.03,z]);
    for(let j=0;j<stone.length;j++){
      const k=(j+1)%stone.length;
      const base=(index)=>[cx+(stone[index][0]-cx)*.82,heights[index]-.04,cz+(stone[index][1]-cz)*.82];
      b.quad(base(j),base(k),lip[k],lip[j],j%2?'#79766f':'#89867f');
      b.quad(lip[j],lip[k],top[k],top[j],j%2?'#a4a098':'#96938f');
      b.tri([cx,seat+.021,cz],top[k],top[j],colors[i]);
    }
  }
  const mesh=b.mesh(scene);mesh.name='Betsy’s Garden Classroom · sitting stones';return mesh;
}

export function addWoodlandLabyrinth(scene,ground){
  const b=new Batch(),random=seeded(2017);
  function treeRound(x,z,r,height,split=false){
    const y=ground(x,z),n=split?20:7,phase=random()*2*Math.PI,base=[],top=[];
    for(let i=0;i<n;i++){
      const a=phase+i*2*Math.PI/n,rr=r*(.94+.12*random()),u=x+rr*Math.cos(a),v=z+rr*Math.sin(a);
      base.push([u,ground(u,v)-.025,v]);top.push([u,y+height,v]);
    }
    const color=['#af9671','#c5ad87','#b5a084','#a49781'][Math.floor(random()*4)];
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      b.quad(base[i],base[j],top[j],top[i],i%3===0?'#726451':'#645646');
      b.tri([x,y+height,z],top[j],top[i],color);
    }
    if(split){
      const [tx,ty,tz]=top[3];
      b.tri([x-.25,ty+.003,z+.11],[tx,ty+.003,tz],[x-.18,ty+.003,z+.04],'#534639');
    }
  }
  for(const row of timberRows)for(const [x,z] of row)treeRound(x,z,.105+random()*.021,.12+random()*.13);
  treeRound(oldLabyrinth.x,oldLabyrinth.z,.63,.19,true);
  const mesh=b.mesh(scene);mesh.name='Woodland labyrinth · 2020 photo tour';mesh.geometry.userData.campusBatch=false;return mesh;
}
