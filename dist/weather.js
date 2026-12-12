// Rain and snow for the outdoor campus: falling particles around the camera, and a
// ground cover that can outlast the falling snow.
import * as T from './vendor/three.module.min.js';
import {weatherKinds} from './campus-time.js';

const box={half:26,height:24};
const vertex=`
uniform float clock,fall,size,sway,widest;uniform vec3 eye;
attribute float seed;
varying float vFade;
void main(){
  vec3 p=position;
  p.y=mod(p.y-clock*fall*(.8+.4*seed),${box.height.toFixed(1)});
  p.x+=sin(clock*.7+seed*40.)*sway;p.z+=cos(clock*.5+seed*31.)*sway;
  p.xz=mod(p.xz-eye.xz+${box.half.toFixed(1)},${(box.half*2).toFixed(1)})-${box.half.toFixed(1)}+eye.xz;
  p.y+=eye.y-${(box.height*.35).toFixed(1)};
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  // Capped, so a flake that drifts past the lens does not fill the view.
  gl_PointSize=min(widest,size*(.7+.6*seed)*90./max(1.,-mv.z));
  vFade=smoothstep(${(box.half).toFixed(1)},${(box.half*.6).toFixed(1)},length(p.xz-eye.xz));
}`;
const fragment=`
uniform float streak,strength;uniform vec3 tint;
varying float vFade;
void main(){
  vec2 c=gl_PointCoord-.5;
  // Snow is a soft round flake; rain is the same point squeezed into a thin streak.
  float d=length(vec2(c.x*mix(1.,7.,streak),c.y));
  float a=smoothstep(.5,.15,d)*vFade*strength;
  if(a<.01)discard;
  gl_FragColor=vec4(tint,a);
}`;

// Smooth value noise in map metres. A small lattice hash avoids a sampled
// texture, a fixed stripe direction and repetition at every path segment.
const snowTexture=`
float weatherHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float weatherNoise(vec2 p){
  vec2 base=floor(p),w=fract(p);
  w=w*w*(3.-2.*w);
  return mix(mix(weatherHash(base),weatherHash(base+vec2(1.,0.)),w.x),
             mix(weatherHash(base+vec2(0.,1.)),weatherHash(base+vec2(1.,1.)),w.x),w.y);
}
`;

