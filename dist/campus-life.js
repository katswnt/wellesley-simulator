import * as T from './vendor/three.module.min.js';
import {createPopulation} from './campus-life-population.js';
import {createFigure} from './explorer.js';
import {createCycle} from './explorer-bike.js';
import {skinTones,hairStyles,hairColours,legColours,bagColours} from './explorer-outfit.js';

// Each rigid part is a bone with full weight. Keep the explorer's joint
// animation and rotating spokes but submit one draw per person, even for
// a rider. The source parts stay off scene and supply their transforms.
function pack(parts){
  let count=0,indices=0;
  for(const {geometry:g} of parts){
    count+=g.attributes.position.count;
    indices+=g.index?.count??g.attributes.position.count;
  }
  const position=new Float32Array(count*3),normal=new Float32Array(count*3),colour=new Float32Array(count*3);
  const joints=new Uint16Array(count*4),weights=new Float32Array(count*4),index=new Uint16Array(indices);
  let v=0,k=0;
  parts.forEach(({geometry:g,material},bone)=>{
    const n=g.attributes.position.count;
    position.set(g.attributes.position.array,v*3);normal.set(g.attributes.normal.array,v*3);
    for(let j=0;j<n;j++){
      material.color.toArray(colour,(v+j)*3);
      joints[(v+j)*4]=bone;weights[(v+j)*4]=1;
    }
    const length=g.index?.count??n;
    for(let j=0;j<length;j++)index[k++]=v+(g.index?g.index.getX(j):j);
    v+=n;
  });
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(position,3));
  geometry.setAttribute('normal',new T.BufferAttribute(normal,3));
  geometry.setAttribute('color',new T.BufferAttribute(colour,3));
  geometry.setAttribute('skinIndex',new T.BufferAttribute(joints,4));
  geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  geometry.setIndex(new T.BufferAttribute(index,1));
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.forceSinglePass=true;
  const mesh=new T.SkinnedMesh(geometry,material);
  mesh.bind(new T.Skeleton(parts,parts.map(()=>new T.Matrix4())),new T.Matrix4());
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),1.45);
  return mesh;
}

function openBook(root,height){
  const book=new T.Group();root.add(book);
  book.position.set(0,height+.21,.345);book.rotation.x=-.46;
  const cover=new T.MeshBasicMaterial({color:'#923d38'}),page=new T.MeshBasicMaterial({color:'#f9eacf'});
  const ink=new T.MeshBasicMaterial({color:'#756960'});
  for(const side of [-1,1]){
    const leaf=new T.Group();book.add(leaf);leaf.rotation.z=side*.17;
    const board=(w,h,d,y,z,mat)=>{
      const obj=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
      obj.position.set(.091*side,y,z);leaf.add(obj);
    };
    board(.183,.013,.243,0,0,cover);
    board(.174,.022,.225,.017,0,page);
    for(let i=0;i<5;i++)board(i===4?.085:.13,.003,.005,.029,.058-.025*i,ink);
  }
  return ()=>{page.dispose();cover.dispose();ink.dispose();};
}

