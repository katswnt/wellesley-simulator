import * as T from './vendor/three.module.min.js';
import {seeded} from './landscape-kit.js';

// The texture is drawn from leaf and twig shapes. Clear gaps remain between
// sprays, so sky can be seen through a branch as well as around its outline.
function leafSpray(broad=false) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d'),random=seeded(6417);
  const spread=broad?.88:1,bladeScale=broad?1.38:1;
  function leaves(x,y,rad,count,tone) {
    for(let k=0;k<count;k++) {
      const a=random()*Math.PI*2,d=Math.sqrt(random())*rad;
      const px=x+Math.cos(a)*d*spread,py=y+Math.sin(a)*d*.78*spread;
      const length=(2.3+random()*3.8)*bladeScale,angle=a+random()*.9;
      const dx=Math.cos(angle)*length,dy=Math.sin(angle)*length;
      const l=Math.round(tone+random()*37);
      // Near a broadleaf spray, seven fuller blades make a cluster with
      // larger gaps between it and the next. Keep the same twig positions.
      if(broad&&k%2===1&&k!==7)continue;
      ctx.fillStyle='rgb('+l+','+l+','+Math.round(l*.94)+')';
      ctx.beginPath();ctx.moveTo(px-dx,py-dy);
      if(broad){
        ctx.bezierCurveTo(px-dx*.7-dy*.48,py-dy*.7+dx*.48,px+dx*.21-dy*.62,py+dy*.21+dx*.62,px+dx,py+dy);
        ctx.bezierCurveTo(px+dx*.42+dy*.42,py+dy*.42-dx*.42,px-dx*.5+dy*.51,py-dy*.5-dx*.51,px-dx,py-dy);
      }else{
        ctx.quadraticCurveTo(px-dy*.57,py+dx*.57,px+dx,py+dy);
        ctx.quadraticCurveTo(px+dy*.57,py-dx*.57,px-dx,py-dy);
      }
      ctx.fill();
    }
  }
  for(let j=0;j<27;j++) {
    const angle=(j*.61803398875+random()*.10)*Math.PI*2;
    const distance=40+random()*61;
    const tx=128+Math.cos(angle)*distance,ty=128+Math.sin(angle)*distance;
    ctx.strokeStyle='#747966';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(128,140);
    ctx.quadraticCurveTo(128+(tx-128)*.62,142+(ty-142)*.3,tx,ty);ctx.stroke();
    for(let i=1;i<=5;i++) {
      const t=i/5,bend=Math.sin(t*Math.PI);
      const x=128+(tx-128)*t+(random()-.5)*14;
      const y=137+(ty-137)*t+bend*6+(random()-.5)*9;
      leaves(x,y,9+random()*7,12,159+38*t);
    }
  }
  const result=new T.CanvasTexture(canvas);result.colorSpace=T.SRGBColorSpace;
  return result;
}

// The same sprays in winter: the twigs alone, forking finer towards the tips,
// so a bare crown keeps its outline and the sky shows through it.
function twigSpray() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d'),random=seeded(6417);
  ctx.lineCap='round';
  function twig(x,y,angle,length,width,depth) {
    const bend=(random()-.5)*.5,mx=x+Math.cos(angle+bend)*length*.55,my=y+Math.sin(angle+bend)*length*.55;
    const tx=x+Math.cos(angle)*length,ty=y+Math.sin(angle)*length,l=Math.round(196+random()*52-depth*7);
    ctx.strokeStyle='rgb('+l+','+Math.round(l*.97)+','+Math.round(l*.93)+')';ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(mx,my,tx,ty);ctx.stroke();
    if(depth>=3)return;
    const forks=depth?2+Math.floor(random()*2):3;
    for(let k=0;k<forks;k++) {
      const t=.35+.65*(k+random()*.6)/forks,side=k%2?1:-1;
      twig(x+(tx-x)*t,y+(ty-y)*t,angle+side*(.35+random()*.5),length*(.42+random()*.2),Math.max(.7,width*.62),depth+1);
    }
  }
  for(let j=0;j<27;j++) {
    const angle=(j*.61803398875+random()*.10)*Math.PI*2;
    twig(128,140,angle,46+random()*58,2.5,0);
  }
  const result=new T.CanvasTexture(canvas);result.colorSpace=T.SRGBColorSpace;
  return result;
}

function barkTexture() {
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=256;
  const ctx=canvas.getContext('2d'),random=seeded(8314);
  ctx.fillStyle='#ded8cb';ctx.fillRect(0,0,128,256);
  for(let j=0;j<170;j++) {
    const x=random()*128,y=random()*256,len=6+random()*56;
    const bend=(random()-.5)*7;
    for(const wrap of y+len>256?[0,-256]:[0]) {
      for(const [offset,tint,width] of [[0,'#a49e92',1.0+random()*1.3],[1.7,'#f5efdf',.8]]) {
        ctx.strokeStyle=tint;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x+offset,y+wrap);
        ctx.bezierCurveTo(x+offset+bend,y+wrap+len*.26,x+offset-bend*.48,y+wrap+len*.67,x+offset+bend*.40,y+wrap+len);
        ctx.stroke();
      }
    }
  }
  const result=new T.CanvasTexture(canvas);result.colorSpace=T.SRGBColorSpace;
  result.wrapS=result.wrapT=T.RepeatWrapping;return result;
}

