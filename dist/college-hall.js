import * as T from './vendor/three.module.min.js';
import {worldPoint,floor,angle,siteWalker} from './college-hall-site.js';
import {hallKit} from './college-hall-kit.js';
import {buildHallExterior} from './college-hall-exterior.js';
import {buildHallCenter} from './college-hall-center.js';
import {buildHallLandscape} from './college-hall-landscape.js';

export {collegeHallAnchors,collegeHallTimeline,collegeHallSources} from './college-hall-site.js';

// Keep the c. 1890 reconstruction independent of the current landscape. Reuse
// the player's renderer, camera, yaw/pitch convention and eye height.
export function createCollegeHall(){
  const scene=new T.Scene(),root=new T.Group(),[x,z]=worldPoint(0,0);
  scene.name='College Hall, circa 1890';
  scene.background=new T.Color('#f5efd6');scene.fog=new T.FogExp2(0xe3e2ca,.0032);
  root.position.set(x,floor,z);root.rotation.y=-angle;scene.add(root);
  const ambient=new T.HemisphereLight(0xfff8ec,0xf1d7b3,1.69);
  const sun=new T.DirectionalLight(0xffefce,1.61);
  sun.position.set(.95,1,-.43);
  const fill=new T.PointLight(0xffedcb,38,20,1.65);
  fill.position.set(0,7,0);
  root.add(ambient,sun,fill,sun.target);
  const kit=hallKit(root);
  const trees=buildHallLandscape(kit,root);
  buildHallExterior(kit);
  buildHallCenter(kit);
  kit.finish();
  scene.updateMatrixWorld(true);
  function dispose(){
    scene.traverse(o=>{
      if(!o.isMesh)return;
      o.geometry.dispose();
      o.material.map?.dispose();
      o.material.dispose();
      if(o.isInstancedMesh)o.dispose();
    });
    scene.clear();
  }
  return {scene,...siteWalker(trees),dispose};
}
