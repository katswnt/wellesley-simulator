import * as T from './vendor/three.module.min.js';

const encode=new Uint8Array(4097);
for(let i=0;i<encode.length;i++){
  const v=i/4096;encode[i]=Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
}
const srgb=x=>encode[Math.max(0,Math.min(4096,Math.round(x*4096)))];

// Clip in view space before projection. Walls that cross the near plane keep
// their visible portion as the visitor passes through a doorway.
function clipZ(points,z,near) {
  const out=[];
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const a=points[j],b=points[i], showA=near?a[2]<=z:a[2]>=z,showB=near?b[2]<=z:b[2]>=z;
    if(showA!==showB) {
      const t=(z-a[2])/(b[2]-a[2]);out.push(a.map((x,k)=>x+(b[k]-x)*t));
    }
    if(showB)out.push(b);
  }
  return out;
}

function canvasRenderer(canvas,scene,camera) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const images=new WeakMap(),models=new WeakMap(),planes=new T.Frustum(),projection=new T.Matrix4();
  const normal=new T.Vector3(),temp=new T.Vector3(),center=new T.Vector3(),light=new T.Color();
  let frame,pixels,depth;
  function imageOf(map) {
    if(!map?.image)return null;
    let item=images.get(map);
    if(item?.version===map.version)return item;
    const source=map.image,w=source.width,h=source.height;
    if(!w||!h)return null;
    try {
      let data;
      if(source.data && ArrayBuffer.isView(source.data))data=source.data;
      else if(source.getContext)data=source.getContext('2d').getImageData(0,0,w,h).data;
      else {
        const c=document.createElement('canvas');c.width=w;c.height=h;
        const paint=c.getContext('2d');paint.drawImage(source,0,0);data=paint.getImageData(0,0,w,h).data;
      }
      item={data,w,h,version:map.version};
      if(map.userData.columnsPerTile){
        const mean=[0,0,0];
        for(let i=0;i<data.length;i+=4)for(let k=0;k<3;k++)mean[k]+=data[i+k];
        item.mean=mean.map(n=>n/(w*h));
      }
      images.set(map,item);return item;
    } catch{return null;}
  }
  function raster(a,b,c,material,image,baseR,baseG,baseB) {
    const width=frame.width,height=frame.height;
    const project=p=>{
      const iz=-1/p[2],m=camera.projectionMatrix.elements;
      return [(.5+(p[0]*m[0]*iz-m[8])*.5)*width,(.5-(p[1]*m[5]*iz-m[9])*.5)*height,iz,
        p[3]*iz,p[4]*iz,p[5]*iz,p[6]*iz,p[7]*iz];
    };
    const A=project(a),B=project(b),C=project(c);
    const bx=B[0]-A[0],by=B[1]-A[1],cx=C[0]-A[0],cy=C[1]-A[1],area=bx*cy-by*cx;
    if(Math.abs(area)<.015 || (material.side===T.FrontSide&&area>0) || (material.side===T.BackSide&&area<0))return;
    const x0=Math.max(0,Math.ceil(Math.min(A[0],B[0],C[0])-.5)),x1=Math.min(width-1,Math.floor(Math.max(A[0],B[0],C[0])-.5));
    const y0=Math.max(0,Math.ceil(Math.min(A[1],B[1],C[1])-.5)),y1=Math.min(height-1,Math.floor(Math.max(A[1],B[1],C[1])-.5));
    if(x0>x1||y0>y1)return;
    const ux=cy/area,uy=-cx/area,vx=-by/area,vy=bx/area;
    const dzB=B[2]-A[2],dzC=C[2]-A[2];
    const flat=a[5]===b[5]&&a[5]===c[5]&&a[6]===b[6]&&a[6]===c[6]&&a[7]===b[7]&&a[7]===c[7];
    const flatR=srgb(baseR*a[5]),flatG=srgb(baseG*a[6]),flatB=srgb(baseB*a[7]);
    const map=material.map, fog=material.fog?scene.fog:null;
    const columns=map?.userData.columnsPerTile||0;
    // For a fine periodic material, compare its actual perspective-correct
    // horizontal spacing with the software surface's pixel footprint.
    const duB=B[3]-A[3],duC=C[3]-A[3];
    const dudx=duB*ux+duC*vx,dudy=duB*uy+duC*vy;
    const dzdx=dzB*ux+dzC*vx,dzdy=dzB*uy+dzC*vy;
    const fogColor=fog?.color.getHex()??0,fr=fogColor>>16,fg=(fogColor>>8)&255,fb=fogColor&255;
    const rgb=0xff000000|(flatB<<16)|(flatG<<8)|flatR;
    for(let y=y0;y<=y1;y++) {
      let u=(x0+.5-A[0])*ux+(y+.5-A[1])*uy,v=(x0+.5-A[0])*vx+(y+.5-A[1])*vy;
      for(let x=x0;x<=x1;x++,u+=ux,v+=vx) {
        if(u<-.000001||v<-.000001||u+v>1.000001)continue;
        const i=y*width+x,z=A[2]+u*dzB+v*dzC;
        if(z<depth[i])continue;
        if(flat&&!image&&!fog&&material.opacity===1) {pixels[i]=rgb;if(material.depthWrite)depth[i]=z;continue;}
        const d=1/z,w=1-u-v;
        let r=flat?flatR:srgb(baseR*d*(w*A[5]+u*B[5]+v*C[5]));
        let g=flat?flatG:srgb(baseG*d*(w*A[6]+u*B[6]+v*C[6]));
        let blue=flat?flatB:srgb(baseB*d*(w*A[7]+u*B[7]+v*C[7]));
        let alpha=material.opacity;
        if(image) {
          let s=d*(w*A[3]+u*B[3]+v*C[3]),t=d*(w*A[4]+u*B[4]+v*C[4]);
          const footprint=columns?columns*d*Math.max(Math.abs(dudx-s*dzdx),Math.abs(dudy-s*dzdy)):0;
          const m=map.matrix.elements, su=m[0]*s+m[3]*t+m[6];
          t=m[1]*s+m[4]*t+m[7];s=su;
          if(map.wrapS===T.RepeatWrapping)s-=Math.floor(s);
          if(map.wrapT===T.RepeatWrapping)t-=Math.floor(t);
          if(map.flipY)t=1-t;
          const tx=Math.max(0,Math.min(image.w-1,Math.floor(s*image.w))),ty=Math.max(0,Math.min(image.h-1,Math.floor(t*image.h)));
          const j=4*(ty*image.w+tx);
          let tr=image.data[j],tg=image.data[j+1],tb=image.data[j+2];
          if(footprint>.20&&image.mean){
            const fade=Math.min(1,(footprint-.20)/.43);
            tr+=fade*(image.mean[0]-tr);tg+=fade*(image.mean[1]-tg);tb+=fade*(image.mean[2]-tb);
          }
          r=r*tr/255;g=g*tg/255;blue=blue*tb/255;alpha*=image.data[j+3]/255;
          if(alpha<material.alphaTest||alpha<=.001)continue;
        }
        if(fog) {
          const k=fog.isFogExp2?1-Math.exp(-((fog.density*d)**2)):T.MathUtils.smoothstep(d,fog.near,fog.far);
          r+=(fr-r)*k;g+=(fg-g)*k;blue+=(fb-blue)*k;
        }
        if(alpha<1) {
          const original=pixels[i];
          r=r*alpha+(original&255)*(1-alpha);g=g*alpha+((original>>8)&255)*(1-alpha);blue=blue*alpha+((original>>16)&255)*(1-alpha);
        }
        pixels[i]=0xff000000|(blue<<16)|(g<<8)|r;
        if(material.depthWrite)depth[i]=z;
      }
    }
  }
  function render() {
    const width=canvas.width,height=canvas.height;
    if(!frame||frame.width!==width||frame.height!==height){
      frame=ctx.createImageData(width,height);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(width*height);
    }
    const bg=scene.background?.isColor?scene.background.getHex():0x282824;
    pixels.fill(0xff000000|((bg&255)<<16)|(bg&0xff00)|(bg>>16));depth.fill(-Infinity);
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);planes.setFromProjectionMatrix(projection);
    const solids=[],transparent=[],lamps=[];
    scene.traverseVisible(o=>{
      if(o.isLight)lamps.push(o);
      if(!o.isMesh||!o.geometry?.attributes.position||!camera.layers.test(o.layers)||o.frustumCulled&&!planes.intersectsObject(o))return;
      const translucent=(Array.isArray(o.material)?o.material:[o.material]).some(m=>m.transparent);
      (translucent?transparent:solids).push(o);
    });
    transparent.sort((a,b)=>temp.setFromMatrixPosition(b.matrixWorld).distanceToSquared(camera.position)-temp.setFromMatrixPosition(a.matrixWorld).distanceToSquared(camera.position));
    for(const o of [...solids,...transparent]) {
      const geo=o.geometry, {position,uv,color}=geo.attributes;
      let model=models.get(o);
      if(!model || model.geometry!==geo || model.version!==position.version || !model.matrix.equals(o.matrixWorld)){
        const vs=[],ws=[];
        for(let i=0;i<position.count;i++){
          ws.push(new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld));
          vs.push([0,0,0,uv?.getX(i)??0,uv?.getY(i)??0,color?.getX(i)??1,color?.getY(i)??1,color?.getZ(i)??1,0]);
        }
        model={vs,ws,geometry:geo,version:position.version,matrix:o.matrixWorld.clone()};models.set(o,model);
      }
      const {vs,ws}=model,m=camera.matrixWorldInverse.elements,pm=camera.projectionMatrix.elements;
      for(let i=0;i<ws.length;i++){
        const {x,y,z}=ws[i],out=vs[i];
        const dx=out[0]=m[0]*x+m[4]*y+m[8]*z+m[12],dy=out[1]=m[1]*x+m[5]*y+m[9]*z+m[13],dz=out[2]=m[2]*x+m[6]*y+m[10]*z+m[14];
        const xx=dx*pm[0]+dz*pm[8],yy=dy*pm[5]+dz*pm[9];
        out[8]=(xx<dz?1:0)|(xx> -dz?2:0)|(yy<dz?4:0)|(yy> -dz?8:0)|(dz>= -camera.near?16:0)|(dz<= -camera.far?32:0);
      }
      const available=geo.index?.count??position.count;
      const groups=Array.isArray(o.material)?geo.groups:[{start:0,count:available,materialIndex:0}];
      for(const group of groups) {
        const mat=Array.isArray(o.material)?o.material[group.materialIndex]:o.material;
        if(!mat?.visible)continue;
        if(mat.map?.matrixAutoUpdate)mat.map.updateMatrix();
        const end=Math.min(available,group.start+group.count,geo.drawRange.start+geo.drawRange.count),image=imageOf(mat.map);
        for(let i=Math.max(group.start,geo.drawRange.start);i+2<end;i+=3) {
          const a=geo.index?geo.index.getX(i):i,b=geo.index?geo.index.getX(i+1):i+1,c=geo.index?geo.index.getX(i+2):i+2;
          if((vs[a][8]&vs[b][8]&vs[c][8])!==0)continue;
          const min=Math.min(vs[a][2],vs[b][2],vs[c][2]),max=Math.max(vs[a][2],vs[b][2],vs[c][2]);
          if(min>=-camera.near||max<=-camera.far)continue;
          let polygon=[vs[a],vs[b],vs[c]];
          if(max> -camera.near)polygon=clipZ(polygon,-camera.near,true);
          if(min< -camera.far)polygon=clipZ(polygon,-camera.far,false);
          if(polygon.length<3)continue;
          light.setRGB(1,1,1);
          if(!mat.isMeshBasicMaterial) {
            normal.subVectors(ws[b],ws[a]).cross(temp.subVectors(ws[c],ws[a])).normalize();
            const front=normal.dot(temp.subVectors(camera.position,ws[a]))>=0;
            if(!front && mat.side===T.FrontSide || front && mat.side===T.BackSide)continue;
            if(!front)normal.negate();
            center.copy(ws[a]).add(ws[b]).add(ws[c]).multiplyScalar(1/3);
            light.setRGB(0,0,0);
            for(const lamp of lamps) {
              let strength=lamp.intensity/Math.PI, tint=lamp.color;
              if(lamp.isHemisphereLight) {
                const k=.5+.5*normal.dot(temp.setFromMatrixPosition(lamp.matrixWorld).normalize());
                light.r+=strength*(lamp.groundColor.r*(1-k)+tint.r*k);
                light.g+=strength*(lamp.groundColor.g*(1-k)+tint.g*k);
                light.b+=strength*(lamp.groundColor.b*(1-k)+tint.b*k);continue;
              }
              if(lamp.isDirectionalLight) strength*=Math.max(0,normal.dot(temp.subVectors(lamp.position,lamp.target.position).normalize()));
              else if(lamp.isPointLight){
                temp.setFromMatrixPosition(lamp.matrixWorld).sub(center);const d=temp.length();
                if(lamp.distance && d>=lamp.distance)continue;
                strength*=Math.max(0,normal.dot(temp.normalize()))/Math.max(1,d**lamp.decay);
              }else if(!lamp.isAmbientLight)continue;
              light.r+=tint.r*strength;light.g+=tint.g*strength;light.b+=tint.b*strength;
            }
          }
          const r=light.r*(mat.color?.r??1)+(mat.emissive?.r??0)*(mat.emissiveIntensity??1);
          const g=light.g*(mat.color?.g??1)+(mat.emissive?.g??0)*(mat.emissiveIntensity??1);
          const blue=light.b*(mat.color?.b??1)+(mat.emissive?.b??0)*(mat.emissiveIntensity??1);
          for(let j=1;j<polygon.length-1;j++)raster(polygon[0],polygon[j],polygon[j+1],mat,image,r,g,blue);
        }
      }
    }
    ctx.putImageData(frame,0,0);
  }
  return {render,dispose(){frame=pixels=depth=null;}};
}

