import {BufferGeometry,DoubleSide,Float32BufferAttribute,MeshLambertMaterial} from './vendor/three.module.min.js';
import {valleyMarsh,valleyMeadows} from './alumnae-valley.js';
import {Batch,Instances,contains,extent,seeded} from './landscape-kit.js';

// Share a clump of three arching leaves and a seed head across each stand.
// Vertex colors distinguish the dark cattail spike from its green stalk.
function clumpGeometry(marsh){
  const clump=new Batch(),white='#ffffff';
  for(let leaf=0;leaf<3;leaf++){
    const a=leaf*Math.PI*2/3,dx=Math.cos(a),dz=Math.sin(a);
    const width=marsh ? .040 : .045,reach=.32+leaf*.075;
    const mx=dx*reach*.45,mz=dz*reach*.45;
    const left=[mx-dz*width*.68,.54,mz+dx*width*.68];
    const right=[mx+dz*width*.68,.54,mz-dx*width*.68];
    clump.quad([-dz*width,0,dx*width],[dz*width,0,-dx*width],right,left,white);
    clump.tri(right,[dx*reach,.77,dz*reach],left,white);
  }
  const thick=marsh ? .025 : .040,base=marsh ? .85 : .90;
  for(const [wx,wz] of [[thick,0],[0,thick]]){
    clump.quad([-wx*.26,0,-wz*.26],[wx*.26,0,wz*.26],[.08+wx*.26,base,wz*.26],[.08-wx*.26,base,-wz*.26],white);
    clump.quad([.08-wx,base,-wz],[.08+wx,base,wz],[.09+wx*.6,1,wz*.6],[.09-wx*.6,1,-wz*.6],marsh ? '#a97545' : '#fff2bc');
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(clump.pos,3));
  geometry.setAttribute('color',new Float32BufferAttribute(clump.col,3));
  geometry.computeVertexNormals();
  return geometry;
}

export function addValleyPlanting(scene,ground,nearPath,isWet){
  const material=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
  const rushColors=['#848d4c','#76854b','#909954','#6b7943'];
  const grassColors=['#b6a967','#b0a260','#b9a763','#a39e64'];
  const stands=[],random=seeded(200509);
  for(const [patches,marsh,colors] of [[[valleyMarsh],true,rushColors],[valleyMeadows,false,grassColors]]){
    const geometry=clumpGeometry(marsh);
    for(const {poly} of patches){
      const plants=new Instances(geometry,material);
      const [west,north,east,south]=extent(poly);
      const samples=Math.round((east-west)*(south-north)*(marsh ? .92 : .55));
      for(let i=0;i<samples;i++){
        const x=west+random()*(east-west),z=north+random()*(south-north);
        if(!contains(poly,x,z)||nearPath(x,z,.86)||isWet(x,z))continue;
        const height=marsh ? .78+random()*.87 : .34+random()*.51;
        const width=.65+random()*.75;
        plants.add(x,ground(x,z),z,width,height,width,colors[Math.floor(random()*colors.length)],random()*2*Math.PI);
      }
      const mesh=plants.mesh(scene);
      if(mesh){
        mesh.name=marsh ? 'Alumnae Valley cattail marsh' : 'Alumnae Valley meadow grasses';
        stands.push(mesh);
      }
    }
  }
  return (x,z,distance)=>{
    for(const mesh of stands){
      const {center,radius}=mesh.boundingSphere;
      mesh.visible=(x-center.x)**2+(z-center.z)**2<(distance+radius)**2;
    }
  };
}
