import * as T from './vendor/three.module.min.js';
import {Batch} from './landscape-kit.js';
import {persephoneSite} from './bates-persephone-site.js';

// John Rood's Persephone stands outside Bates Hall. This is an original,
// low-detail interpretation of its open flower-bud silhouette, not a scan.
// Its approximate court location comes from the College grounds photograph
// and 2025 aerial; the exact sculpture point is not surveyed.
export function addBatesPersephone(scene,groundHeight){
  const {x,z}=persephoneSite,y=groundHeight(x,z);
  const stone=new T.MeshStandardMaterial({color:0xbab5a5,roughness:1,flatShading:true});
  const light=new T.MeshStandardMaterial({color:0xd0cab9,roughness:1,flatShading:true});
  const shadowStone=new T.MeshStandardMaterial({color:0x8f8a7f,roughness:1,flatShading:true});
  // A modest brick setting evokes the paved Bates court in the ground photo.
  // Terrain-following individual faces keep the surface seated on the slope.
  const paving=new Batch();
  const at=(a,b,lift)=>[a,groundHeight(a,b)+lift,b];
  for(let row=-10;row<18;row++){
    const rz=z+row*.46;
    for(let col=-12;col<14;col++){
      const cx=x+col*.53+(row%2?.26:0)-.04;
      paving.quad(at(cx,rz,.05),at(cx+.53,rz,.05),
        at(cx+.53,rz+.46,.05),at(cx,rz+.46,.05),(row+col)%3?'#796257':'#876d60');
    }
  }
  const floor=paving.mesh(scene);floor.name='Persephone court · brick paving';
  const group=new T.Group();group.name='Persephone · John Rood · schematic limestone study';
  group.position.set(x,y,z);
  const slab=new T.Mesh(new T.CylinderGeometry(.9,.98,.13,9),shadowStone);
  slab.position.y=.105;slab.rotation.y=Math.PI/9;group.add(slab);
  const calyx=new T.Mesh(new T.CylinderGeometry(.46,.58,.39,9),light);
  calyx.position.y=.35;group.add(calyx);
  // The Wellesley News (3 Dec 2014) calls it a tall stone bud with a hollow
  // in the middle; Rood meant the enclosed space to be the figure. Four radial
  // stone leaves, thin enough that the hollow shows between them, give that
  // reading. No published source gives its size, petal count or surface
  // carving, so the leaves are left plain and the proportions are a guess.
  const contour=new T.Shape();
  contour.moveTo(.26,.32);
  contour.bezierCurveTo(.63,.48,.82,.97,.75,1.43);
  contour.bezierCurveTo(.69,1.82,.40,2.10,.09,2.19);
  contour.lineTo(.10,2.00);
  contour.bezierCurveTo(.35,1.74,.45,1.28,.38,.82);
  contour.bezierCurveTo(.36,.62,.29,.47,.19,.33);
  contour.closePath();
  const petalGeometry=new T.ExtrudeGeometry(contour,{depth:.26,steps:1,bevelEnabled:true,
    bevelThickness:.05,bevelSize:.045,bevelSegments:1,curveSegments:10});
  petalGeometry.translate(0,0,-.13);
  // Taller and slimmer than the contour as drawn: an upright bud, not a dome.
  petalGeometry.scale(.78,1.22,1);
  for(let i=0;i<4;i++){
    const petal=new T.Mesh(petalGeometry,i%2?stone:light);
    petal.name='carved bud face '+(i+1);
    petal.rotation.y=i*Math.PI/2;
    group.add(petal);
  }
  group.rotation.y=.20;
  scene.add(group);
  return group;
}