// Adds the cover to one material's shader, after anything the material already does to it.
function coverMaterial(material,uniforms) {
  if(material.userData.weatherCover||!material.isMeshLambertMaterial||material.transparent)return;
  material.userData.weatherCover=true;
  const surface=material.userData.weatherSurface;
  // three.js names a program by the source of onBeforeCompile unless told otherwise. Replacing
  // that function would give every covered material one name, and so one shader: the terrain's
  // stair cuts went missing in snow, and the walker sank into the lawn under Jewett.
  const before=material.onBeforeCompile,key=material.customProgramCacheKey===T.Material.prototype.customProgramCacheKey?
    ()=>before.toString():material.customProgramCacheKey;
  material.onBeforeCompile=function(shader,renderer) {
    before?.call(this,shader,renderer);
    if(!shader.fragmentShader.includes('#include <normal_fragment_maps>'))return;
    shader.uniforms.weatherSnow=uniforms.snow;shader.uniforms.weatherWet=uniforms.wet;
    const exposed='diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.98),weatherSnow*weatherUp*.92);';
    // Thin melt streaks in the travelled part, thicker remnants on the actual
    // kerb faces. World metres keep a patch continuous across adjoining facets.
    const verge=surface==='by-face'?'step(2.5,vWeatherSurface)':'0.';
    const ploughed=`
        if(weatherUp>0.&&(weatherSnow>0.001||weatherIce>0.001)){
          vec2 p=vWeatherSite.xz;
          float thaw=weatherNoise(.33*p);
          float grit=weatherNoise(mat2(1.37,.59,-.59,1.37)*p+thaw);
          float drift=.62*thaw+.38*grit;
          float bank=${verge};
          float residue=mix(.031*smoothstep(.48,.96,drift),
                            .20+.49*smoothstep(.24,.86,drift),bank)*weatherSnow;
          float glaze=smoothstep(.25,.79,drift)*(1.-residue)*weatherIce;
          float grazing=1.-clamp(normalize(cameraPosition-vWeatherSite).y,0.,1.);
          float pavingLight=dot(diffuseColor.rgb,vec3(.21,.72,.07));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(pavingLight)*vec3(.36,.40,.44),weatherUp*weatherSnow);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.34,.38),weatherUp*glaze*(.068+.17*grazing*grazing));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.93,.95),weatherUp*residue*.89);
        }`;
    let snowCover=exposed,shelter='';
    if(surface==='pavement'||surface==='by-face'){
      shader.vertexShader='varying vec3 vWeatherSite;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n vWeatherSite=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 vWeatherSite; uniform float weatherIce;\n'+snowTexture+shader.fragmentShader;
      shader.uniforms.weatherIce=uniforms.ice;
      snowCover=ploughed;
    }
    if(surface==='by-face'){
      // A batch marks some of its faces as paving or as sheltered (landscape-kit.js); the
      // mark is the same at all three corners, so it reaches each fragment unblended.
      shader.vertexShader='attribute float weatherSurface;varying float vWeatherSurface;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n vWeatherSurface=weatherSurface;');
      shader.fragmentShader='varying float vWeatherSurface;\n'+shader.fragmentShader;
      shelter='weatherUp*=step(.5,abs(vWeatherSurface-2.));';
      snowCover=`if(vWeatherSurface>.5){${ploughed}}else{${exposed}}`;
    }else if(surface==='canopy'){
      // The upper sprays carry a dusting; the needles and bare forks still read.
      snowCover='diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.93,.95),weatherSnow*weatherUp*weatherUp*.52);';
    }
    shader.fragmentShader='uniform float weatherSnow,weatherWet;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  float weatherUp=smoothstep(.3,.8,inverseTransformDirection(normal,viewMatrix).y);
  ${shelter}
  diffuseColor.rgb*=1.-.3*weatherWet*weatherUp;
  ${snowCover}`);
  };
  material.customProgramCacheKey=function(){return (key?.call(this)??'')+'|weather-'+(surface??'exposed');};
  material.needsUpdate=true;
}

export function createWeather(scene) {
  const uniforms={snow:{value:0},wet:{value:0},ice:{value:0}};
  const count=3600,positions=new Float32Array(count*3),seeds=new Float32Array(count);
  let n=20260412;
  const random=()=>(n=(n*16807)%2147483647)/2147483647;
  for(let i=0;i<count;i++) {
    positions[i*3]=(random()*2-1)*box.half;positions[i*3+1]=random()*box.height;positions[i*3+2]=(random()*2-1)*box.half;
    seeds[i]=random();
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('seed',new T.BufferAttribute(seeds,1));
  const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,
    uniforms:{clock:{value:0},fall:{value:9},size:{value:1},widest:{value:9},sway:{value:0},streak:{value:1},strength:{value:0},eye:{value:new T.Vector3()},tint:{value:new T.Color(0xdfe8f0)}}});
  const points=new T.Points(geometry,material);
  points.frustumCulled=false;points.visible=false;points.renderOrder=6;scene.add(points);
  let kind=null,ground=null,target={snow:0,wet:0,ice:0,strength:0};
  function cover() {
    scene.traverse(node=>{if(node.isMesh)for(const m of [].concat(node.material))coverMaterial(m,uniforms);});
  }
  function set(next,surface=next) {
    next=next==='rain'||next==='snow'?next:null;
    if(next===kind&&surface===ground)return;
    kind=next;ground=surface;
    const settled=weatherKinds[ground],freezingRain=ground==='freezing-rain';
    target={snow:settled?.snow??0,wet:freezingRain?1:settled?.wet??0,
      ice:ground==='after-snow'||freezingRain?1:0,strength:kind?1:0};
    if(kind||ground)cover();
    if(!kind)return;
    const u=material.uniforms,snow=kind==='snow';
    u.fall.value=snow?1.5:15;u.size.value=snow?1.3:1.6;u.widest.value=snow?8:30;u.sway.value=snow?.55:.04;u.streak.value=snow?0:1;
    u.tint.value.setHex(snow?0xffffff:0xc4d2e0);
    points.visible=true;
  }
  function update(dt,clock,camera) {
    const u=material.uniforms,ease=1-Math.exp(-dt*.8);
    // The ground changes over a few seconds; the air changes faster.
    uniforms.snow.value+=(target.snow-uniforms.snow.value)*ease;
    uniforms.wet.value+=(target.wet-uniforms.wet.value)*ease;
    uniforms.ice.value+=(target.ice-uniforms.ice.value)*ease;
    u.strength.value+=(target.strength-u.strength.value)*(1-Math.exp(-dt*2.5));
    if(!kind&&u.strength.value<.01)points.visible=false;
    if(!points.visible)return;
    u.clock.value=clock;u.eye.value.copy(camera.position);
  }
  return {set,update,cover,uniforms,get kind(){return kind;},points,
    dispose(){scene.remove(points);geometry.dispose();material.dispose();}};
}
