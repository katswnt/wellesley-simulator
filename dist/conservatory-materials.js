import * as T from './vendor/three.module.min.js';

// A small repeating material atlas supplies fine surface detail without photo
// assets. The second and third strips represent gravel and a leaf blade.
export function conservatoryTexture(){
  const n=96,width=n*3,pixels=new Uint8Array(width*n*4);
  let state=527;
  function noise(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}
  for(let y=0;y<n;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4,u=(x%n)/n,v=y/n,rand=noise();
    let light;
    if(x<n){
      light=238+rand*14+3*Math.sin(6.28*u)*Math.cos(12.56*v);
    }else if(x<2*n){
      const coarse=Math.sin(u*119+.3*Math.sin(v*38))*Math.sin(v*107+Math.sin(u*44));
      light=196+rand*42+14*coarse+(rand>.96?12:0);
    }else{
      const lateral=Math.abs(2*v-1),blade=Math.sin(Math.PI*u),midrib=Math.exp(-lateral*58);
      const vein=Math.max(0,Math.cos((u-lateral*.17)*Math.PI*27))**10;
      light=199+22*blade+13*(1-lateral)+14*midrib+7*vein+3*rand;
    }
    pixels[i]=light;pixels[i+1]=light;pixels[i+2]=light;pixels[i+3]=255;
  }
  const texture=new T.DataTexture(pixels,width,n);texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=T.RepeatWrapping;texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipMapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;return texture;
}
