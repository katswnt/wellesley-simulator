import * as T from './vendor/three.module.min.js';

// Original procedural finishes. Pixel rows run bottom to top, matching a
// DataTexture's native UV orientation in both the WebGL and Canvas renderers.
function picture(w,h,colorAt){
  const data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const at=(y*w+x)*4,rgb=colorAt(x,y);
    data[at]=rgb[0];data[at+1]=rgb[1];data[at+2]=rgb[2];data[at+3]=255;
  }
  const map=new T.DataTexture(data,w,h);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;return map;
}
function grain(x,y){let s=Math.imul(x+7,73428767)^Math.imul(y+39,912931);s=Math.imul(s^(s>>>13),1274126177);return (s>>>8)/16777216;}
export function interiorTimber(base){
  const color=new T.Color(base).getHex(),r=(color>>16)&255,g=(color>>8)&255,b=color&255;
  const map=picture(256,128,(x,y)=>{
    const row=y>>4,j=(x+row*47)%128,board=grain(row,Math.floor((x+row*47)/128));
    const edge=y%16===0||j===0?-11:0;
    const v=(board-.5)*10+2*Math.sin(y*1.48+Math.sin(x*.13)*.71)+(grain(x>>2,y)-.5)*2+edge;
    return [r+v,g+v,b+v];
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map;
}
function outlook(lake){
  return picture(512,192,(x,y)=>{
    const u=x/512,v=y/192,noise=grain(x,y),horizon=.45+.033*Math.sin(u*13)+.019*Math.sin(u*53);
    const mid=.43+.068*Math.sin(u*15+.53)+.026*Math.sin(u*67)+.02*Math.cos(u*111);
    const near=.30+.12*Math.sin(u*19+1.8)+.047*Math.sin(u*74)+.027*Math.sin(u*149);
    const q=6*(noise-.5)+4*Math.sin(x*.24)*Math.sin(y*.27);
    if(lake&&v<.30+.016*Math.sin(u*8)){
      const glint=3*Math.sin(y*2+Math.sin(x*.053)*1.5)+2*Math.cos(y*3.1+x*.05);
      return [124+v*60+glint,157+v*50+glint,163+v*38+glint];
    }
    if(v<near+noise*.023)return [112+q,128+q,94+q];
    if(v<mid+noise*.014)return [134+q,150+q,117+q];
    if(v<horizon+noise*.014)return [161+q,172+q,142+q];
    return [205-47*v+q*.25,222-31*v+q*.25,219-9*v+q*.25];
  });
}
export function addSurface(group,name,positions,uv,material){
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.computeVertexNormals();
  const mesh=new T.Mesh(geom,material);mesh.name=name;group.add(mesh);
}
export function timberFloor(group,w,d,color){
  const map=interiorTimber(color),x=w/2,z=d/2;
  addSurface(group,'Wood flooring',[-x,0,-z,-x,0,z,x,0,z,-x,0,-z,x,0,z,x,0,-z],
    [0,0,0,d/1.45,w/2.9,d/1.45,0,0,w/2.9,d/1.45,w/2.9,0],new T.MeshLambertMaterial({map}));
}
export function finishGlazing(group,windows,lake){
  if(!windows.pos.length)return;
  addSurface(group,'Daylight through glazing',windows.pos,windows.uv,new T.MeshBasicMaterial({map:outlook(lake),side:T.DoubleSide}));
}
