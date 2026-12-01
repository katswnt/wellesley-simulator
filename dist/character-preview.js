import * as T from './vendor/three.module.min.js';
import {createRemoteStudent} from './player.js';

// Software projection of the actual posed student. A depth buffer preserves
// overlapping arms, hair and clothing as the visitor turns the figure.
function softwareRenderer(canvas,scene,camera,objects) {
  const context=canvas.getContext('2d',{alpha:true});
  const stamp=document.createElement('canvas');stamp.width=stamp.height=128;
  const ink=stamp.getContext('2d');ink.fillStyle='white';ink.font='bold 106px Georgia, serif';
  ink.textAlign='center';ink.textBaseline='middle';ink.fillText('W',64,69);
  const letter=ink.getImageData(0,0,128,128).data;
  const key=new T.Vector3(-2,4,3).normalize(),rim=new T.Vector3(2,1,-2).normalize();
  const sky=new T.Color('#fff5e4'),floor=new T.Color('#c6ccbd'),sun=new T.Color('#fff3dd'),edge=new T.Color('#d9ecff');
  const normal=new T.Vector3(),ac=new T.Vector3(),tint=new T.Color(),albedo=new T.Color(),light=new T.Color();
  let frame,depth;
  function render() {
    const width=canvas.width,height=canvas.height;
    if(!frame || frame.width!==width || frame.height!==height) {
      frame=context.createImageData(width,height);depth=new Float32Array(width*height);
    }
    depth.fill(Infinity);frame.data.fill(0);
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    for(const mesh of objects) {
      const geo=mesh.geometry, {position,color,uv,aTex}=geo.attributes;
      const world=[],screen=[];
      for(let i=0;i<position.count;i++) {
        const p=mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld);world.push(p);
        const q=p.clone().project(camera);
        screen.push([(.5+.5*q.x)*width,(.5-.5*q.y)*height,q.z]);
      }
      const count=geo.index?.count??position.count;
      for(let i=0;i<count;i+=3) {
        const a=geo.index?geo.index.getX(i):i,b=geo.index?geo.index.getX(i+1):i+1,c=geo.index?geo.index.getX(i+2):i+2;
        const [x,y,z]=screen[a], bx=screen[b][0]-x,by=screen[b][1]-y,cx=screen[c][0]-x,cy=screen[c][1]-y;
        const area=bx*cy-by*cx;
        if(Math.abs(area)<.03)continue;
        normal.subVectors(world[b],world[a]).cross(ac.subVectors(world[c],world[a])).normalize();
        if(normal.dot(ac.subVectors(camera.position,world[a]))<0)normal.negate();
        tint.copy(mesh.material.color);
        if(color)tint.multiply(albedo.fromBufferAttribute(color,a));
        light.copy(floor).lerp(sky,(normal.y+1)*.5).multiplyScalar(1.75);
        const k=1.7*Math.max(0,normal.dot(key)), r=.60*Math.max(0,normal.dot(rim));
        light.r+=k*sun.r+r*edge.r;light.g+=k*sun.g+r*edge.g;light.b+=k*sun.b+r*edge.b;
        tint.multiply(light).multiplyScalar(1/Math.PI).convertLinearToSRGB();
        const red=Math.min(255,Math.round(tint.r*255)),green=Math.min(255,Math.round(tint.g*255)),blue=Math.min(255,Math.round(tint.b*255));
        const x0=Math.max(0,Math.floor(Math.min(x,x+bx,x+cx))),x1=Math.min(width-1,Math.ceil(Math.max(x,x+bx,x+cx)));
        const y0=Math.max(0,Math.floor(Math.min(y,y+by,y+cy))),y1=Math.min(height-1,Math.ceil(Math.max(y,y+by,y+cy)));
        const decal=aTex?.getX(a)>.5, dzB=screen[b][2]-z,dzC=screen[c][2]-z;
        for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++) {
          const dx=px+.5-x,dy=py+.5-y, u=(dx*cy-dy*cx)/area,v=(bx*dy-by*dx)/area;
          if(u<0||v<0||u+v>1)continue;
          const d=z+u*dzB+v*dzC,idx=py*width+px;
          if(d>depth[idx])continue;
          if(decal){
            const tx=uv.getX(a)*(1-u-v)+uv.getX(b)*u+uv.getX(c)*v;
            const ty=uv.getY(a)*(1-u-v)+uv.getY(b)*u+uv.getY(c)*v;
            const ix=T.MathUtils.clamp(Math.floor(tx*128),0,127),iy=T.MathUtils.clamp(Math.floor((1-ty)*128),0,127);
            if(letter[4*(iy*128+ix)+3]<128)continue;
          }
          depth[idx]=d;
          const channel=idx*4;
          frame.data[channel]=red;frame.data[channel+1]=green;frame.data[channel+2]=blue;frame.data[channel+3]=255;
        }
      }
    }
    context.putImageData(frame,0,0);
  }
  return {render,dispose() {frame=null;depth=null;}};
}