export function createIndoorRenderer(container,{scene,camera}) {
  const canvas=document.createElement('canvas');
  canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none';
  canvas.tabIndex=0;canvas.setAttribute('aria-label','Interior exploration view');container.append(canvas);
  let renderer,software,overlay,disposed=false,observer;
  function startSoftware() {
    if(software)return;
    renderer?.dispose();renderer=null;
    // The original surface keeps its pointer/keyboard listeners after context loss.
    const native2D=canvas.getContext('2d');
    if(!native2D) {
      overlay=document.createElement('canvas');overlay.setAttribute('aria-hidden','true');
      overlay.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none';
      canvas.after(overlay);
    }
    software=canvasRenderer(overlay??canvas,scene,camera);
  }
  try {
    const options={alpha:false,antialias:true,powerPreference:'high-performance'};
    const gl=canvas.getContext('webgl2',options)??canvas.getContext('webgl',options);
    if(gl){renderer=new T.WebGLRenderer({canvas,context:gl,...options});renderer.outputColorSpace=T.SRGBColorSpace;}
    else startSoftware();
  } catch {startSoftware();}
  function resize() {
    if(disposed)return;
    const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    const dpr=window.devicePixelRatio||1;
    const ratio=Math.min(renderer?1.65:1,dpr,Math.sqrt((renderer?1800000:105000)/(w*h)));
    const width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio));
    if(renderer) renderer.setSize(width,height,false);
    else {const surface=overlay??canvas;if(surface.width!==width)surface.width=width;if(surface.height!==height)surface.height=height;}
  }
  function render() {
    if(disposed)return;
    if(renderer){renderer.render(scene,camera);return;}
    software.render();
  }
  function lost(e) {
    if(disposed||software)return;e.preventDefault();startSoftware();resize();render();
  }
  canvas.addEventListener('webglcontextlost',lost);
  resize();observer=new ResizeObserver(resize);observer.observe(container);
  function dispose() {
    if(disposed)return;disposed=true;observer.disconnect();canvas.removeEventListener('webglcontextlost',lost);
    renderer?.dispose();renderer?.forceContextLoss();software?.dispose();overlay?.remove();canvas.remove();
  }
  return {canvas,render,resize,dispose};
}
