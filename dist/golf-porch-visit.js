import * as T from './vendor/three.module.min.js';
import {roomBuilder} from './indoor-kit.js';
import {Batch,seeded} from './landscape-kit.js';
import {sampleGrid} from './swimming.js';
import {geo} from './map-data.js';
import {addGolfPorch} from './golf-porch.js';
import {golfWidth,golfDepth,golfPoint,golfPorchPassage} from './golf-porch-site.js';

// Local -Z looks southeast across the fairway. Local -X is the through-corner
// at the northeast end. The center and axis follow the surveyed roof edge.
const half=golfWidth/2,[cx,cz]=golfPoint(half,0);
const [fx,fz]=golfPoint(half,-1),nx=fx-cx,nz=fz-cz;
const level=sampleGrid(geo.dem,cx,cz);
const ground=(x,z)=>sampleGrid(geo.dem,...golfPoint(half-x,z))-level;
const clamp=v=>Math.min(1,Math.max(0,v));

function texture(data,w,h){
  const map=new T.DataTexture(data,w,h);map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;return map;
}

function fairway(group){
  const w=128,h=96,grass=new Uint8Array(w*h*4),random=seeded(771);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const shade=5*Math.tanh(3.3*Math.cos(2*Math.PI*x/w))+(random()-.5)*14;
    const i=4*(y*w+x);grass.set([130+shade,153+shade,91+shade*.7,255],i);
  }
  const map=texture(grass,w,h);map.wrapS=map.wrapT=T.RepeatWrapping;
  const grid=[-120,-96,-72,-56,-40,-32,-24,-16,-12,-8,-7,-6,-4,-2,-1,0,1,2,4,6,7,8,12,16,24,32,40,56,72,96,120];
  const positions=[],colors=[],uv=[],indices=[],tone=new T.Color();
  for(const z of grid)for(const x of grid){
    const shade=Math.min(clamp((x+7.8)/1.65),clamp((7.75-x)/1.5),clamp((z+.78)/1.65),clamp((12-z)/1.6));
    positions.push(x,ground(x,z),z);uv.push((x+z*.30)/11,(z-x*.30)/3.4);
    tone.set('#f3f5e6').multiplyScalar(1-.69*shade);colors.push(tone.r,tone.g,tone.b);
  }
  for(let j=0;j<grid.length-1;j++)for(let i=0;i<grid.length-1;i++){
    const a=j*grid.length+i,b=a+grid.length;indices.push(a,b,a+1,b,b+1,a+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  const lawn=new T.Mesh(g,new T.MeshLambertMaterial({map,vertexColors:true}));
  lawn.name='Sixth fairway · surveyed ground';group.add(lawn);
}

// Four transparent, original leaf textures preserve sky gaps through the
// measured crown outlines. Individual stems and their positions are LiDAR-based.
function leafAtlas(){
  const cell=100,h=106,w=cell*4,data=new Uint8Array(w*h*4),rng=seeded(37151);
  for(let v=0;v<4;v++){
    const start=v*cell;
    function dab(x,y,rx,ry,tone){
      for(let j=Math.max(1,Math.floor(y-ry));j<=Math.min(h-2,Math.ceil(y+ry));j++){
        const span=rx*Math.sqrt(Math.max(0,1-((j-y)/ry)**2));
        for(let i=Math.max(1,Math.ceil(x-span));i<Math.min(cell-1,x+span);i++){
          const k=4*(j*w+start+i),light=tone+((i*17+j*39)%13)-5;
          data.set([light+1,light+3,light-7,255],k);
        }
      }
    }
    for(let k=0;k<135;k++){
      const a=k*2.399963,r=Math.sqrt(rng()),x=50+Math.cos(a)*r*39;
      const y=51+Math.sin(a)*r*(v===2?44:40),size=5+rng()*9;
      const tone=160+y*.48-x*.13+rng()*22;
      dab(x,y,size*.95,size,tone-18);
      for(let j=0;j<12;j++)dab(x+(rng()-.5)*size*1.7,y+(rng()-.4)*size*1.35,1.6+rng()*3.1,1.7+rng()*3,tone+rng()*18);
    }
  }
  return texture(data,w,h);
}

function treeLine(group){
  const leaves=new Batch(),trunks=roomBuilder(group),tones=['#6c925a','#76975c','#597f52','#839c62'];
  for(const [X,Z,height,major,minor,,base,,ox,oz] of geo.trees){
    const dx=X+ox-cx,dz=Z+oz-cz,d=Math.hypot(dx,dz);
    if(d>650||d<7)continue;
    const x=-nz*dx+nx*dz,z=-nx*dx-nz*dz,s=d<60?1:(60+35*(1-Math.exp(-(d-60)/165)))/d;
    const y=(sampleGrid(geo.dem,X,Z)-level)*s,width=(major+minor)*.52*s;
    const ux=z/d*width,uz=-x/d*width,px=x*s,pz=z*s,lo=y+base*s,hi=y+height*s;
    const v=Math.abs(Math.round(X*13+Z*5))%4,left=(v+.006)/4,right=(v+.994)/4;
    const tint=new T.Color(tones[v]).lerp(new T.Color('#a3b2a1'),.56*clamp((d-45)/330));
    if(d>105){
      const trunk=.022*height*s,root=y-.10,tip=y+(base+height)*.50*s;
      leaves.quad([px-trunk,root,pz],[px+trunk,root,pz],[px+trunk*.45,tip,pz],[px-trunk*.45,tip,pz],
        '#757a66',[[left+.12,.52],[left+.12,.52],[left+.12,.52],[left+.12,.52]]);
    }
    leaves.quad([px-ux,lo,pz-uz],[px+ux,lo,pz+uz],[px+ux,hi,pz+uz],[px-ux,hi,pz-uz],
      tint,[[left,.003],[right,.003],[right,.997],[left,.997]]);
    if(d<=105){
      const thick=Math.min(.72,.035*height)*s;
      trunks.box(px,y+(base+2)*s/2,pz,thick,(base+2)*s,thick,'#6b6452');
    }
  }
  const mesh=leaves.mesh(group,leafAtlas());mesh.material.alphaTest=.4;mesh.material.fog=false;
  mesh.name='Surveyed crowns beyond the porch';trunks.finish().name='Fairway tree stems';
  const sphere=new T.SphereGeometry(106,20,10),position=sphere.attributes.position,colors=[];
  const horizon=new T.Color('#dce8e6'),zenith=new T.Color('#8ab8dc'),color=new T.Color();
  for(let i=0;i<position.count;i++){
    const y=position.getY(i);color.copy(horizon).lerp(zenith,Math.min(1,Math.max(0,y/43)));colors.push(color.r,color.g,color.b);
  }
  sphere.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const sky=new T.Mesh(sphere,new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true,fog:false}));
  sky.name='Open sky over the fairway';group.add(sky);
}

function timberwork(group){
  const trim=new Batch(),roofs=new Batch();
  addGolfPorch((x,z)=>sampleGrid(geo.dem,x,z),trim,roofs);
  for(const [batch,label] of [[trim,'Golf House · open timber corner'],[roofs,'Golf House · surveyed hipped roof']]){
    for(let i=0;i<batch.pos.length;i+=3){
      const dx=batch.pos[i]-cx,dz=batch.pos[i+2]-cz;
      batch.pos[i]=-nz*dx+nx*dz;batch.pos[i+1]-=level;batch.pos[i+2]=-nx*dx-nz*dz;
    }
    batch.mesh(group).name=label;
  }
}

export function buildGolfPorch(group,[room]){
  fairway(group);treeLine(group);timberwork(group);
  function contains(x,z){
    if(z<0)return z> -1.2&&Math.abs(x)<half+.32;
    return golfPorchPassage(...golfPoint(half-x,z),ground(x,z)+level);
  }
  return {
    spawn:()=>room.entryPose,roomAt:()=>room,contains,heightAt:ground,
    isExit:(x,z)=>z<-.72||x< -half-.24||z>golfDepth+.19
  };
}