export async function createCharacterPreview(container,look) {
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.05,10);
  camera.position.set(0,1.27,3.6);camera.lookAt(0,.84,0);
  scene.add(new T.HemisphereLight('#fff5e4','#c6ccbd',1.75));
  const key=new T.DirectionalLight('#fff3dd',1.7);key.position.set(-2,4,3);scene.add(key);
  const rim=new T.DirectionalLight('#d9ecff',.60);rim.position.set(2,1,-2);scene.add(rim);
  const student=createRemoteStudent(scene,look);
  const stage=new T.Mesh(new T.CylinderGeometry(.49,.47,.065,64),new T.MeshLambertMaterial({color:'#909382'}));
  stage.position.y=-.045;
  const shade=new T.Mesh(new T.CircleGeometry(.25,40),new T.MeshLambertMaterial({color:'#737969'}));
  shade.rotation.x=-Math.PI/2;shade.scale.y=.53;shade.position.y=-.011;
  scene.add(stage,shade);
  let canvas,renderer,software,drag=null,yaw=-.26,disposed=false,queued=0;
  const events=new AbortController();
  function surface() {
    const next=document.createElement('canvas');
    next.setAttribute('role','img');next.setAttribute('aria-label','Student appearance preview');
    next.style.cssText='display:block;width:100%;height:100%;cursor:grab;touch-action:none;';
    if(canvas)canvas.replaceWith(next);else container.append(next);
    canvas=next;
  }
  function fallback() {
    renderer?.dispose();renderer=null;surface();
    software=softwareRenderer(canvas,scene,camera,[stage,shade,student.mesh]);
  }
  surface();
  try {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'}) ??
      canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
    if(gl) {
      renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
      renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
    } else fallback();
  } catch {fallback();}
  function draw() {
    if(disposed)return;
    const w=container.clientWidth,h=container.clientHeight;
    if(w<=0||h<=0)return;
    const dpr=Math.min(window.devicePixelRatio||1,2,720/Math.max(w,h));
    const width=Math.max(1,Math.round(w*dpr)),height=Math.max(1,Math.round(h*dpr));
    const half=Math.max(1.02,.64*h/w);
    camera.left=-half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
    student.update({x:0,y:0,z:0,facing:yaw},0,.85);
    if(renderer) {
      try {
        if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
        renderer.render(scene,camera);return;
      } catch {fallback();}
    }
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    software.render();
  }
  function rotate(radians) {
    if(!Number.isFinite(radians)||disposed)return;
    yaw=(yaw+radians)%(Math.PI*2);draw();
  }
  function schedule() {
    if(!queued)queued=requestAnimationFrame(()=>{queued=0;draw();});
  }
  container.addEventListener('pointerdown',e=>{
    if(e.target!==canvas||drag!==null||(e.pointerType==='mouse'&&e.button!==0))return;
    drag={id:e.pointerId,x:e.clientX};canvas.style.cursor='grabbing';
    try{container.setPointerCapture(e.pointerId);}catch{}
    e.preventDefault();
  },{signal:events.signal});
  container.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    yaw+=(e.clientX-drag.x)*.012;drag.x=e.clientX;schedule();
  },{signal:events.signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture']) container.addEventListener(type,e=>{
    if(drag?.id===e.pointerId){drag=null;canvas.style.cursor='grab';}
  },{signal:events.signal});
  canvas.addEventListener('webglcontextlost',e=>{
    if(!renderer||disposed)return;
    e.preventDefault();fallback();draw();
  },{signal:events.signal});
  const observer=new ResizeObserver(schedule);observer.observe(container);
  draw();
  return {
    setLook(encoded) {if(!disposed){const updated=student.setLook(encoded);draw();return updated;}},
    rotate,
    dispose() {
      if(disposed)return;
      disposed=true;events.abort();observer.disconnect();if(queued)cancelAnimationFrame(queued);
      if(drag){try{container.releasePointerCapture(drag.id);}catch{}}
      student.dispose();stage.geometry.dispose();stage.material.dispose();shade.geometry.dispose();shade.material.dispose();
      renderer?.dispose();renderer?.forceContextLoss();software?.dispose();canvas.remove();
    }
  };
}