// Each group is a set of outward-facing sprays distributed over a branching
// crown. This remains volumetric from above and from under the tree.
function sprays(distant) {
  const positions=[],normals=[],faceDirections=[],uv=[],colors=[],indices=[];
  const random=seeded(distant?711:522);
  const rings=distant?[[0,.26,4,1.12,1.1],[.55,.15,2,.87,.79]]:
    [[-.44,.44,4,.65,.61],[-.01,.62,6,.71,.68],[.39,.47,5,.69,.57],[.69,.19,2,.56,.38]];
  const tangent=new T.Vector3(),up=new T.Vector3(),out=new T.Vector3(),point=new T.Vector3();
  for(const [y,radius,count,width,height] of rings) {
    const phase=random()*6.283;
    for(let i=0;i<count;i++) {
      const a=phase+6.283*(i+.22*(random()-.5))/count,c=Math.cos(a),s=Math.sin(a);
      const lift=distant?.12+y*.67:.10+y*1.45+(random()-.5)*.30;
      out.set(c,lift,s).normalize();tangent.set(-s,0,c);
      up.crossVectors(tangent,out).normalize();
      const cx=c*radius,cz=s*radius,pivot=positions.length/3;
      const tilt=(random()-.5)*.42;
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
        const dx=(2*u-1)*width,dy=(2*v-1)*height;
        point.set(cx,y,cz).addScaledVector(tangent,dx+dy*tilt).addScaledVector(up,dy);
        const spread=Math.max(1,Math.hypot(point.x,point.z));
        point.x/=spread;point.z/=spread;point.y=T.MathUtils.clamp(point.y,-1,1);
        positions.push(point.x,point.y,point.z);uv.push(u,v);
        // Outward normals let a spray catch light on both sides instead of
        // turning completely black when the player walks underneath.
        const n=new T.Vector3(c*.45+point.x,.55+point.y*.54,s*.45+point.z).normalize();
        normals.push(n.x,n.y,n.z);faceDirections.push(out.x,out.y,out.z);
        const shade=.81+.12*(y+.45)+.035*v;colors.push(shade,shade,shade);
      }
      indices.push(pivot,pivot+2,pivot+1,pivot,pivot+3,pivot+2);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('sprayDirection',new T.Float32BufferAttribute(faceDirections,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
  return geometry;
}

export const treeBlendWidth=17;

// The fine and coarse versions overlap through a transition band. Complementary
// coverage masks avoid an abrupt whole-block cut when the camera crosses a tile.
//
// Leaves also carry the season and the wind. Each crown part has a leaf
// attribute from 1 (in full leaf) to 0 (bare): leaves drop out patch by patch
// as it falls and the twig texture shows in their place, on the same
// triangles, so a bare tree costs what a leafy one does. The wind leans each
// crown and stirs each spray, and is still when its strength is 0.
function coverage(material,near,radius,leaves=false,season=null) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.treeDetailRadius=radius;
    if(near&&leaves){
      shader.uniforms.broadMap=season.broadMap;
      shader.vertexShader='attribute float broadleaf; varying float broadShare;\n'+shader.vertexShader
        .replace('#include <project_vertex>',`#include <project_vertex>
        broadShare=broadleaf*smoothstep(.28,.72,leaf)*(1.-smoothstep(16.,32.,length((modelViewMatrix*instanceMatrix[3]).xyz)));`);
      shader.fragmentShader='uniform sampler2D broadMap; varying float broadShare;\n'+shader.fragmentShader;
    }
    if(leaves) {
      shader.uniforms.twigMap=season.twigMap;shader.uniforms.twigTint=season.twigTint;
      shader.uniforms.windTime=season.wind.time;shader.uniforms.windStrength=season.wind.strength;
      shader.vertexShader='attribute float leaf; uniform vec3 twigTint; uniform float windTime,windStrength; varying float vLeaf; varying vec3 vTwig;\n'+shader.vertexShader
        .replace('#include <color_vertex>',`
        #include <color_vertex>
        vLeaf=leaf;
        vTwig=color.rgb*twigTint;
        #ifdef USE_INSTANCING_COLOR
          vTwig=color.rgb*mix(instanceColor.rgb,twigTint,step(.004,leaf));
        #endif
      `).replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          if(windStrength>0.) {
            vec3 crown=instanceMatrix[3].xyz;
            float gust=windTime*1.15+crown.x*.045+crown.z*.031;
            float lean=sin(gust)+.45*sin(gust*2.3+1.7);
            float stir=sin(windTime*2.9+dot(sprayDirection,vec3(7.,5.,9.))+crown.x*.7+crown.z*.3);
            vec3 push=windStrength*(vec3(.20,0.,.12)*lean+vec3(.06,.03,-.06)*stir)*(.6+.4*position.y);
            mat3 swayAxes=mat3(instanceMatrix);
            transformed+=vec3(dot(swayAxes[0],push)/dot(swayAxes[0],swayAxes[0]),dot(swayAxes[1],push)/dot(swayAxes[1],swayAxes[1]),dot(swayAxes[2],push)/dot(swayAxes[2],swayAxes[2]));
          }
        #endif
      `);
      shader.fragmentShader='uniform sampler2D twigMap; varying float vLeaf; varying vec3 vTwig;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`
        vec4 twigTexel=texture2D(twigMap,vMapUv);
        ${near?`
          vec4 leafTexel;
          if(broadShare>=1.)leafTexel=texture2D(broadMap,vMapUv);
          else {
            leafTexel=texture2D(map,vMapUv);
            if(broadShare>0.)leafTexel=mix(leafTexel,texture2D(broadMap,vMapUv),broadShare);
          }`:'vec4 leafTexel=texture2D(map,vMapUv);'}
        float twigCover=1.;
        float patchOfLeaves=fract(sin(dot(floor(vMapUv*22.),vec2(12.9898,78.233)))*43758.5453);
        bool leafPatch=patchOfLeaves<vLeaf*1.02-.01;
        bool inLeaf=leafPatch&&leafTexel.a>=${material.alphaTest.toFixed(2)};
      `).replace('#include <color_fragment>',`
        if(inLeaf){diffuseColor*=leafTexel;diffuseColor.rgb*=vColor;}
        // A patch in leaf shows its leaves and the sky between them, as it always did.
        // The bare twigs are drawn only where a patch has lost its leaves, so a crown in
        // full leaf has no twig showing through it or standing out beyond its outline.
        else if(leafPatch){twigCover=0.;diffuseColor.a=0.;}
        else {
          // Far twigs blur into a haze. Each pixel is covered by as much as the
          // twigs fill it, with a little grain where the screen cannot do that.
          float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy)+vec2(37.,17.),vec2(.06711056,.00583715))));
          diffuseColor.rgb*=twigTexel.rgb*vTwig;
          twigCover=clamp(twigTexel.a*1.25+(grain-.5)*.24,0.,1.)*leafCoverage;
          // In a leafed-out nearby broadleaf, the fine interior twigs sit
          // behind the blades. Bare forks keep their full winter coverage.
          ${near?'twigCover*=1.-.38*broadShare;':''}
          diffuseColor.a=twigCover<.11?0.:1./max(leafCoverage,.001);
        }
      `).replace('#include <dithering_fragment>',`
        #include <dithering_fragment>
        gl_FragColor.a=twigCover;
      `);
    }
    shader.vertexShader='uniform float treeDetailRadius; varying float canopyDetail;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 treeCentre = (modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).xyz;
      canopyDetail = 1. - smoothstep(treeDetailRadius-${treeBlendWidth}.,treeDetailRadius+${treeBlendWidth}.,distance(treeCentre.xz,cameraPosition.xz));
      if (${near?'canopyDetail <= 0.':'canopyDetail >= 1.'}) gl_Position=vec4(2.,2.,2.,1.);
    `);
    if(leaves) {
      shader.vertexShader='attribute vec3 sprayDirection; varying float leafCoverage;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        mat3 axes=mat3(instanceMatrix);
        vec3 direction=sprayDirection/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
        vec3 facing=normalize(normalMatrix*axes*direction);
        leafCoverage=smoothstep(.04,.32,abs(dot(facing,normalize(-mvPosition.xyz))));
      `);
      shader.fragmentShader='varying float leafCoverage;\n'+shader.fragmentShader;
    }
    shader.fragmentShader='varying float canopyDetail;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
      ${leaves?'diffuseColor.a *= leafCoverage;':''}
      #include <alphatest_fragment>
      if (canopyDetail>0. && canopyDetail<1.) {
        float treeMask = fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        if (${near?'canopyDetail <= treeMask':'canopyDetail > treeMask'}) discard;
      }
    `);
  };
  material.customProgramCacheKey=()=>(near?'near-':'far-')+(leaves?'foliage':'limbs');
  return material;
}

export function createTreeFoliage() {
  const texture=leafSpray(),bark=barkTexture(),radius={value:115};
  const season={broadMap:{value:leafSpray(true)},twigMap:{value:twigSpray()},twigTint:{value:new T.Color('#8d8073')},wind:{time:{value:0},strength:{value:0}}};
  function foliage(near) {
    const material=new T.MeshLambertMaterial({map:texture,vertexColors:true,alphaTest:.27,side:near?T.FrontSide:T.DoubleSide});
    // Lets the twig haze cover part of a pixel. Leaves are still cut out whole.
    material.alphaToCoverage=true;
    material.userData.weatherSurface='canopy';
    material.addEventListener('dispose',()=>{
      season.twigMap.value.dispose();
      if(near)season.broadMap.value.dispose();
    });
    return coverage(material,near,radius,true,season);
  }
  return {wind:season.wind,nearGeometry:sprays(false),farGeometry:sprays(true),nearMaterial:foliage(true),farMaterial:foliage(false),
    barkMaterial:new T.MeshLambertMaterial({map:bark}),twigMaterial:coverage(new T.MeshLambertMaterial({map:bark}),true,radius),radius};
}
