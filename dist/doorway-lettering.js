import * as T from './vendor/three.module.min.js';

// Corners are lower left, lower right, upper right, upper left as a reader faces
// the wall. Use transparent ink on the surrounding mesh's stone, metal or paint.
export function addDoorwayLettering(scene,corners,text,{font='60px Georgia, serif',ink='#766c5c',highlight='#e4dcc9',tracking=4}={}) {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
  const ctx=canvas.getContext('2d');
  ctx.font=font;ctx.textBaseline='middle';
  const glyphs=Array.from(text),advances=glyphs.map(glyph=>ctx.measureText(glyph).width);
  const width=advances.reduce((sum,n)=>sum+n,0)+tracking*(glyphs.length-1);
  ctx.translate(canvas.width/2,canvas.height/2);
  const scale=Math.min(1,(canvas.width-12)/width);ctx.scale(scale,1);
  let x=-width/2;
  for(let i=0;i<glyphs.length;i++){
    if(highlight){ctx.fillStyle=highlight;ctx.fillText(glyphs[i],x+1.2,1.7);}
    ctx.fillStyle=ink;ctx.fillText(glyphs[i],x,0);x+=advances[i]+tracking;
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
  geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({map,transparent:true,depthWrite:false}));
  mesh.name='Doorway lettering · '+text;scene.add(mesh);return mesh;
}
