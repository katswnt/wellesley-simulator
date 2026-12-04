import {iceCoverageShader} from './lake-ice.js';
import * as T from './vendor/three.module.min.js';

// The view from below the surface of a lake or pond. While the camera is under
// water the air's haze gives way to green-brown murk that darkens and closes in
// with depth, the surface is drawn from below, a veil dims what is near, and the
// bed under the diver shows as mottled silt. None of the colours or distances is
// measured: Lake Waban has no published clarity profile.
const shallow=new T.Color('#6f8246'),deep=new T.Color('#2b2815');
const clamp=T.MathUtils.clamp;

// How the murk changes with the camera's depth in metres. Sight is the distance
// at which a pale thing has all but gone.
export function murkAt(depth){
  const t=1-Math.exp(-Math.max(0,depth)/4.5);
  return {t,sight:12-6*t,veil:.42*t};
}

const bedReach=14,bedCells=28;

export function createUnderwater(world,{reducedMotion=()=>false}={}){
  const {scene,camera}=world;
  const waterAt=world.waterSample,groundAt=world.groundHeight;
  const murk=new T.FogExp2(0,0),backdrop=new T.Color(),glow=new T.Color();
  const uniforms={murk:{value:murk.color},density:{value:0},glow:{value:glow},clock:{value:0},light:{value:1},iced:{value:0},...world.lakeIceMap};
  const haze=`float haze=1.-exp(-density*density*far*far);`;
  // The surface from below: a bright window overhead where the sky shows through,
  // and beyond it the dim mirror of the murk. Wide enough to roof the whole lake.
  const ceiling=new T.Mesh(new T.CircleGeometry(1800,48).rotateX(Math.PI/2),new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,fog:false,
    vertexShader:`varying vec3 at;
    void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`precision highp float;
    varying vec3 at;uniform vec3 murk,glow;uniform float density,clock,iced;
    ${world.lakeIceMap?iceCoverageShader:''}
    void main(){
      vec3 ray=at-cameraPosition;float far=length(ray);
      vec2 p=at.xz;
      float localIce=iced;
      ${world.lakeIceMap?'if(iced>0.)localIce*=iceCoverage(p);':''}
      float ripple=(1.-localIce)*(sin(p.x*1.9+clock*1.1)*sin(p.y*2.3-clock*.9)+.5*sin((p.x+p.y)*4.1+clock*1.7));
      float window=smoothstep(.56,.80,ray.y/far+.05*ripple);
      vec3 col=mix(murk*.82,glow,window*(.82+.18*ripple));
      // Under ice there is no bright window and no ripple: the sheet spreads the
      // daylight into an even, pale roof, a little brighter straight overhead.
      vec3 roof=mix(murk*.9,glow*vec3(.80,.88,.92),.3+.34*smoothstep(.1,.95,ray.y/far));
      col=mix(col,roof,localIce);
      ${haze}
      gl_FragColor=vec4(mix(col,murk,haze),1.);
      #include <colorspace_fragment>
    }`
  }));
  ceiling.name='Water surface from below';
  // The bed near the diver: silt with darker drifts and a scatter of stones, laid
  // on the ground mesh and fading out at its rim. The ground mesh itself is meadow.
  const silt=new T.PlaneGeometry(bedReach*2,bedReach*2,bedCells,bedCells).rotateX(-Math.PI/2);
  const bed=new T.Mesh(silt,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    vertexShader:`varying vec3 at;
    void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`precision highp float;
    varying vec3 at;uniform vec3 murk;uniform float density,light;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 c=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(c),hash(c+vec2(1,0)),f.x),mix(hash(c+vec2(0,1)),hash(c+1.),f.x),f.y);}
    void main(){
      vec3 ray=at-cameraPosition;float far=length(ray);
      vec2 p=at.xz;
      float drift=noise(p*.55)*.6+noise(p*1.9)*.4;
      vec3 col=mix(vec3(.075,.062,.032),vec3(.34,.30,.17),smoothstep(.28,.72,drift));
      vec2 cell=floor(p*2.6),within=fract(p*2.6)-.5;
      float stone=step(.86,hash(cell))*(1.-smoothstep(.12,.34,length(within+(hash(cell+7.)-.5)*.4)));
      col=mix(col,vec3(.21,.20,.17),stone*.75);
      col*=light;
      ${haze}
      float rim=1.-smoothstep(.72,1.,length(p-cameraPosition.xz)/${bedReach.toFixed(1)});
      gl_FragColor=vec4(mix(col,murk,haze),rim);
      #include <colorspace_fragment>
    }`
  }));
  bed.name='Lake bed near the diver';
  // A veil over the whole picture dims near things as the light fails with depth.
  const veilUniforms={murk:uniforms.murk,strength:{value:0}};
  const veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:veilUniforms,transparent:true,depthTest:false,depthWrite:false,fog:false,
    vertexShader:`varying vec2 uv2;void main(){uv2=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`precision highp float;
    varying vec2 uv2;uniform vec3 murk;uniform float strength;
    void main(){
      float edge=dot(uv2,uv2)*.2;
      gl_FragColor=vec4(murk*.55,clamp(strength+edge*(.3+strength),0.,.9));
      #include <colorspace_fragment>
    }`
  }));
  veil.name='Underwater veil';veil.renderOrder=1e4;
  const parts=[ceiling,bed,veil];
  for(const part of parts){part.frustumCulled=false;part.visible=false;}
  scene.add(...parts);
  // The sky is drawn without haze, so it would shine through any pinhole in the bed.
  const dome=scene.children.find(o=>o.isMesh&&o.material?.uniforms?.zenith&&o.material.uniforms.horizon);
  let air=null,sky=null,under=false,depth=0,bedX=NaN,bedZ=NaN;
  function layBed(){
    if(!groundAt){bed.visible=false;return;}
    const step=bedReach*2/bedCells,x=Math.round(camera.position.x/step)*step,z=Math.round(camera.position.z/step)*step;
    if(x===bedX&&z===bedZ)return;
    bedX=x;bedZ=z;
    const spot=silt.getAttribute('position');
    for(let i=0;i<spot.count;i++)spot.setY(i,groundAt(x+spot.getX(i),z+spot.getZ(i))+.05);
    spot.needsUpdate=true;bed.position.set(x,0,z);
  }
  function surface(){
    if(!under)return;
    under=false;depth=0;
    for(const part of parts)part.visible=false;
    if(dome)dome.visible=true;
    if(scene.fog===murk)scene.fog=air;
    if(scene.background===backdrop)scene.background=sky;
  }
  function update(elapsed=0){
    const lake=waterAt?.(camera.position.x,camera.position.z,camera.position.y);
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
    // world.lakeIced is true in deep winter (terrain.setSeason). Ice keeps some light out.
    const iced=world.lakeIced?1:0;
    uniforms.iced.value=iced;
    uniforms.light.value=day*(1-.55*t)*(1-.18*iced);
    uniforms.clock.value=reducedMotion()?0:elapsed;
    veilUniforms.strength.value=strength;
    ceiling.position.set(camera.position.x,lake.surface,camera.position.z);
    for(const part of parts)part.visible=true;
    // The silt is laid only once the bed is near enough to see.
    if(camera.position.y-lake.bed<sight+3)layBed();else bed.visible=false;
    if(dome)dome.visible=false;
    scene.fog=murk;scene.background=backdrop;
    return true;
  }
  return {update,surface,get under(){return under;},get depth(){return depth;},
    dispose(){surface();for(const part of parts){part.removeFromParent();part.geometry.dispose();part.material.dispose();}}};
}
