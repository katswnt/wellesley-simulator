import * as T from './vendor/three.module.min.js';
import {Batch,seeded} from './landscape-kit.js';

import {longfellowBasinFrame,longfellowBasinOutline,longfellowFountainCenter} from './longfellow-basin.js';
const {ux,uz,cu,back,first,last,segments,plan,world,rim}=longfellowBasinFrame;

// Rays from the walking camera pick up the glazing, concrete and trees on
// the opposite side. The image on the pond is original and remains anchored
// to the facing architecture as visitors move around the curved coping.
function waterSurface(scene,level){
  const pos=[],uv=[];
  function vertex(u,v){
    const [x,z]=world(u,v);pos.push(x,level,z);uv.push(u,v);
  }
  for(let i=0;i<plan.length;i++){
    vertex(cu,8);vertex(...plan[i]);vertex(...plan[(i+1)%plan.length]);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({color:'#949c89',side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vFountainPoint; varying vec2 vFountainLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvFountainPoint=position;vFountainLocal=uv;');
    shader.fragmentShader=`
      varying vec3 vFountainPoint;
      varying vec2 vFountainLocal;
      float pondNoise(vec2 p){
        vec2 c=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
        vec4 dots=dot(c,vec2(17.91,73.35))+vec4(0.,17.91,73.35,91.26);
        vec4 n=fract(sin(dots)*43753.71);
        return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
      }
      `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 local=vFountainLocal,axis=vec2(${ux.toFixed(9)},${uz.toFixed(9)});
      vec3 eye=normalize(vFountainPoint-cameraPosition);
      float rings=length(local-vec2(19.3,8.));
      float ripple=sin(local.y*7.9+.9*sin(local.x*1.36))*.009+sin(rings*11.)*.007/(1.+rings*.17);
      vec3 reflectRay=reflect(eye,normalize(vec3(ripple,1.,sin(local.x*5.4+local.y)*.0055)));
      float across=dot(reflectRay.xz,vec2(-axis.y,axis.x));
      float along=dot(reflectRay.xz,axis);
      vec2 canopy=vec2(along*18.+local.x*.07,reflectRay.y*11.);
      float leaves=pondNoise(canopy*2.1)*.6+pondNoise(canopy*7.9)*.4;
      vec3 green=mix(vec3(.048,.075,.041),vec3(.27,.335,.146),leaves);
      float sky=smoothstep(.32,.57,reflectRay.y+.20*(leaves-.5));
      vec3 reflection=mix(green,vec3(.48,.63,.69),sky);
      if(across<-.015){
        float dist=-local.y/across;
        float wallU=local.x+along*dist,wallY=reflectRay.y*dist;
        if(wallU>.4&&wallU<34.9&&wallY>0.&&wallY<15.2){
          float course=mod(wallY,3.43);
          float post=abs(fract((wallU-2.)/4.55)-.5)*2.;
          float edge=max(1.-smoothstep(.30,.53,course),smoothstep(.88,.95,post));
          float recess=mix(.74,.97,leaves);
          vec3 panes=mix(vec3(.018,.044,.049),green,recess*.44);
          float boundary=smoothstep(.40,1.18,wallU)*(1.-smoothstep(34.05,34.90,wallU))*(1.-smoothstep(14.42,15.2,wallY));
          reflection=mix(reflection,mix(panes,vec3(.31,.345,.32),edge*.81),boundary);
        }
      }
      float nearLawn=clamp((local.y-3.)/16.,0.,1.);
      vec3 bed=mix(vec3(.061,.083,.058),vec3(.131,.114,.052),nearLawn);
      float fresnel=.36+.46*pow(1.-abs(eye.y),3.);
      float fine=sin(local.x*9.7+sin(local.y*3.2))*sin(local.y*19.+local.x*.8);
      float wavelet=sin(local.y*18.+.64*sin(local.x*2.9)+.47*sin(local.x*7.+local.y*3.));
      float glint=smoothstep(.65,.96,wavelet)*smoothstep(.52,.79,pondNoise(local*vec2(1.2,4.)));
      vec3 ink=mix(bed,reflection,fresnel)+vec3(.012,.014,.013)*fine+vec3(.085,.118,.129)*glint;
      diffuseColor.rgb=ink;
      `);
  };
  const mesh=new T.Mesh(geometry,mat);mesh.name='Longfellow reflecting basin';scene.add(mesh);
}

function coping(scene,raw,level){
  const batch=new Batch(),surface=(angle,offset,y)=>{
    const [u,v]=rim(angle,offset),[x,z]=world(u,Math.max(back,v));
    return [x,y??raw(x,z)+.02,z];
  };
  const top=level+.22;
  for(let i=0;i<segments;i++){
    const a=first+(last-first)*i/segments,c=first+(last-first)*(i+1)/segments;
    const wedge=(r1,y1,r2,y2,tint)=>batch.quad(surface(a,r1,y1),surface(c,r1,y1),surface(c,r2,y2),surface(a,r2,y2),tint);
    wedge(-.014,level-.09,-.014,top-.055,'#979382');
    wedge(-.014,top-.055,-.003,top,'#cbc7b6');
    wedge(-.003,top,.305,top,i%6===0?'#ccc6b7':'#d4cfbf');
    wedge(.305,top,.325,top-.052,'#a8a18f');
    // A short turf apron meets the coarser 7.5 m terrain grid at native
    // grade. In the ground photographs grass grows almost to the curved lip.
    wedge(.325,top-.052,2.45,undefined,i%8<3?'#849363':'#899668');
    if(i%3===0&&i>0){
      const b=a+.0019;
      batch.quad(surface(a,.004,top+.002),surface(b,.004,top+.002),surface(b,.30,top+.002),surface(a,.30,top+.002),'#928e7d');
    }
  }
  // Thin, pale water stain just below the inner concrete lip.
  for(let i=0;i<segments;i+=2){
    const a=first+(last-first)*i/segments,c=first+(last-first)*(i+1.87)/segments;
    batch.quad(surface(a,-.018,level+.020),surface(c,-.018,level+.020),surface(c,-.018,level+.038),surface(a,-.018,level+.038),'#a89f84');
  }
  const mesh=batch.mesh(scene);mesh.name='Curving concrete coping at Longfellow Fountain';
  mesh.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vCopingGround;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvCopingGround=position.xz;');
    shader.fragmentShader='varying vec2 vCopingGround;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float grass=smoothstep(.008,.042,diffuseColor.g-diffuseColor.r);
      float mottling=sin(vCopingGround.x*1.72+sin(vCopingGround.y*2.4))*sin(vCopingGround.y*2.88);
      float blade=sin(vCopingGround.y*32.+sin(vCopingGround.x*55.))*sin(vCopingGround.x*40.);
      diffuseColor.rgb*=1.+grass*(mottling*.10+blade*.095);
    `);
  };
}

function fountainSpray(scene,level){
  const rand=seeded(1878),[x,z]=longfellowFountainCenter;
  const positions=[],colors=[],color=new T.Color();
  function tri(a,b,c,tint){
    color.set(tint);for(const p of [a,b,c]){positions.push(...p);colors.push(color.r,color.g,color.b);}
  }
  function tube(a,b,r0,r1,tint){
    const rings=[[],[]];
    for(let i=0;i<5;i++){
      const angle=i*2*Math.PI/5,dx=Math.cos(angle),dz=Math.sin(angle);
      rings[0].push([a[0]+dx*r0,a[1],a[2]+dz*r0]);rings[1].push([b[0]+dx*r1,b[1],b[2]+dz*r1]);
    }
    for(let i=0;i<5;i++){
      const j=(i+1)%5;tri(rings[0][i],rings[1][i],rings[1][j],tint);tri(rings[0][i],rings[1][j],rings[0][j],tint);
    }
  }
  tube([x,level-.027,z],[x,level+.059,z],.157,.147,'#7a7c6b');
  // The reopening photo shows one tall white plume, with finer spray
  // falling out to either side and small patches of foam where it lands.
  const foam=[];
  for(let j=0;j<10;j++){
    const angle=j*2.4+.2*rand(),core=j<4;
    const spread=core?.12+.25*rand():.85+1.25*rand();
    const high=core?1.68+.25*rand():.68+.59*rand();
    const point=t=>[x+Math.cos(angle)*spread*t,level+.055+high*4*t*(1-t),z+Math.sin(angle)*spread*t];
    const stem=core?.062:.026;
    for(let i=0;i<4;i++){
      const t=i*.08;
      tube(point(t),point(t+.08),stem*(1-2*t),stem*(1-2*(t+.08)),core?'#e4eeea':'#b9cbc7');
    }
    for(let i=0;i<76;i++){
      const t=.08+.91*rand(),p=point(t);
      const fuzz=(core?.12:.08)+(.17+.29*t)*Math.sin(Math.PI*t);
      p[0]+=(rand()-.5)*fuzz;p[2]+=(rand()-.5)*fuzz;p[1]+=(rand()-.5)*fuzz;
      const size=.011+.020*rand(),stretch=.018+.05*Math.abs(t-.5);
      tri([p[0]-size,p[1],p[2]],[p[0]+size,p[1],p[2]],[p[0],p[1]+stretch,p[2]+size],i%4?'#c9dcda':'#f2f5f0');
      if(i%4===0)tri([p[0],p[1],p[2]-size],[p[0],p[1],p[2]+size],[p[0]+size,p[1]+stretch,p[2]],'#e7f0ed');
    }
    if(!core)foam.push(point(1));
  }
  for(const [cx,,cz] of foam){
    for(let i=0;i<28;i++){
      const a=rand()*2*Math.PI,r=.27*Math.sqrt(rand()),w=.025+.031*rand();
      const px=cx+r*Math.cos(a),pz=cz+r*Math.sin(a),y=level+.018;
      tri([px-w,y,pz],[px+w,y,pz],[px,y+.015+rand()*.055,pz+w],i%3?'#c8d3ce':'#f3f5ef');
    }
  }
  // Ripples around the impact points break the otherwise calm sheet.
  for(let j=0;j<12;j++){
    const rad=.43+j*(.135+j*.004)+.04*rand(),start=rand()*2*Math.PI,end=start+1.4+rand()*2.9;
    const ring=(a,r)=>[x+Math.cos(a)*r,level+.012,z+Math.sin(a)*r];
    for(let i=0;i<17;i++){
      const a=start+(end-start)*i/17,b=start+(end-start)*(i+1)/17,width=.023*(1-j*.044);
      tri(ring(a,rad),ring(b,rad),ring(b,rad+width),'#a7afa0');
      tri(ring(a,rad),ring(b,rad+width),ring(a,rad+width),'#a7afa0');
    }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.81,depthWrite:false}));
  mesh.name='Longfellow fan jet as photographed in 2026';scene.add(mesh);
}

export function addLongfellowFountain(scene,groundHeight){
  // The 2026 photograph shows a single level surface. Choose it relative to
  // the model's smoothed bank so the measured pool stays visible throughout.
  const points=[longfellowFountainCenter,...longfellowBasinOutline];
  const level=Math.max(...points.map(([x,z])=>groundHeight(x,z)))+.045;
  waterSurface(scene,level);coping(scene,groundHeight,level);fountainSpray(scene,level);
  return level;
}
