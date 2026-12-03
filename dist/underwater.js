import * as T from './vendor/three.module.min.js';

// The view from below the surface of a lake or pond. While the camera is under
// water the air's haze gives way to green-brown murk that darkens and closes in
// with depth, the surface is drawn from below, and a veil dims what is near.
// Nothing here is measured: Lake Waban has no published clarity profile.
const shallow=new T.Color('#6f8246'),deep=new T.Color('#2b2815');
const clamp=T.MathUtils.clamp;

// How the murk changes with the camera's depth in metres. Sight is the distance
// at which a pale thing has all but gone.
export function murkAt(depth){
  const t=1-Math.exp(-Math.max(0,depth)/4.5);
  return {t,sight:11-6.5*t,veil:.58*t};
}

export function createUnderwater(world,{reducedMotion=()=>false}={}){
  const {scene,camera}=world;
  const lakeAt=world.waterSample?.waterBody;
  const murk=new T.FogExp2(0,0),backdrop=new T.Color(),glow=new T.Color();
  const uniforms={murk:{value:murk.color},density:{value:0},glow:{value:glow},clock:{value:0}};
  // The surface from below: a bright window overhead where the sky shows through,
  // and beyond it the dim mirror of the murk. Wide enough to roof the whole lake.
  const ceiling=new T.Mesh(new T.CircleGeometry(1800,48).rotateX(Math.PI/2),new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,fog:false,
    vertexShader:`varying vec3 at;
    void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`precision highp float;
    varying vec3 at;uniform vec3 murk,glow;uniform float density,clock;
    void main(){
      vec3 ray=at-cameraPosition;float far=length(ray);
      vec2 p=at.xz;
      float ripple=sin(p.x*1.9+clock*1.1)*sin(p.y*2.3-clock*.9)+.5*sin((p.x+p.y)*4.1+clock*1.7);
      float window=smoothstep(.56,.80,ray.y/far+.05*ripple);
      vec3 col=mix(murk*.82,glow,window*(.82+.18*ripple));
      float haze=1.-exp(-density*density*far*far);
      gl_FragColor=vec4(mix(col,murk,haze),1.);
      #include <colorspace_fragment>
    }`
  }));
  ceiling.name='Water surface from below';ceiling.frustumCulled=false;ceiling.visible=false;
  // A veil over the whole picture dims near things as the light fails with depth.
  const veilUniforms={murk:uniforms.murk,strength:{value:0}};
  const veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:veilUniforms,transparent:true,depthTest:false,depthWrite:false,fog:false,
    vertexShader:`varying vec2 uv2;void main(){uv2=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`precision highp float;
    varying vec2 uv2;uniform vec3 murk;uniform float strength;
    void main(){
      float edge=dot(uv2,uv2)*.22;
      gl_FragColor=vec4(murk*.55,clamp(strength+edge*(.35+strength),0.,.92));
      #include <colorspace_fragment>
    }`
  }));
  veil.name='Underwater veil';veil.frustumCulled=false;veil.renderOrder=1e4;veil.visible=false;
  scene.add(ceiling,veil);
  let air=null,sky=null,under=false,depth=0;
  function surface(){
    if(!under)return;
    under=false;depth=0;ceiling.visible=veil.visible=false;
    if(scene.fog===murk)scene.fog=air;
    if(scene.background===backdrop)scene.background=sky;
  }
  function update(elapsed=0){
    const lake=lakeAt?.(camera.position.x,camera.position.z);
    const below=lake?lake.surface-camera.position.y:-1;
    if(!(below>0)){surface();return false;}
    // The time of day can replace the air's haze while the camera is under. Keep the newest.
    if(scene.fog!==murk)air=scene.fog;
    if(scene.background!==backdrop)sky=scene.background;
    under=true;depth=below;
    const {t,sight,veil:strength}=murkAt(below);
    // Daylight, dusk and night reach the water through the brightness of the air's own haze.
    const day=air?.color?clamp((air.color.r+air.color.g+air.color.b)/2.2,.12,1):1;
    murk.color.copy(shallow).lerp(deep,t).multiplyScalar(day);
    murk.density=2/sight;
    backdrop.copy(murk.color);
    glow.set('#dfe6b4').multiplyScalar(day);
    uniforms.density.value=murk.density;
    uniforms.clock.value=reducedMotion()?0:elapsed;
    veilUniforms.strength.value=strength;
    ceiling.position.set(camera.position.x,lake.surface,camera.position.z);
    ceiling.visible=veil.visible=true;
    scene.fog=murk;scene.background=backdrop;
    return true;
  }
  return {update,surface,get under(){return under;},get depth(){return depth;},
    dispose(){surface();ceiling.removeFromParent();veil.removeFromParent();
      for(const mesh of [ceiling,veil]){mesh.geometry.dispose();mesh.material.dispose();}}};
}
