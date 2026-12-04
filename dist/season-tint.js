import * as T from './vendor/three.module.min.js';

// One tint for everything that grows on the ground, shared by the terrain and
// by the sheets laid on it, so a fairway turns with the lawn beside it. Each is
// a multiplier on the summer colour: lawn is mown turf, meadow is everything
// unmown. terrain.setSeason sets them from groundSeason() in season.js.
export const groundTint={lawn:{value:new T.Vector3(1,1,1)},meadow:{value:new T.Vector3(1,1,1)}};
export function setGroundTint(ground){
  groundTint.lawn.value.set(...ground.lawn);groundTint.meadow.value.set(...ground.meadow);
}

// The shader line that picks out turf among vertex colours: only a colour whose
// green leads its red and blue is grass, so sand, chalk, cloth and paint keep theirs.
export const turfTint='diffuseColor.rgb*=mix(vec3(1.),seasonLawn,smoothstep(.03,.1,vColor.g-max(vColor.r,vColor.b)));';

// Mown turf drawn as vertex-coloured sheets (fairways, greens, tees) follows the lawn.
export function tintTurf(material){
  const earlier=material.onBeforeCompile;
  material.onBeforeCompile=(shader,renderer)=>{
    earlier?.call(material,shader,renderer);
    shader.uniforms.seasonLawn=groundTint.lawn;
    shader.fragmentShader='uniform vec3 seasonLawn;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+turfTint);
  };
  const key=material.customProgramCacheKey?.()??'';
  material.customProgramCacheKey=()=>key+'|season-turf';
  material.needsUpdate=true;
  return material;
}
