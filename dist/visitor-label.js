// The small name label over another visitor's head, drawn in code on a canvas: a soft dark plate
// with warm off-white letters, readable against bright sky, dark trees and night alike. It keeps
// the same size on screen at any distance, and fades out between thirty and forty metres.
import * as THREE from './vendor/three.module.min.js';

export const nameRange=40,fadeFrom=30;
// Height on screen as a share of the view's height (in the units a fixed-size sprite uses).
const screenHeight=.034,pixels=56,font='600 30px system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif';

export function labelOpacity(distance){
  if(!(distance>=0)||distance>=nameRange)return 0;
  return distance<=fadeFrom?1:(nameRange-distance)/(nameRange-fadeFrom);
}
function makeCanvas(width,height){
  if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(width,height);
  if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=width;c.height=height;return c;}
  return null;
}
// {sprite, width, dispose}. The plate is as wide as the name needs, so a long name is never clipped.
export function makeNameTag(name){
  const probe=makeCanvas(8,8),context=probe?.getContext('2d');
  let width=pixels*3,texture=null;
  if(context){
    context.font=font;
    width=Math.ceil(context.measureText(name).width)+36;
    const canvas=makeCanvas(width,pixels),pen=canvas.getContext('2d');
    pen.fillStyle='rgba(38,28,24,.74)';
    pen.beginPath();pen.roundRect(1,1,width-2,pixels-2,14);pen.fill();
    pen.strokeStyle='rgba(255,226,180,.28)';pen.lineWidth=2;pen.stroke();
    pen.font=font;pen.textAlign='center';pen.textBaseline='middle';pen.fillStyle='#fff3df';
    pen.fillText(name,width/2,pixels/2+1);
    texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    texture.minFilter=THREE.LinearFilter;texture.generateMipmaps=false;
  }
  // Hidden behind walls like the explorers themselves; not lit, fogged or tone mapped, so it reads the same day and night.
  const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,sizeAttenuation:false,fog:false,toneMapped:false});
  const sprite=new THREE.Sprite(material);
  sprite.name='Visitor name';sprite.center.set(.5,0);sprite.renderOrder=3;
  sprite.scale.set(screenHeight*width/pixels,screenHeight,1);
  return {sprite,width,dispose(){sprite.removeFromParent();material.dispose();texture?.dispose();}};
}