function makeActor(p,ground){
  const i=p.index,riding=p.activity==='ride',reading=p.activity==='read';
  const figure=createFigure({
    build:i%5===2?'masculine':'feminine',season:p.cold?'cold':'warm',
    coat:p.colour,hat:p.faculty?'#d5c0a2':p.colour,
    skin:skinTones[(i*3+2)%skinTones.length][0],hairStyle:hairStyles[(i*3+1)%hairStyles.length][0],
    hair:hairColours[p.faculty?5:(i*7)%5][0],legs:legColours[(i+1)%legColours.length][0],
    bag:bagColours[(i+3)%bagColours.length][0],pack:p.activity==='walk',
    shoes:i%2?'#f2ebd5':'#433c36'
  });
  const cycle=riding?createCycle():null;
  const disposeBook=reading?openBook(figure.root,p.bench.height):null;
  const parts=figure.meshes;
  if(cycle){
    cycle.glide(0,new T.Vector3(),0,0);
    cycle.root.traverseVisible(o=>{if(o.isMesh)parts.push(o);});
  }
  const mesh=pack(parts);
  mesh.name='Campus life · '+p.role+' · '+p.activity;
  const position=figure.root.position;
  let first=true;
  function place(dt,calm){
    position.set(p.x,p.y,p.z);
    const speed=calm?0:p.speed;
    const fx=Math.sin(p.heading),fz=Math.cos(p.heading);
    if(cycle){
      // Meet the slope at the actual tyres, even while steering a turn.
      let slope=p.slope;
      if(ground){
        const rear=ground(p.x-.5*fx,p.z-.5*fz),front=ground(p.x+.52*fx,p.z+.52*fz);
        slope=Math.atan2(front-rear,1.02);
        position.y=(front+rear)/2;
      }
      cycle.glide(dt,position,p.heading,speed);
      cycle.root.rotation.x=-slope;
      cycle.root.updateMatrixWorld(true);
      figure.root.rotation.copy(cycle.root.rotation);
    }else figure.root.rotation.y=p.heading;
    figure.pose(first||calm?0:dt,{riding,crank:cycle?.crank,speed,calm,talking:p.talking,
      seated:reading,reading:reading&&!p.waving,seatHeight:p.bench?.height,wave:p.wave});
    first=false;
    mesh.boundingSphere.center.set(p.x,p.y+.84,p.z);
    mesh.visible=p.opacity>.01;
    mesh.material.transparent=p.opacity<1;mesh.material.opacity=p.opacity;
  }
  return {mesh,cold:p.cold,place,dispose(){
    mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose();
    disposeBook?.();figure.dispose();cycle?.dispose();
  }};
}

// One softly edged contact patch per actor, all in one draw. Match the
// local gradient so the shading follows the path on the side of a hill.
function contactShadows(ground){
  const geo=new T.CircleGeometry(1,14),colour=new Float32Array(geo.attributes.position.count*4);
  colour[3]=.28;geo.setAttribute('color',new T.BufferAttribute(colour,4));
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
  material.forceSinglePass=true;
  const mesh=new T.InstancedMesh(geo,material,8),matrix=new T.Matrix4();
  mesh.name='Campus life · contact shadows';mesh.frustumCulled=false;
  mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  function update(people){
    mesh.count=0;
    for(const p of people){
      if(!ground||p.opacity<.7||p.distanceToPlayer>35)continue;
      const s=Math.sin(p.heading),c=Math.cos(p.heading);
      const ride=p.activity==='ride',read=p.activity==='read';
      const w=ride?.24:.35,d=ride?.86:read?.44:.27;
      const x=p.x+(read?.34*s:0),z=p.z+(read?.34*c:0),y=ground(x,z);
      const h=ground(x+w*c,z-w*s)-y,k=ground(x+d*s,z+d*c)-y;
      if(Math.abs(h)>.14||Math.abs(k)>.22)continue;
      matrix.set(w*c,d*s,0,x, h,k,1,y+.018, -w*s,d*c,0,z, 0,0,0,1);
      mesh.setMatrixAt(mesh.count++,matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mesh,update,dispose(){mesh.dispose();geo.dispose();material.dispose();}};
}

export function createCampusLife(world){
  const life=createPopulation(world,world.geo);
  const group=new T.Group();group.name='Campus life';world.scene?.add(group);
  const shadows=contactShadows(world.groundHeight);group.add(shadows.mesh);
  const models=new Map();
  function update(dt,elapsed,player){
    life.update(dt,elapsed,player);
    if(player?.active===false&&life.people.length)return;
    for(const actor of models.values())actor.mesh.visible=false;
    for(const p of life.people){
      let actor=models.get(p);
      if(actor&&actor.cold!==p.cold){actor.dispose();actor=null;}
      if(!actor){actor=makeActor(p,world.groundHeight);group.add(actor.mesh);}
      actor.place(dt,player?.reducedMotion);
      models.delete(p);models.set(p,actor);
    }
    // A walker turning a corner should be able to see the same group
    // on turning back. Keep a few inactive poses, never the whole cast.
    while(models.size>12){
      const oldest=models.keys().next().value;
      models.get(oldest).dispose();models.delete(oldest);
    }
    shadows.update(life.people);
  }
  function clear(){
    for(const actor of models.values())actor.dispose();
    models.clear();shadows.mesh.count=0;
  }
  return {update,setTime:life.setTime,get people(){return life.people;},
    setLevel(level){life.setLevel(level);if(level==='off')clear();},
    dispose(){clear();shadows.dispose();group.removeFromParent();life.dispose();}};
}
